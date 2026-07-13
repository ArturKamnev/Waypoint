# ADR 001: Next.js App Router as the application shell

## Status

Accepted

## Context

The product needs server-rendered UI, route handlers, clear server/client boundaries, and one deployable web unit. The initial team should not operate a separate frontend and API service.

## Decision

Use Next.js App Router with Server Components by default, thin routes, strict TypeScript, and standalone production output.

## Trade-offs

This couples the deployable app to Next.js conventions and makes some shared Supabase helpers Next-aware. In return, routing, rendering, API endpoints, and deployment stay coherent. Framework-independent rules remain in `packages/core` to limit lock-in.

## Consequences

Route-specific loading, error, global error, and not-found states are first-class. Client Components require an explicit boundary. A separate backend may be introduced only when scaling or security requirements demand it.
