begin;

alter table public.practice_submissions
  drop constraint practice_submissions_status,
  add constraint practice_submissions_status check(status in ('draft','submitted','evaluating','evaluated','evaluation_failed'));

create table public.evaluation_runs (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.practice_submissions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  evaluator_type text not null,
  provider text not null default 'system',
  model text not null default 'objective',
  status text not null,
  criteria_results jsonb not null default '[]'::jsonb,
  tool_results jsonb,
  score integer not null,
  confidence numeric(4,3) not null,
  feedback jsonb not null default '{}'::jsonb,
  requires_secondary_review boolean not null default false,
  ai_request_id uuid,
  created_at timestamptz not null default now(),
  constraint evaluation_runs_evaluator_type check(evaluator_type in ('primary','secondary','objective_tool')),
  constraint evaluation_runs_status check(status in ('passed','retry','needs_revision','secondary_review','evaluation_failed')),
  constraint evaluation_runs_score check(score between 0 and 100),
  constraint evaluation_runs_confidence check(confidence between 0 and 1),
  constraint evaluation_runs_criteria_array check(jsonb_typeof(criteria_results) = 'array'),
  constraint evaluation_runs_feedback_object check(jsonb_typeof(feedback) = 'object')
);

create table public.practice_task_evaluation_configs (
  practice_task_id uuid primary key references public.practice_tasks(id) on delete cascade,
  objective_config jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint practice_task_evaluation_config_object check(jsonb_typeof(objective_config) = 'object')
);

create table public.evaluations (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null unique references public.practice_submissions(id) on delete cascade,
  primary_run_id uuid not null references public.evaluation_runs(id),
  secondary_run_id uuid references public.evaluation_runs(id),
  final_status text not null,
  final_score integer not null,
  final_feedback jsonb not null default '{}'::jsonb,
  unlock_applied boolean not null default false,
  review_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint evaluations_status check(final_status in ('passed','retry','needs_revision','evaluation_failed')),
  constraint evaluations_score check(final_score between 0 and 100),
  constraint evaluations_feedback_object check(jsonb_typeof(final_feedback) = 'object')
);

create index evaluation_runs_submission_created_idx on public.evaluation_runs(submission_id, created_at desc);
create index evaluations_submission_idx on public.evaluations(submission_id);

create trigger evaluations_updated before update on public.evaluations for each row execute function public.set_roadmap_updated_at();

create function public.apply_evaluation_unlock(target_evaluation_id uuid)
returns boolean language plpgsql security definer set search_path='' as $$
declare target_submission uuid; target_status text; target_unlocked boolean; target_node uuid; target_roadmap uuid;
begin
  select e.submission_id, e.final_status, e.unlock_applied, s.node_id, t.roadmap_id
  into target_submission, target_status, target_unlocked, target_node, target_roadmap
  from public.evaluations e
  join public.practice_submissions s on s.id=e.submission_id
  join public.practice_tasks t on t.id=s.practice_task_id
  where e.id=target_evaluation_id for update;
  if target_submission is null then raise exception 'evaluation not found'; end if;
  if target_unlocked then return false; end if;
  if target_status <> 'passed' then return false; end if;
  update public.roadmap_nodes set status='passed' where id=target_node and roadmap_id=target_roadmap and status <> 'passed';
  update public.roadmap_nodes candidate set status='available'
    where candidate.roadmap_id=target_roadmap and candidate.status='locked'
      and not exists (
        select 1 from public.roadmap_edges edge join public.roadmap_nodes prerequisite on prerequisite.id=edge.source_node_id
        where edge.roadmap_id=target_roadmap and edge.target_node_id=candidate.id and edge.type='required' and prerequisite.status <> 'passed'
      );
  update public.evaluations set unlock_applied=true where id=target_evaluation_id and unlock_applied=false;
  return true;
end;
$$;

alter table public.evaluation_runs enable row level security; alter table public.evaluation_runs force row level security;
alter table public.evaluations enable row level security; alter table public.evaluations force row level security;
alter table public.practice_task_evaluation_configs enable row level security; alter table public.practice_task_evaluation_configs force row level security;
revoke all on public.evaluation_runs, public.evaluations, public.practice_task_evaluation_configs from anon, authenticated;
grant select on public.evaluations to authenticated;
grant select,insert,update,delete on public.evaluation_runs, public.evaluations, public.practice_task_evaluation_configs to service_role;
create policy evaluations_select_own on public.evaluations for select to authenticated using (
  exists (select 1 from public.practice_submissions submission where submission.id=evaluations.submission_id and submission.user_id=(select auth.uid()))
);
grant execute on function public.apply_evaluation_unlock(uuid) to service_role;
revoke execute on function public.apply_evaluation_unlock(uuid) from public, anon, authenticated;
commit;
