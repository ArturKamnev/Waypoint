# Learn2Future Project Context

## 1. Product Rule

Learn2Future is an AI mentor, not a course generator or generic chat. It guides a learner through a confirmed roadmap, on-demand lessons, practice, validation, and sequential topic unlocking.

Current MVP foundation focuses on password authentication, private learner profiles, operational deployment basics, and the package boundaries needed for later learning features. The intended learner track is beginner Python/Python Backend.

## 2. Current Project State

- Architecture/foundation stage is complete: pnpm monorepo, package boundaries, strict tooling, CI, health checks, and documentation exist.
- Auth stage is complete: password signup/sign-in, email confirmation, password recovery, cookie sessions, protected routes, logout, and private profile editing work.
- Password Auth and private profiles are complete, including owner-only profile RLS and database tests.
- Learning-project management is complete: protected app shell, dashboard, project creation/view/edit, pause, archive/restore, search/filter, and soft delete.
- `learning_projects` uses owner-only RLS; projects are created as `draft`. The dashboard intentionally shows only real `active` projects.
- AI Router reliability hardening uses separate structured and text pools. Every structured call uses strict JSON Schema, `provider.require_parameters`, Response Healing, non-streaming OpenRouter requests, Zod/domain/Russian validation, a single repair attempt, and exact-endpoint capability checks against the cached `/api/v1/models` catalogue (15 minutes). Free alpha structured routes are Nemotron primary plus capability-filtered `openrouter/free`; Hunyuan is text-only. Capability mismatches are rejected before a request, and three timeout/5xx failures open a 15-minute circuit. After compatible models are exhausted, deterministic Russian fallback factories create a validated learning profile, editable roadmap, lesson, or universal practice task without another model call; normal entitlement, configuration, and persistence failures remain visible. Runtime events retain safe per-attempt metadata only, never prompts or model output.
- Project setup interview is complete: a project goal is validated and normalized in one AI call, 3–5 questions are answered and saved, then a second AI call creates a validated learning profile.
- Roadmap Engine is complete: completed learning profiles generate a validated, editable, versioned topic graph; the exact opened draft/review version is confirmed before project activation and first-topic unlocking. Generation uses strict OpenRouter JSON Schema (`learning-roadmap-v3`), requires provider parameters, constrains output to 8–12 concise nodes, handles content parts/fences safely, distinguishes empty/truncated/JSON/schema/graph/persistence failures, allows one compact retry and one bounded schema repair, then applies Zod followed by graph validation before the atomic graph persistence RPC.
- Lesson Engine is complete: an available accepted-roadmap node reserves, generates, validates, and persists one lesson on first opening; later opens reuse it.
- Universal Practice Engine and Adaptive Evaluation Engine are complete: a ready lesson lazily receives one validated, versioned task and rubric; submitted answers are evaluated server-side with rubric enforcement, optional objective evidence, confidence-driven secondary review, persisted feedback, and transactional roadmap unlocking.
- Alpha infrastructure is deployed: the full Next.js application runs on Vercel at `https://learn2future-alpha.vercel.app`; its `Learn2Future Alpha` Supabase project is in `eu-central-1` and its production migration history matches the local `supabase/migrations` directory through plugin-applied `add_ai_generation_terminal_metadata`. Vercel is configured as a root-workspace Next.js deployment with `apps/web/.next` as its output directory; this prevents it from treating the monorepo as a generic Node app. Alpha allowlist and AI safety controls are configured only through server-side environment variables; the free AI mode requires `SUPABASE_SERVICE_ROLE_KEY`.

## 3. Technology Stack

| Area              | Current implementation                                                                                  |
| ----------------- | ------------------------------------------------------------------------------------------------------- |
| Frontend          | Next.js 16 App Router, React 19, TypeScript                                                             |
| Styling/UI        | Tailwind CSS 4, shadcn/ui primitives, Lucide; one Magic UI dot pattern                                  |
| Backend           | Next.js Server Components, Server Actions, Route Handlers                                               |
| Database          | Supabase PostgreSQL with SQL migrations and RLS                                                         |
| Authentication    | Supabase Auth, `@supabase/ssr`, password + PKCE/cookie sessions                                         |
| Validation        | Zod; React Hook Form on forms                                                                           |
| Testing           | Vitest, Playwright, Supabase pgTAP/RLS tests                                                            |
| CI/CD and hosting | GitHub Actions; Vercel production deployment for the complete Next.js application                       |
| Monitoring        | Railway liveness probe `/api/health`; configuration readiness `/api/ready` (no external monitoring SDK) |

