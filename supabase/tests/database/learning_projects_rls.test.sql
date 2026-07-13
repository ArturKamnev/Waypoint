begin;

select plan(11);

select has_table('public', 'learning_projects', 'learning_projects table exists');
select has_column('public', 'learning_projects', 'deleted_at', 'projects support soft delete');
select has_index('public', 'learning_projects', 'learning_projects_user_id_idx', 'projects have a user index');

insert into auth.users (id, email, created_at, updated_at)
values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'project-first@example.com', now(), now()),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'project-second@example.com', now(), now());

insert into public.learning_projects (id, user_id, title, raw_goal, direction, current_level, weekly_hours)
values
  ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Первый проект', 'Освоить Python для серверной разработки.', 'python', 'beginner', 4),
  ('dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'Второй проект', 'Освоить основы web-разработки с практикой.', 'web_development', 'foundations', 6);

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated"}', true);

select is((select count(*) from public.learning_projects), 1::bigint, 'a user reads only their own project');
select is_empty($$select * from public.learning_projects where id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'$$, 'another project is hidden');

select lives_ok(
  $$update public.learning_projects set title = 'Обновлённый проект' where id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'$$,
  'a user updates their own project'
);
select is(
  (select title from public.learning_projects where id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'),
  'Обновлённый проект',
  'own project update is persisted'
);
select is_empty(
  $$update public.learning_projects set title = 'Недоступно' where id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd' returning id$$,
  'RLS prevents updating another project'
);
select throws_ok(
  $$update public.learning_projects set user_id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb' where id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'$$,
  '42501',
  'permission denied for table learning_projects',
  'the user_id cannot be changed'
);
select throws_ok(
  $$insert into public.learning_projects (user_id, title, raw_goal) values ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'Подмена владельца', 'Попытка создать проект другого пользователя.')$$,
  '42501',
  'new row violates row-level security policy for table "learning_projects"',
  'RLS prevents user_id spoofing on insert'
);
select lives_ok(
  $$update public.learning_projects set deleted_at = now() where id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'$$,
  'a user can soft delete their own project'
);

select * from finish();
rollback;
