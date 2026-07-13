# @learn2future/billing

Provider-neutral ownership boundary for future subscription and entitlement work. The current public API truthfully reports billing as disabled because payment is outside this foundation phase. No checkout, webhook, provider SDK, price, or secret is present.

Future provider adapters must stay behind this package rather than leaking into UI or domain modules.
