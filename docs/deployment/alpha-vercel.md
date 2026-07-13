# Learn2Future Alpha on Vercel

## Architecture

The Alpha uses Vercel for the complete Next.js application: Server Components, Server Actions, Route Handlers, the AI Router, and the Evaluation Engine. Supabase provides PostgreSQL and Auth; no Railway backend is used.

- Supabase project: `Learn2Future Alpha` (`ejxuvqkebovjcrmvmram`, `eu-central-1`)
- Vercel project: `learn2future-alpha`
- Production URL: `https://learn2future-alpha.vercel.app`
- Source repository: private `ArturKamnev/Learn2Future`

## Environment variables

Configure the following in Vercel for Production and Preview. Keep values out of source control.

```text
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
APP_URL
SUPABASE_SERVICE_ROLE_KEY
OPENAI_API_KEY
OPENROUTER_API_KEY
ALPHA_MODE
ALPHA_ALLOWED_EMAILS
AI_ENABLED
AI_PROVIDER_MODE                   # `openrouter_free` for the Alpha free mode
OPENROUTER_ENABLED
AI_KILL_SWITCH
AI_MAX_USER_REQUESTS_PER_DAY
AI_MAX_OUTPUT_TOKENS
AI_MAX_GLOBAL_DAILY_BUDGET_USD
AI_MAX_ESTIMATED_REQUEST_COST_USD
AI_TIMEOUT_MS
AI_ROUTING_RULES
AI_MODEL_PRICING
```

`APP_URL` is `https://learn2future-alpha.vercel.app`. Alpha uses `AI_PROVIDER_MODE=openrouter_free`: every task is sent to OpenRouter's `openrouter/free` router, with a second independently-routed free fallback. This mode activates OpenRouter whenever its key is present and does not use the OpenAI provider. Set `AI_ENABLED=true`, `AI_KILL_SWITCH=false`, and add `SUPABASE_SERVICE_ROLE_KEY`; the last variable is required to write every successful and failed AI operation to `ai_requests`.

After changing any Vercel server environment value, create a new production deployment. Existing deployments retain the environment values they were built with.

## Deploy and rollback

Deploy from the repository root with Node 22 and pnpm 11. The Vercel project uses the root workspace install/build commands and `apps/web/.next` as its Next.js output directory, declared in `vercel.json`; do not override it with `.` in the Vercel Project Settings.

For rollback, promote the latest known-good production deployment in the Vercel dashboard. Do not alter database migrations during a rollback.

## Supabase Auth URLs

Set the Supabase Site URL to `https://learn2future-alpha.vercel.app`.

Allow these callback URLs:

```text
http://localhost:3000/auth/confirm/callback
https://learn2future-alpha.vercel.app/auth/confirm/callback
```

The same callback is used by email confirmation and password recovery.

## Emergency AI shutdown

Set `AI_KILL_SWITCH=true` in Vercel and redeploy. This disables new AI Router calls without granting any browser-side access.