## 4. Repository Map

```text
apps/       Deployable applications; currently the Next.js web app.
packages/   Shared public APIs: UI, database, core vocabulary, future AI/billing seams, tooling config.
supabase/   Local Supabase configuration, SQL migrations, and database/RLS tests.
docs/       Product scope, architecture notes, environments, and ADRs.
tests/      Cross-workspace unit tests and Playwright browser tests.
```

## 5. Important Files

| File or location                                                          | Purpose                                                                                                                            |
| ------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `package.json`, `pnpm-workspace.yaml`, `turbo.json`                       | Root commands, workspace list, Turbo task graph.                                                                                   |
| `apps/web/src/app/layout.tsx`, `page.tsx`                                 | Root application shell and public MVP landing placeholder.                                                                         |
| `apps/web/src/app/(protected)/layout.tsx`                                 | Protected shell; verifies a user server-side.                                                                                      |
| `apps/web/src/app/(protected)/dashboard/page.tsx`                         | Greeting, real active-project cards, and empty state.                                                                              |
| `apps/web/src/app/(protected)/projects/**`                                | Protected project list, creation, details, and loading states.                                                                     |
| `apps/web/src/app/(protected)/settings/profile/page.tsx`                  | Authenticated profile read/edit page.                                                                                              |
| `apps/web/src/proxy.ts`                                                   | Session refresh and redirect guard for `/dashboard`, `/settings`, and auth routes.                                                 |
| `apps/web/src/features/auth/{actions,schemas,server,result}.ts`           | Auth Server Actions, Zod schemas, user guards, and safe redirects.                                                                 |
| `apps/web/src/features/profile/{actions,schema}.ts`                       | Profile Server Action and editable-input schema.                                                                                   |
| `apps/web/src/features/projects/`                                         | Project Zod schema, action/service/error layers, forms, filters, cards, and actions UI.                                            |
| `packages/core/src/projects/`                                             | Project vocabulary and valid state transitions.                                                                                    |
| `packages/database/src/projects/project.repository.ts`                    | Typed project repository; all queries are owner-scoped.                                                                            |
| `packages/ai/src/{server,router,providers,config,usage,errors}/`          | Server-only provider-neutral Router, task routing/limits, adapters, output validation, and pricing.                                |
| `packages/database/src/ai-usage.ts`                                       | Trusted Supabase service-role adapter for AI request usage records.                                                                |
| `apps/web/src/features/interviews/`                                       | Interview Zod contracts, fixed server prompts, Server Actions, answer validation, and setup UI.                                    |
| `apps/web/src/app/(protected)/projects/[id]/setup/page.tsx`               | Protected project setup interview route.                                                                                           |
| `apps/web/src/app/(protected)/projects/[id]/roadmap/page.tsx`             | Owner-scoped Roadmap Engine route; reads persisted graph only and never generates on page load.                                    |
| `apps/web/src/app/(protected)/projects/[id]/learn/[nodeId]/page.tsx`      | Protected on-demand lesson and practice route for an available, in-progress, or passed accepted-roadmap node.                      |
| `apps/web/src/features/lessons/`                                          | Lesson Zod contract, focused prompt, reservation/generation actions, and readable lesson UI.                                       |
| `apps/web/src/features/practice/`                                         | Practice task/rubric Zod contracts, narrow prompt, reservation/submission actions, and adaptive task UI.                           |
| `apps/web/src/features/roadmaps/`                                         | Roadmap Zod contracts, prompts, AI/server actions, view mapping, and React Flow/mobile UI.                                         |
| `apps/web/src/app/auth/**`                                                | Signup, sign-in, confirmation, recovery, and password-update routes.                                                               |
| `apps/web/src/app/auth/confirm/callback/route.ts`                         | Exchanges/validates confirmation or recovery OTP and redirects safely.                                                             |
| `packages/database/src/{browser,server,middleware,env,profiles,types}.ts` | Typed Supabase clients, environment validation, session refresh, profile repository, types.                                        |
| `supabase/migrations/202607100001_create_profiles.sql`                    | `profiles` schema, grants, RLS policies, triggers, and backfill.                                                                   |
| `supabase/migrations/202607120001_create_learning_projects.sql`           | Project schema, indexes, grants, owner-only RLS, and `updated_at` trigger.                                                         |
| `supabase/migrations/202607120002_create_ai_requests.sql`, `20260713170000_add_evaluation_review_ai_request_task.sql`, `202607140001_complete_ai_request_observability.sql` | Private AI usage ledger, indexes, checks (including `evaluation_review`), service-role-only write access, and safe completion/HTTP/schema/prompt metadata. |
| `supabase/migrations/202607120003_create_project_interviews.sql`          | Interview state/profile storage, one-active-flow index, and owner-safe RLS policies.                                               |
| `supabase/migrations/202607120004_create_roadmaps.sql`, `202607140002_replace_roadmap_graph_atomically.sql`, `202607140003_add_ai_generation_terminal_metadata.sql` | Versioned roadmap graph tables, constraints, RLS, edge-cycle guard, transactional graph replacement, and AI terminal-generation metadata. |
| `supabase/migrations/202607130001_create_lessons.sql`                     | Versioned on-demand lesson storage, scope trigger, active-lesson constraint, and read-only RLS.                                    |
| `supabase/migrations/202607130002_create_practice_tasks.sql`              | Versioned practice tasks/submissions, scope triggers, size constraints, indexes, and read-only client RLS.                         |
| `supabase/migrations/202607130003_create_evaluations.sql`                 | Evaluation runs/final results, private objective-answer config, evaluation statuses, owner-safe RLS, and transactional unlock RPC. |
| `supabase/migrations/20260713160042_harden_learning_projects_authenticated_grants.sql` | Reasserts the restricted authenticated grants and owner policies for projects after production verification. |
| `supabase/migrations/20260713190000_fix_accept_roadmap_user_session.sql` | Replaces `accept_roadmap` with an authenticated SSR-session RPC, exact-version locking, owner/graph checks, idempotency, transactional activation, and safe domain errors. |
| `packages/ui/src/components/ui/`                                          | Shared shadcn/ui components; `magicui/dot-pattern.tsx` is the single Magic UI detail.                                              |
| `.env.example`, `railway.json`                                            | Environment-variable names and Railway build/deploy configuration.                                                                 |
| `.github/workflows/ci.yml`                                                | `quality-gate` CI workflow.                                                                                                        |
| `tests/unit/`, `tests/e2e/`, `supabase/tests/database/`                   | Unit, browser, and RLS test suites.                                                                                                |

