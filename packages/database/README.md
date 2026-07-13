# @learn2future/database

Typed Supabase boundary. It exposes environment validation and generated-style database types from the root export, plus runtime-specific clients from explicit subpaths:

- `@learn2future/database/browser` — singleton browser client;
- `@learn2future/database/server` — cookie-aware Server Component/Route Handler client;
- `@learn2future/database/middleware` — response-preserving client for the future Next.js proxy.

The `profiles` table is represented by generated-style types and an owner-scoped repository. Auth session refresh is exposed through the middleware subpath and invoked by `apps/web/src/proxy.ts`. The repository never accepts an owner id from form input, and editable profile fields deliberately exclude `id` and `onboarding_status`.

The service-role key remains server-only and is not required by browser auth, profile reads, or profile updates. Future account deletion can be added as a separate privileged server service without changing the existing Auth UI contracts.
