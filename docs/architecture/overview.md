# Architecture overview

Learn2Future starts as a modular monolith: one deployable Next.js application composed from independently owned workspace packages. This is the simplest architecture that enforces the required separation while preserving a path to extract services only when operational evidence justifies it.

## Dependency direction

```text
apps/web  ──> packages/ui
    │      ├─> packages/core
    │      ├─> packages/database
    │      ├─> packages/ai
    │      └─> packages/billing
    └────────> packages/config (tooling only)

packages/* never import apps/web
ui never imports core/database/ai/billing
core never imports frameworks or infrastructure
```

Route files are composition points. Product rules move to `core`; Supabase access and future repositories move to `database`; provider-specific AI and billing adapters remain behind their packages. Direct import cycles are rejected by ESLint.

## Runtime boundaries

- Server Components are the default. Client Components are used only where browser state or event handling is required, such as error retry controls.
- Browser, server, and middleware Supabase clients have separate import paths so server-only APIs and secrets cannot enter browser bundles.
- Public environment values are explicitly selected and validated. Server values are parsed only in server modules.
- `/api/health` proves the process can answer HTTP; `/api/ready` proves mandatory configuration is present.

## Deliberate simplicity

No microservices, queues, CQRS, event sourcing, generic repository interfaces, or dependency injection container are introduced. Concrete behavior will be added when the corresponding product module exists. Significant choices are recorded in `docs/adr`.
