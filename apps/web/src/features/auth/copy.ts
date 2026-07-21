import type { getMessages } from "@/features/presentation/messages"

import type { AuthResultCode } from "./result"

export type AuthCopy = ReturnType<typeof getMessages>["auth"]

const resultMessageKeys: Record<AuthResultCode, keyof AuthCopy> = {
  INVALID_CREDENTIALS: "invalidCredentials",
  EMAIL_NOT_CONFIRMED: "emailNotConfirmed",
  EMAIL_EXISTS: "emailExists",
  WEAK_PASSWORD: "weakPassword",
  EMAIL_RATE_LIMITED: "emailRateLimited",
  REQUEST_RATE_LIMITED: "requestRateLimited",
  SAME_PASSWORD: "samePassword",
  AUTH_LINK_EXPIRED: "expiredLink",
  AUTH_OPERATION_FAILED: "operationFailed",
  AUTH_SIGN_UP_INVALID: "invalidSignUp",
  AUTH_SIGN_IN_INVALID: "invalidSignIn",
  AUTH_EMAIL_INVALID: "invalidEmail",
  AUTH_PASSWORD_INVALID: "invalidPassword",
  AUTH_ACCOUNT_CREATED: "accountCreated",
  AUTH_CONFIRMATION_SENT: "confirmationSent",
  AUTH_SIGNED_IN: "signedIn",
  AUTH_SIGNED_OUT: "signedOut",
  AUTH_RECOVERY_SENT: "recoverySent",
  AUTH_PASSWORD_UPDATED: "passwordUpdated",
}

export function getAuthResultMessage(copy: AuthCopy, code: AuthResultCode) {
  return copy[resultMessageKeys[code]]
}

const validationMessageKeys = {
  AUTH_EMAIL_REQUIRED: "validationEmailRequired",
  AUTH_EMAIL_TOO_LONG: "validationEmailTooLong",
  AUTH_EMAIL_INVALID: "validationEmailInvalid",
  AUTH_PASSWORD_TOO_SHORT: "validationPasswordTooShort",
  AUTH_PASSWORD_TOO_LONG: "validationPasswordTooLong",
  AUTH_PASSWORD_LETTER_REQUIRED: "validationPasswordLetter",
  AUTH_PASSWORD_NUMBER_REQUIRED: "validationPasswordNumber",
  AUTH_PASSWORD_REQUIRED: "validationPasswordRequired",
  AUTH_NAME_REQUIRED: "validationNameRequired",
  AUTH_NAME_TOO_LONG: "validationNameTooLong",
  AUTH_CONFIRMATION_REQUIRED: "validationConfirmationRequired",
  AUTH_PASSWORDS_MISMATCH: "validationPasswordsMismatch",
} as const satisfies Record<string, keyof AuthCopy>

export function getAuthValidationMessage(copy: AuthCopy, code: string | undefined) {
  const key = code && validationMessageKeys[code as keyof typeof validationMessageKeys]
  return key ? copy[key] : undefined
}
