# New work during OpenAI Build Week

## Baseline

The verified baseline is [`d065e980b210375004fafa5329fc4b118e00ae00`](https://github.com/ArturKamnev/Learn2Future/commit/d065e980b210375004fafa5329fc4b118e00ae00), dated **13 July 2026 08:06 PDT**—the last `main` commit before the 09:00 PDT cutoff. At that point the alpha sign-in entry point had been enabled; the later Build Week work below was not yet present.

The historical range is [`d065e980…a86ce57`](https://github.com/ArturKamnev/Learn2Future/compare/d065e980b210375004fafa5329fc4b118e00ae00...a86ce57edfa219368b3123c720e95282027f3d62): **65 commits** on `main` dated after the cutoff through the current Production merge.

## Confirmed contributions

| Feature                   | Previous state                       | Build Week contribution                                                     | Evidence                                                                                                                                         | Codex contribution                      | User impact                                 |
| ------------------------- | ------------------------------------ | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------- | ------------------------------------------- |
| Alpha infrastructure      | No verified hosted route at baseline | Vercel monorepo setup, readiness and sign-in recovery                       | [`8d958a0`](https://github.com/ArturKamnev/Learn2Future/commit/8d958a0), [`#11`](https://github.com/ArturKamnev/Learn2Future/pull/11)            | Deployment diagnosis                    | Working production path                     |
| Structured learning flow  | Early alpha flow                     | Roadmap, lesson, practice and evaluation reliability hardening              | [`3a72a3e`](https://github.com/ArturKamnev/Learn2Future/commit/3a72a3e), [`9dc8e8f`](https://github.com/ArturKamnev/Learn2Future/commit/9dc8e8f) | Validation and failure analysis         | Safer progression                           |
| Admin AI control plane    | Not in baseline                      | Versioned runtime configuration and model registry                          | [`d674af9`](https://github.com/ArturKamnev/Learn2Future/commit/d674af9), [`#9`](https://github.com/ArturKamnev/Learn2Future/pull/9)              | Architecture and migration work         | Operational control without code edits      |
| Waypoint experience       | Earlier Learn2Future presentation    | Rebrand, auth, navigation and learning UI refinements                       | [`4b89b48`](https://github.com/ArturKamnev/Learn2Future/commit/4b89b48), [`#8`](https://github.com/ArturKamnev/Learn2Future/pull/8)              | UI iteration and browser checks         | Clearer Russian-first flow                  |
| Single-request AI runtime | Multiple application recovery paths  | One app-owned OpenRouter request, strict validation, deterministic fallback | [`157e616`](https://github.com/ArturKamnev/Learn2Future/commit/157e616), [`#11`](https://github.com/ArturKamnev/Learn2Future/pull/11)            | Runtime refactor and production release | Fewer duplicate requests and safer recovery |

The changed areas span `apps/web`, `packages/ai`, `packages/database`, `packages/core`, `supabase/migrations`, tests, and deployment/docs. This is a meaningful extension of the existing alpha, not a claim that the entire product began during Build Week.
