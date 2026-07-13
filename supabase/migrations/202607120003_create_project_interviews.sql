begin;

create table public.project_interviews (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.learning_projects (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  status text not null default 'pending',
  validator_result jsonb not null default '{}'::jsonb,
  questions jsonb not null default '[]'::jsonb,
  answers jsonb not null default '{}'::jsonb,
  learning_profile jsonb not null default '{}'::jsonb,
  prompt_version text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz,
  constraint project_interviews_status_allowed check (
    status in ('pending', 'questions_ready', 'completed', 'failed')
  ),
  constraint project_interviews_completed_at_state check (
    (status = 'completed' and completed_at is not null) or (status <> 'completed' and completed_at is null)
  )
);

comment on table public.project_interviews is 'Validated AI setup interview for a learning project. Prompts are not stored.';

create unique index project_interviews_one_active_per_project_idx
on public.project_interviews (project_id)
where status in ('pending', 'questions_ready');

create index project_interviews_user_updated_at_idx
on public.project_interviews (user_id, updated_at desc);

alter table public.project_interviews enable row level security;
alter table public.project_interviews force row level security;

revoke all on table public.project_interviews from anon, authenticated;
grant select on table public.project_interviews to authenticated;
grant update (answers) on table public.project_interviews to authenticated;
grant select, insert, update, delete on table public.project_interviews to service_role;

create policy project_interviews_select_own
on public.project_interviews
for select
to authenticated
using (
  user_id = (select auth.uid())
  and exists (
    select 1
    from public.learning_projects
    where learning_projects.id = project_interviews.project_id
      and learning_projects.user_id = (select auth.uid())
  )
);

create policy project_interviews_update_answers_own
on public.project_interviews
for update
to authenticated
using (
  status = 'questions_ready'
  and user_id = (select auth.uid())
  and exists (
    select 1
    from public.learning_projects
    where learning_projects.id = project_interviews.project_id
      and learning_projects.user_id = (select auth.uid())
  )
)
with check (
  status = 'questions_ready'
  and user_id = (select auth.uid())
  and exists (
    select 1
    from public.learning_projects
    where learning_projects.id = project_interviews.project_id
      and learning_projects.user_id = (select auth.uid())
  )
);

create function public.set_project_interview_updated_at()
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

create trigger project_interviews_set_updated_at
before update on public.project_interviews
for each row execute function public.set_project_interview_updated_at();

revoke execute on function public.set_project_interview_updated_at() from public, anon, authenticated;

commit;