## 6. Current Database

| Table                                           | Purpose, fields, relations                                                                                                                                                                                         | RLS and authenticated-user operations                                                                                                                                                                                                                                                           |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `public.profiles`                               | Private learner profile: `id`, `display_name`, `language`, `timezone`, `onboarding_status`, timestamps. `id` is a one-to-one FK to `auth.users.id` with `ON DELETE CASCADE`.                                       | RLS is enabled and forced. A user can select only their own row; can update only `display_name`, `language`, and `timezone` on their own row. They cannot insert, delete, alter `id`, or change `onboarding_status`.                                                                            |
| `public.learning_projects`                      | Learner-owned project: `id`, `user_id`, `title`, `raw_goal`, direction/level/hours, status, progress, lifecycle timestamps. `user_id` references `auth.users.id` with `ON DELETE CASCADE`.                         | RLS is enabled and forced. A user can select, insert, and update only rows where `user_id = auth.uid()`. The server action supplies the owner from its verified session; client inserts omit `status` and use the database `draft` default. `user_id` cannot be updated; permanent delete is not granted. App soft delete sets `deleted_at`, and normal repository queries exclude it.                                             |
| `public.ai_requests`                            | Trusted AI metadata ledger: request/user/project IDs, task/provider/model, status, token usage, estimated cost, latency, error code, pricing version, and timestamp. Prompts and model responses are never stored. | RLS is enabled and forced; `anon` and `authenticated` have no privileges. Only the server-side service-role adapter writes records. `request_id` is unique for idempotency.                                                                                                                     |
| `public.project_interviews`                     | Project setup interview: project/user IDs, lifecycle status, validated goal result, questions, user answers, learning profile, prompt version, and timestamps.                                                     | RLS is enabled and forced. An owner can read only interviews for their own projects and update only `answers` while questions are ready. Trusted server code writes AI results and lifecycle fields; the partial unique index permits only one `pending` or `questions_ready` flow per project. |
| `public.roadmaps`                               | Versioned learning-plan shell: project/user IDs, `draft`/`review`/`accepted`/`archived` status, title, description, estimate, trusted AI metadata, and acceptance timestamp.                                       | RLS is enabled and forced. Owners can read only their project roadmaps and edit title/description only while a version is editable. Trusted server code creates, archives, and persists generated versions.                                                                                     |
| `public.roadmap_nodes`                          | Topic-only graph nodes: outcome, difficulty, estimate, type, order/position, and sequential status.                                                                                                                | Owner-visible through the roadmap. Draft/review-only edits are constrained by grants and RLS; confirmation resets node state then exposes every node without a required prerequisite.                                                                                                           |
| `public.roadmap_edges`                          | Directed `required`/`recommended` dependencies between nodes in one roadmap.                                                                                                                                       | Owner-visible and draft/review-editable only. A database trigger rejects cross-roadmap references, self-links, and required dependency cycles.                                                                                                                                                  |
| `public.lessons`                                | Versioned structured lesson content for one accepted roadmap node: AI request metadata, provider/model, prompt, content, and lifecycle status.                                                                     | RLS is enabled and forced. Owners can read only lessons for their own projects; clients have no content write grants. A scope trigger binds lesson/project/roadmap/node/owner and one active ready-or-generating lesson is allowed per node.                                                    |
| `public.practice_tasks`                         | One active, versioned AI task per ready lesson: task/submission types, evaluation strategy, task content, rubric, passing score, prompt and request metadata.                                                      | RLS is enabled and forced. Owners can read only tasks on their projects; browser roles have no write grants. A scope trigger binds every task to its lesson/project/roadmap/node/owner; trusted server actions archive/regenerate versions.                                                     |
| `public.practice_submissions`                   | Learner answers for one practice task: attempt number, selected format, bounded text/code/structured/link fields, and lifecycle status.                                                                            | RLS is enabled and forced. Owners can read only their submissions; browser roles cannot insert or update. Trusted server actions validate format, task ownership, and task readiness before saving a draft or submitted answer.                                                                 |
| `public.evaluation_runs` / `public.evaluations` | Private primary/secondary/objective runs plus one idempotent final result per submission: criteria evidence, tool evidence, score, confidence, concise feedback, review reason, and unlock state.                  | Evaluation runs are service-role only. Owners can read final results only for their own submissions; the server is the sole writer and is the only component that can apply a pass/unlock.                                                                                                      |
| `public.practice_task_evaluation_configs`       | Server-only expected answers for objective checks.                                                                                                                                                                 | No browser grants; keeps answer keys out of the task payload and rubric UI.                                                                                                                                                                                                                     |

