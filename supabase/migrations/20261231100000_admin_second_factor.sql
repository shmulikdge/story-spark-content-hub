-- אימות דו-שלבי למנהל: סיסמה (בשרת) + קוד חד-פעמי במייל. ה-RLS נשען על is_admin(), ולכן האכיפה כאן חלה על כל הטבלאות והפונקציות.
-- שים לב: האכיפה כבויה כברירת מחדל (enforce_second_factor=false) עד שהכניסה החדשה נבדקה. מדליקים אותה בנפרד.

create table if not exists public.admin_challenges (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  attempts int not null default 0,
  consumed boolean not null default false,
  resend_count int not null default 0,
  ip text
);
create table if not exists public.admin_sessions (
  session_id uuid primary key,
  user_id uuid not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create index if not exists admin_sessions_user_idx on public.admin_sessions (user_id, expires_at);
create table if not exists public.admin_auth_failures (
  id bigserial primary key,
  ip text not null,
  at timestamptz not null default now()
);
create index if not exists admin_auth_failures_ip_at_idx on public.admin_auth_failures (ip, at);
create table if not exists public.admin_security_settings (
  id boolean primary key default true check (id),
  enforce_second_factor boolean not null default false
);
insert into public.admin_security_settings (id) values (true) on conflict (id) do nothing;

-- הטבלאות נגישות רק ל-service role (פונקציית admin-login). RLS פעיל וללא מדיניות.
alter table public.admin_challenges enable row level security;
alter table public.admin_sessions enable row level security;
alter table public.admin_auth_failures enable row level security;
alter table public.admin_security_settings enable row level security;
revoke all on public.admin_challenges, public.admin_sessions, public.admin_auth_failures, public.admin_security_settings from anon, authenticated;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path to 'public'
as $$
  select public.has_role(auth.uid(), 'admin')
    and (
      not coalesce((select s.enforce_second_factor from public.admin_security_settings s where s.id), false)
      or exists (
        select 1 from public.admin_sessions a
        where a.user_id = auth.uid()
          and a.session_id = nullif(auth.jwt() ->> 'session_id', '')::uuid
          and a.expires_at > now()
      )
    );
$$;

create or replace function public.admin_bump_attempts(_id uuid)
returns int
language sql
security definer
set search_path to 'public'
as $$
  update public.admin_challenges set attempts = attempts + 1 where id = _id returning attempts;
$$;
revoke all on function public.admin_bump_attempts(uuid) from public, anon, authenticated;
grant execute on function public.admin_bump_attempts(uuid) to service_role;
