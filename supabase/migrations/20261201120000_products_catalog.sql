-- קטלוג מוצרים חדש. מניח שה-migration הראשון כבר רץ (is_admin, set_updated_at).
-- הטבלה הישנה לא נמחקת: היא עוברת לשם products_legacy וזמינה למנהל בלבד.
begin;

do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'products' and column_name = 'name_he'
  ) then
    alter table public.products rename to products_legacy;
    alter index if exists public.products_pkey rename to products_legacy_pkey;
    alter index if exists public.idx_products_category rename to idx_products_legacy_category;
    drop policy if exists "products public read" on public.products_legacy;
    revoke all on public.products_legacy from anon;
  end if;
end $$;

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  aliexpress_product_id text unique,
  title text not null check (length(trim(title)) > 0),
  description text,
  price numeric check (price >= 0),
  original_price numeric check (original_price >= 0),
  image_url text,
  affiliate_link text not null check (affiliate_link ~* '^https://'),
  rating numeric check (rating between 0 and 5),
  category text not null,
  subcategory text not null,
  pet_types text[] not null default '{}'
    check (pet_types <@ array['dogs','cats','rodents','fish','birds']::text[]),
  colors text[] not null default '{}',
  original_title text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_products_category_sub on public.products (category, subcategory);

alter table public.products enable row level security;

grant select on public.products to anon, authenticated;
grant insert, update, delete on public.products to authenticated;
grant all on public.products to service_role;

drop policy if exists "products public read" on public.products;
create policy "products public read" on public.products
  for select to anon, authenticated using (true);

-- כתיבה למנהל בלבד (ולא לכל משתמש מחובר).
drop policy if exists "products admin insert" on public.products;
create policy "products admin insert" on public.products
  for insert to authenticated with check (public.is_admin());

drop policy if exists "products admin update" on public.products;
create policy "products admin update" on public.products
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "products admin delete" on public.products;
create policy "products admin delete" on public.products
  for delete to authenticated using (public.is_admin());

drop trigger if exists products_updated_at on public.products;
create trigger products_updated_at before update on public.products
  for each row execute function public.set_updated_at();

-- אם כבר קיים מנהל, מבטלים את המנגנון שהופך את הנרשם הראשון למנהל.
do $$
begin
  if exists (select 1 from public.user_roles where role = 'admin') then
    drop trigger if exists on_auth_user_created_bootstrap_admin on auth.users;
  end if;
end $$;

commit;
