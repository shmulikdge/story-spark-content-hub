-- Identifiers, offer variant/match-review fields, merge tracking, content-to-catalog links. Merchant-agnostic.
alter table public.products
  add column if not exists gtin text, add column if not exists ean text, add column if not exists upc text,
  add column if not exists mpn text, add column if not exists brand text, add column if not exists model text,
  add column if not exists merged_into_product_id uuid references public.products(id) on delete set null;
do $$ begin
  if not exists (select 1 from pg_constraint where conname='products_not_merged_into_self') then
    alter table public.products add constraint products_not_merged_into_self check (merged_into_product_id is null or merged_into_product_id <> id);
  end if;
end $$;
create index if not exists products_gtin_idx on public.products (gtin) where gtin is not null;
create index if not exists products_ean_idx on public.products (ean) where ean is not null;
create index if not exists products_upc_idx on public.products (upc) where upc is not null;
create index if not exists products_mpn_idx on public.products (lower(mpn)) where mpn is not null;
create index if not exists products_brand_model_idx on public.products (lower(brand), lower(model)) where brand is not null and model is not null;
create index if not exists products_merged_into_idx on public.products (merged_into_product_id) where merged_into_product_id is not null;
create index if not exists products_facets_gin on public.products using gin (facets jsonb_path_ops);
-- numeric barcodes already stored in ean_upc_sku become gtin candidates
update public.products set gtin = ean_upc_sku where gtin is null and ean_upc_sku ~ '^[0-9]{8,14}$';

alter table public.product_offers
  add column if not exists variant_label text,
  add column if not exists needs_match_review boolean not null default false,
  add column if not exists match_confidence numeric check (match_confidence is null or (match_confidence >= 0 and match_confidence <= 1)),
  add column if not exists match_suggested_product_id uuid references public.products(id) on delete set null;
create index if not exists product_offers_review_idx on public.product_offers (needs_match_review) where needs_match_review;

-- content -> catalog links (articles already have related_product_ids)
alter table public.articles
  add column if not exists related_species text[], add column if not exists related_category_slug text, add column if not exists related_subcategory_slug text;
alter table public.videos
  add column if not exists related_species text[], add column if not exists related_category_slug text, add column if not exists related_subcategory_slug text,
  add column if not exists related_product_ids uuid[];
create index if not exists articles_related_idx on public.articles (related_species, related_category_slug, related_subcategory_slug);
create index if not exists videos_related_idx on public.videos (related_species, related_category_slug, related_subcategory_slug);
create index if not exists articles_related_species_gin on public.articles using gin (related_species);
create index if not exists videos_related_species_gin on public.videos using gin (related_species);
update public.articles set related_species = array[case category when 'dogs' then 'dog' when 'cats' then 'cat' when 'birds' then 'bird' when 'rodents' then 'rodent' when 'fish' then 'fish' end]
  where related_species is null and category in ('dogs','cats','birds','rodents','fish');
update public.videos set related_species = array[case category when 'dogs' then 'dog' when 'cats' then 'cat' when 'birds' then 'bird' when 'rodents' then 'rodent' when 'fish' then 'fish' end]
  where related_species is null and category in ('dogs','cats','birds','rodents','fish');

-- public: where does a merged product live now? (merged rows are inactive, so anon cannot read them directly)
create or replace function public.resolve_merged_product(p_id uuid) returns uuid
language plpgsql stable security definer set search_path = public as $$
declare cur uuid := p_id; nxt uuid; i int := 0;
begin
  loop
    select merged_into_product_id into nxt from public.products where id = cur;
    exit when nxt is null or i >= 5;
    cur := nxt; i := i + 1;
  end loop;
  return case when cur = p_id then null else cur end;
end $$;
revoke all on function public.resolve_merged_product(uuid) from public;
grant execute on function public.resolve_merged_product(uuid) to anon, authenticated;

-- admin-only atomic merge: move offers (dropping same-store duplicates), repoint content, retire the source product
create or replace function public.merge_product_into(p_source uuid, p_target uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  if p_source = p_target then raise exception 'same product'; end if;
  if not exists (select 1 from public.products where id = p_target and merged_into_product_id is null) then raise exception 'invalid target'; end if;
  delete from public.product_offers s using public.product_offers t
    where s.product_id = p_source and t.product_id = p_target and t.store = s.store;
  update public.product_offers set product_id = p_target, needs_match_review = false, match_suggested_product_id = null where product_id = p_source;
  update public.articles set related_product_ids = (select coalesce(array_agg(distinct case when x = p_source then p_target else x end), '{}') from unnest(related_product_ids) x) where p_source = any(related_product_ids);
  update public.videos set related_product_ids = (select coalesce(array_agg(distinct case when x = p_source then p_target else x end), '{}') from unnest(related_product_ids) x) where p_source = any(related_product_ids);
  update public.products set merged_into_product_id = p_target, is_active = false where id = p_source;
  update public.products set merged_into_product_id = p_target where merged_into_product_id = p_source;
end $$;
revoke all on function public.merge_product_into(uuid, uuid) from public, anon;
grant execute on function public.merge_product_into(uuid, uuid) to authenticated;
