begin;

create table public.practice_tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.learning_projects(id) on delete cascade,
  roadmap_id uuid not null references public.roadmaps(id) on delete cascade,
  node_id uuid not null references public.roadmap_nodes(id) on delete cascade,
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'generating',
  task_type text not null default 'short_answer',
  submission_types jsonb not null default '["text"]'::jsonb,
  evaluation_strategy text not null default 'ai_only',
  title text not null,
  instructions text not null default 'Задание готовится.',
  content jsonb not null default '{}'::jsonb,
  rubric jsonb not null default '{}'::jsonb,
  tool_requirements jsonb not null default '[]'::jsonb,
  passing_score integer not null default 60,
  prompt_version text not null,
  ai_request_id uuid not null unique,
  generation_version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz,
  constraint practice_tasks_status check(status in ('generating','ready','failed','archived')),
  constraint practice_tasks_type check(task_type in ('short_answer','long_answer','multiple_choice','classification','case_analysis','code_solution','code_review','debugging','step_by_step_solution','project_submission','reflection')),
  constraint practice_tasks_strategy check(evaluation_strategy in ('ai_only','objective_check','ai_with_objective_check','ai_with_code_execution','ai_with_file_analysis','ai_with_secondary_review')),
  constraint practice_tasks_title check(char_length(trim(title)) between 2 and 180),
  constraint practice_tasks_instruction check(char_length(trim(instructions)) between 10 and 6000),
  constraint practice_tasks_score check(passing_score between 40 and 100),
  constraint practice_tasks_version check(generation_version > 0),
  constraint practice_tasks_lesson_version unique(lesson_id,generation_version),
  constraint practice_tasks_ready_content check(status <> 'ready' or jsonb_typeof(content) = 'object')
);

create table public.practice_submissions (
  id uuid primary key default gen_random_uuid(),
  practice_task_id uuid not null references public.practice_tasks(id) on delete cascade,
  project_id uuid not null references public.learning_projects(id) on delete cascade,
  node_id uuid not null references public.roadmap_nodes(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  attempt_number integer not null,
  submission_type text not null,
  text_content text,
  code_content text,
  structured_answers jsonb,
  attachments jsonb,
  external_link text,
  self_explanation text,
  status text not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint practice_submissions_status check(status in ('draft','submitted','evaluating','evaluated','failed')),
  constraint practice_submissions_type check(submission_type in ('text','code','structured_answers','multiple_choice','file','link','text_with_code')),
  constraint practice_submissions_attempt check(attempt_number > 0),
  constraint practice_submissions_text_size check(text_content is null or char_length(text_content) <= 12000),
  constraint practice_submissions_code_size check(code_content is null or char_length(code_content) <= 24000),
  constraint practice_submissions_explanation_size check(self_explanation is null or char_length(self_explanation) <= 3000),
  constraint practice_submissions_link_size check(external_link is null or char_length(external_link) <= 2000),
  constraint practice_submissions_attempt_unique unique(practice_task_id,attempt_number)
);

create unique index practice_tasks_one_active_idx on public.practice_tasks(lesson_id) where status in ('generating','ready');
create index practice_tasks_owner_node_idx on public.practice_tasks(user_id,node_id,updated_at desc);
create index practice_submissions_owner_task_idx on public.practice_submissions(user_id,practice_task_id,updated_at desc);

create function public.assert_practice_task_scope() returns trigger language plpgsql security definer set search_path='' as $$
declare lesson_project uuid; lesson_roadmap uuid; lesson_node uuid; lesson_owner uuid;
begin
  if tg_op = 'UPDATE' and (new.project_id <> old.project_id or new.roadmap_id <> old.roadmap_id or new.node_id <> old.node_id or new.lesson_id <> old.lesson_id or new.user_id <> old.user_id) then raise exception 'practice task scope is immutable'; end if;
  select project_id,roadmap_id,node_id,user_id into lesson_project,lesson_roadmap,lesson_node,lesson_owner from public.lessons where id=new.lesson_id;
  if lesson_project is null or lesson_project<>new.project_id or lesson_roadmap<>new.roadmap_id or lesson_node<>new.node_id or lesson_owner<>new.user_id then raise exception 'practice task scope must match lesson scope'; end if;
  return new;
end; $$;
create function public.assert_practice_submission_scope() returns trigger language plpgsql security definer set search_path='' as $$
declare task_project uuid; task_node uuid; task_owner uuid;
begin
  if tg_op = 'UPDATE' and (new.practice_task_id <> old.practice_task_id or new.project_id <> old.project_id or new.node_id <> old.node_id or new.user_id <> old.user_id or new.attempt_number <> old.attempt_number) then raise exception 'submission scope is immutable'; end if;
  select project_id,node_id,user_id into task_project,task_node,task_owner from public.practice_tasks where id=new.practice_task_id;
  if task_project is null or task_project<>new.project_id or task_node<>new.node_id or task_owner<>new.user_id then raise exception 'submission scope must match practice task'; end if;
  return new;
end; $$;
create trigger practice_tasks_scope before insert or update on public.practice_tasks for each row execute function public.assert_practice_task_scope();
create trigger practice_tasks_updated before update on public.practice_tasks for each row execute function public.set_roadmap_updated_at();
create trigger practice_submissions_scope before insert or update on public.practice_submissions for each row execute function public.assert_practice_submission_scope();
create trigger practice_submissions_updated before update on public.practice_submissions for each row execute function public.set_roadmap_updated_at();

alter table public.practice_tasks enable row level security; alter table public.practice_tasks force row level security;
alter table public.practice_submissions enable row level security; alter table public.practice_submissions force row level security;
revoke all on public.practice_tasks,public.practice_submissions from anon,authenticated;
grant select on public.practice_tasks,public.practice_submissions to authenticated;
grant select,insert,update,delete on public.practice_tasks,public.practice_submissions to service_role;
create policy practice_tasks_select_own on public.practice_tasks for select to authenticated using(user_id=(select auth.uid()));
create policy practice_submissions_select_own on public.practice_submissions for select to authenticated using(user_id=(select auth.uid()));
revoke execute on function public.assert_practice_task_scope(),public.assert_practice_submission_scope() from public,anon,authenticated;
commit;
