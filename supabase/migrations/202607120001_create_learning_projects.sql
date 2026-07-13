begin;

create table public.learning_projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  raw_goal text not null,
  direction text,
  current_level text,
  weekly_hours integer,
  status text not null default 'draft',
  progress_percent integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz,
  deleted_at timestamptz,
  constraint learning_projects_title_length check (char_length(trim(title)) between 2 and 120),
  constraint learning_projects_goal_length check (char_length(trim(raw_goal)) between 10 and 1000),
  constraint learning_projects_direction_allowed check (
    direction is null or direction in ('undecided', 'python', 'python_backend', 'web_development')
  ),
  constraint learning_projects_level_allowed check (
    current_level is null or current_level in ('beginner', 'foundations', 'small_projects')
  ),
  constraint learning_projects_weekly_hours_range check (weekly_hours is null or weekly_hours between 1 and 80),
  constraint learning_projects_status_allowed check (
    status in ('draft', 'interview', 'roadmap_review', 'active', 'paused', 'completed', 'archived')
  ),
  constraint learning_projects_progress_range check (progress_percent between 0 and 100),
  constraint learning_projects_archived_status check (
    (status = 'archived' and archived_at is not null) or (status <> 'archived' and archived_at is null)
  )
);

create index learning_projects_user_id_idx on public.learning_projects (user_id);
create index learning_projects_status_idx on public.learning_projects (status);
create index learning_projects_updated_at_idx on public.learning_projects (updated_at desc);

alter table public.learning_projects enable row level security;
alter table public.learning_projects force row level security;

revoke all on table public.learning_projects from anon, authenticated;
grant select on table public.learning_projects to authenticated;
grant insert (user_id, title, raw_goal, direction, current_level, weekly_hours) on table public.learning_projects to authenticated;
grant update (
  title,
  raw_goal,
  direction,
  current_level,
  weekly_hours,
  status,
  progress_percent,
  archived_at,
  deleted_at
) on table public.learning_projects to authenticated;

create policy learning_projects_select_own
on public.learning_projects
for select
to authenticated
using ((select auth.uid()) = user_id);

create policy learning_projects_insert_own
on public.learning_projects
for insert
to authenticated
with check ((select auth.uid()) = user_id);

create policy learning_projects_update_own
on public.learning_projects
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create function public.set_learning_project_updated_at()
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

create trigger learning_projects_set_updated_at
before update on public.learning_projects
for each row execute function public.set_learning_project_updated_at();

revoke execute on function public.set_learning_project_updated_at() from public, anon, authenticated;

commit;
