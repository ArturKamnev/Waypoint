# Environments and Railway deployment

## Local

Copy `.env.example` to `.env.local` and replace public Supabase placeholders when a project exists. `pnpm dev` starts the application. Liveness works without Supabase configuration; readiness returns `503` for missing or malformed required values.

Auth callback URLs are built from `APP_URL`. For local integration tests, run `pnpm supabase:start`, `pnpm supabase:reset`, `pnpm test:rls`, and `pnpm test:auth` with Docker available.

## Staging

Create a Railway service from the repository root and a separate staging Supabase project. Configure:

- `NEXT_PUBLIC_SUPABASE_URL`;
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`;
- `APP_URL` as the canonical HTTPS application origin;
- `SUPABASE_SERVICE_ROLE_KEY` only when a future privileged operation, such as account deletion, is explicitly implemented.

In Supabase Auth settings, set the Site URL to `APP_URL`, allow `${APP_URL}/auth/confirm/callback`, require email confirmation, and configure production SMTP. The service-role key is not used by signup, sign-in, recovery, or profile editing.

Railpack installs with the lockfile, runs `pnpm build`, and starts `pnpm start`. The build copies Next.js static assets into the standalone artifact, and start executes its generated `server.js`. Railway probes `/api/health`. Add an external release check for `/api/ready` so configuration failures are visible without conflating them with process liveness.

## Production

Use a separate Railway environment and Supabase project. Copy configuration by name, never by sharing staging credentials. Restrict production deploys to the protected default branch after the required `quality-gate` check. Review logs and both probes after deployment, then perform the landing smoke test.

## Build-time public variables

Next.js embeds `NEXT_PUBLIC_*` values during `pnpm build`; provide the correct per-environment values to the Railway build. A built artifact must not be promoted across environments if those values differ. Server-only variables remain runtime values and must never carry the public prefix.

Rollback uses Railway's prior successful deployment. Database schema rollback is out of scope until migrations exist.
