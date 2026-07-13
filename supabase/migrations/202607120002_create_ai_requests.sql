begin;

create table public.ai_requests (
  id uuid primary key default gen_random_uuid(),
  request_id text not null unique,
  user_id uuid not null references auth.users (id) on delete cascade,
  project_id uuid references public.learning_projects (id) on delete set null,
  task_type text not null,
  provider text not null,
  model text not null,
  status text not null,
  input_tokens integer not null default 0,
  output_tokens integer not null default 0,
  estimated_cost_usd numeric(12, 6) not null default 0,
  latency_ms integer not null default 0,
  error_code text,
  pricing_version text not null,
  created_at timestamptz not null default now(),
  constraint ai_requests_task_type_allowed check (
    task_type in (
      'goal_validation',
      'interview_generation',
      'interview_summary',
      'roadmap_generation',
      'roadmap_review',
      'lesson_generation',
      'practice_generation',
      'answer_evaluation',
      'hint_generation'
    )
  ),
  constraint ai_requests_status_allowed check (status in ('success', 'error')),
  constraint ai_requests_input_tokens_nonnegative check (input_tokens >= 0),
  constraint ai_requests_output_tokens_nonnegative check (output_tokens >= 0),
  constraint ai_requests_cost_nonnegative check (estimated_cost_usd >= 0),
  constraint ai_requests_latency_nonnegative check (latency_ms >= 0)
);

comment on table public.ai_requests is 'Trusted server-side AI request usage ledger. Prompts and model outputs are intentionally not stored.';

create index ai_requests_user_created_at_idx on public.ai_requests (user_id, created_at desc);
create index ai_requests_created_at_idx on public.ai_requests (created_at desc);

alter table public.ai_requests enable row level security;
alter table public.ai_requests force row level security;

revoke all on table public.ai_requests from anon, authenticated;
grant select, insert, update, delete on table public.ai_requests to service_role;

commit;