On `auth.users` creation, `handle_new_user_profile` creates the profile from `display_name` metadata. `set_profile_updated_at` updates `updated_at`. Both trigger functions are not executable by public/authenticated roles.

## 7. Authentication Flow

- Registration: `/auth/sign-up` validates with Zod and calls `supabase.auth.signUp`; it stores `display_name` in user metadata and redirects confirmation to `/auth/confirm/callback?next=/dashboard`.
- Email confirmation: `/auth/confirm` shows status. `/auth/confirm/callback` exchanges a PKCE `code` or verifies an allowed OTP type, then redirects only to an allow-listed internal path.
- Sign-in: `/auth/sign-in` uses password authentication and permits only `/dashboard`, `/settings/profile`, or `/auth/update-password` as `next` targets.
- Recovery: `/auth/forgot-password` sends a reset link to the same callback with `next=/auth/update-password`; `/auth/update-password` requires the recovered session before changing the password.
- Protected routes: `src/proxy.ts` refreshes sessions and redirects unauthenticated `/dashboard/**`, `/projects/**`, and `/settings/**` visits to sign-in. Protected Server Components call `requireUser` again before data access.
- Profile creation: the database trigger creates one `profiles` row for every new `auth.users` row; `/settings/profile` reads and updates it via the authenticated server client.
- Logout: protected UI invokes `signOutAction`, clears the local Supabase session, then redirects to `/auth/sign-in`.
- Project setup: `/projects/[id]/setup` verifies project ownership server-side. It starts no AI call on page load; an explicit user action reserves an interview, validates the goal with `goal_validation`, and later creates the profile with `interview_summary`.

## 8. Architecture Rules

