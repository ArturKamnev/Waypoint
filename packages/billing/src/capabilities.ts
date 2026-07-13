export type BillingCapability =
  | { readonly enabled: false; readonly reason: "outside-mvp-scope" }
  | { readonly enabled: true; readonly provider: string }

export const MVP_BILLING_CAPABILITY: BillingCapability = {
  enabled: false,
  reason: "outside-mvp-scope",
}
