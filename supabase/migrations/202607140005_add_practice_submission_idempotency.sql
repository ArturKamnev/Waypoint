begin;

alter table public.practice_submissions
  add column idempotency_key text;

update public.practice_submissions
  set idempotency_key = user_id::text || ':' || practice_task_id::text || ':' || attempt_number::text
  where idempotency_key is null;

alter table public.practice_submissions
  alter column idempotency_key set not null,
  add constraint practice_submissions_idempotency_key_unique unique (idempotency_key),
  add constraint practice_submissions_idempotency_key_format check (
    idempotency_key = user_id::text || ':' || practice_task_id::text || ':' || attempt_number::text
  );

commit;