- Keep UI, domain rules, and persistence separate: feature presentation or `packages/ui`; rules in `packages/core`; persistence in `packages/database`.
- Route files stay thin and consume package public APIs, never application routes from packages.
- UI must not issue direct database requests; server actions/components use the database package and authenticated server client. User-triggered ownership RPCs, including `accept_roadmap`, must use the cookie-bound SSR client, never the service-role client.
- Validate user-controlled inputs through Zod; treat future AI output as unknown and parse it with explicit Zod schemas.
- Never expose or use `SUPABASE_SERVICE_ROLE_KEY` in the browser. It is required only by explicit trusted server infrastructure, including the AI usage-store adapter.
- Before every future AI call, check usage, entitlement, and rate limits. Generate lessons on demand; unlock a next topic only after required practice passes validation.
- All model calls use `@learn2future/ai/server` and `AiRouter.execute`; task-specific server services supply prompts and an explicit Zod output schema. Routing/model IDs and pricing are server configuration, never UI input.
- Deterministic fallbacks are not an alternative AI route: `LearningProfileFallbackFactory`, `RoadmapFallbackFactory`, `LessonFallbackFactory`, and `PracticeFallbackFactory` run only after the allowed provider/fallback/repair path ends in a recoverable AI failure. Each factory calls its existing Zod schema before the normal persistence path. Roadmap fallback uses the same atomic graph RPC and remains draft-editable; lesson/practice use `fallback_ready`, reuse that saved version on reopening, and show a concise reserve-material notice.
- Roadmap generation is an explicit user action after a completed learning profile, never a page-load side effect. `roadmap_generation` runs through `AiRouter`, validates a strict 8–12-node transport schema, then validates graph rules (unique nodes, valid references, no required cycles) before transactional persistence. In free mode, every structured task uses the fixed capability-checked Nemotron free endpoint first and capability-filtered `openrouter/free` second; Hunyuan is excluded from structured routing. `ROADMAP_REVIEW_ENABLED=true` enables the paid-flow seam: generation -> `roadmap_review` -> corrected persisted result; Free uses generation only.
- A draft can be edited with server actions; accepted versions are immutable. Explicit regeneration archives the prior version and creates a new one. `accept_roadmap(p_roadmap_id)` locks and verifies the exact roadmap/project/owner from `auth.uid()`, rejects stale versions, is idempotent for an accepted version, validates nonempty graph state, then atomically accepts it, activates the project, and unlocks nodes without required prerequisites.
- React Flow keeps node movement in local controlled state. Canvas positions are persisted only by the small position action after `onNodeDragStop` (250 ms per-node debounce), never on `onNodesChange`; node types are stable/memoized, fit runs once per roadmap, edges are static, and only visible canvas elements render.
- Lesson generation uses only `lesson_generation` through `AiRouter`. It reserves a persistent row and request ID first, reuses ready content, marks failures, and archives a ready version only after explicit reasoned regeneration. Successful first opening changes only `available` to `in_progress`; it never unlocks another node.
- Practice generation uses only `practice_generation` through `AiRouter`, with the project goal/profile, current node outcome, current lesson, passed topics, and allowed response formats. Its one strict rubric contract is `{ criteria: 2–6 unique criteria with required evidence and weights totalling 100, passingScore: 50–100 }`; the task-level score is derived only from that rubric. JSON/Zod failures emit safe rubric shape diagnostics and receive one strict repair attempt before the next compatible model or `PracticeFallbackFactory`. Fallback tasks are persisted as `fallback_ready` with `generation_metadata.fallbackUsed = true` and can be submitted normally.
- Evaluation is invoked immediately after a server-side submission through `answer_evaluation`; `evaluation_review` runs only when confidence is low, score is near the threshold, required evidence is ambiguous, objective evidence conflicts, the strategy requires it, or a review is requested. Both outputs are Zod-validated and can receive one strict repair attempt; server normalization caps scores, enforces rubric totals/required criteria/passing score, and reconciliation never passes a serious conflict. An atomic service-only claim prevents duplicate evaluator runs, and an infrastructure failure preserves the answer as `evaluation_failed` for retry without marking it incorrect. ObjectiveAnswerTool produces evidence only; `code_execution`, `formula_check`, `file_analysis`, and `image_analysis` return typed `tool_unavailable` results until feature flags enable implementations. A passed final evaluation invokes the transactional `apply_evaluation_unlock` RPC, which marks the current node passed and unlocks nodes whose required (not recommended) prerequisites have passed.
- The project setup flow uses exactly two principal AI calls: `goal_validation` produces goal feedback and 3–5 questions, and `interview_summary` produces the learning profile. Existing `pending`, `questions_ready`, or `completed` records are returned without another call; retry is an explicit action after failure.
- Do not change unrelated modules or add speculative abstractions/dependencies; do not mask TypeScript errors with `any`, `@ts-ignore`, or weaker strictness.
- Build UI with shared shadcn/ui components/tokens. Use Magic UI only for a focused premium detail.
- Preserve keyboard access, focus, semantics, responsiveness, and reduced-motion behavior. After UI changes, check desktop, mobile, and browser console using Playwright MCP.

