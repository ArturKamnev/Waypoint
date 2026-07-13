# Alpha Readiness

- [x] Supabase project created in `eu-central-1`; migrations applied in order through `202607130005`.
- [x] User-data tables have RLS; evaluation, rubric configuration, and AI usage remain service-only writes.
- [x] Security advisor has no critical findings. Service-only tables intentionally have no browser policies.
- [x] Required foreign-key indexes added. Remaining advisor output is fresh-database unused-index INFO and non-blocking duplicate-policy performance WARNs on roadmap reads.
- [x] Production Supabase types generated.
- [x] Vercel production deployment is ready at `https://learn2future-alpha.vercel.app`.
- [x] `/api/health` and `/api/ready` return 200; no production runtime errors observed.
- [x] Public shell, sign-in/sign-up pages, protected-route redirect, and browser console checked at 390, 768, and 1440 px.
- [x] Typecheck, lint, 51 unit tests, local Playwright smoke tests, and production build pass.
- [x] Alpha access and AI safety settings are server-side environment configuration; OpenRouter is optional.
- [x] Supabase Auth redirect settings configured for local and production callbacks.
- [ ] One bounded live OpenAI flow and the complete authenticated journey require explicit approval before using a real provider and a test account.

## Known limitations

- Authenticated database/RLS browser tests require a controlled test account and are not run against a user account by default.
- `pnpm test:rls` requires local Supabase/Docker; production advisors and schema checks were used for Alpha infrastructure verification.
- No real code runner, file/image analysis, billing, or analytics service is enabled.
