begin;

create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.learning_projects (id) on delete cascade,
  roadmap_id uuid not null references public.roadmaps (id) on delete cascade,
  node_id uuid not null references public.roadmap_nodes (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  status text not null default 'generating',
  title text not null,
  content jsonb not null default '{}'::jsonb,
  prompt_version text not null,
  model text,
  provider text,
  ai_request_id uuid not null unique,
  generation_version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint lessons_status_allowed check (status in ('generating', 'ready', 'failed', 'archived')),
  constraint lessons_title_length check (char_length(trim(title)) between 2 and 180),
  constraint lessons_generation_version_positive check (generation_version > 0),
  constraint lessons_node_version_unique unique (node_id, generation_version),
  constraint lessons_ready_content check (status <> 'ready' or jsonb_typeof(content) = 'object')
);

create unique index lessons_one_active_per_node_idx on public.lessons (node_id)
where status in ('generating', 'ready');
create index lessons_owner_node_updated_idx on public.lessons (user_id, node_id, updated_at desc);
create index lessons_project_roadmap_idx on public.lessons (project_id, roadmap_id);

create function public.assert_lesson_scope()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  roadmap_project_id uuid;
  roadmap_owner_id uuid;
  node_roadmap_id uuid;
begin
  select project_id, user_id into roadmap_project_id, roadmap_owner_id from public.roadmaps where id = new.roadmap_id;
  select roadmap_id into node_roadmap_id from public.roadmap_nodes where id = new.node_id;
  if roadmap_project_id is null or roadmap_project_id <> new.project_id or roadmap_owner_id <> new.user_id or node_roadmap_id <> new.roadmap_id then
    raise exception 'lesson scope must match the roadmap, node, project, and owner';
  end if;
  if tg_op = 'UPDATE' and (new.project_id <> old.project_id or new.roadmap_id <> old.roadmap_id or new.node_id <> old.node_id or new.user_id <> old.user_id) then
    raise exception 'lesson scope is immutable';
  end if;
  return new;
end;
$$;

create trigger lessons_assert_scope before insert or update on public.lessons
for each row execute function public.assert_lesson_scope();
create trigger lessons_set_updated_at before update on public.lessons
for each row execute function public.set_roadmap_updated_at();

alter table public.lessons enable row level security;
alter table public.lessons force row level security;
revoke all on public.lessons from anon, authenticated;
grant select on public.lessons to authenticated;
grant select, insert, update, delete on public.lessons to service_role;

create policy lessons_select_own on public.lessons for select to authenticated using (
  user_id = (select auth.uid()) and exists (
    select 1 from public.learning_projects where id = lessons.project_id and user_id = (select auth.uid())
  )
);

revoke execute on function public.assert_lesson_scope() from public, anon, authenticated;

commit;
