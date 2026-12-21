-- ייבוא מאוחד: מק"ט/ברקוד לאיחוד מוצרים, ורשת Impact כמקור.
alter table public.products add column if not exists ean_upc_sku text;
create index if not exists products_ean_upc_sku_idx on public.products (ean_upc_sku) where ean_upc_sku is not null;

insert into public.affiliate_sources (slug, display_name, min_payout_amount, payout_currency)
values ('impact', 'Impact (רשת שותפים)', 0, 'USD')
on conflict (slug) do nothing;
