begin;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  language text not null default 'ru',
  timezone text,
  onboarding_status text not null default 'not_started',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_display_name_length check (
    display_name is null or char_length(display_name) between 1 and 80
  ),
  constraint profiles_language_allowed check (language in ('ru', 'en')),
  constraint profiles_timezone_length check (
    timezone is null or char_length(timezone) between 1 and 100
  ),
  constraint profiles_onboarding_status_allowed check (
    onboarding_status in ('not_started', 'in_progress', 'completed')
  )
);

comment on table public.profiles is 'Private learner profile owned by the matching auth.users row.';
comment on column public.profiles.onboarding_status is 'Server-controlled onboarding progression state.';

alter table public.profiles enable row level security;
alter table public.profiles force row level security;

revoke all on table public.profiles from anon, authenticated;
grant select on table public.profiles to authenticated;
grant update (display_name, language, timezone) on table public.profiles to authenticated;

create policy profiles_select_own
on public.profiles
for select
to authenticated
using ((select auth.uid()) = id);

create policy profiles_update_own
on public.profiles
for update
to authenticated
using ((select auth.uid()) = id)
with check ((select auth.uid()) = id);

create function public.handle_new_user_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    nullif(trim(new.raw_user_meta_data ->> 'display_name'), '')
  );

  return new;
end;
$$;

create trigger on_auth_user_created_create_profile
after insert on auth.users
for each row execute function public.handle_new_user_profile();

create function public.set_profile_updated_at()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_profile_updated_at();

insert into public.profiles (id, display_name)
select
  users.id,
  nullif(trim(users.raw_user_meta_data ->> 'display_name'), '')
from auth.users as users
on conflict (id) do nothing;

revoke execute on function public.handle_new_user_profile() from public, anon, authenticated;
revoke execute on function public.set_profile_updated_at() from public, anon, authenticated;

commit;
