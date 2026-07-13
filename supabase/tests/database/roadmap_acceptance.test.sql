begin;

select plan(9);
select has_function('public', 'accept_roadmap', array['uuid'], 'accept_roadmap RPC exists');

insert into auth.users (id, email, created_at, updated_at)
values
  ('91111111-1111-4111-8111-111111111111', 'accept-owner@example.com', now(), now()),
  ('92222222-2222-4222-8222-222222222222', 'accept-other@example.com', now(), now());
insert into public.learning_projects (id, user_id, title, raw_goal, direction, current_level, weekly_hours)
values
  ('93333333-3333-4333-8333-333333333333', '91111111-1111-4111-8111-111111111111', 'Acceptance project', 'Learn Python backend development with practice.', 'python_backend', 'beginner', 5),
  ('94444444-4444-4444-8444-444444444444', '92222222-2222-4222-8222-222222222222', 'Other project', 'Learn Python backend development with practice.', 'python_backend', 'beginner', 5);
insert into public.roadmaps (id, project_id, user_id, version, title, description, estimated_weeks)
values
  ('95555555-5555-4555-8555-555555555555', '93333333-3333-4333-8333-333333333333', '91111111-1111-4111-8111-111111111111', 1, 'Owner roadmap', 'A valid roadmap for acceptance tests.', 8),
  ('96666666-6666-4666-8666-666666666666', '94444444-4444-4444-8444-444444444444', '92222222-2222-4222-8222-222222222222', 1, 'Other roadmap', 'A valid roadmap for ownership tests.', 8);
insert into public.roadmap_nodes (id, roadmap_id, title, description, learning_outcome, difficulty, estimated_minutes, type, order_index)
values
  ('97777777-7777-4777-8777-777777777777', '95555555-5555-4555-8555-555555555555', 'Start topic', 'The initial topic has a complete description.', 'Complete the first practical step.', 'beginner', 60, 'foundation', 0),
  ('98888888-8888-4888-8888-888888888888', '95555555-5555-4555-8555-555555555555', 'Next topic', 'The second topic has a complete description.', 'Complete the second practical step.', 'beginner', 60, 'practice', 1);
insert into public.roadmap_edges (roadmap_id, source_node_id, target_node_id, type)
values ('95555555-5555-4555-8555-555555555555', '97777777-7777-4777-8777-777777777777', '98888888-8888-4888-8888-888888888888', 'required');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"91111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
select isnt(auth.uid(), null::uuid, 'auth.uid is available in the authenticated RPC context');
select is(public.accept_roadmap('95555555-5555-4555-8555-555555555555'), 'accepted', 'owner accepts the exact draft roadmap');
select is((select status from public.roadmaps where id = '95555555-5555-4555-8555-555555555555'), 'accepted', 'roadmap becomes accepted');
select is((select status from public.learning_projects where id = '93333333-3333-4333-8333-333333333333'), 'active', 'project becomes active atomically');
select is((select status from public.roadmap_nodes where id = '97777777-7777-4777-8777-777777777777'), 'available', 'first node is unlocked');
select is((select status from public.roadmap_nodes where id = '98888888-8888-4888-8888-888888888888'), 'locked', 'required dependent node stays locked');
select is(public.accept_roadmap('95555555-5555-4555-8555-555555555555'), 'already_accepted', 'repeated acceptance is idempotent');

select set_config('request.jwt.claims', '{"sub":"92222222-2222-4222-8222-222222222222","role":"authenticated"}', true);
select throws_ok(
  $$select public.accept_roadmap('95555555-5555-4555-8555-555555555555')$$,
  'P0001', 'ROADMAP_NOT_OWNED', 'another user cannot accept an owned roadmap'
);

select * from finish();
rollback;
