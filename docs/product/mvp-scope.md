# MVP scope

## Product MVP

The eventual MVP covers a beginner-oriented Python/Python Backend journey: goal capture, short interview, editable roadmap, on-demand lesson generation, practical tasks, result checking, and gated progression.

## Current foundation milestone

This repository phase delivers only the production foundation:

- monorepo boundaries and strict shared tooling;
- minimal responsive product shell;
- Supabase password authentication, private profiles, and owner-only RLS;
- liveness/readiness probes;
- tests, CI, Railway configuration, and operational documentation;
- typed seams for future AI and billing modules without provider behavior.

The next developer can build onboarding on top of the authenticated profile without moving database clients, UI primitives, or environment validation.
