-- בריאות קישורים וסנכרון: סטטוס לכל הצעה, ומדיניות קריאה לאנליטיקה למנהלים.
alter table public.product_offers
  add column if not exists link_status text not null default 'unknown' check (link_status in ('unknown','ok','broken')),
  add column if not exists link_checked_at timestamptz,
  add column if not exists sync_error text;

create index if not exists product_offers_link_status_idx on public.product_offers (link_status) where link_status <> 'ok';
