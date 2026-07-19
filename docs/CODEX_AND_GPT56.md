# Codex and GPT-5.6 evidence

## Codex-assisted work

| Problem                       | Codex role                                                         | Human decision                                                | Result and evidence                                                                                                        |
| ----------------------------- | ------------------------------------------------------------------ | ------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Fragile structured AI calls   | Trace routing, simplify retries, prepare safe refactor             | Keep one application-owned request and deterministic fallback | [`#11`](https://github.com/ArturKamnev/Learn2Future/pull/11), `packages/ai/src/router/ai-router.ts`                        |
| Runtime operations            | Examine deployment/configuration state and migration compatibility | Publish only after matching Production deployment             | `apps/web/src/features/ai/runtime-config.ts`, `supabase/migrations/20260718180755_stabilize_ai_runtime_single_request.sql` |
| Admin control plane           | Shape versioned configuration and safe server boundaries           | Retain RLS/service-only access                                | [`#9`](https://github.com/ArturKamnev/Learn2Future/pull/9)                                                                 |
| Auth and product presentation | Iterate design and verify browser behavior                         | Preserve existing flows and Russian-first language            | [`#8`](https://github.com/ArturKamnev/Learn2Future/pull/8)                                                                 |
| Release engineering           | Diagnose CI, Preview, readiness and PR sequence                    | Merge only after green checks                                 | [`#11`](https://github.com/ArturKamnev/Learn2Future/pull/11)                                                               |

Codex provided analysis and implementation support; the human owner retained decisions about scope, production release, credentials, and external changes. No private transcript or chain-of-thought is stored here.

## Primary Codex session

**Primary Codex `/feedback` Session ID: TODO — owner must provide before submission.**

## GPT-5.6

**Critical submission blocker: meaningful GPT-5.6 integration is not present.**

The repository contains an optional Direct OpenAI Responses API adapter at `packages/ai/src/providers/openai-provider.ts`, constructed only when `OPENAI_DIRECT_ENABLED=true` and `OPENAI_API_KEY` are configured (`packages/ai/src/server.ts`). The deployed route is OpenRouter-based; audit found no `gpt-5.6` model identifier, route, or production configuration.

Therefore this repository does not claim GPT-5.6 powers Waypoint. If added later, document the model route, task input, strict output schema, server-side validation, fallback behavior, and user value before changing this statement.
