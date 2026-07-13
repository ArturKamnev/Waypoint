# ADR 002: Supabase as the managed data platform

## Status

Accepted

## Context

Auth and future learning state need PostgreSQL, typed access, and secure browser/server integration without operating database infrastructure during MVP.

## Decision

Use Supabase and `@supabase/ssr`. Keep generated database types, environment schemas, future repositories, and browser/server/middleware client factories in `packages/database`.

## Trade-offs

Managed services reduce operational work but create platform conventions around auth and row-level security. Explicit package boundaries and PostgreSQL ownership preserve a migration path. The first table is the private `profiles` extension of `auth.users`.

## Consequences

Public URL and anon key may enter the browser bundle; service-role keys never may. Profile RLS, generated-style types, server verification, and the Next.js proxy refresh flow are deployed together.
