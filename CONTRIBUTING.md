# Contributing

## Workflow

1. Create a focused branch from the current default branch.
2. Keep changes inside the owning workspace and expose additions through its public API.
3. Add or update tests for observable behavior and contracts.
4. Update architecture or product documentation when an invariant changes.
5. Run the checks proportionate to scope; for documentation-only work, `pnpm typecheck` and `pnpm build` are the required baseline.

Use Conventional Commit-style subjects (`feat:`, `fix:`, `docs:`, `chore:`) and explain architectural trade-offs in the pull request. Do not commit generated build output, `.env.local`, service keys, Playwright reports, or unrelated formatting changes.

## Adding dependencies

Add a dependency to the workspace that imports it, using `pnpm --filter <workspace> add <package>`. Prefer platform APIs and existing dependencies. New AI providers, payment providers, database tables, or auth libraries require a scoped feature decision rather than a foundation change.

## UI changes

Use the shadcn registry for primitives, keep Magic UI usage targeted, and add Playwright assertions for important states. Check at least desktop and mobile viewports plus console errors.

## Merge gate

The GitHub Actions `quality-gate` job runs frozen install, type check, and production build. Configure branch protection to require this job before merge; run broader local checks when a product change warrants them.
