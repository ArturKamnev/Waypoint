begin;

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  role text not null default 'user',
  granted_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint user_roles_role_allowed check (role in ('user', 'admin', 'superadmin'))
);

create table public.admin_user_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  account_status text not null default 'active',
  alpha_access boolean not null default false,
  plan text not null default 'free',
  daily_ai_limit integer,
  ai_usage_reset_at timestamptz,
  archived_at timestamptz,
  deleted_at timestamptz,
  updated_at timestamptz not null default now(),
  constraint admin_user_settings_status_allowed check (account_status in ('active', 'suspended', 'archived', 'deleted')),
  constraint admin_user_settings_plan_allowed check (plan in ('free', 'alpha', 'pro')),
  constraint admin_user_settings_limit_range check (daily_ai_limit is null or daily_ai_limit between 1 and 10000)
);

create table public.ai_runtime_config (
  id uuid primary key default gen_random_uuid(),
  version integer not null unique,
  status text not null default 'draft',
  config jsonb not null,
  change_reason text not null,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  activated_at timestamptz,
  archived_at timestamptz,
  constraint ai_runtime_config_status_allowed check (status in ('draft', 'active', 'archived')),
  constraint ai_runtime_config_object check (jsonb_typeof(config) = 'object'),
  constraint ai_runtime_config_activation_state check (
    (status = 'active' and activated_at is not null and archived_at is null) or
    (status = 'draft' and activated_at is null and archived_at is null) or
    (status = 'archived' and archived_at is not null)
  )
);
create unique index ai_runtime_config_one_active_idx on public.ai_runtime_config(status) where status = 'active';

create table public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid not null references auth.users(id),
  actor_role text not null,
  action text not null,
  entity_type text not null,
  entity_id text,
  reason text,
  before_data jsonb,
  after_data jsonb,
  request_id text not null,
  ip_hash text,
  user_agent text,
  created_at timestamptz not null default now(),
  constraint admin_audit_logs_role_allowed check (actor_role in ('admin', 'superadmin')),
  constraint admin_audit_logs_reason_limited check (reason is null or char_length(reason) between 3 and 500)
);

create index user_roles_role_idx on public.user_roles(role);
create index admin_user_settings_status_idx on public.admin_user_settings(account_status);
create index admin_audit_logs_actor_created_idx on public.admin_audit_logs(actor_user_id, created_at desc);
create index admin_audit_logs_action_created_idx on public.admin_audit_logs(action, created_at desc);
create index admin_audit_logs_entity_idx on public.admin_audit_logs(entity_type, entity_id);
create index admin_audit_logs_request_idx on public.admin_audit_logs(request_id);
create index ai_requests_task_created_idx on public.ai_requests(task_type, created_at desc);
create index ai_requests_error_created_idx on public.ai_requests(error_code, created_at desc) where error_code is not null;
create index ai_requests_model_created_idx on public.ai_requests(requested_model, created_at desc);
create index learning_projects_user_status_updated_idx on public.learning_projects(user_id, status, updated_at desc);

create function public.handle_new_user_admin_records()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.user_roles(user_id, role) values(new.id, 'user') on conflict(user_id) do nothing;
  insert into public.admin_user_settings(user_id) values(new.id) on conflict(user_id) do nothing;
  return new;
end;
$$;
create trigger on_auth_user_created_create_admin_records after insert on auth.users for each row execute function public.handle_new_user_admin_records();

insert into public.user_roles(user_id, role) select id, 'user' from auth.users on conflict(user_id) do nothing;
insert into public.admin_user_settings(user_id) select id from auth.users on conflict(user_id) do nothing;

create function public.set_admin_control_center_updated_at()
returns trigger language plpgsql security definer set search_path = '' as $$
begin new.updated_at = now(); return new; end; $$;
create trigger user_roles_set_updated_at before update on public.user_roles for each row execute function public.set_admin_control_center_updated_at();
create trigger admin_user_settings_set_updated_at before update on public.admin_user_settings for each row execute function public.set_admin_control_center_updated_at();

create function public.prevent_last_superadmin_removal()
returns trigger language plpgsql security definer set search_path = '' as $$
declare remaining_count integer;
begin
  if old.role <> 'superadmin' then return coalesce(new, old); end if;
  if tg_op = 'UPDATE' and new.role = 'superadmin' then return new; end if;
  perform pg_advisory_xact_lock(hashtext('learn2future-last-superadmin'));
  select count(*) into remaining_count from public.user_roles where role = 'superadmin';
  if remaining_count <= 1 then raise exception 'LAST_SUPERADMIN_PROTECTED'; end if;
  return coalesce(new, old);
end;
$$;
create trigger user_roles_protect_last_superadmin before update or delete on public.user_roles for each row execute function public.prevent_last_superadmin_removal();

create function public.admin_dashboard_metrics()
returns jsonb language sql security definer set search_path = '' stable as $$
  select jsonb_build_object(
    'users', (select count(*) from auth.users),
    'activeUsers', (select count(*) from public.admin_user_settings where account_status = 'active'),
    'projects', (select count(*) from public.learning_projects where deleted_at is null),
    'roadmaps', (select count(*) from public.roadmaps),
    'lessons', (select count(*) from public.lessons),
    'practiceTasks', (select count(*) from public.practice_tasks),
    'evaluations', (select count(*) from public.evaluations),
    'aiRequestsToday', (select count(*) from public.ai_requests where created_at >= date_trunc('day', now())),
    'aiSuccessToday', (select count(*) from public.ai_requests where created_at >= date_trunc('day', now()) and status = 'success'),
    'aiFailureToday', (select count(*) from public.ai_requests where created_at >= date_trunc('day', now()) and status = 'error'),
    'fallbackToday', (select count(*) from public.ai_requests where created_at >= date_trunc('day', now()) and provider = 'deterministic'),
    'aiCostToday', coalesce((select sum(estimated_cost_usd) from public.ai_requests where created_at >= date_trunc('day', now())), 0),
    'errors24h', (select count(*) from public.ai_requests where created_at >= now() - interval '24 hours' and status = 'error')
  )
$$;

alter table public.user_roles enable row level security; alter table public.user_roles force row level security;
alter table public.admin_user_settings enable row level security; alter table public.admin_user_settings force row level security;
alter table public.ai_runtime_config enable row level security; alter table public.ai_runtime_config force row level security;
alter table public.admin_audit_logs enable row level security; alter table public.admin_audit_logs force row level security;
revoke all on public.user_roles, public.admin_user_settings, public.ai_runtime_config, public.admin_audit_logs from anon, authenticated;
grant select, insert, update, delete on public.user_roles, public.admin_user_settings, public.ai_runtime_config, public.admin_audit_logs to service_role;
grant execute on function public.admin_dashboard_metrics() to service_role;
revoke execute on function public.admin_dashboard_metrics() from public, anon, authenticated;
revoke execute on function public.handle_new_user_admin_records(), public.set_admin_control_center_updated_at(), public.prevent_last_superadmin_removal() from public, anon, authenticated;

commit;
