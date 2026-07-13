begin;

alter table public.ai_requests
  add column requested_model text,
  add column actual_model text,
  add column finish_reason text,
  add column repair_attempted boolean not null default false;

update public.ai_requests
set requested_model = model
where requested_model is null;

alter table public.ai_requests
  alter column requested_model set not null;

comment on column public.ai_requests.requested_model is 'Configured candidate model; never a prompt or model response.';
comment on column public.ai_requests.actual_model is 'Model identifier returned by the provider when available.';
comment on column public.ai_requests.finish_reason is 'Provider completion reason, without response content.';
comment on column public.ai_requests.repair_attempted is 'Whether the bounded structured-output repair path was used.';

commit;
