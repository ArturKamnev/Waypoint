-- Locale is recorded only for newly written AI material. Existing records intentionally remain null.
alter table public.project_interviews
  add column if not exists content_locale text null
  check (content_locale is null or content_locale in ('ru', 'en'));

alter table public.lessons
  add column if not exists content_locale text null
  check (content_locale is null or content_locale in ('ru', 'en'));

alter table public.evaluation_runs
  add column if not exists content_locale text null
  check (content_locale is null or content_locale in ('ru', 'en'));
