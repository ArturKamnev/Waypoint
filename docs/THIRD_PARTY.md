# Third-party software and assets

| Area          | Used technology / source                     | Notes                                        |
| ------------- | -------------------------------------------- | -------------------------------------------- |
| Web app       | Next.js, React, TypeScript                   | Application framework                        |
| Data and auth | Supabase, PostgreSQL, `@supabase/ssr`        | Auth, database, RLS                          |
| AI            | OpenRouter; optional Direct OpenAI adapter   | Provider credentials stay server-only        |
| Validation    | Zod                                          | Structured input/output validation           |
| UI            | Tailwind CSS, shadcn/ui, Lucide, next-themes | Components and presentation                  |
| Hosting       | Vercel                                       | Git-driven Preview and Production deployment |
| Tests/tooling | Vitest, Playwright, pnpm, Turborepo          | Development and CI tooling                   |

Package licenses are governed by each dependency’s published license and lockfile provenance. The repository does not assert ownership of third-party package code.

The Waypoint logo and auth background assets under `apps/web/public/` are project assets. Documentation screenshots in `docs/assets/` are captured from Waypoint Production and contain no test credentials. No Singularity or other external-project source code was identified in the tracked application files during this preparation audit.
