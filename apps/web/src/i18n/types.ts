import type { messages } from "@/features/presentation/messages"

import type { Locale } from "./config"

/** Every locale must implement the exact shape of the Russian source dictionary. */
export type Dictionary = (typeof messages)["ru"]

export type Dictionaries = Record<Locale, Dictionary>
