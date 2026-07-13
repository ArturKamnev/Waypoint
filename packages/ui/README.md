# @learn2future/ui

Shared design tokens and presentation primitives. shadcn/ui components live under `components/ui`; the single Magic UI-derived background lives under `components/magicui`. Components may depend on accessible UI primitives and styling utilities, but never on product domain, Supabase, AI, or billing code.

Use exported subpaths, for example `@learn2future/ui/components/ui/button`. Add future shadcn components through the registry CLI from this package so ownership remains centralized.
