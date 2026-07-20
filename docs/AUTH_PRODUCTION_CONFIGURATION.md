# Production Auth configuration

This document is an operator checklist. It does not apply settings to Supabase or Vercel.

## Vercel production environment

Set this value for the **Production** environment, then redeploy:

```text
NEXT_PUBLIC_SITE_URL=https://learn2future-alpha.vercel.app
```

`NEXT_PUBLIC_SITE_URL` is the sole application origin used to create new Supabase email redirects. Do not set it to localhost in Production. `APP_URL` remains required by the existing server environment contract and should have the same production origin.

## Supabase Auth URL configuration

Project: `ejxuvqkebovjcrmvmram`

Set **Site URL** to:

```text
https://learn2future-alpha.vercel.app
```

Keep existing valid entries and add these **Redirect URLs**:

```text
https://learn2future-alpha.vercel.app/auth/callback
https://learn2future-alpha.vercel.app/auth/confirm
https://learn2future-alpha.vercel.app/auth/update-password
https://learn2future-alpha.vercel.app/auth/error
https://*-arturkamnevs-projects.vercel.app/**
http://localhost:3000/**
```

`/auth/callback` is canonical for all newly-issued confirmation and recovery emails. `/auth/confirm/callback` remains supported only for previously-issued links.

## Email templates

Use Supabase's standard confirmation and recovery links with the application-provided `redirect_to` value. Do not replace them with a bare `{{ .SiteURL }}` link: the redirect must arrive at `/auth/callback` so the application can exchange the PKCE code or verify the OTP, write session cookies, and route the learner safely.

After applying the settings, send only one new confirmation email and one new recovery email. Verify the hostname without exposing the full email URLs or tokens:

- Confirmation reaches the production callback and then a signed-in success destination.
- Recovery reaches `/auth/update-password` and presents the password form.
- Neither new email resolves to localhost.
