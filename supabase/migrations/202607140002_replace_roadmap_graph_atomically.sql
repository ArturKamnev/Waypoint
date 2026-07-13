begin;

create or replace function public.replace_roadmap_graph(
  p_roadmap_id uuid,
  p_nodes jsonb,
  p_edges jsonb
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_node jsonb;
  v_edge jsonb;
  v_node_ids uuid[] := '{}';
  v_source_index integer;
  v_target_index integer;
  v_node_id uuid;
begin
  if not exists (select 1 from public.roadmaps where id = p_roadmap_id) then
    raise exception using errcode = 'P0001', message = 'ROADMAP_NOT_FOUND';
  end if;

  delete from public.roadmap_edges where roadmap_id = p_roadmap_id;
  delete from public.roadmap_nodes where roadmap_id = p_roadmap_id;

  for v_node in select value from jsonb_array_elements(p_nodes)
  loop
    insert into public.roadmap_nodes (
      roadmap_id, title, description, learning_outcome, difficulty,
      estimated_minutes, type, order_index, position_x, position_y, status
    ) values (
      p_roadmap_id,
      v_node->>'title',
      v_node->>'description',
      v_node->>'learningOutcome',
      v_node->>'difficulty',
      (v_node->>'estimatedMinutes')::integer,
      v_node->>'type',
      (v_node->>'orderIndex')::integer,
      (v_node->>'positionX')::numeric,
      (v_node->>'positionY')::numeric,
      coalesce(v_node->>'status', 'locked')
    ) returning id into v_node_id;
    v_node_ids := array_append(v_node_ids, v_node_id);
  end loop;

  for v_edge in select value from jsonb_array_elements(p_edges)
  loop
    v_source_index := (v_edge->>'sourceIndex')::integer + 1;
    v_target_index := (v_edge->>'targetIndex')::integer + 1;
    if v_source_index < 1 or v_target_index < 1
      or v_source_index > cardinality(v_node_ids)
      or v_target_index > cardinality(v_node_ids) then
      raise exception using errcode = 'P0001', message = 'ROADMAP_EDGE_NODE_NOT_FOUND';
    end if;
    insert into public.roadmap_edges (roadmap_id, source_node_id, target_node_id, type)
    values (p_roadmap_id, v_node_ids[v_source_index], v_node_ids[v_target_index], v_edge->>'type');
  end loop;

  return true;
end;
$$;

revoke execute on function public.replace_roadmap_graph(uuid, jsonb, jsonb)
  from public, anon, authenticated;
grant execute on function public.replace_roadmap_graph(uuid, jsonb, jsonb) to service_role;

commit;
