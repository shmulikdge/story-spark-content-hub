-- דיווחי גולשים על קישור שבור / אזל מהמלאי. אין INSERT ישיר: רק דרך report_product (חיוב קצב לפי IP).
create table if not exists public.product_reports (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  store text,
  note text check (note is null or char_length(note) <= 300),
  status text not null default 'open' check (status in ('open','resolved')),
  ip_hash text not null,
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);
create index if not exists product_reports_open_idx on public.product_reports (status, created_at desc);
create index if not exists product_reports_ip_idx on public.product_reports (ip_hash, created_at desc);
alter table public.product_reports enable row level security;

do $$ begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='product_reports' and policyname='product_reports_admin_select') then
    create policy product_reports_admin_select on public.product_reports for select to authenticated using (public.is_admin());
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='product_reports' and policyname='product_reports_admin_update') then
    create policy product_reports_admin_update on public.product_reports for update to authenticated using (public.is_admin()) with check (public.is_admin());
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='product_reports' and policyname='product_reports_admin_delete') then
    create policy product_reports_admin_delete on public.product_reports for delete to authenticated using (public.is_admin());
  end if;
end $$;
revoke all on public.product_reports from anon, authenticated;
grant select, update, delete on public.product_reports to authenticated;

-- מחזיר: 'ok' | 'duplicate' | 'rate_limited' | 'invalid'. IP נשמר רק כ-hash (md5 עם מלח יומי).
create or replace function public.report_product(p_product uuid, p_store text default null, p_note text default null)
returns text language plpgsql security definer set search_path = public as $$
declare
  hdr jsonb; ip text; h text; n text;
begin
  if p_product is null or not exists (select 1 from public.products where id = p_product) then return 'invalid'; end if;
  begin hdr := current_setting('request.headers', true)::jsonb; exception when others then hdr := '{}'::jsonb; end;
  ip := coalesce(nullif(split_part(coalesce(hdr->>'x-forwarded-for',''), ',', 1), ''), hdr->>'x-real-ip', 'unknown');
  h := md5(trim(ip) || ':' || current_date::text || ':opp');
  if (select count(*) from public.product_reports where ip_hash = h and created_at > now() - interval '1 hour') >= 5 then return 'rate_limited'; end if;
  if exists (select 1 from public.product_reports where ip_hash = h and product_id = p_product and created_at > now() - interval '1 day') then return 'duplicate'; end if;
  n := nullif(left(regexp_replace(coalesce(p_note,''), '[\u0000-\u001f]', ' ', 'g'), 300), '');
  insert into public.product_reports (product_id, store, note, ip_hash) values (p_product, left(nullif(p_store,''), 40), n, h);
  return 'ok';
end $$;
revoke all on function public.report_product(uuid, text, text) from public;
grant execute on function public.report_product(uuid, text, text) to anon, authenticated;
