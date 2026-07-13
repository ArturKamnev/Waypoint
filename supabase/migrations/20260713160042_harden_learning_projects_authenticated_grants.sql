begin;

grant usage on schema public to authenticated;

grant select on table public.learning_projects to authenticated;
grant insert (user_id, title, raw_goal, direction, current_level, weekly_hours)
on table public.learning_projects to authenticated;
grant update (
  title,
  raw_goal,
  direction,
  current_level,
  weekly_hours,
  status,
  progress_percent,
  archived_at,
  deleted_at
)
on table public.learning_projects to authenticated;

-- Projects use soft deletion through deleted_at; browser roles keep no hard-delete grant.
revoke delete on table public.learning_projects from authenticated;

alter table public.learning_projects enable row level security;
alter table public.learning_projects force row level security;

alter policy learning_projects_select_own
on public.learning_projects
to authenticated
using ((select auth.uid()) = user_id);

alter policy learning_projects_insert_own
on public.learning_projects
to authenticated
with check ((select auth.uid()) = user_id);

alter policy learning_projects_update_own
on public.learning_projects
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

commit;
