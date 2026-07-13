# Repository structure

```text
learn2future/
├── apps/
│   └── web/                 # Next.js App Router deployment unit
├── packages/
│   ├── ui/                  # shadcn primitives and design tokens
│   ├── database/            # Supabase clients, env schemas, generated types
│   ├── core/                # framework-independent domain vocabulary
│   ├── ai/                  # AI boundary and Zod output parsing
│   ├── billing/             # provider-neutral billing boundary
│   └── config/              # TypeScript and ESLint presets
├── docs/
│   ├── architecture/
│   ├── product/
│   └── adr/
├── tests/
│   ├── unit/
│   └── e2e/
└── scripts/                 # operational checks using platform APIs
```

Each package publishes only declared `exports` and has a README that states what belongs there. Source is consumed directly inside the monorepo and transpiled by Next.js; there is no separate package publishing pipeline at this stage.

Feature routes remain thin. Auth database behavior lives in `packages/database`, UI primitives in `packages/ui`, and app-specific actions and forms under `apps/web/src/features`. Do not create a generic `utils` package; keep helpers with the domain that owns them.
