begin;

select plan(11);

select has_table('public', 'profiles', 'profiles table exists');
select hasnt_column('public', 'profiles', 'role', 'profiles cannot store a role');
select hasnt_column('public', 'profiles', 'plan', 'profiles cannot store a paid plan');

insert into auth.users (id, email, raw_user_meta_data, created_at, updated_at)
values
  (
    '11111111-1111-4111-8111-111111111111',
    'first@example.com',
    '{"display_name":"Первый пользователь"}',
    now(),
    now()
  ),
  (
    '22222222-2222-4222-8222-222222222222',
    'second@example.com',
    '{"display_name":"Второй пользователь"}',
    now(),
    now()
  );

select is(
  (
    select count(*)
    from public.profiles
    where id in (
      '11111111-1111-4111-8111-111111111111',
      '22222222-2222-4222-8222-222222222222'
    )
  ),
  2::bigint,
  'the auth.users trigger creates one profile per user'
);

set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}',
  true
);

select is(
  (select count(*) from public.profiles),
  1::bigint,
  'an authenticated user reads only their own profile'
);

select is(
  (select count(*) from public.profiles where id = '22222222-2222-4222-8222-222222222222'),
  0::bigint,
  'another profile is not visible'
);

select lives_ok(
  $$update public.profiles set display_name = 'Новое имя' where id = '11111111-1111-4111-8111-111111111111'$$,
  'a user can update their own editable fields'
);

select is(
  (select display_name from public.profiles where id = '11111111-1111-4111-8111-111111111111'),
  'Новое имя',
  'the own-profile update is persisted'
);

select is_empty(
  $$update public.profiles set display_name = 'Недоступное изменение' where id = '22222222-2222-4222-8222-222222222222' returning id$$,
  'RLS prevents updating another profile'
);

select throws_ok(
  $$update public.profiles set id = '33333333-3333-4333-8333-333333333333' where id = '11111111-1111-4111-8111-111111111111'$$,
  '42501',
  'permission denied for table profiles',
  'the profile id cannot be changed by the user'
);

select throws_ok(
  $$update public.profiles set onboarding_status = 'completed' where id = '11111111-1111-4111-8111-111111111111'$$,
  '42501',
  'permission denied for table profiles',
  'the user cannot promote onboarding state directly'
);

select * from finish();
rollback;
