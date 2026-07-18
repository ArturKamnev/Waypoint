begin;

-- V2 was already applied in Production. Keep this migration additive and
-- normalize the connection vocabulary without storing any provider secret.
alter table public.ai_provider_connections
  drop constraint if exists ai_provider_connections_provider_type_check;
update public.ai_provider_connections
set provider_type = 'openai_direct'
where provider_type = 'openai';
alter table public.ai_provider_connections
  add constraint ai_provider_connections_provider_type_check
  check (provider_type in ('openrouter', 'openai_direct'));

alter table public.ai_provider_connections
  drop constraint if exists ai_provider_connections_status_check;
alter table public.ai_provider_connections
  add constraint ai_provider_connections_status_check
  check (status in ('not_configured', 'disabled', 'unknown', 'healthy', 'degraded', 'unhealthy'));

alter table public.ai_models
  add column if not exists model_vendor text not null default 'other'
  check (char_length(trim(model_vendor)) between 1 and 80);
update public.ai_models
set model_vendor = case
  when model_id like 'nvidia/%' then 'nvidia'
  when model_id like 'tencent/%' then 'tencent'
  when model_id like 'openai/%' then 'openai'
  else 'other'
end;

alter table public.ai_models
  drop constraint if exists ai_models_health_status_check;
alter table public.ai_models
  add constraint ai_models_health_status_check
  check (health_status in ('unknown', 'healthy', 'degraded', 'unhealthy', 'unsupported'));

update public.ai_provider_connections
set status = 'not_configured', enabled = false,
    last_health_error = 'AI_PROVIDER_NOT_CONFIGURED: deployment secret is empty or absent',
    last_health_check_at = now()
where provider_type = 'openrouter';

update public.ai_provider_connections
set status = 'not_configured', enabled = false,
    last_health_error = 'AI_PROVIDER_NOT_CONFIGURED: Direct OpenAI is optional and has no deployment secret',
    last_health_check_at = now()
where provider_type = 'openai_direct';

update public.ai_models
set enabled = false, health_status = 'degraded',
    last_probe_error = 'AI_PROVIDER_NOT_CONFIGURED: OpenRouter deployment secret is empty or absent',
    last_probe_at = now()
where provider_connection_id in (
  select id from public.ai_provider_connections where provider_type = 'openrouter'
);

commit;
