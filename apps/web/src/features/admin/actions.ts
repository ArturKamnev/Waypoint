"use server"

import { createServiceSupabaseClient } from "@learn2future/database/server"
import type { Json } from "@learn2future/database"
import { createAiRouterConfig, parseAiEnvironment } from "@learn2future/ai/server"
import { revalidatePath } from "next/cache"
import { z } from "zod"

import {
  adminDangerConfirmationSchema,
  adminProfileUpdateSchema,
  adminRoleSchema,
  adminUserSettingsSchema,
  aiRuntimeConfigSchema,
} from "./schemas"
import { newAdminRequestId, requireAdmin, requireSuperAdmin } from "./server"
import { invalidateAiRuntimeConfigCache } from "@/features/ai/runtime-config"
import { getMessages } from "@/features/presentation/messages"
import { getCurrentLocale } from "@/i18n/server"

type AuditData = { [key: string]: Json | undefined } | null

export type AdminActionErrorCode =
  | "ADMIN_INVALID_INPUT"
  | "ADMIN_OPERATION_FAILED"
  | "ADMIN_AUDIT_WRITE_FAILED"
  | "ADMIN_USER_PROFILE_READ_FAILED"
  | "ADMIN_USER_PROFILE_UPDATE_FAILED"
  | "ADMIN_USER_SETTINGS_UPDATE_FAILED"
  | "ADMIN_USER_CONFIRMATION_INVALID"
  | "ADMIN_ROLE_CHANGE_FORBIDDEN"
  | "ADMIN_ROLE_READ_FAILED"
  | "ADMIN_ROLE_UPDATE_FAILED"
  | "ADMIN_ACCOUNT_STATUS_UPDATE_FAILED"
  | "AI_CONFIG_INVALID"
  | "AI_CONFIG_CONFLICT"
  | "AI_CONFIG_LIMIT_EXCEEDED"
  | "AI_CONFIG_READ_FAILED"
  | "AI_CONFIG_CREATE_FAILED"
  | "AI_CONFIG_DRAFT_REQUIRED"
  | "AI_CONFIG_DRAFT_UPDATE_FAILED"
  | "AI_CONFIG_DRAFT_VALIDATE_FAILED"
  | "AI_CONFIG_DRAFT_DISCARD_FAILED"
  | "AI_CONFIG_DRAFT_NOT_READY"
  | "AI_CONFIG_ARCHIVE_FAILED"
  | "AI_CONFIG_ACTIVATE_FAILED"
  | "AI_CONFIG_ROLLBACK_SOURCE_INVALID"
  | "ADMIN_CONFIRMATION_INVALID"

function fail(code: AdminActionErrorCode): never {
  throw new Error(code)
}

function parseAdminInput<T>(schema: z.ZodType<T>, input: unknown, code: AdminActionErrorCode): T {
  const result = schema.safeParse(input)
  return result.success ? result.data : fail(code)
}

async function adminConfirmation(kind: "discard" | "activate" | "rollback") {
  const copy = getMessages(await getCurrentLocale()).admin.aiControl
  return kind === "discard"
    ? copy.discardConfirmation
    : kind === "activate"
      ? copy.activateConfirmation
      : copy.rollbackConfirmation
}

function aiConfigStore() {
  const v2 = parseAiEnvironment(process.env).AI_CONTROL_PLANE_V2
  return {
    table: v2 ? "ai_config_versions" : "ai_runtime_config",
    publishedStatus: v2 ? "published" : "active",
    publishedAt: v2 ? "published_at" : "activated_at",
  } as const
}

function redactAuditData(value: AuditData): AuditData {
  if (!value) return null
  return Object.fromEntries(
    Object.entries(value).filter(
      ([key]) => !/(password|token|cookie|secret|api[_-]?key|prompt|answer)/i.test(key),
    ),
  )
}

