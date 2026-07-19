# Waypoint

> An AI learning mentor that unlocks the next topic only after practical mastery.

![Waypoint cover](docs/assets/cover.png)

[Live demo](https://learn2future-alpha.vercel.app) · Demo video _(to be added before submission)_ · [Build Week submission](docs/BUILD_WEEK_SUBMISSION.md) · [Russian README](README.ru.md)

Waypoint is the current product name. **Learn2Future** is the historical repository name.

## In brief

A learner sets a goal, answers a short mentor interview, and receives a personal learning path. Lessons are generated only when needed; practical work is evaluated against a rubric, and the server unlocks the next topic only after the required work passes.

Traditional courses are one-size-fits-all, while generic text generation does not verify learning. Waypoint keeps one visible, checkable learning loop:

```mermaid
flowchart LR
  G[Goal] --> I[Interview] --> P[Personal path] --> L[Lesson]
  L --> R[Practice] --> E[Evaluation] --> N[Next topic]
```

## What judges can try

`Create an account → choose a goal → answer mentor questions → review a path → study a lesson → complete practice → receive an evaluation → unlock the next stage.`

See the 3–5 minute [judge quickstart](docs/JUDGE_QUICKSTART.md) and the [video script](docs/DEMO_SCRIPT.md).

## Key capabilities

- AI interview and personalized learning path
- On-demand lesson generation, not pre-generated courses
- Universal practice tasks and rubric-based evaluation
- Server-side pass/fail and progression decisions
- Russian-first learner experience
- Resilient AI runtime: strict schemas, domain validation, deterministic fallback, and one application-owned request per learner action
- Administrative AI control plane

## Architecture

```mermaid
flowchart TB
  Web[Next.js / React] --> Auth[Supabase Auth]
  Web --> DB[(Supabase PostgreSQL + RLS)]
  Web --> Runtime[AI Runtime]
  Runtime --> OR[OpenRouter]
  Runtime --> Validate[Strict schema + Zod + domain validation]
  Validate --> Flow[Learning, lesson, practice, evaluation engines]
```

The detailed design, security boundaries, deployment, and evaluation rules are in [ARCHITECTURE.md](docs/ARCHITECTURE.md).

## GPT-5.6

**Submission blocker: meaningful GPT-5.6 integration is not yet present.** The repository has an optional Direct OpenAI Responses adapter, but no GPT-5.6 model route is configured or used in the deployed product. This is documented honestly in [CODEX_AND_GPT56.md](docs/CODEX_AND_GPT56.md).

## Codex

Codex was used for architecture planning, AI Runtime stabilization, production diagnostics, Supabase migrations, UI/auth work, release verification, and this documentation pass. Evidence and human decisions are documented in [CODEX_AND_GPT56.md](docs/CODEX_AND_GPT56.md) and [NEW_WORK_DURING_BUILD_WEEK.md](docs/NEW_WORK_DURING_BUILD_WEEK.md).

## Tech

Next.js 16 · React 19 · TypeScript · Supabase · PostgreSQL · OpenRouter · Zod · shadcn/ui · Vercel

## Quick start

Requires Node.js 22.x and pnpm 11.11.0.

```bash
git clone https://github.com/ArturKamnev/Learn2Future.git
cd Learn2Future
pnpm install --frozen-lockfile
cp .env.example .env.local
pnpm dev
```

PowerShell: `Copy-Item .env.example .env.local`. Create a Supabase project, set the public URL and anon key, then use the tracked migrations in `supabase/migrations/` for a local Supabase environment. See [JUDGE_QUICKSTART.md](docs/JUDGE_QUICKSTART.md) for the short path.

| Variable                        | Required                          | Scope       | Purpose                                             |
| ------------------------------- | --------------------------------- | ----------- | --------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`      | Yes                               | Client-safe | Supabase project URL                                |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes                               | Client-safe | Supabase public client key                          |
| `APP_URL`                       | Yes                               | Server      | Allowed auth callback origin                        |
| `SUPABASE_SERVICE_ROLE_KEY`     | For trusted AI/runtime operations | Server-only | Service-side persistence and control plane          |
| `OPENROUTER_API_KEY`            | When AI is enabled                | Server-only | OpenRouter provider credential                      |
| `OPENAI_API_KEY`                | Optional                          | Server-only | Optional direct OpenAI adapter; disabled by default |

Additional documented controls are in [.env.example](.env.example). Never commit `.env.local`.

## Verification

```bash
pnpm typecheck
pnpm build
```

## Current limitations

- Alpha-stage product; interface is currently Russian-first.
- Free AI models can be unstable.
- Some evaluation modes need further verification before wider use.
- Paid plans are not available.

## Build Week

- [Submission draft](docs/BUILD_WEEK_SUBMISSION.md)
- [New work during Build Week](docs/NEW_WORK_DURING_BUILD_WEEK.md)
- [Codex and GPT-5.6 evidence](docs/CODEX_AND_GPT56.md)
- [Submission checklist](docs/SUBMISSION_CHECKLIST.md)

## Access and license

This is a private repository. It is intended to be shared with official judging accounts; no public license is asserted.
