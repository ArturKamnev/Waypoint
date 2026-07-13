begin;

select plan(8);
select has_table('public', 'roadmaps', 'roadmaps table exists');
select has_table('public', 'roadmap_nodes', 'roadmap_nodes table exists');
select has_table('public', 'roadmap_edges', 'roadmap_edges table exists');

insert into auth.users (id, email, created_at, updated_at)
values
  ('71111111-1111-4111-8111-111111111111', 'roadmap-owner@example.com', now(), now()),
  ('72222222-2222-4222-8222-222222222222', 'roadmap-other@example.com', now(), now());
insert into public.learning_projects (id, user_id, title, raw_goal, direction, current_level, weekly_hours)
values
  ('73333333-3333-4333-8333-333333333333', '71111111-1111-4111-8111-111111111111', 'Owner roadmap', 'Learn Python backend development with a realistic practice sequence.', 'python_backend', 'beginner', 5),
  ('74444444-4444-4444-8444-444444444444', '72222222-2222-4222-8222-222222222222', 'Other roadmap', 'Learn Python backend development with a realistic practice sequence.', 'python_backend', 'beginner', 5);
insert into public.roadmaps (id, project_id, user_id, version, title, description, estimated_weeks)
values
  ('75555555-5555-4555-8555-555555555555', '73333333-3333-4333-8333-333333333333', '71111111-1111-4111-8111-111111111111', 1, 'Owner roadmap', 'A safe editable roadmap for the owner.', 8),
  ('76666666-6666-4666-8666-666666666666', '74444444-4444-4444-8444-444444444444', '72222222-2222-4222-8222-222222222222', 1, 'Other roadmap', 'A safe editable roadmap for the other user.', 8);

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"71111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
select is((select count(*) from public.roadmaps), 1::bigint, 'an owner sees only own roadmap');
select is_empty($$select * from public.roadmaps where id = '76666666-6666-4666-8666-666666666666'$$, 'another roadmap is hidden');
select lives_ok($$update public.roadmaps set title = 'Edited owner roadmap' where id = '75555555-5555-4555-8555-555555555555'$$, 'owner can edit own draft title');
select is_empty($$update public.roadmaps set title = 'Spoofed' where id = '76666666-6666-4666-8666-666666666666' returning id$$, 'owner cannot edit another roadmap');
select throws_ok($$update public.roadmaps set user_id = '72222222-2222-4222-8222-222222222222' where id = '75555555-5555-4555-8555-555555555555'$$, '42501', 'permission denied for table roadmaps', 'roadmap owner cannot be spoofed');

select * from finish();
rollback;
