# ADR 003: Railway for application deployment

## Status

Accepted

## Context

The MVP needs simple staging and production deployments, build logs, environment isolation, rollback, and HTTP health checks without a bespoke container platform.

## Decision

Deploy the monorepo root to Railway using Railpack, `pnpm build`, `pnpm start`, the generated standalone Next.js server, and `/api/health` as the platform liveness probe.

## Trade-offs

Railway is faster to operate than Kubernetes or custom cloud infrastructure but creates a provider-specific deployment configuration. Commands and probes remain standard so migration to another Node host is straightforward.

## Consequences

Staging and production use separate Railway and Supabase environments. `/api/ready` is checked after release. Real secrets exist only in environment stores.
