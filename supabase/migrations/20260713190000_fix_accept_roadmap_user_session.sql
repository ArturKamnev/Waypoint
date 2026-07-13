begin;

drop function public.accept_roadmap(uuid);

create or replace function public.accept_roadmap(p_roadmap_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_roadmap public.roadmaps%rowtype;
  v_latest_roadmap_id uuid;
  v_node_count integer;
begin
  if v_user_id is null then
    raise exception using errcode = 'P0001', message = 'ROADMAP_NOT_AUTHENTICATED';
  end if;

  select * into v_roadmap
  from public.roadmaps
  where id = p_roadmap_id
  for update;

  if not found then
    raise exception using errcode = 'P0001', message = 'ROADMAP_NOT_FOUND';
  end if;
  if v_roadmap.user_id <> v_user_id then
    raise exception using errcode = 'P0001', message = 'ROADMAP_NOT_OWNED';
  end if;

  perform 1
  from public.learning_projects
  where id = v_roadmap.project_id
    and user_id = v_user_id
    and status not in ('archived', 'completed')
  for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'ROADMAP_NOT_OWNED';
  end if;

  if v_roadmap.status = 'accepted' then
    return 'already_accepted';
  end if;
  if v_roadmap.status not in ('draft', 'review') then
    raise exception using errcode = 'P0001', message = 'ROADMAP_NOT_EDITABLE';
  end if;

  select id into v_latest_roadmap_id
  from public.roadmaps
  where project_id = v_roadmap.project_id
    and user_id = v_user_id
  order by version desc
  limit 1;
  if v_latest_roadmap_id is distinct from v_roadmap.id then
    raise exception using errcode = 'P0001', message = 'ROADMAP_VERSION_STALE';
  end if;

  perform 1 from public.roadmap_nodes where roadmap_id = v_roadmap.id for update;
  get diagnostics v_node_count = row_count;
  if v_node_count = 0 then
    raise exception using errcode = 'P0001', message = 'ROADMAP_EMPTY';
  end if;
  perform 1 from public.roadmap_edges where roadmap_id = v_roadmap.id for update;

  if exists (
    select 1
    from public.roadmap_edges edge
    left join public.roadmap_nodes source_node
      on source_node.id = edge.source_node_id and source_node.roadmap_id = edge.roadmap_id
    left join public.roadmap_nodes target_node
      on target_node.id = edge.target_node_id and target_node.roadmap_id = edge.roadmap_id
    where edge.roadmap_id = v_roadmap.id
      and (source_node.id is null or target_node.id is null)
  ) then
    raise exception using errcode = 'P0001', message = 'ROADMAP_ACCEPT_FAILED';
  end if;

  if exists (
    with recursive required_paths as (
      select edge.source_node_id, edge.target_node_id,
        array[edge.source_node_id, edge.target_node_id] as path,
        false as has_cycle
      from public.roadmap_edges edge
      where edge.roadmap_id = v_roadmap.id and edge.type = 'required'
      union all
      select path.source_node_id, edge.target_node_id,
        path.path || edge.target_node_id,
        edge.target_node_id = any(path.path)
      from required_paths path
      join public.roadmap_edges edge
        on edge.roadmap_id = v_roadmap.id
        and edge.type = 'required'
        and edge.source_node_id = path.target_node_id
      where not path.has_cycle
    )
    select 1 from required_paths where has_cycle
  ) then
    raise exception using errcode = 'P0001', message = 'ROADMAP_ACCEPT_FAILED';
  end if;

  if not exists (
    select 1
    from public.roadmap_nodes node
    where node.roadmap_id = v_roadmap.id
      and not exists (
        select 1 from public.roadmap_edges edge
        where edge.roadmap_id = v_roadmap.id
          and edge.target_node_id = node.id
          and edge.type = 'required'
      )
  ) then
    raise exception using errcode = 'P0001', message = 'ROADMAP_ACCEPT_FAILED';
  end if;

  update public.roadmaps
  set status = 'accepted', accepted_at = now()
  where id = v_roadmap.id;
  update public.learning_projects
  set status = 'active', archived_at = null, deleted_at = null
  where id = v_roadmap.project_id and user_id = v_user_id;
  update public.roadmap_nodes
  set status = 'locked'
  where roadmap_id = v_roadmap.id;
  update public.roadmap_nodes node
  set status = 'available'
  where node.roadmap_id = v_roadmap.id
    and not exists (
      select 1 from public.roadmap_edges edge
      where edge.roadmap_id = v_roadmap.id
        and edge.target_node_id = node.id
        and edge.type = 'required'
    );

  return 'accepted';
end;
$$;

revoke execute on function public.accept_roadmap(uuid) from public, anon, service_role;
grant execute on function public.accept_roadmap(uuid) to authenticated;

commit;