## 9. Environment Variables

| Variable                                                                | Required                      | Visibility       | Purpose                                                                       |
| ----------------------------------------------------------------------- | ----------------------------- | ---------------- | ----------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`                                              | Yes for Supabase/auth; public | Browser + server | Supabase project URL.                                                         |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY`                                         | Yes for Supabase/auth; public | Browser + server | Supabase anonymous key for RLS-scoped clients.                                |
| `APP_URL`                                                               | Yes for server auth/readiness | Server-only      | Canonical origin for allow-listed auth callback URLs.                         |
| `SUPABASE_SERVICE_ROLE_KEY`                                             | Required for trusted AI usage | Server-only      | Creates the service-role client used by the AI usage adapter.                 |
| `OPENAI_API_KEY`                                                        | Optional until configured     | Server-only      | OpenAI adapter credential for the AI Router.                                  |
| `OPENROUTER_API_KEY`                                                    | Optional until configured     | Server-only      | OpenRouter adapter credential for the AI Router.                              |
| `AI_KILL_SWITCH`                                                        | Yes when AI is configured     | Server-only      | `true` disables all AI calls immediately.                                     |
| `AI_MAX_USER_REQUESTS_PER_DAY`, `AI_MAX_OUTPUT_TOKENS`, `AI_TIMEOUT_MS` | Yes when AI is configured     | Server-only      | Per-user request cap, output cap, and provider timeout.                       |
| `AI_MAX_GLOBAL_DAILY_BUDGET_USD`, `AI_MAX_ESTIMATED_REQUEST_COST_USD`   | Yes when AI is configured     | Server-only      | Global daily budget guard and pre-call worst-case reservation.                |
| `AI_ROUTING_RULES`                                                      | Yes when AI is configured     | Server-only      | JSON mapping each AI task type to primary/fallback provider and model.        |
| `AI_MODEL_PRICING`                                                      | Yes when AI is configured     | Server-only      | JSON model-price map plus `pricingVersion`; keys are `provider:model`.        |
| `ALPHA_MODE`, `ALPHA_ALLOWED_EMAILS`                                    | Yes for closed Alpha          | Server-only      | Enables server-side allowlist access; sign-in and recovery remain public.     |
| `AI_RELIABILITY_MODE`                                                   | Yes for AI configuration      | Server-only      | `stable` requires configured structured-capable routes; `free_alpha` uses an exact-catalogue-checked Nemotron + `openrouter/free` structured pool and an independent text pool. |
| `AI_PROVIDER_MODE`                                                      | Legacy compatibility           | Server-only      | `openrouter_free` maps to `free_alpha` if `AI_RELIABILITY_MODE` is omitted. |
| `OPENROUTER_ROADMAP_PRIMARY_MODEL`, `OPENROUTER_FREE_ROUTER_MODEL`    | Optional Alpha overrides       | Server-only      | Configurable fixed structured free primary model for roadmap/lesson/practice/evaluation and capability-filtered free-router fallback. |
| `AI_ENABLED`, `OPENROUTER_ENABLED`                                      | Yes for Alpha configuration   | Server-only      | Enables AI globally; in standard mode, enables OpenRouter only when its key exists. Free mode activates OpenRouter whenever its key exists. |
| `RAILWAY_ENVIRONMENT_NAME`                                              | Optional; Railway-injected    | Server-only      | Deployment environment metadata; not read by application code.                |
| `RAILWAY_GIT_COMMIT_SHA`                                                | Optional; Railway-injected    | Server-only      | Deployment commit metadata; not read by application code.                     |

Never commit values from `.env.local`, service-role keys, or any secret.

## 10. Development Commands

