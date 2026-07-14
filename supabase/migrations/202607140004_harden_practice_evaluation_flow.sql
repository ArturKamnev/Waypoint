begin;

alter table public.practice_tasks
  add column generation_metadata jsonb not null default '{"fallbackUsed":false}'::jsonb,
  drop constraint practice_tasks_score,
  add constraint practice_tasks_score check (passing_score between 50 and 100),
  add constraint practice_tasks_generation_metadata_object check (jsonb_typeof(generation_metadata) = 'object'),
  add constraint practice_tasks_ready_rubric check (
    status not in ('ready', 'fallback_ready')
    or (
      jsonb_typeof(rubric) = 'object'
      and jsonb_typeof(rubric->'criteria') = 'array'
      and jsonb_array_length(rubric->'criteria') between 2 and 6
      and jsonb_typeof(rubric->'passingScore') = 'number'
      and (rubric->>'passingScore')::integer between 50 and 100
      and (rubric->>'passingScore')::integer = passing_score
    )
  );

alter table public.evaluations
  drop constraint evaluations_status,
  add constraint evaluations_status check (final_status in ('passed','retry','needs_revision','secondary_review'));

create function public.claim_practice_submission_evaluation(target_submission_id uuid)
returns boolean language plpgsql security definer set search_path='' as $$
declare current_status text;
begin
  select status into current_status from public.practice_submissions
    where id = target_submission_id for update;
  if current_status is null then raise exception 'submission not found'; end if;
  if exists (select 1 from public.evaluations where submission_id = target_submission_id) then return false; end if;
  if current_status not in ('submitted', 'evaluation_failed') then return false; end if;
  update public.practice_submissions set status = 'evaluating' where id = target_submission_id;
  return true;
end;
$$;
grant execute on function public.claim_practice_submission_evaluation(uuid) to service_role;
revoke execute on function public.claim_practice_submission_evaluation(uuid) from public, anon, authenticated;

commit;
