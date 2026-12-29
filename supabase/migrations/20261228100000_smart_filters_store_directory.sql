-- 1) תגיות סינון מובנות למוצרים (species = pet_types הקיים; colors/materials קיימים)
alter table public.products
  add column if not exists pet_size text check (pet_size in ('small','medium','large','all')),
  add column if not exists use_cases text[] not null default '{}',
  add column if not exists not_for text,
  add column if not exists tags_manual boolean not null default false; -- true = עריכה ידנית, ה-auto-tagger לא דורס

create index if not exists products_use_cases_gin on public.products using gin (use_cases);

-- 2) מאמרים: שדות מערכת הכתיבה
alter table public.articles
  add column if not exists slug text,
  add column if not exists meta_description text,
  add column if not exists tags text[] not null default '{}',
  add column if not exists related_product_ids uuid[] not null default '{}';
update public.articles set slug = legacy_id where slug is null and legacy_id ~ '^[a-z0-9][a-z0-9-]*$';
create unique index if not exists articles_slug_unique on public.articles (slug) where slug is not null;

-- 3) ספריית תוכניות שותפים: מרחיבים את affiliate_sources (מקושרת ב-FK מ-product_offers), לא טבלה כפולה
alter table public.affiliate_sources
  add column if not exists category text not null default 'custom' check (category in ('global_marketplace','pet_specialty','israel','network','custom')),
  add column if not exists integration_type text not null default 'manual_link' check (integration_type in ('api_sync','csv_feed','manual_link')),
  add column if not exists status text not null default 'not_registered' check (status in ('not_registered','pending','active','paused')),
  add column if not exists signup_url text,
  add column if not exists sort_order int not null default 100;

-- 4) כללי ציות לכל חנות (קריאה ציבורית, כתיבה למנהל). ההערות הפרטיות בטבלה נפרדת למנהל בלבד
create table if not exists public.store_compliance_rules (
  slug text primary key references public.affiliate_sources(slug) on update cascade on delete cascade,
  allow_static_price boolean not null default true,
  image_policy text not null default 'hotlink_only' check (image_policy in ('mirror_allowed','hotlink_only','api_only')),
  link_rel text not null default 'sponsored nofollow noopener',
  updated_at timestamptz not null default now()
);
create table if not exists public.store_private_notes (
  slug text primary key references public.affiliate_sources(slug) on update cascade on delete cascade,
  notes text,
  compliance_notes text,
  updated_at timestamptz not null default now()
);
alter table public.store_compliance_rules enable row level security;
alter table public.store_private_notes enable row level security;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='store_compliance_rules' and policyname='rules public read') then
    create policy "rules public read" on public.store_compliance_rules for select using (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='store_compliance_rules' and policyname='rules admin write') then
    create policy "rules admin write" on public.store_compliance_rules for all to authenticated using (public.is_admin()) with check (public.is_admin());
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='store_private_notes' and policyname='private notes admin') then
    create policy "private notes admin" on public.store_private_notes for all to authenticated using (public.is_admin()) with check (public.is_admin());
  end if;
end $$;

