# Judge quickstart

## Option 1 — Live demo

Open [Waypoint Production](https://learn2future-alpha.vercel.app) in a current desktop browser. Expected time: **3–5 minutes**.

1. Register or sign in.
2. Create a learning goal.
3. Answer the mentor interview.
4. Review and confirm the generated route.
5. Open one available lesson and complete its practice task.
6. Review feedback; a passing result unlocks the next route stage.

Test credentials, if needed, are supplied privately in the Devpost submission—not in this repository.

## Option 2 — Local setup

Expected setup time: **approximately 10–15 minutes** with Node 22, pnpm 11.11.0, Docker, and a Supabase project/local Supabase available.

```bash
git clone https://github.com/ArturKamnev/Learn2Future.git
cd Learn2Future
pnpm install --frozen-lockfile
cp .env.example .env.local
pnpm dev
```

Set Supabase public values in `.env.local`. For local database work, start Supabase and apply/reset the tracked migrations according to the root scripts. Server-only provider keys are optional for browsing the shell but required for trusted AI runtime actions.

## What to verify

- Authentication stays inside a private account boundary.
- The learning cycle is sequential rather than a pre-generated course.
- Practice is evaluated against its rubric.
- Production readiness is available at [`/api/ready`](https://learn2future-alpha.vercel.app/api/ready).