async function writeAudit(input: {
  actor: Awaited<ReturnType<typeof requireAdmin>>
  action: string
  entityType: string
  entityId?: string
  reason?: string
  before?: AuditData
  after?: AuditData
  requestId?: string
}) {
  const { error } = await createServiceSupabaseClient()
    .from("admin_audit_logs")
    .insert({
      actor_user_id: input.actor.userId,
      actor_role: input.actor.role,
      action: input.action,
      entity_type: input.entityType,
      entity_id: input.entityId ?? null,
      reason: input.reason ?? null,
      before_data: redactAuditData(input.before ?? null),
      after_data: redactAuditData(input.after ?? null),
      request_id: input.requestId ?? newAdminRequestId(),
    })
  if (error) fail("ADMIN_AUDIT_WRITE_FAILED")
}

export async function updateAdminUserProfile(input: z.input<typeof adminProfileUpdateSchema>) {
  const actor = await requireAdmin("/admin/users")
  const values = parseAdminInput(adminProfileUpdateSchema, input, "ADMIN_INVALID_INPUT")
  const db = createServiceSupabaseClient()
  const { data: before, error: readError } = await db
    .from("profiles")
    .select("display_name, language, timezone")
    .eq("id", values.userId)
    .single()
  if (readError) fail("ADMIN_USER_PROFILE_READ_FAILED")
  const { error } = await db
    .from("profiles")
    .update({
      display_name: values.displayName,
      language: values.language,
      timezone: values.timezone,
    })
    .eq("id", values.userId)
  if (error) fail("ADMIN_USER_PROFILE_UPDATE_FAILED")
  await writeAudit({
    actor,
    action: "user.profile.updated",
    entityType: "user",
    entityId: values.userId,
    before,
    after: {
      display_name: values.displayName,
      language: values.language,
      timezone: values.timezone,
    },
  })
  revalidatePath(`/admin/users/${values.userId}`)
}

export async function updateAdminUserSettings(input: z.input<typeof adminUserSettingsSchema>) {
  const actor = await requireAdmin("/admin/users")
  const values = parseAdminInput(adminUserSettingsSchema, input, "ADMIN_INVALID_INPUT")
  const db = createServiceSupabaseClient()
  const { data: before } = await db
    .from("admin_user_settings")
    .select("alpha_access, plan, daily_ai_limit")
    .eq("user_id", values.userId)
    .maybeSingle()
  const { error } = await db.from("admin_user_settings").upsert(
    {
      user_id: values.userId,
      alpha_access: values.alphaAccess,
      plan: values.plan,
      daily_ai_limit: values.dailyAiLimit,
    },
    { onConflict: "user_id" },
  )
  if (error) fail("ADMIN_USER_SETTINGS_UPDATE_FAILED")
  await writeAudit({
    actor,
    action: "user.settings.updated",
    entityType: "user",
    entityId: values.userId,
    before: before ?? null,
    after: values,
  })
  revalidatePath(`/admin/users/${values.userId}`)
}

export async function resetAdminUserDailyAiUsage(input: {
  userId: string
  reason: string
  confirmation: string
}) {
  const actor = await requireAdmin("/admin/users")
  const values = parseAdminInput(
    adminDangerConfirmationSchema.extend({ userId: z.uuid() }),
    input,
    "ADMIN_INVALID_INPUT",
  )
  if (values.confirmation !== values.userId)
    fail("ADMIN_USER_CONFIRMATION_INVALID")
  const db = createServiceSupabaseClient()
  const { error } = await db
    .from("admin_user_settings")
    .upsert(
      { user_id: values.userId, ai_usage_reset_at: new Date().toISOString() },
      { onConflict: "user_id" },
    )
  if (error) fail("ADMIN_OPERATION_FAILED")
  await writeAudit({
    actor,
    action: "user.ai_usage.reset",
    entityType: "user",
    entityId: values.userId,
    reason: values.reason,
    after: { ai_usage_reset_at: "set" },
  })
}