-- 5) Seed בטוח: לא דורס שורות קיימות (on conflict do nothing). חנויות חדשות מתחילות לא פעילות ולא רשומות.
insert into public.affiliate_sources (slug, display_name, base_domains, is_active, category, integration_type, status, signup_url, dashboard_url, sort_order) values
  ('aliexpress','AliExpress','{aliexpress.com}',true,'global_marketplace','api_sync','not_registered','https://portals.aliexpress.com/','https://portals.aliexpress.com/',10),
  ('amazon','Amazon Associates','{amazon.com}',true,'global_marketplace','api_sync','not_registered','https://affiliate-program.amazon.com/','https://affiliate-program.amazon.com/',20),
  ('ebay','eBay Partner Network (EPN)','{ebay.com}',true,'global_marketplace','api_sync','not_registered','https://partnernetwork.ebay.com/','https://partnernetwork.ebay.com/',30),
  ('temu','Temu','{temu.com}',true,'global_marketplace','csv_feed','not_registered','https://www.temu.com/affiliate_recruit.html',null,40),
  ('iherb','iHerb','{iherb.com}',false,'global_marketplace','csv_feed','not_registered','https://www.iherb.com/info/affiliates',null,50),
  ('chewy','Chewy','{chewy.com}',false,'pet_specialty','csv_feed','not_registered','https://www.chewy.com/app/content/affiliate',null,60),
  ('petco','Petco','{petco.com}',false,'pet_specialty','csv_feed','not_registered','https://www.petco.com/affiliate',null,70),
  ('petsmart','PetSmart','{petsmart.com}',false,'pet_specialty','csv_feed','not_registered',null,null,80),
  ('barkbox','BarkBox','{barkbox.com,bark.co}',false,'pet_specialty','manual_link','not_registered','https://shop.barkbox.com/affiliate',null,90),
  ('nomnom','Nom Nom','{trynom.com}',false,'pet_specialty','manual_link','not_registered',null,null,100),
  ('ollie','Ollie','{ollie.com,myollie.com}',false,'pet_specialty','manual_link','not_registered','https://www.ollie.com/affiliate/',null,110),
  ('litter-robot','Litter-Robot (Whisker)','{litter-robot.com,whisker.com}',false,'pet_specialty','manual_link','not_registered','https://www.whisker.com/partnerships',null,120),
  ('fi','Fi Smart Dog Collar','{tryfi.com}',false,'pet_specialty','manual_link','not_registered',null,null,130),
  ('furbo','Furbo','{furbo.com}',false,'pet_specialty','manual_link','not_registered','https://ui.awin.com/merchant-profile/59049',null,140),
  ('zooplus','Zooplus (EU)','{zooplus.com,zooplus.de}',false,'pet_specialty','csv_feed','not_registered','https://www.zooplus.com/content/affiliate_programme',null,150),
  ('petsafe','PetSafe','{petsafe.com}',false,'pet_specialty','manual_link','not_registered','https://petsafe.com/about-us/petsafe-affiliate-program',null,160),
  ('ksp','KSP','{ksp.co.il}',true,'israel','manual_link','not_registered',null,null,170),
  ('malach-hachayot','מלך החיות','{}',false,'israel','manual_link','not_registered',null,null,180),
  ('custom-1','חנות מותאמת 1','{}',false,'custom','manual_link','not_registered',null,null,190),
  ('custom-2','חנות מותאמת 2','{}',false,'custom','manual_link','not_registered',null,null,200)
on conflict (slug) do nothing;

-- שורות קיימות: משלימים רק שדות ספרייה שעדיין בברירת מחדל (ללא דריסת עריכה קיימת)
update public.affiliate_sources set category='global_marketplace' where slug in ('banggood','dhgate','shein') and category='custom';
update public.affiliate_sources set category='network', integration_type='api_sync' where slug='impact' and category='custom';
update public.affiliate_sources set category='pet_specialty' where slug='chewy' and category='custom';
update public.affiliate_sources set category='israel' where slug='ksp' and category='custom';
update public.affiliate_sources set category='global_marketplace', integration_type='api_sync' where slug in ('aliexpress','amazon','ebay') and category='custom';
update public.affiliate_sources set category='global_marketplace', integration_type='csv_feed' where slug='temu' and category='custom';

-- ברירות מחדל שמרניות לכללי ציות. לבדוק מול תנאי כל תוכנית.
insert into public.store_compliance_rules (slug, allow_static_price, image_policy)
select slug, true, 'hotlink_only' from public.affiliate_sources
on conflict (slug) do nothing;
update public.store_compliance_rules set allow_static_price=false, image_policy='api_only' where slug='amazon';
update public.store_compliance_rules set allow_static_price=false where slug in ('ebay','temu');

-- שורות הערות פרטיות ריקות לעריכה
insert into public.store_private_notes (slug) select slug from public.affiliate_sources on conflict (slug) do nothing;
