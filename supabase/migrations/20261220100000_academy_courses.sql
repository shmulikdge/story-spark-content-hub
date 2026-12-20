-- אקדמיה: קורסים עם שיעורים לעומת סרטונים בודדים, קרדיט ליוצר וקישור מקור.
alter table public.videos
  add column if not exists slug text,
  add column if not exists kind text not null default 'video',
  add column if not exists creator_name text,
  add column if not exists source_url text,
  add column if not exists lessons_data jsonb not null default '[]'::jsonb;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'videos_kind_check') then
    alter table public.videos add constraint videos_kind_check check (kind in ('course','video'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'videos_slug_format_check') then
    alter table public.videos add constraint videos_slug_format_check check (slug is null or slug ~ '^[a-z0-9\u0590-\u05ff][a-z0-9\u0590-\u05ff-]{0,59}$');
  end if;
end $$;
create unique index if not exists videos_slug_unique on public.videos (slug) where slug is not null;

-- הקורסים שנזרעו מהקוד (v1..v6) הם קורסים.
update public.videos set kind = 'course', slug = coalesce(slug, legacy_id) where legacy_id ~ '^v[0-9]+$';
