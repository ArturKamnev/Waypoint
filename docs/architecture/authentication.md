# Authentication

Learn2Future uses Supabase password Auth with PKCE/cookie sessions managed by `@supabase/ssr`. Passwords and tokens never enter application logs or localStorage.

## Flow

- Server actions validate Russian form input with Zod and call Supabase Auth.
- Confirmation and recovery emails return to `/auth/confirm/callback`, where a Route Handler exchanges the one-time code and writes session cookies.
- `src/proxy.ts` refreshes cookies and performs an early route redirect.
- Protected Server Components call `getUser()` again before reading data.
- `profiles` access uses the authenticated client and owner-only RLS; no service-role client participates.

## Hosted Supabase settings

1. Enable email/password signup and Require email confirmation.
2. Set Site URL to the environment's `APP_URL`.
3. Add `${APP_URL}/auth/confirm/callback` to allowed Redirect URLs.
4. Set minimum password length to at least 8 and require letters plus digits.
5. Configure a production SMTP provider and review Supabase Auth rate limits.
6. Apply migrations with `supabase db push` before deploying the web application.

Account deletion is intentionally absent. A future deletion service can use a server-only privileged adapter and then rely on `on delete cascade` for `profiles`, without changing form or repository contracts.
