import type { Locale } from "./config"

function intlLocale(locale: Locale) {
  return locale === "ru" ? "ru-RU" : "en-US"
}

export function formatDate(value: Date | number | string, locale: Locale, options: Intl.DateTimeFormatOptions = {}) {
  return new Intl.DateTimeFormat(intlLocale(locale), { dateStyle: "medium", ...options }).format(new Date(value))
}

export function formatDateTime(value: Date | number | string, locale: Locale, options: Intl.DateTimeFormatOptions = {}) {
  return new Intl.DateTimeFormat(intlLocale(locale), { dateStyle: "medium", timeStyle: "short", ...options }).format(new Date(value))
}

export function formatNumber(value: number, locale: Locale, options: Intl.NumberFormatOptions = {}) {
  return new Intl.NumberFormat(intlLocale(locale), options).format(value)
}

export function formatPercent(value: number, locale: Locale, options: Intl.NumberFormatOptions = {}) {
  return new Intl.NumberFormat(intlLocale(locale), { style: "percent", maximumFractionDigits: 0, ...options }).format(value)
}

/** Formats a duration in seconds with Intl units rather than component-level pluralization. */
export function formatDuration(seconds: number, locale: Locale) {
  const safeSeconds = Math.max(0, Math.round(seconds))
  if (safeSeconds >= 3600) {
    return new Intl.NumberFormat(intlLocale(locale), { style: "unit", unit: "hour", unitDisplay: "short", maximumFractionDigits: 1 }).format(safeSeconds / 3600)
  }
  if (safeSeconds >= 60) {
    return new Intl.NumberFormat(intlLocale(locale), { style: "unit", unit: "minute", unitDisplay: "short", maximumFractionDigits: 1 }).format(safeSeconds / 60)
  }
  return new Intl.NumberFormat(intlLocale(locale), { style: "unit", unit: "second", unitDisplay: "short" }).format(safeSeconds)
}
