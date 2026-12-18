-- ריבוי מקורות: כל מוצר שייך לחנות/תוכנית שותפים. ברירת המחדל aliexpress, כך שמוצרים קיימים לא נפגעים.
alter table public.products
  add column if not exists source text not null default 'aliexpress',
  add column if not exists source_label text;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'products_source_slug_check') then
    alter table public.products add constraint products_source_slug_check check (source ~ '^[a-z0-9]([a-z0-9-]{0,38}[a-z0-9])?$');
  end if;
end $$;

create index if not exists products_source_idx on public.products (source);

-- מוצר שיובא עם מזהה AliExpress הוא תמיד מ-AliExpress.
update public.products set source = 'aliexpress' where aliexpress_product_id is not null and source <> 'aliexpress';
