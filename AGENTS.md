# Learn2Future agent rules

These rules apply to the entire repository.

## Project Context

Before starting any task, read `CONTEXT.md`.

Use it as the primary project overview. Inspect additional files only when they are relevant to the current task.

After completing a task, update only the sections of `CONTEXT.md` affected by the changes.

## Product invariants

- Learn2Future is an AI mentor, not a course generator and not a generic AI chat.
- Never generate an entire course in advance. Lessons are created on demand as the learner progresses.
- Every future AI output must be treated as unknown input and validated with an explicit Zod schema.
- Usage, entitlement, and rate limits must be checked before every future AI call.
- A next learning topic must not unlock until the required practice has passed validation.

## Architecture boundaries

- Do not mix UI, domain logic, and database access. UI belongs in `packages/ui` or feature presentation; rules belong in `packages/core`; persistence belongs in `packages/database`.
- Route files stay thin and compose package APIs. Do not import application routes from packages.
- Import package public APIs rather than internal files.
- Do not add speculative abstractions or dependencies. Every file must solve a current, documented foundation need.
- Do not change unrelated files without a concrete reason tied to the task.
- Never hide TypeScript errors with `any`, `@ts-ignore`, or disabled strictness.

## UI rules

- Build product UI with shadcn/ui components and shared tokens from `packages/ui`.
- Use Magic UI only for a focused premium detail; avoid decorative animation and visual noise.
- Preserve keyboard access, visible focus, semantic headings, responsive behavior, and reduced-motion preferences.
- After every UI change, verify desktop, mobile, and browser console through the Playwright MCP.

## Required checks

Run type checking, lint, unit tests, production build, and Playwright smoke tests before handing off changes. Keep documentation aligned with actual commands and runtime behavior.
