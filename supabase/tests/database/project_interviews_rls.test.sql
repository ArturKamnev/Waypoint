begin;

select plan(9);

select has_table('public', 'project_interviews', 'project_interviews table exists');
select has_column('public', 'project_interviews', 'learning_profile', 'learning profile is persisted');
select has_index('public', 'project_interviews', 'project_interviews_one_active_per_project_idx', 'one active interview index exists');

insert into auth.users (id, email, created_at, updated_at)
values
  ('11111111-1111-4111-8111-111111111111', 'interview-owner@example.com', now(), now()),
  ('22222222-2222-4222-8222-222222222222', 'interview-other@example.com', now(), now());

insert into public.learning_projects (id, user_id, title, raw_goal, direction, current_level, weekly_hours)
values
  ('33333333-3333-4333-8333-333333333333', '11111111-1111-4111-8111-111111111111', 'Интервью владельца', 'Освоить Python для backend-разработки с практикой.', 'python_backend', 'beginner', 5),
  ('44444444-4444-4444-8444-444444444444', '22222222-2222-4222-8222-222222222222', 'Чужое интервью', 'Освоить Python для небольших проектов с практикой.', 'python', 'beginner', 4);

insert into public.project_interviews (id, project_id, user_id, status, prompt_version)
values
  ('55555555-5555-4555-8555-555555555555', '33333333-3333-4333-8333-333333333333', '11111111-1111-4111-8111-111111111111', 'questions_ready', 'test-v1'),
  ('66666666-6666-4666-8666-666666666666', '44444444-4444-4444-8444-444444444444', '22222222-2222-4222-8222-222222222222', 'questions_ready', 'test-v1');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);

select is((select count(*) from public.project_interviews), 1::bigint, 'a user sees only own project interview');
select is_empty($$select * from public.project_interviews where id = '66666666-6666-4666-8666-666666666666'$$, 'another project interview is hidden');
select lives_ok(
  $$update public.project_interviews set answers = '{"experience":"beginner"}'::jsonb where id = '55555555-5555-4555-8555-555555555555'$$,
  'a user can save own answers'
);
select is(
  (select answers from public.project_interviews where id = '55555555-5555-4555-8555-555555555555'),
  '{"experience":"beginner"}'::jsonb,
  'own answers are persisted'
);
select is_empty(
  $$update public.project_interviews set answers = '{"experience":"spoof"}'::jsonb where id = '66666666-6666-4666-8666-666666666666' returning id$$,
  'RLS prevents saving answers for another project'
);
select throws_ok(
  $$update public.project_interviews set status = 'completed' where id = '55555555-5555-4555-8555-555555555555'$$,
  '42501',
  'permission denied for table project_interviews',
  'a user cannot change trusted interview status'
);

select * from finish();
rollback;
