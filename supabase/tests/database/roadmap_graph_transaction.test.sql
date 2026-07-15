begin;

select plan(5);
select has_function('public', 'replace_roadmap_graph', array['uuid', 'jsonb', 'jsonb'], 'graph replacement RPC exists');

insert into auth.users (id, email, created_at, updated_at)
values ('a1111111-1111-4111-8111-111111111111', 'graph-owner@example.com', now(), now());
insert into public.learning_projects (id, user_id, title, raw_goal, direction, current_level, weekly_hours)
values ('a2222222-2222-4222-8222-222222222222', 'a1111111-1111-4111-8111-111111111111', 'Graph transaction', 'Learn Python through safe roadmap generation.', 'python', 'beginner', 5);
insert into public.roadmaps (id, project_id, user_id, version, title, description, estimated_weeks)
values ('a3333333-3333-4333-8333-333333333333', 'a2222222-2222-4222-8222-222222222222', 'a1111111-1111-4111-8111-111111111111', 1, 'Existing graph', 'A graph that must survive a failed replacement.', 4);
insert into public.roadmap_nodes (id, roadmap_id, title, description, learning_outcome, difficulty, estimated_minutes, type, order_index)
values ('a4444444-4444-4444-8444-444444444444', 'a3333333-3333-4333-8333-333333333333', 'Existing node', 'A persisted node used to verify transaction rollback.', 'Keep the existing graph unchanged.', 'beginner', 60, 'foundation', 0);

select throws_ok(
  $$select public.replace_roadmap_graph(
    'a3333333-3333-4333-8333-333333333333',
    '[{"title":"New node","description":"A replacement node with enough description.","learningOutcome":"Learn the replacement safely.","difficulty":"beginner","estimatedMinutes":60,"type":"foundation","orderIndex":0,"positionX":0,"positionY":0}]'::jsonb,
    '[{"sourceIndex":0,"targetIndex":9,"type":"required"}]'::jsonb
  )$$,
  'P0001', 'ROADMAP_EDGE_NODE_NOT_FOUND', 'invalid edge aborts the complete graph replacement'
);
select is((select count(*) from public.roadmap_nodes where roadmap_id = 'a3333333-3333-4333-8333-333333333333'), 1::bigint, 'failed replacement leaves no partial nodes');
select is((select title from public.roadmap_nodes where id = 'a4444444-4444-4444-8444-444444444444'), 'Existing node', 'failed replacement preserves the prior node');
select is((select count(*) from public.roadmap_edges where roadmap_id = 'a3333333-3333-4333-8333-333333333333'), 0::bigint, 'failed replacement leaves no partial edges');

select * from finish();
rollback;