export async function changeAdminUserRole(input: {
  userId: string
  role: z.input<typeof adminRoleSchema>
  reason: string
  confirmation: string
}) {
  const actor = await requireSuperAdmin("/admin/users")
  const values = parseAdminInput(
    adminDangerConfirmationSchema.extend({ userId: z.uuid(), role: adminRoleSchema }),
    input,
    "ADMIN_INVALID_INPUT",
  )
  const db = createServiceSupabaseClient()
  const { data: userResult, error: userError } = await db.auth.admin.getUserById(values.userId)
  if (userError || !userResult.user.email || values.confirmation !== userResult.user.email)
    fail("ADMIN_USER_CONFIRMATION_INVALID")
  const { data: before, error: roleError } = await db
    .from("user_roles")
    .select("role")
    .eq("user_id", values.userId)
    .single()
  if (roleError) fail("ADMIN_ROLE_READ_FAILED")
  if (values.role === "superadmin" && actor.role !== "superadmin")
    fail("ADMIN_ROLE_CHANGE_FORBIDDEN")
  const { error } = await db
    .from("user_roles")
    .update({ role: values.role, granted_by: actor.userId })
    .eq("user_id", values.userId)
  if (error) fail("ADMIN_ROLE_UPDATE_FAILED")
  await writeAudit({
    actor,
    action: "user.role.changed",
    entityType: "user_role",
    entityId: values.userId,
    reason: values.reason,
    before,
    after: { role: values.role },
  })
  revalidatePath(`/admin/users/${values.userId}`)
}

export async function setAdminUserAccountStatus(input: {
  userId: string
  status: "active" | "suspended" | "archived" | "deleted"
  reason: string
  confirmation: string
}) {
  const actor = await requireSuperAdmin("/admin/users")
  const values = parseAdminInput(
    adminDangerConfirmationSchema.extend({
      userId: z.uuid(),
      status: z.enum(["active", "suspended", "archived", "deleted"]),
    }),
    input,
    "ADMIN_INVALID_INPUT",
  )
  if (values.confirmation !== values.userId)
    fail("ADMIN_USER_CONFIRMATION_INVALID")
  const db = createServiceSupabaseClient()
  const { data: before } = await db
    .from("admin_user_settings")
    .select("account_status")
    .eq("user_id", values.userId)
    .maybeSingle()
  const timestamp = new Date().toISOString()
  const { error } = await db.from("admin_user_settings").upsert(
    {
      user_id: values.userId,
      account_status: values.status,
      archived_at: values.status === "archived" ? timestamp : null,
      deleted_at: values.status === "deleted" ? timestamp : null,
    },
    { onConflict: "user_id" },
  )
  if (error) fail("ADMIN_ACCOUNT_STATUS_UPDATE_FAILED")
  await writeAudit({
    actor,
    action: `user.${values.status}`,
    entityType: "user",
    entityId: values.userId,
    reason: values.reason,
    before: before ?? null,
    after: { account_status: values.status },
  })
}

export async function createAiRuntimeDraft(input: {
  config: unknown
  reason: string
  baseVersion?: number
}) {
  const actor = await requireSuperAdmin("/admin/ai")
  const config = parseAdminInput(aiRuntimeConfigSchema, input.config, "AI_CONFIG_INVALID")
  assertRuntimeEnvironmentBounds(config)
  const reason = parseAdminInput(z.string().trim().min(3).max(500), input.reason, "ADMIN_INVALID_INPUT")
  const db = createServiceSupabaseClient()
  const store = aiConfigStore()
  const { data: latest, error: latestError } = await db
    .from(store.table)
    .select("version")
    .order("version", { ascending: false })
    .limit(1)
    .maybeSingle()
  if (latestError) fail("AI_CONFIG_READ_FAILED")
  if (input.baseVersion !== undefined && latest?.version !== input.baseVersion)
    fail("AI_CONFIG_CONFLICT")
  const version = (latest?.version ?? 0) + 1
  const { data, error } = await db
    .from(store.table)
    .insert({
      version,
      status: "draft",
      config: config as unknown as Json,
      change_reason: reason,
      created_by: actor.userId,
    })
    .select("id, version")
    .single()
  if (error) fail("AI_CONFIG_CREATE_FAILED")
  await writeAudit({
    actor,
    action: "ai_config.draft.created",
    entityType: "ai_runtime_config",
    entityId: data.id,
    reason,
    after: { version },
  })
  revalidatePath("/admin/ai")
  return data
}