| Command                                                              | Purpose                                                                  |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| `pnpm install`                                                       | Install workspace dependencies (Node 22+, pnpm 11+).                     |
| `pnpm dev`                                                           | Run the web app in development mode.                                     |
| `pnpm lint`                                                          | Run ESLint for workspaces.                                               |
| `pnpm typecheck`                                                     | Run strict TypeScript checks.                                            |
| `pnpm test`                                                          | Run Vitest unit tests.                                                   |
| `pnpm build`                                                         | Production build and standalone static-asset preparation.                |
| `pnpm test:e2e`                                                      | Run Playwright smoke tests against the production build.                 |
| `pnpm test:auth`                                                     | Build and run the critical auth E2E test against local Supabase/Mailpit. |
| `pnpm test:rls`                                                      | Run local Supabase database/RLS tests.                                   |
| `pnpm validate`                                                      | Run typecheck, lint, unit tests, build, then smoke tests.                |
| `pnpm supabase:start` / `pnpm supabase:reset` / `pnpm supabase:stop` | Start, reset migrations, or stop local Supabase (Docker required).       |

Run `pnpm exec playwright install chromium` once before Playwright if Chromium is not installed.

## 11. Testing Status

- Vitest covers foundation contracts: scope constants, AI Zod parsing, and public/server environment validation.
- `tests/unit/ai-router.test.ts` covers configured model selection, structured validation, invalid output, timeout, retry/fallback, user limit, kill switch, cost calculation, metadata-only usage logging, and server-only secret boundaries using mock providers.
- `tests/unit/interviews.test.ts` covers valid/broad/unrealistic/Russian-normalized goals, question and answer contracts, learning profile output, two-call mock flow, invalid output, and unavailable provider handling.
- Vitest covers auth/profile schemas, project validation/state transitions, and safe redirect allow-listing.
- Playwright smoke tests cover the public shell, console errors, desktop/mobile layout, and `/api/health` plus `/api/ready` with valid configuration.
- The auth Playwright scenario covers protection, registration/confirmation, profile update, logout, invalid/valid login, recovery, and password reset; it is enabled by `pnpm test:auth` with local Supabase and Mailpit.
- pgTAP tests cover profile/project triggers, owner-only visibility/update, owner spoofing denial, authenticated self-insert with the database `draft` default, guest denial, soft-delete permission, and project interview answer-only access.
- The local Auth E2E flow covers project validation, create, edit, pause, archive/restore, and soft delete when Supabase and Mailpit are running.
- Playwright MCP verified no horizontal overflow at 390, 768, and 1440 px and no browser console errors in the available unauthenticated build. Full authenticated setup/RLS execution requires local Supabase/Docker.
- `tests/unit/roadmaps.test.ts` covers valid/invalid mock-AI generation, markdown-fenced JSON cleanup, bounded repair, unavailable-primary fallback, duplicate nodes, invalid edges/cycles, idempotent page reads, edit graph validation, and first-node unlocking. `tests/unit/openrouter-provider.test.ts` covers strict schema payloads, required parameters, Response Healing, content arrays, empty content, and truncation without real provider calls. `supabase/tests/database/roadmaps_rls.test.sql` covers owner isolation and spoofing protection when local Supabase is running.
- `supabase/tests/database/roadmap_acceptance.test.sql` covers authenticated exact-roadmap acceptance, `auth.uid()`, owner denial, idempotency, atomic project activation, and initial-node unlocking when local Supabase is running.
- Playwright smoke tests pass at 390, 768, and 1440 px for the public shell with no browser-console errors. Authenticated roadmap/evaluation/RLS execution requires the local Supabase database.
- After the reliability-router update, local typecheck and unit tests (63 passed, one live-provider test skipped) pass. Production migration `add_ai_generation_terminal_metadata` is applied and schema-verified; authenticated E2E, live canary, and production smoke remain pending, so do not claim alpha stabilization before they pass. Local commands ran on Node 24 with a package-engine warning; production is pinned to Node 22.
- `tests/unit/lessons.test.ts` covers mock lesson generation, malformed output, provider failure, content reuse without a provider call, and restricted regeneration reasons. Full RLS/authenticated lesson flow requires local Supabase/Docker.
- `tests/unit/practice.test.ts` covers mock task generation, invalid AI/rubric contracts, reuse without a provider call, and bounded text/code submission contracts. `supabase/tests/database/practice_rls.test.sql` covers task/submission ownership visibility and denies client-side rubric or submission writes when local Supabase is running.
- `tests/unit/deterministic-fallbacks.test.ts` covers unit contracts for all four deterministic factories and persistence-read integration contracts for the profile, transactional roadmap graph, lesson, and practice task. It verifies Russian reserve content, all supported roadmap tracks, valid graph structure, `fallback_ready` reloads, the universal 40/30/20/10 practice rubric, and the passing score.
- `tests/unit/ai-pipeline-failure-matrix.test.ts` verifies the complete recoverable/non-recoverable fallback boundary, malformed JSON handling, and duplicate request-ID rejection. `tests/unit/mock-ai-e2e-sequences.test.ts` runs ten sequential mock-only AI pipeline flows (90 task executions) without external APIs. `supabase/tests/database/roadmap_graph_transaction.test.sql` verifies that an invalid edge aborts `replace_roadmap_graph` with no partial nodes or edges. Playwright now includes `desktop-chromium`, which is required by the authenticated flow; running that flow and pgTAP still requires a live local Supabase/Docker stack.
- `tests/unit/evaluation-engine.test.ts` covers AI-only normalization, objective multiple-choice/classification/partial matches, required and score pass guards, secondary-review triggers, evaluator conflict reconciliation, and typed unavailable-tool fallback. Evaluation calls use the existing mock-provider approach in automated tests.
- Production deployment `dpl_4xFVM3RuwmuYC3o67vKhHHwsHCwe` is READY on `https://learn2future-alpha.vercel.app` from `codex/alpha-infrastructure` commit `f61152bc2953f190c6cd3cfff275bd4ba4a86f3e`; deployment-scoped health/readiness returned 200 and its runtime logs contained two 200 requests with no error/fatal records. A bounded live AI flow and full authenticated browser journey still require credentials for an approved alpha test account.

