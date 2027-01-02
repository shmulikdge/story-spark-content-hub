-- תחזוקת קטלוג (סריקת מחיר/זמינות, כפילויות) ובהירות לפני רכישה (משלוח, התראת יבוא). תוספות בלבד.

alter table public.products
  add column if not exists last_synced_at timestamptz,
  add column if not exists shipping_cost_ils numeric check (shipping_cost_ils is null or shipping_cost_ils >= 0),
  add column if not exists shipping_estimate_days_min integer check (shipping_estimate_days_min is null or shipping_estimate_days_min >= 0),
  add column if not exists shipping_estimate_days_max integer check (shipping_estimate_days_max is null or shipping_estimate_days_max >= 0),
  add column if not exists shipping_note text,
  add column if not exists import_alert text;

-- חסימת כפילות קשיחה ברמת ה-DB: אותה חנות + אותו מזהה חיצוני = הצעה אחת בלבד
create unique index if not exists product_offers_store_external_uniq
  on public.product_offers (store, external_product_id) where external_product_id is not null;

create table if not exists public.catalog_scan_runs (
  id uuid primary key default gen_random_uuid(),
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  scanned integer not null default 0,
  price_updated integer not null default 0,
  out_of_stock integer not null default 0,
  dead_links integer not null default 0,
  unpublished integer not null default 0,
  republished integer not null default 0,
  errors integer not null default 0,
  skipped integer not null default 0,
  details jsonb not null default '{}'::jsonb,
  created_by uuid default auth.uid()
);
alter table public.catalog_scan_runs enable row level security;

create table if not exists public.similarity_ignored_pairs (
  product_a uuid not null references public.products(id) on delete cascade,
  product_b uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid(),
  primary key (product_a, product_b),
  check (product_a < product_b)
);
alter table public.similarity_ignored_pairs enable row level security;

do $$ begin
  if not exists (select 1 from pg_policies where tablename='catalog_scan_runs' and policyname='admin all catalog_scan_runs') then
    create policy "admin all catalog_scan_runs" on public.catalog_scan_runs for all to authenticated using (public.is_admin()) with check (public.is_admin());
  end if;
  if not exists (select 1 from pg_policies where tablename='similarity_ignored_pairs' and policyname='admin all similarity_ignored_pairs') then
    create policy "admin all similarity_ignored_pairs" on public.similarity_ignored_pairs for all to authenticated using (public.is_admin()) with check (public.is_admin());
  end if;
end $$;

-- הצעות לסריקה: מוצרים פעילים, או כאלה שהסריקה הסתירה (כדי להחזיר אותם אם חזרו למלאי).
-- מיון: הישן ביותר קודם. שורה שנסרקה מקבלת last_synced_at חדש ולכן יוצאת מהתור.
create or replace function public.scan_pending_offers(p_run_start timestamptz, p_limit integer)
returns table (id uuid, product_id uuid, store text, external_product_id text, affiliate_url text, price numeric, currency text, in_stock boolean, price_source text, link_status text, remaining bigint)
language sql security definer set search_path = public as $$
  with pending as (
    select o.* from public.product_offers o
    join public.products p on p.id = o.product_id
    where (p.is_active or (p.extra_details->>'scan_unpublished') = 'true')
      and p.merged_into_product_id is null
      and (o.last_synced_at is null or o.last_synced_at < p_run_start)
  )
  select o.id, o.product_id, o.store, o.external_product_id, o.affiliate_url, o.price, o.currency, o.in_stock, o.price_source, o.link_status,
         (select count(*) from pending) as remaining
  from pending o order by o.last_synced_at asc nulls first limit greatest(1, least(p_limit, 200));
$$;
revoke all on function public.scan_pending_offers(timestamptz, integer) from public, anon, authenticated;
grant execute on function public.scan_pending_offers(timestamptz, integer) to service_role;

-- ספירת קליקים לפי מוצר (למנהל בלבד), להצגה בתור "מוצרים דומים לבדיקה"
create or replace function public.product_click_counts()
returns table (product_id text, clicks bigint)
language sql security definer set search_path = public as $$
  select c.product_id, count(*) from public.affiliate_clicks c where public.is_admin() group by c.product_id;
$$;
revoke all on function public.product_click_counts() from public, anon;
grant execute on function public.product_click_counts() to authenticated;