function assertRuntimeEnvironmentBounds(config: ReturnType<typeof aiRuntimeConfigSchema.parse>) {
  const maximum = createAiRouterConfig(parseAiEnvironment(process.env)).limits
  if (
    config.globalDailyBudgetUsd > maximum.maxGlobalDailyBudgetUsd ||
    config.budgets.dailyUsd > maximum.maxGlobalDailyBudgetUsd
  )
    fail("AI_CONFIG_LIMIT_EXCEEDED")
  if (config.maxOutputTokens > maximum.maxOutputTokens)
    fail("AI_CONFIG_LIMIT_EXCEEDED")
  if (config.dailyUserLimit > maximum.maxUserRequestsPerDay)
    fail("AI_CONFIG_LIMIT_EXCEEDED")
}

export async function saveAiRuntimeDraft(input: {
  configId: string
  config: unknown
  reason: string
}) {
  const actor = await requireSuperAdmin("/admin/ai")
  const values = parseAdminInput(
    z.object({ configId: z.uuid(), config: z.unknown(), reason: z.string().trim().min(3).max(500) }),
    input,
    "ADMIN_INVALID_INPUT",
  )
  const config = parseAdminInput(aiRuntimeConfigSchema, values.config, "AI_CONFIG_INVALID")
  assertRuntimeEnvironmentBounds(config)
  const db = createServiceSupabaseClient()
  const store = aiConfigStore()
  const { data: before, error: readError } = await db
    .from(store.table)
    .select("config, status")
    .eq("id", values.configId)
    .single()
  if (readError || before.status !== "draft")
    fail("AI_CONFIG_DRAFT_REQUIRED")
  const { error } = await db
    .from(store.table)
    .update({ config: config as unknown as Json, change_reason: values.reason })
    .eq("id", values.configId)
    .eq("status", "draft")
  if (error) fail("AI_CONFIG_DRAFT_UPDATE_FAILED")
  await writeAudit({
    actor,
    action: "ai_config.draft.saved",
    entityType: "ai_runtime_config",
    entityId: values.configId,
    reason: values.reason,
    before: { config: before.config },
    after: { config: config as unknown as Json },
  })
  revalidatePath("/admin/ai")
}

export async function validateAiRuntimeDraft(input: { configId: string }) {
  const actor = await requireSuperAdmin("/admin/ai")
  const configId = parseAdminInput(z.uuid(), input.configId, "ADMIN_INVALID_INPUT")
  const db = createServiceSupabaseClient()
  const store = aiConfigStore()
  const { data, error } = await db
    .from(store.table)
    .select("config, status")
    .eq("id", configId)
    .single()
  if (error || data.status !== "draft") fail("AI_CONFIG_DRAFT_REQUIRED")
  const parsed = parseAdminInput(aiRuntimeConfigSchema, data.config, "AI_CONFIG_INVALID")
  await writeAudit({
    actor,
    action: "ai_config.draft.validated",
    entityType: "ai_runtime_config",
    entityId: configId,
    after: { valid: true, taskCount: Object.keys(parsed.routingRules).length },
  })
  return { valid: true, taskCount: Object.keys(parsed.routingRules).length }
}

