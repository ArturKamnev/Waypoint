import { getMessages } from "@/features/presentation/messages"

export type AuthCopy = ReturnType<typeof getMessages>["auth"]
