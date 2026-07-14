begin;

update public.practice_tasks
  set generation_metadata = jsonb_set(
    coalesce(generation_metadata, '{}'::jsonb),
    '{fallbackUsed}',
    'true'::jsonb,
    true
  )
  where status = 'fallback_ready';

commit;
