# Architecture

## System overview

```mermaid
flowchart TB
  Browser[Browser] --> Next[Next.js App Router]
  Next --> Auth[Supabase Auth]
  Next --> Actions[Server Actions / Route Handlers]
  Actions --> DB[(Supabase PostgreSQL)]
  Actions --> AI[AI Runtime]
  AI --> OR[OpenRouter]
  DB --> RLS[Row-level security]
```

The monorepo keeps presentation in `apps/web` and `packages/ui`, domain vocabulary in `packages/core`, persistence in `packages/database`, and the AI routing boundary in `packages/ai`.

## Learning lifecycle

```mermaid
flowchart LR
  Goal --> Interview --> Profile --> Roadmap --> Lesson --> Practice --> Submission --> Evaluation --> Unlock
```

Roadmaps are confirmed before activation. Lessons and practice tasks are generated lazily. The evaluation engine stores a final assessment and triggers unlocking transactionally only when rubric and required-criterion rules pass.

## Frontend and backend

Next.js App Router supplies public, authenticated, and admin layouts. Feature actions are thin server-side orchestration points; repositories use typed Supabase clients. Auth sessions use Supabase SSR cookies. The dashboard, learning interface, and admin control center consume feature/public package APIs rather than routes from packages.

## AI Runtime

```mermaid
sequenceDiagram
  participant A as Learner action
  participant R as AI Runtime
  participant O as OpenRouter
  participant V as Zod + domain rules
  A->>R: structured task
  R->>O: one completion request + ordered models
  O-->>R: candidate response
  R->>V: JSON schema, Zod, domain and language checks
  V-->>R: validated result or failure
  R-->>A: persisted result or deterministic fallback
```

The task registry and routing configuration define allowed work. Structured outputs use strict JSON Schema and provider-required parameters; parsed output is then validated locally with Zod and domain rules. Usage/entitlement checks happen before each AI call. The deployed single-request rule means application code does not perform repair, translation, compact retry, or secondary evaluation calls. OpenRouter can choose ordered candidates inside its one request. Idempotency, request logging, timeouts, and deterministic fallbacks protect the learner flow.

## Evaluation engine

Objective tools may check deterministic formats without AI. For AI evaluation, the model returns criterion evidence in a constrained schema; server code calculates weighted scores, pass/fail, and unlock eligibility. The client never decides progression.

## Security and deployment

Secrets stay server-only; public Supabase values are intentionally browser-safe. Service-role clients are server infrastructure only. PostgreSQL RLS scopes user records. Logs avoid credentials and raw sensitive responses. GitHub creates Preview deployments; merges to `main` create Vercel Production deployments. Supabase migrations are tracked separately and are not run by the documentation CI. See [PRIVACY_AND_SAFETY.md](PRIVACY_AND_SAFETY.md).
