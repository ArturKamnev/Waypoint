# Devpost submission draft

## Project name

Waypoint

## Tagline

An AI learning mentor that makes the next topic something a learner earns through practice.

## Track

Education

## Inspiration

Most courses prescribe the same sequence for everyone, while generic AI chat produces answers without proving learning. We wanted a product that makes the next step clear and keeps progress tied to demonstrated practice.

## What it does

Waypoint turns a goal into a mentor interview and personal route. It generates lessons as a learner reaches them, assigns practice, evaluates against a rubric, and unlocks the next stage only after server-side validation.

## How it works

Goal → interview → profile → confirmed route → on-demand lesson → practice → evaluation → unlock. The AI Runtime treats model output as untrusted and applies strict schemas, Zod/domain checks, provider routing, logging, and deterministic recovery.

## How we built it

Next.js, React, TypeScript, Supabase Auth/PostgreSQL/RLS, OpenRouter, Zod, shadcn/ui, Vercel, and Codex-assisted implementation/release work. **Do not claim GPT-5.6 use here until a real integration exists.**

## Challenges

Free-model reliability, constrained structured output, objective evaluation, durable progression, and Production operations all required explicit safeguards.

## Accomplishments

Confirmed Build Week work includes the AI Control Plane, structured validation and fallback hardening, auth/product experience refinements, and the single-request runtime release. See [NEW_WORK_DURING_BUILD_WEEK.md](NEW_WORK_DURING_BUILD_WEEK.md).

## What we learned

Learning products need a server-owned progression decision; reliable AI features require validation and safe failure paths, not just prompts.

## What’s next

Beta testing, privacy-preserving analytics, retention research, wider subject support, and paid plans after validation.

## Links

- Production: https://learn2future-alpha.vercel.app
- Repository: https://github.com/ArturKamnev/Learn2Future
- Demo video: TODO — upload public YouTube video under three minutes
- Architecture: [ARCHITECTURE.md](ARCHITECTURE.md)
