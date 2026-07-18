begin;

-- A learner action may create at most one OpenRouter completion. Fallback is
-- handled by OpenRouter's `models` routing inside that request.
update public.ai_task_policies
set
  max_attempts = 1,
  repair_model_id = null,
  allow_response_healing = true,
  updated_at = now()
where enabled;

-- These separate AI operations are replaced by local validation and persisted
-- human-review states. Keep their history intact, but prohibit new calls.
update public.ai_task_policies
set enabled = false, updated_at = now()
where task_type in ('roadmap_review', 'evaluation_review');

-- Create a new immutable draft from the active published configuration. The
-- release workflow publishes it only after the matching application build is
-- deployed and verified.
insert into public.ai_config_versions (version, status, config, change_reason, created_by)
select
  (select coalesce(max(version), 0) + 1 from public.ai_config_versions),
  'draft',
  config
    || jsonb_build_object(
      'repairEnabled', false,
      'maxAttempts', 1,
      'secondaryReviewThreshold', 1,
      'evaluation', coalesce(config->'evaluation', '{}'::jsonb) || jsonb_build_object('maxReviewAttempts', 0)
    ),
  'One OpenRouter request per learner action; local validation and deterministic fallback',
  created_by
from public.ai_config_versions
where status = 'published';

commit;
