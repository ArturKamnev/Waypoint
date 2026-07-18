begin;

-- Control Plane V2 is deliberately additive.  The legacy runtime remains the
-- source of truth until AI_CONTROL_PLANE_V2 is explicitly enabled.
create table public.ai_provider_connections (
  id uuid primary key default gen_random_uuid(),
  provider_type text not null check (provider_type in ('openrouter', 'openai')),
  display_name text not null check (char_length(trim(display_name)) between 1 and 120),
  enabled boolean not null default false,
  secret_ref text not null check (secret_ref ~ '^[A-Z][A-Z0-9_]{2,127}$'),
  base_url text,
  environment_scope text not null default 'production' check (environment_scope in ('development', 'preview', 'production')),
  data_policy text not null default 'standard' check (data_policy in ('standard', 'privacy_safe', 'no_training')),
  status text not null default 'unknown' check (status in ('unknown', 'healthy', 'degraded', 'unhealthy')),
  last_health_check_at timestamptz,
  last_health_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (provider_type, environment_scope)
);

create table public.ai_models (
  id uuid primary key default gen_random_uuid(),
  provider_connection_id uuid not null references public.ai_provider_connections(id) on delete restrict,
  model_id text not null check (char_length(trim(model_id)) between 1 and 240),
  display_name text not null check (char_length(trim(display_name)) between 1 and 160),
  enabled boolean not null default false,
  usage_scope text not null default 'production' check (usage_scope in ('development', 'preview', 'production')),
  capabilities jsonb not null default '[]'::jsonb check (jsonb_typeof(capabilities) = 'array'),
  context_length integer check (context_length is null or context_length > 0),
  max_output_tokens integer check (max_output_tokens is null or max_output_tokens > 0),
  supports_structured_output boolean not null default false,
  supports_tools boolean not null default false,
  supports_reasoning boolean not null default false,
  supports_seed boolean not null default false,
  data_policy text not null default 'standard' check (data_policy in ('standard', 'privacy_safe', 'no_training')),
  cost_input_per_million numeric(14, 8) check (cost_input_per_million is null or cost_input_per_million >= 0),
  cost_output_per_million numeric(14, 8) check (cost_output_per_million is null or cost_output_per_million >= 0),
  health_status text not null default 'unknown' check (health_status in ('unknown', 'healthy', 'degraded', 'unhealthy')),
  last_probe_at timestamptz,
  last_probe_error text,
  metadata jsonb not null default '{}'::jsonb check (jsonb_typeof(metadata) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (provider_connection_id, model_id)
);

create table public.ai_task_policies (
  task_type text primary key check (task_type in (
    'goal_validation', 'interview_generation', 'interview_summary', 'roadmap_generation', 'roadmap_review',
    'lesson_generation', 'practice_generation', 'answer_evaluation', 'evaluation_review', 'hint_generation'
  )),
  primary_model_id uuid references public.ai_models(id) on delete restrict,
  fallback_model_ids uuid[] not null default '{}',
  repair_model_id uuid references public.ai_models(id) on delete restrict,
  timeout_ms integer not null check (timeout_ms between 1000 and 120000),
  max_attempts integer not null check (max_attempts between 1 and 3),
  max_output_tokens integer not null check (max_output_tokens between 64 and 16000),
  temperature numeric(3,2) not null default 0 check (temperature between 0 and 2),
  reasoning_config jsonb not null default '{}'::jsonb check (jsonb_typeof(reasoning_config) = 'object'),
  require_structured_output boolean not null default true,
  allow_response_healing boolean not null default true,
  allow_deterministic_fallback boolean not null default true,
  daily_request_limit integer check (daily_request_limit is null or daily_request_limit > 0),
  daily_cost_limit numeric(14, 8) check (daily_cost_limit is null or daily_cost_limit >= 0),
  prompt_version text not null,
  schema_version text not null,
  enabled boolean not null default true,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null
);

create table public.ai_config_versions (
  id uuid primary key default gen_random_uuid(),
  version integer not null unique,
  status text not null check (status in ('draft', 'published', 'archived')),
  config jsonb not null check (jsonb_typeof(config) = 'object'),
  change_reason text not null check (char_length(trim(change_reason)) between 3 and 500),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  published_at timestamptz,
  archived_at timestamptz,
  constraint ai_config_versions_state check (
    (status = 'draft' and published_at is null and archived_at is null) or
    (status = 'published' and published_at is not null and archived_at is null) or
    (status = 'archived' and archived_at is not null)
  )
);
create unique index ai_config_versions_one_published_idx on public.ai_config_versions(status) where status = 'published';

create table public.ai_request_attempts (
  id uuid primary key default gen_random_uuid(),
  request_id text not null references public.ai_requests(request_id) on delete cascade,
  attempt_index integer not null check (attempt_index > 0),
  provider text not null,
  requested_model text not null,
  actual_model text,
  stage text not null check (stage in ('primary', 'repair', 'fallback', 'half_open_probe')),
  started_at timestamptz not null,
  finished_at timestamptz,
  latency_ms integer check (latency_ms is null or latency_ms >= 0),
  finish_reason text,
  error_code text,
  schema_valid boolean,
  domain_valid boolean,
  will_try_next boolean not null default false,
  provider_request_id text,
  usage jsonb not null default '{}'::jsonb check (jsonb_typeof(usage) = 'object'),
  estimated_cost numeric(14, 8) not null default 0 check (estimated_cost >= 0),
  unique (request_id, attempt_index)
);

create index ai_models_connection_status_idx on public.ai_models(provider_connection_id, health_status) where enabled;
create index ai_request_attempts_request_started_idx on public.ai_request_attempts(request_id, started_at);
create index ai_request_attempts_error_idx on public.ai_request_attempts(error_code, finished_at desc) where error_code is not null;

create function public.set_ai_control_plane_v2_updated_at()
returns trigger language plpgsql security definer set search_path = '' as $$
begin new.updated_at = now(); return new; end; $$;
create trigger ai_provider_connections_set_updated_at before update on public.ai_provider_connections for each row execute function public.set_ai_control_plane_v2_updated_at();
create trigger ai_models_set_updated_at before update on public.ai_models for each row execute function public.set_ai_control_plane_v2_updated_at();
create trigger ai_task_policies_set_updated_at before update on public.ai_task_policies for each row execute function public.set_ai_control_plane_v2_updated_at();

-- Snapshot the proven active runtime configuration.  Nothing reads this row
-- until the feature flag is on, so migration and code can be deployed safely.
insert into public.ai_config_versions (version, status, config, change_reason, created_by, published_at)
select version, 'published', config, 'Initial V2 snapshot of the active runtime configuration', created_by, now()
from public.ai_runtime_config
where status = 'active'
on conflict (version) do nothing;

alter table public.ai_provider_connections enable row level security;
alter table public.ai_models enable row level security;
alter table public.ai_task_policies enable row level security;
alter table public.ai_config_versions enable row level security;
alter table public.ai_request_attempts enable row level security;
alter table public.ai_provider_connections force row level security;
alter table public.ai_models force row level security;
alter table public.ai_task_policies force row level security;
alter table public.ai_config_versions force row level security;
alter table public.ai_request_attempts force row level security;
revoke all on public.ai_provider_connections, public.ai_models, public.ai_task_policies, public.ai_config_versions, public.ai_request_attempts from anon, authenticated;
grant select, insert, update, delete on public.ai_provider_connections, public.ai_models, public.ai_task_policies, public.ai_config_versions, public.ai_request_attempts to service_role;
revoke execute on function public.set_ai_control_plane_v2_updated_at() from public, anon, authenticated;

commit;
