begin;

-- The published V2 document is derived from the operational registry. This
-- prevents manually edited routing rules and model pools drifting apart.
create or replace function public.build_ai_control_plane_v2_snapshot(base_config jsonb)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  with eligible_models as (
    select
      m.id,
      m.model_id,
      c.provider_type as provider,
      m.capabilities,
      m.supports_structured_output,
      m.health_status,
      m.usage_scope
    from public.ai_models m
    join public.ai_provider_connections c on c.id = m.provider_connection_id
    where m.enabled
      and m.health_status = 'healthy'
      and m.usage_scope = 'production'
      and c.enabled
      and c.status = 'healthy'
      and c.environment_scope = 'production'
  ), registry as (
    select coalesce(jsonb_agg(jsonb_build_object(
      'provider', provider,
      'model', model_id,
      'databaseId', id,
      'capabilities', capabilities || '["production_allowed"]'::jsonb,
      'supportsStructuredOutput', supports_structured_output,
      'healthStatus', health_status,
      'usageScope', usage_scope
    ) order by model_id), '[]'::jsonb) as value
    from eligible_models
  ), text_pool as (
    select coalesce(jsonb_agg(jsonb_build_object('provider', provider, 'model', model_id) order by model_id), '[]'::jsonb) as value
    from eligible_models
    where capabilities ? 'text'
  ), structured_pool as (
    select coalesce(jsonb_agg(jsonb_build_object('provider', provider, 'model', model_id) order by model_id), '[]'::jsonb) as value
    from eligible_models
    where capabilities ? 'text'
      and capabilities ? 'structured_output'
      and supports_structured_output
  ), routing_rules as (
    select coalesce(jsonb_object_agg(p.task_type, jsonb_strip_nulls(jsonb_build_object(
      'primary', jsonb_build_object('provider', primary_model.provider, 'model', primary_model.model_id),
      'fallbacks', fallback_models.value
    ))), '{}'::jsonb) as value
    from public.ai_task_policies p
    join eligible_models primary_model on primary_model.id = p.primary_model_id
    left join lateral (
      select jsonb_agg(jsonb_build_object('provider', fallback_model.provider, 'model', fallback_model.model_id) order by fallback_ids.ordinality) as value
      from unnest(p.fallback_model_ids) with ordinality fallback_ids(id, ordinality)
      join eligible_models fallback_model on fallback_model.id = fallback_ids.id
    ) fallback_models on true
    where p.enabled
  )
  select base_config || jsonb_build_object(
    'routingRules', routing_rules.value,
    'textModelPool', text_pool.value,
    'structuredModelPool', structured_pool.value,
    'modelRegistry', registry.value,
    'cacheInvalidatedAt', now()::text
  )
  from registry, text_pool, structured_pool, routing_rules;
$$;

create or replace function public.validate_and_snapshot_ai_control_plane_v2_version()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status <> 'published' or old.status = 'published' then
    return new;
  end if;

  if exists (
    select 1
    from public.ai_task_policies p
    left join public.ai_models m on m.id = p.primary_model_id
    left join public.ai_provider_connections c on c.id = m.provider_connection_id
    where p.enabled
      and (
        m.id is null or not m.enabled or m.health_status <> 'healthy' or m.usage_scope <> 'production'
        or c.id is null or not c.enabled or c.status <> 'healthy' or c.environment_scope <> 'production'
        or not (m.capabilities ? 'text')
        or (p.require_structured_output and (
          not m.supports_structured_output or not (m.capabilities ? 'structured_output')
        ))
      )
  ) then
    raise exception 'AI Control Plane V2 publication has an incompatible primary model';
  end if;

  new.config := public.build_ai_control_plane_v2_snapshot(new.config);
  if exists (select 1 from public.ai_task_policies where enabled and require_structured_output)
    and jsonb_array_length(new.config->'structuredModelPool') = 0 then
    raise exception 'AI Control Plane V2 publication requires a non-empty structured model pool';
  end if;
  return new;
end;
$$;

drop trigger if exists ai_config_versions_snapshot_on_publish on public.ai_config_versions;
create trigger ai_config_versions_snapshot_on_publish
before update of status on public.ai_config_versions
for each row execute function public.validate_and_snapshot_ai_control_plane_v2_version();

-- Prepare a versioned, audited V3 draft. Publication is a separate explicit
-- action after Preview verification; V2 remains the active snapshot until then.
insert into public.ai_config_versions (version, status, config, change_reason, created_by)
select
  (select coalesce(max(version), 0) + 1 from public.ai_config_versions),
  'draft',
  public.build_ai_control_plane_v2_snapshot(config),
  'Generate V3 snapshot from the Control Plane V2 registry',
  created_by
from public.ai_config_versions
where status = 'published'
on conflict (version) do nothing;

revoke execute on function public.build_ai_control_plane_v2_snapshot(jsonb) from public, anon, authenticated;
revoke execute on function public.validate_and_snapshot_ai_control_plane_v2_version() from public, anon, authenticated;

commit;
