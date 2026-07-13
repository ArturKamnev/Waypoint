begin;

create table public.roadmaps (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.learning_projects (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  version integer not null,
  status text not null default 'draft',
  title text not null,
  description text not null,
  estimated_weeks integer not null,
  generation_metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  accepted_at timestamptz,
  constraint roadmaps_version_positive check (version > 0),
  constraint roadmaps_status_allowed check (status in ('draft', 'review', 'accepted', 'archived')),
  constraint roadmaps_title_length check (char_length(trim(title)) between 2 and 160),
  constraint roadmaps_description_length check (char_length(trim(description)) between 10 and 2000),
  constraint roadmaps_estimated_weeks_range check (estimated_weeks between 1 and 104),
  constraint roadmaps_accepted_at_state check (
    (status = 'accepted' and accepted_at is not null)
    or (status in ('draft', 'review') and accepted_at is null)
    or status = 'archived'
  ),
  constraint roadmaps_project_version_unique unique (project_id, version)
);

create table public.roadmap_nodes (
  id uuid primary key default gen_random_uuid(),
  roadmap_id uuid not null references public.roadmaps (id) on delete cascade,
  title text not null,
  description text not null,
  learning_outcome text not null,
  difficulty text not null,
  estimated_minutes integer not null,
  type text not null,
  order_index integer not null,
  position_x numeric not null default 0,
  position_y numeric not null default 0,
  status text not null default 'locked',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint roadmap_nodes_title_length check (char_length(trim(title)) between 2 and 160),
  constraint roadmap_nodes_description_length check (char_length(trim(description)) between 10 and 2000),
  constraint roadmap_nodes_outcome_length check (char_length(trim(learning_outcome)) between 5 and 1000),
  constraint roadmap_nodes_difficulty_allowed check (difficulty in ('beginner', 'intermediate', 'advanced')),
  constraint roadmap_nodes_minutes_range check (estimated_minutes between 15 and 2400),
  constraint roadmap_nodes_type_allowed check (type in ('foundation', 'theory', 'practice', 'project', 'checkpoint')),
  constraint roadmap_nodes_status_allowed check (status in ('locked', 'available', 'in_progress', 'passed')),
  constraint roadmap_nodes_roadmap_order_unique unique (roadmap_id, order_index)
);

create table public.roadmap_edges (
  id uuid primary key default gen_random_uuid(),
  roadmap_id uuid not null references public.roadmaps (id) on delete cascade,
  source_node_id uuid not null references public.roadmap_nodes (id) on delete cascade,
  target_node_id uuid not null references public.roadmap_nodes (id) on delete cascade,
  type text not null,
  created_at timestamptz not null default now(),
  constraint roadmap_edges_type_allowed check (type in ('required', 'recommended')),
  constraint roadmap_edges_no_self_reference check (source_node_id <> target_node_id),
  constraint roadmap_edges_unique unique (roadmap_id, source_node_id, target_node_id, type)
);

create unique index roadmaps_one_open_per_project_idx
on public.roadmaps (project_id)
where status in ('draft', 'review');
create index roadmaps_user_project_updated_idx on public.roadmaps (user_id, project_id, updated_at desc);
create index roadmap_nodes_roadmap_order_idx on public.roadmap_nodes (roadmap_id, order_index);
create index roadmap_edges_roadmap_target_idx on public.roadmap_edges (roadmap_id, target_node_id);

create function public.assert_roadmap_owner()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  owner_id uuid;
begin
  select user_id into owner_id from public.learning_projects where id = new.project_id;
  if owner_id is null or owner_id <> new.user_id then
    raise exception 'roadmap owner must match project owner';
  end if;
  if tg_op = 'UPDATE' and (new.project_id <> old.project_id or new.user_id <> old.user_id) then
    raise exception 'roadmap project and owner are immutable';
  end if;
  return new;
end;
$$;

create function public.assert_roadmap_edge_valid()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  source_roadmap uuid;
  target_roadmap uuid;
  roadmap_state text;
  creates_required_cycle boolean;
begin
  select roadmap_id into source_roadmap from public.roadmap_nodes where id = new.source_node_id;
  select roadmap_id into target_roadmap from public.roadmap_nodes where id = new.target_node_id;
  select status into roadmap_state from public.roadmaps where id = new.roadmap_id;
  if source_roadmap is distinct from new.roadmap_id or target_roadmap is distinct from new.roadmap_id then
    raise exception 'roadmap edge nodes must belong to the roadmap';
  end if;
  if roadmap_state not in ('draft', 'review') then
    raise exception 'roadmap edges can only be changed while a roadmap is editable';
  end if;
  if new.type = 'required' then
    with recursive required_path(node_id) as (
      select new.target_node_id
      union
      select edge.target_node_id
      from public.roadmap_edges edge
      join required_path path on edge.source_node_id = path.node_id
      where edge.roadmap_id = new.roadmap_id and edge.type = 'required' and edge.id is distinct from new.id
    )
    select exists(select 1 from required_path where node_id = new.source_node_id)
    into creates_required_cycle;
    if creates_required_cycle then raise exception 'required roadmap dependencies cannot form a cycle'; end if;
  end if;
  return new;
end;
$$;

create function public.set_roadmap_updated_at()
returns trigger language plpgsql security definer set search_path = '' as $$
begin new.updated_at = now(); return new; end;
$$;

create trigger roadmaps_assert_owner before insert or update on public.roadmaps
for each row execute function public.assert_roadmap_owner();
create trigger roadmaps_set_updated_at before update on public.roadmaps
for each row execute function public.set_roadmap_updated_at();
create trigger roadmap_nodes_set_updated_at before update on public.roadmap_nodes
for each row execute function public.set_roadmap_updated_at();
create trigger roadmap_edges_assert_valid before insert or update on public.roadmap_edges
for each row execute function public.assert_roadmap_edge_valid();

alter table public.roadmaps enable row level security;
alter table public.roadmaps force row level security;
alter table public.roadmap_nodes enable row level security;
alter table public.roadmap_nodes force row level security;
alter table public.roadmap_edges enable row level security;
alter table public.roadmap_edges force row level security;

revoke all on public.roadmaps, public.roadmap_nodes, public.roadmap_edges from anon, authenticated;
grant select on public.roadmaps, public.roadmap_nodes, public.roadmap_edges to authenticated;
grant update (title, description) on public.roadmaps to authenticated;
grant insert (roadmap_id, title, description, learning_outcome, difficulty, estimated_minutes, type, order_index, position_x, position_y, status),
      update (title, description, learning_outcome, difficulty, estimated_minutes, type, order_index, position_x, position_y),
      delete on public.roadmap_nodes to authenticated;
grant insert (roadmap_id, source_node_id, target_node_id, type), update (source_node_id, target_node_id, type), delete on public.roadmap_edges to authenticated;
grant select, insert, update, delete on public.roadmaps, public.roadmap_nodes, public.roadmap_edges to service_role;

create policy roadmaps_select_own on public.roadmaps for select to authenticated using (
  user_id = (select auth.uid()) and exists (
    select 1 from public.learning_projects where id = roadmaps.project_id and user_id = (select auth.uid())
  )
);
create policy roadmaps_update_editable_own on public.roadmaps for update to authenticated using (
  status in ('draft', 'review') and user_id = (select auth.uid())
) with check (status in ('draft', 'review') and user_id = (select auth.uid()));
create policy roadmap_nodes_select_own on public.roadmap_nodes for select to authenticated using (
  exists (select 1 from public.roadmaps where id = roadmap_nodes.roadmap_id and user_id = (select auth.uid()))
);
create policy roadmap_nodes_edit_own on public.roadmap_nodes for all to authenticated using (
  exists (select 1 from public.roadmaps where id = roadmap_nodes.roadmap_id and user_id = (select auth.uid()) and status in ('draft', 'review'))
) with check (
  exists (select 1 from public.roadmaps where id = roadmap_nodes.roadmap_id and user_id = (select auth.uid()) and status in ('draft', 'review'))
);
create policy roadmap_edges_select_own on public.roadmap_edges for select to authenticated using (
  exists (select 1 from public.roadmaps where id = roadmap_edges.roadmap_id and user_id = (select auth.uid()))
);
create policy roadmap_edges_edit_own on public.roadmap_edges for all to authenticated using (
  exists (select 1 from public.roadmaps where id = roadmap_edges.roadmap_id and user_id = (select auth.uid()) and status in ('draft', 'review'))
) with check (
  exists (select 1 from public.roadmaps where id = roadmap_edges.roadmap_id and user_id = (select auth.uid()) and status in ('draft', 'review'))
);

create function public.accept_roadmap(target_roadmap_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_project_id uuid;
begin
  select project_id into target_project_id from public.roadmaps
  where id = target_roadmap_id and user_id = (select auth.uid()) and status in ('draft', 'review');
  if target_project_id is null then raise exception 'editable own roadmap not found'; end if;

  update public.roadmaps set status = 'accepted', accepted_at = now() where id = target_roadmap_id;
  update public.learning_projects set status = 'active', archived_at = null, deleted_at = null
  where id = target_project_id and user_id = (select auth.uid()) and status not in ('archived', 'completed');
  update public.roadmap_nodes set status = 'locked' where roadmap_id = target_roadmap_id;
  update public.roadmap_nodes node set status = 'available'
  where node.roadmap_id = target_roadmap_id
    and not exists (
      select 1 from public.roadmap_edges edge
      where edge.roadmap_id = target_roadmap_id and edge.target_node_id = node.id and edge.type = 'required'
    );
end;
$$;
grant execute on function public.accept_roadmap(uuid) to authenticated;

revoke execute on function public.assert_roadmap_owner(), public.assert_roadmap_edge_valid(), public.set_roadmap_updated_at() from public, anon, authenticated;

commit;
