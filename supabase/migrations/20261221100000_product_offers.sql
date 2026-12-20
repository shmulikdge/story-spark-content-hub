-- מוצר קנוני אחד + כמה הצעות (חנויות), הגדרות שותפים לכל חנות ושדות עריכה למוצר.

-- 1) שדות עריכה וקידום למוצר (הכל אופציונלי)
alter table public.products
  add column if not exists best_for text,
  add column if not exists pros text[] not null default '{}',
  add column if not exists cons text[] not null default '{}',
  add column if not exists summary_he text,
  add column if not exists seo_title text,
  add column if not exists seo_description text;

-- 2) הגדרות שותפים לכל חנות (מרחיב את affiliate_sources)
alter table public.affiliate_sources
  add column if not exists affiliate_param text check (affiliate_param is null or affiliate_param ~ '^[A-Za-z0-9_.-]{1,40}$'),
  add column if not exists affiliate_tag text check (affiliate_tag is null or char_length(affiliate_tag) <= 120),
  add column if not exists api_enabled boolean not null default false;

update public.affiliate_sources set api_enabled = true where slug = 'aliexpress';
insert into public.affiliate_sources (slug, display_name, base_domains, min_payout_amount, payout_currency, payout_method, dashboard_url)
values ('chewy', 'Chewy', '{chewy.com}', 25, 'USD', 'PayPal', 'https://www.chewy.com/app/affiliate')
on conflict (slug) do nothing;

-- 3) הצעות לכל מוצר
create table if not exists public.product_offers (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  store text not null references public.affiliate_sources(slug) on update cascade,
  external_product_id text,
  affiliate_url text not null check (affiliate_url ~* '^https://'),
  price numeric check (price >= 0),
  currency text not null default 'ILS',
  original_price numeric check (original_price >= 0),
  in_stock boolean not null default true,
  price_source text not null default 'check_on_store' check (price_source in ('api_sync','manual','check_on_store')),
  last_synced_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (product_id, store)
);
create index if not exists product_offers_product_idx on public.product_offers (product_id);

alter table public.product_offers enable row level security;
grant select on public.product_offers to anon, authenticated;
grant insert, update, delete on public.product_offers to authenticated;
grant all on public.product_offers to service_role;
-- הצעות גלויות רק עבור מוצרים פעילים (מנהל רואה הכול)
create policy "offers public read" on public.product_offers for select to anon, authenticated
  using (exists (select 1 from public.products p where p.id = product_id and p.is_active));
create policy "offers admin read all" on public.product_offers for select to authenticated using (public.is_admin());
create policy "offers admin write" on public.product_offers for all to authenticated using (public.is_admin()) with check (public.is_admin());
create trigger product_offers_updated_at before update on public.product_offers for each row execute function public.set_updated_at();

-- 4) מילוי ראשוני: הצעה אחת לכל מוצר קיים, מהקישור והמחיר שכבר שמורים
insert into public.product_offers (product_id, store, external_product_id, affiliate_url, price, currency, original_price, price_source, last_synced_at)
select p.id, coalesce(p.source, 'aliexpress'), p.aliexpress_product_id, p.affiliate_link, p.price, 'ILS', p.original_price,
       case when p.aliexpress_product_id is not null then 'api_sync' else 'manual' end,
       case when p.aliexpress_product_id is not null then coalesce(p.last_checked_at, p.updated_at) end
from public.products p
join public.affiliate_sources s on s.slug = coalesce(p.source, 'aliexpress')
on conflict (product_id, store) do nothing;

-- 5) קליקים לפי (מוצר, חנות)
create index if not exists affiliate_clicks_product_store_idx on public.affiliate_clicks (product_id, source_slug);
