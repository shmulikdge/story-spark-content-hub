-- לוח הכנסות שותפים: מקורות (רשתות), יתרות/משיכות חודשיות, ומעקב קליקים יוצאים.

create table if not exists public.affiliate_sources (
  slug text primary key check (slug ~ '^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$'),
  display_name text not null,
  base_domains text[] not null default '{}',
  is_active boolean not null default true,
  default_commission_rate numeric(5,2),
  min_payout_amount numeric(12,2) not null default 0,
  payout_currency text not null default 'USD',
  payout_method text,
  dashboard_url text,
  created_at timestamptz not null default now()
);
grant select on public.affiliate_sources to anon;
grant select, insert, update, delete on public.affiliate_sources to authenticated;
grant all on public.affiliate_sources to service_role;
alter table public.affiliate_sources enable row level security;
create policy "sources read active" on public.affiliate_sources for select to anon, authenticated using (is_active or public.is_admin());
create policy "sources admin write" on public.affiliate_sources for all to authenticated using (public.is_admin()) with check (public.is_admin());

insert into public.affiliate_sources (slug, display_name, base_domains, min_payout_amount, payout_currency, payout_method, dashboard_url) values
  ('aliexpress', 'AliExpress', '{aliexpress.com,ali.ski}', 16, 'USD', 'PayPal / Payoneer', 'https://portals.aliexpress.com/'),
  ('shein',      'SHEIN',      '{shein.com,onelink.shein.com}', 50, 'USD', 'PayPal', 'https://affiliate.shein.com/'),
  ('temu',       'Temu',       '{temu.com}', 20, 'USD', 'PayPal', 'https://affiliate.temu.com/'),
  ('ebay',       'eBay',       '{ebay.com,ebay.to}', 10, 'USD', 'Bank / PayPal', 'https://partnernetwork.ebay.com/'),
  ('amazon',     'Amazon',     '{amazon.com,amzn.to}', 10, 'USD', 'Bank / Gift card', 'https://affiliate-program.amazon.com/'),
  ('banggood',   'Banggood',   '{banggood.com,bnggd.com}', 20, 'USD', 'PayPal', 'https://affiliate.banggood.com/'),
  ('dhgate',     'DHgate',     '{dhgate.com}', 20, 'USD', 'PayPal', 'https://affiliate.dhgate.com/'),
  ('ksp',        'KSP',        '{ksp.co.il}', 100, 'ILS', 'Bank transfer', null)
on conflict (slug) do nothing;

create table if not exists public.affiliate_earnings (
  id uuid primary key default gen_random_uuid(),
  source_slug text not null references public.affiliate_sources(slug) on update cascade on delete cascade,
  period_month date not null check (period_month = date_trunc('month', period_month)::date),
  pending_amount numeric(12,2) not null default 0 check (pending_amount >= 0),
  approved_amount numeric(12,2) not null default 0 check (approved_amount >= 0),
  withdrawn_amount numeric(12,2) not null default 0 check (withdrawn_amount >= 0),
  currency text not null default 'USD',
  payout_status text not null default 'pending' check (payout_status in ('pending','eligible','requested','paid')),
  payout_date date,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (source_slug, period_month)
);
grant select, insert, update, delete on public.affiliate_earnings to authenticated;
grant all on public.affiliate_earnings to service_role;
alter table public.affiliate_earnings enable row level security;
create policy "earnings admin all" on public.affiliate_earnings for all to authenticated using (public.is_admin()) with check (public.is_admin());

create table if not exists public.affiliate_clicks (
  id bigint generated always as identity primary key,
  source_slug text not null check (source_slug ~ '^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$'),
  product_id text check (char_length(product_id) <= 64),
  product_name text check (char_length(product_name) <= 200),
  created_at timestamptz not null default now()
);
create index if not exists affiliate_clicks_source_idx on public.affiliate_clicks (source_slug, created_at desc);
grant insert on public.affiliate_clicks to anon, authenticated;
grant select, delete on public.affiliate_clicks to authenticated;
grant all on public.affiliate_clicks to service_role;
alter table public.affiliate_clicks enable row level security;
create policy "clicks anyone insert" on public.affiliate_clicks for insert to anon, authenticated with check (true);
create policy "clicks admin read" on public.affiliate_clicks for select to authenticated using (public.is_admin());
create policy "clicks admin delete" on public.affiliate_clicks for delete to authenticated using (public.is_admin());