## 12. Known Issues and Technical Debt

- `onboarding_status` is intentionally server-controlled, but no onboarding workflow updates it yet.
- Roadmap regeneration retains the prior version as archived; a future revision UI could expose archived version history directly.
- Source is versioned in the private `ArturKamnev/Learn2Future` repository on `codex/alpha-infrastructure`; its Vercel deployment uses the verified workspace build configuration.
- Production advisor INFO for `ai_requests`, `evaluation_runs`, and `practice_task_evaluation_configs` is intentional: browser roles have no grants or policies on these service-only tables. Fresh-schema unused-index INFO and non-blocking duplicate roadmap-read policy performance warnings remain for later observation.
- `202607140001_complete_ai_request_observability.sql`, `20260713170000_add_evaluation_review_ai_request_task.sql`, `202607140002_replace_roadmap_graph_atomically.sql`, `202607140003_add_ai_generation_terminal_metadata.sql`, `202607140004_harden_practice_evaluation_flow.sql`, `202607140005_add_practice_submission_idempotency.sql`, and `202607140006_backfill_practice_fallback_metadata.sql` are applied in production. The latest migrations add and backfill task fallback metadata, validate ready-task rubric persistence, permit the final `secondary_review` status, provide a service-only atomic evaluation claim, and enforce an immutable user/task/attempt idempotency key. The `ai_requests` RLS-without-policy advisor INFO is intentional because browser roles have no table grants; Auth leaked-password protection remains a separate WARN to enable in Supabase Auth settings.
- `accept_roadmap` intentionally remains a `SECURITY DEFINER` RPC callable only by `authenticated`: it needs to transition immutable roadmap rows, but checks `auth.uid()`, exact ownership, status, project state, graph state, and version inside one transaction. Supabase reports this intentional grant as a security-advisor WARN; the existing service-only-table INFOs and leaked-password-protection WARN remain separate follow-ups.

## 13. Next Development Task

Build Quotas, Billing, and Analytics: introduce server-side entitlements/rate quotas for AI usage, billing seams, and privacy-preserving product/evaluation quality analytics.

## 14. Instructions for Future Agents

1. Before starting, read `AGENTS.md` and `CONTEXT.md`.
2. Check whether `CONTEXT.md` still matches the code involved in the task.
3. Do not reread the whole repository unless necessary.
4. Open only files relevant to the current task.
5. Do not modify unrelated modules.
6. After work, update only the affected sections of `CONTEXT.md`.
7. Do not grow this file without a concrete need.
