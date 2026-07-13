# Learn2Future

Production-oriented foundation for an AI mentor that teaches sequentially: a learner sets a goal, agrees on a roadmap, practices, receives validation, and only then advances. The current platform includes password authentication and a private learner profile, but intentionally contains no courses, lessons, roadmap generation, billing, or AI calls.

## Stack

Next.js 16 App Router, React 19, strict TypeScript, pnpm workspaces, Turborepo, Tailwind CSS 4, shadcn/ui, one static Magic UI background detail, Supabase SSR clients, Zod, Vitest, Playwright, Railway, and GitHub Actions.

## Local setup

Requirements: Node.js 22+ and pnpm 11+.

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

On Windows PowerShell, use `Copy-Item .env.example .env.local`. The web app is available at `http://localhost:3000`. The UI can render without Supabase credentials, while `/api/ready` correctly returns `503` until valid public Supabase configuration is present.

## Commands

| Command             | Purpose                                                 |
| ------------------- | ------------------------------------------------------- |
| `pnpm dev`          | Start the web app in development mode                   |
| `pnpm build`        | Create the production build                             |
| `pnpm start`        | Start the production server (uses Railway `PORT`)       |
| `pnpm typecheck`    | Check every workspace with strict TypeScript            |
| `pnpm lint`         | Run flat ESLint config, including cycle detection       |
| `pnpm test`         | Run Vitest unit tests                                   |
| `pnpm test:e2e`     | Run Playwright smoke tests against the production build |
| `pnpm test:rls`     | Run profile RLS tests against local Supabase            |
| `pnpm test:auth`    | Run the critical auth flow against Supabase and Mailpit |
| `pnpm validate`     | Run the complete local quality sequence                 |
| `pnpm format:check` | Verify Prettier formatting                              |

Playwright requires its Chromium binary once: `pnpm exec playwright install chromium`.

For Auth development, Docker must be running. Use `pnpm supabase:start`, copy the local API URL and anon key into `.env.local`, then run `pnpm supabase:reset`. Local confirmation and recovery messages are available in Mailpit at `http://127.0.0.1:54324`.

## Repository map

- `apps/web` — deployable Next.js application and HTTP endpoints;
- `packages/ui` — shadcn components, design tokens, and one Magic UI pattern;
- `packages/database` — Supabase clients, profile types/repository, environment schemas, and auth session refresh;
- `packages/core` — framework-independent domain vocabulary;
- `packages/ai` — future AI Router boundary and mandatory Zod parsing primitive;
- `packages/billing` — future provider abstraction, explicitly disabled for this phase;
- `packages/config` — shared strict TypeScript and ESLint configuration;
- `tests` — cross-workspace unit and browser smoke tests;
- `docs` — product scope, architecture, environments, and ADRs.

Start with [architecture overview](docs/architecture/overview.md), [MVP scope](docs/product/mvp-scope.md), and [contributing rules](CONTRIBUTING.md).
Auth flow and hosted Supabase settings are documented in [authentication.md](docs/architecture/authentication.md).

## Runtime probes

- `GET /api/health` is a dependency-free liveness probe.
- `GET /api/ready` validates required runtime configuration without exposing secret values.

## Deployment

Railway builds from the repository root with `pnpm build` and starts with `pnpm start`. Detailed staging and production setup is in [environments.md](docs/architecture/environments.md). Never commit real values from `.env.local`.
