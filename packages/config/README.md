# @learn2future/config

Shared strict TypeScript and flat ESLint presets for every workspace. The package is configuration-only: consumers import a documented subpath such as `@learn2future/config/eslint/next` or extend a JSON TypeScript preset. Keeping rules here prevents apps and domain packages from silently diverging.

The `import/no-cycle` rule guards direct cyclic imports. Package direction is also documented in `docs/architecture/overview.md` and enforced by package manifests: UI, domain, database, AI, and billing packages do not depend on the web app.
