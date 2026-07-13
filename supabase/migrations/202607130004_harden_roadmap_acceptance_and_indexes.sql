begin;

revoke execute on function public.accept_roadmap(uuid) from public, anon, authenticated;
grant execute on function public.accept_roadmap(uuid) to service_role;

create index ai_requests_project_id_idx on public.ai_requests(project_id);
create index evaluation_runs_user_id_idx on public.evaluation_runs(user_id);
create index evaluations_primary_run_id_idx on public.evaluations(primary_run_id);
create index evaluations_secondary_run_id_idx on public.evaluations(secondary_run_id);
create index lessons_roadmap_id_idx on public.lessons(roadmap_id);
create index practice_submissions_node_id_idx on public.practice_submissions(node_id);
create index practice_submissions_project_id_idx on public.practice_submissions(project_id);
create index practice_tasks_node_id_idx on public.practice_tasks(node_id);
create index practice_tasks_project_id_idx on public.practice_tasks(project_id);
create index practice_tasks_roadmap_id_idx on public.practice_tasks(roadmap_id);
create index roadmap_edges_source_node_id_idx on public.roadmap_edges(source_node_id);

commit;
