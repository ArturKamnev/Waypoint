begin;

select plan(7);
select has_table('public', 'practice_tasks', 'practice_tasks table exists');
select has_table('public', 'practice_submissions', 'practice_submissions table exists');

insert into auth.users (id, email, created_at, updated_at) values
  ('81111111-1111-4111-8111-111111111111', 'practice-owner@example.com', now(), now()),
  ('82222222-2222-4222-8222-222222222222', 'practice-other@example.com', now(), now());
insert into public.learning_projects (id, user_id, title, raw_goal, direction, current_level, weekly_hours) values
  ('83333333-3333-4333-8333-333333333333', '81111111-1111-4111-8111-111111111111', 'Owner practice', 'Learn Python with focused exercises.', 'python_backend', 'beginner', 5),
  ('84444444-4444-4444-8444-444444444444', '82222222-2222-4222-8222-222222222222', 'Other practice', 'Learn Python with focused exercises.', 'python_backend', 'beginner', 5);
insert into public.roadmaps (id, project_id, user_id, version, status, title, description, estimated_weeks, accepted_at) values
  ('85555555-5555-4555-8555-555555555555', '83333333-3333-4333-8333-333333333333', '81111111-1111-4111-8111-111111111111', 1, 'accepted', 'Owner roadmap', 'An accepted roadmap with an available topic.', 6, now()),
  ('86666666-6666-4666-8666-666666666666', '84444444-4444-4444-8444-444444444444', '82222222-2222-4222-8222-222222222222', 1, 'accepted', 'Other roadmap', 'An accepted roadmap with an available topic.', 6, now());
insert into public.roadmap_nodes (id, roadmap_id, title, description, learning_outcome, difficulty, estimated_minutes, type, order_index, status) values
  ('87777777-7777-4777-8777-777777777777', '85555555-5555-4555-8555-555555555555', 'Variables', 'A concise topic about variables.', 'Use named variables correctly.', 'beginner', 30, 'foundation', 1, 'in_progress'),
  ('88888888-8888-4888-8888-888888888888', '86666666-6666-4666-8666-666666666666', 'Variables', 'A concise topic about variables.', 'Use named variables correctly.', 'beginner', 30, 'foundation', 1, 'in_progress');
insert into public.lessons (id, project_id, roadmap_id, node_id, user_id, status, title, content, prompt_version, ai_request_id) values
  ('89999999-9999-4999-8999-999999999999', '83333333-3333-4333-8333-333333333333', '85555555-5555-4555-8555-555555555555', '87777777-7777-4777-8777-777777777777', '81111111-1111-4111-8111-111111111111', 'ready', 'Variables lesson', '{}'::jsonb, 'lesson-v1', '8a111111-1111-4111-8111-111111111111'),
  ('8a222222-2222-4222-8222-222222222222', '84444444-4444-4444-8444-444444444444', '86666666-6666-4666-8666-666666666666', '88888888-8888-4888-8888-888888888888', '82222222-2222-4222-8222-222222222222', 'ready', 'Variables lesson', '{}'::jsonb, 'lesson-v1', '8a333333-3333-4333-8333-333333333333');
insert into public.practice_tasks (id, project_id, roadmap_id, node_id, lesson_id, user_id, status, title, instructions, prompt_version, ai_request_id) values
  ('8b111111-1111-4111-8111-111111111111', '83333333-3333-4333-8333-333333333333', '85555555-5555-4555-8555-555555555555', '87777777-7777-4777-8777-777777777777', '89999999-9999-4999-8999-999999999999', '81111111-1111-4111-8111-111111111111', 'ready', 'Owner task', 'Complete the exercise carefully.', 'practice-v1', '8b222222-2222-4222-8222-222222222222'),
  ('8b333333-3333-4333-8333-333333333333', '84444444-4444-4444-8444-444444444444', '86666666-6666-4666-8666-666666666666', '88888888-8888-4888-8888-888888888888', '8a222222-2222-4222-8222-222222222222', '82222222-2222-4222-8222-222222222222', 'ready', 'Other task', 'Complete the exercise carefully.', 'practice-v1', '8b444444-4444-4444-8444-444444444444');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"81111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
select is((select count(*) from public.practice_tasks), 1::bigint, 'owner sees only own practice task');
select is_empty($$select * from public.practice_tasks where id = '8b333333-3333-4333-8333-333333333333'$$, 'other task is hidden');
select throws_ok($$update public.practice_tasks set rubric = '{"spoofed":true}'::jsonb where id = '8b111111-1111-4111-8111-111111111111'$$, '42501', 'permission denied for table practice_tasks', 'client cannot alter rubric');
select throws_ok($$insert into public.practice_submissions (practice_task_id, project_id, node_id, user_id, attempt_number, submission_type) values ('8b111111-1111-4111-8111-111111111111', '83333333-3333-4333-8333-333333333333', '87777777-7777-4777-8777-777777777777', '81111111-1111-4111-8111-111111111111', 1, 'text')$$, '42501', 'permission denied for table practice_submissions', 'client cannot create submission outside trusted server action');
select is_empty($$select * from public.practice_submissions$$, 'no client-visible fabricated submission exists');

select * from finish();
rollback;
