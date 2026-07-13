# @learn2future/ai

Server-side provider-neutral AI Router. Import `@learn2future/ai/server` only from trusted server code; that entry is protected with `server-only` and constructs adapters for OpenAI and OpenRouter from server environment variables.

`AiRouter.execute` routes an internal task request, enforces limits before calling a provider, makes at most one retry per candidate, falls back once, parses JSON, validates the supplied Zod schema, and records metadata through an injected `AiUsageStore`. It never persists prompts or model responses. Prompt construction remains task-specific and belongs in future server services.

Model identifiers, routing rules, pricing, limits, and the kill switch are configuration, not business logic. See ADR 004 and `.env.example`.