export async function discardAiRuntimeDraft(input: {
  configId: string
  reason: string
  confirmation: string
}) {
  const actor = await requireSuperAdmin("/admin/ai")
  const values = parseAdminInput(
    adminDangerConfirmationSchema.extend({ configId: z.uuid() }),
    input,
    "ADMIN_INVALID_INPUT",
  )
  if (values.confirmation !== (await adminConfirmation("discard")))
    fail("ADMIN_CONFIRMATION_INVALID")
  const db = createServiceSupabaseClient()
  const store = aiConfigStore()
  const { error } = await db
    .from(store.table)
    .update({ status: "archived", archived_at: new Date().toISOString() })
    .eq("id", values.configId)
    .eq("status", "draft")
  if (error) fail("AI_CONFIG_DRAFT_DISCARD_FAILED")
  await writeAudit({
    actor,
    action: "ai_config.draft.discarded",
    entityType: "ai_runtime_config",
    entityId: values.configId,
    reason: values.reason,
  })
  revalidatePath("/admin/ai")
}

export async function activateAiRuntimeConfig(input: {
  configId: string
  reason: string
  confirmation: string
}) {
  const actor = await requireSuperAdmin("/admin/ai")
  const values = parseAdminInput(
    adminDangerConfirmationSchema.extend({ configId: z.uuid() }),
    input,
    "ADMIN_INVALID_INPUT",
  )
  if (values.confirmation !== (await adminConfirmation("activate")))
    fail("ADMIN_CONFIRMATION_INVALID")
  const db = createServiceSupabaseClient()
  const store = aiConfigStore()
  const { data: draft, error: draftError } = await db
    .from(store.table)
    .select("id, version, config, status")
    .eq("id", values.configId)
    .single()
  if (draftError || draft.status !== "draft")
    fail("AI_CONFIG_DRAFT_NOT_READY")
  parseAdminInput(aiRuntimeConfigSchema, draft.config, "AI_CONFIG_INVALID")
  const now = new Date().toISOString()
  const { error: archiveError } = await db
    .from(store.table)
    .update({ status: "archived", archived_at: now })
    .eq("status", store.publishedStatus)
  if (archiveError) fail("AI_CONFIG_ARCHIVE_FAILED")
  const publication =
    store.publishedStatus === "published"
      ? await db
          .from("ai_config_versions")
          .update({ status: "published", published_at: now })
          .eq("id", values.configId)
          .eq("status", "draft")
      : await db
          .from("ai_runtime_config")
          .update({ status: "active", activated_at: now })
          .eq("id", values.configId)
          .eq("status", "draft")
  const { error } = publication
  if (error) fail("AI_CONFIG_ACTIVATE_FAILED")
  await writeAudit({
    actor,
    action: "ai_config.activated",
    entityType: "ai_runtime_config",
    entityId: values.configId,
    reason: values.reason,
    after: { version: draft.version },
  })
  invalidateAiRuntimeConfigCache()
  revalidatePath("/admin")
  revalidatePath("/admin/ai")
}

export async function rollbackAiRuntimeConfig(input: {
  configId: string
  reason: string
  confirmation: string
}) {
  const actor = await requireSuperAdmin("/admin/ai")
  const values = parseAdminInput(
    adminDangerConfirmationSchema.extend({ configId: z.uuid() }),
    input,
    "ADMIN_INVALID_INPUT",
  )
  if (values.confirmation !== (await adminConfirmation("rollback")))
    fail("ADMIN_CONFIRMATION_INVALID")
  const db = createServiceSupabaseClient()
  const store = aiConfigStore()
  const { data: source, error: sourceError } = await db
    .from(store.table)
    .select("config")
    .eq("id", values.configId)
    .eq("status", "archived")
    .single()
  if (sourceError) fail("AI_CONFIG_ROLLBACK_SOURCE_INVALID")
  await writeAudit({
    actor,
    action: "ai_config.rollback.requested",
    entityType: "ai_runtime_config",
    entityId: values.configId,
    reason: values.reason,
  })
  return createAiRuntimeDraft({ config: source.config, reason: values.reason })
}
