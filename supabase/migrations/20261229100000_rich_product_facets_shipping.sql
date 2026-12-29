-- Rich product data (specs/pros-cons/faq/variants/facets) + shipping on offers. Merchant-agnostic. Applied to project jciuwwjtpnehzfexgatp.
alter table public.products
  add column if not exists specs_json jsonb not null default '[]'::jsonb,
  add column if not exists pros_cons_json jsonb not null default '{}'::jsonb,
  add column if not exists faq_json jsonb not null default '[]'::jsonb,
  add column if not exists variants_json jsonb,
  add column if not exists facets jsonb not null default '{}'::jsonb,
  add column if not exists enriched_at timestamptz;
create index if not exists products_facets_gin on public.products using gin (facets jsonb_path_ops);

alter table public.product_offers
  add column if not exists shipping_cost numeric check (shipping_cost is null or shipping_cost >= 0),
  add column if not exists shipping_days_min integer check (shipping_days_min is null or shipping_days_min >= 0),
  add column if not exists shipping_days_max integer check (shipping_days_max is null or shipping_days_max >= 0),
  add column if not exists ship_to_country text not null default 'IL';
do $$ begin
  if not exists (select 1 from pg_constraint where conname='product_offers_ship_days_order') then
    alter table public.product_offers add constraint product_offers_ship_days_order check (shipping_days_min is null or shipping_days_max is null or shipping_days_min <= shipping_days_max);
  end if;
end $$;

-- backfill facets from the existing authoritative columns (species singular: dog/cat/bird/rodent/fish)
update public.products set facets = jsonb_strip_nulls(jsonb_build_object(
  'species', coalesce((select jsonb_agg(case s when 'dogs' then 'dog' when 'cats' then 'cat' when 'birds' then 'bird' when 'rodents' then 'rodent' else s end) from unnest(pet_types) s), '[]'::jsonb),
  'category_slug', category, 'sub_category_slug', subcategory, 'features', '[]'::jsonb,
  'size', case when pet_size in ('small','medium','large') then pet_size else null end
)) where facets = '{}'::jsonb;
