# ADR 004: Provider-neutral AI Router boundary

## Status

Implemented (foundation)

## Context

Interview, roadmap, lesson, and validation workloads may require different models, limits, schemas, and fallback behavior. Provider calls scattered through routes would make safety and cost controls inconsistent.

## Decision

Future AI calls go through `packages/ai`. The application must check usage and entitlement limits before invocation, and every model response must be parsed through a task-specific Zod schema before entering domain logic.

## Trade-offs

The boundary adds a small amount of indirection but centralizes observability, provider selection, retries, budgets, and validation. A universal prompt abstraction is explicitly rejected; prompts and schemas stay task-specific.

## Consequences

`packages/ai` now provides a server-only Router, provider adapters, configuration parsing, cost calculation, normalized errors, and mock providers. Usage is persisted through a separate trusted database adapter; it stores metadata only, never prompts or model outputs. The package still contains no interview, roadmap, lesson, practice, or generic chat behavior.
