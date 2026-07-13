begin;

alter table public.ai_requests
  drop constraint ai_requests_task_type_allowed;

alter table public.ai_requests
  add constraint ai_requests_task_type_allowed check (
    task_type in (
      'goal_validation',
      'interview_generation',
      'interview_summary',
      'roadmap_generation',
      'roadmap_review',
      'lesson_generation',
      'practice_generation',
      'answer_evaluation',
      'evaluation_review',
      'hint_generation'
    )
  );

commit;
