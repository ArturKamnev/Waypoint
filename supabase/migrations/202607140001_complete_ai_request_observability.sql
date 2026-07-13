begin;

alter table public.ai_requests
  add column http_status integer,
  add column schema_version text,
  add column prompt_version text,
  add column completed_at timestamptz;

update public.ai_requests set completed_at = created_at where completed_at is null;
alter table public.ai_requests alter column completed_at set not null;
alter table public.ai_requests
  add constraint ai_requests_http_status_valid check (http_status is null or http_status between 100 and 599);

comment on column public.ai_requests.http_status is 'Provider HTTP status without a response body.';
comment on column public.ai_requests.schema_version is 'Safe structured-output schema identifier.';
comment on column public.ai_requests.prompt_version is 'Safe fixed prompt version identifier.';
comment on column public.ai_requests.completed_at is 'Terminal timestamp for the AI operation.';

commit;
