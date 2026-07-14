begin;

-- Every persisted AI entity has enough terminal metadata to recover reliably after a refresh.
alter table public.project_interviews
  add column generation_request_id uuid,
  add column generation_started_at timestamptz,
  add column generation_completed_at timestamptz,
  add column failure_code text,
  add column attempt_count integer not null default 0,
  add column actual_model text;

alter table public.roadmaps
  add column generation_request_id uuid,
  add column generation_started_at timestamptz,
  add column generation_completed_at timestamptz,
  add column failure_code text,
  add column attempt_count integer not null default 0,
  add column actual_model text;

alter table public.lessons
  add column generation_started_at timestamptz,
  add column generation_completed_at timestamptz,
  add column failure_code text,
  add column attempt_count integer not null default 0;

alter table public.practice_tasks
  add column generation_started_at timestamptz,
  add column generation_completed_at timestamptz,
  add column failure_code text,
  add column attempt_count integer not null default 0;

alter table public.lessons drop constraint lessons_status_allowed;
alter table public.lessons add constraint lessons_status_allowed
  check (status in ('generating', 'ready', 'fallback_ready', 'failed', 'archived'));
alter table public.practice_tasks drop constraint practice_tasks_status;
alter table public.practice_tasks add constraint practice_tasks_status
  check (status in ('generating', 'ready', 'fallback_ready', 'failed', 'archived'));

drop index public.lessons_one_active_per_node_idx;
create unique index lessons_one_active_per_node_idx
  on public.lessons (node_id)
  where status in ('generating', 'ready', 'fallback_ready');
drop index public.practice_tasks_one_active_idx;
create unique index practice_tasks_one_active_idx
  on public.practice_tasks (lesson_id)
  where status in ('generating', 'ready', 'fallback_ready');

commit;
