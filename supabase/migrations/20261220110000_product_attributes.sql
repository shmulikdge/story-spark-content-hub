-- עמודות מאפיינים שכבר קיימות בפרויקט Lovable אך לא נשמרו בקוד. בטוח להרצה חוזרת.
alter table public.products
  add column if not exists shapes text[] not null default '{}',
  add column if not exists materials text[] not null default '{}',
  add column if not exists attributes_analyzed_at timestamptz;
