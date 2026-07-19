# Security policy

## Reporting

Do not open a public issue for a suspected vulnerability. Use GitHub private vulnerability reporting if enabled for this repository, or contact the repository owner privately with impact, reproduction steps, affected commit, and any suggested mitigation. Do not include API keys, passwords, cookies, database URLs, or test credentials. The project is in alpha; maintainers should acknowledge reports within three business days.

## Secret handling

- Commit only placeholders in `.env.example`.
- `NEXT_PUBLIC_*` values are public by design and may be embedded in browser JavaScript.
- `SUPABASE_SERVICE_ROLE_KEY` is server-only and must be stored in Railway/GitHub secret stores.
- Never log credentials, tokens, cookies, raw AI prompts containing personal data, or service-role responses.
- Rotate a value immediately if it is committed or appears in logs; deleting git history alone is not sufficient.

Authentication and private profiles are in scope and protected by server-side user verification plus owner-only RLS. AI providers are present behind server-side credentials and validation boundaries. Social OAuth, self-service account deletion, and billing require a dedicated threat review before release.
