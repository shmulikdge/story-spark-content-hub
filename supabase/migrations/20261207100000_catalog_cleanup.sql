-- ניקוי קטלוג, הסתרת מוצרים לא זמינים ווריאציות צבע.
-- מניח שהמיגרציה 20261201120000_products_catalog.sql כבר רצה. בטוח להרצה חוזרת.
begin;

alter table public.products
  add column if not exists is_active boolean not null default true,
  add column if not exists last_checked_at timestamptz,
  add column if not exists color_variants jsonb not null default '[]'::jsonb;

create index if not exists idx_products_active on public.products (is_active);

-- הציבור רואה רק מוצרים פעילים. מנהל רואה הכול (כולל מוצרים מוסתרים).
-- שתי מדיניות נפרדות כדי ש-anon לא יצטרך הרשאה להפעיל את is_admin().
drop policy if exists "products public read" on public.products;
create policy "products public read" on public.products
  for select to anon, authenticated using (is_active);

drop policy if exists "products admin read all" on public.products;
create policy "products admin read all" on public.products
  for select to authenticated using (public.is_admin());

commit;
