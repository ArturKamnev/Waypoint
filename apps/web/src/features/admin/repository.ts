import "server-only"

import { createServiceSupabaseClient } from "@learn2future/database/server"

export type AdminUserListItem = {
  id: string
  email: string
  createdAt: string
  lastSignInAt: string | null
  displayName: string | null
  language: string
  timezone: string | null
  role: string
  accountStatus: string
  alphaAccess: boolean
  plan: string
  dailyAiLimit: number | null
  projectCount: number
  aiRequestsToday: number
}

export async function getAdminDashboard() {
  const db = createServiceSupabaseClient()
  const [{ data: metrics, error }, { data: config }] = await Promise.all([
    db.rpc("admin_dashboard_metrics"),
    db.from("ai_runtime_config").select("version, config").eq("status", "active").maybeSingle(),
  ])
  if (error) throw error
  return { metrics, activeConfig: config }
}

export async function listAdminUsers(params: {
  query?: string
  role?: string
  status?: string
  page: number
  pageSize: number
}) {
  const db = createServiceSupabaseClient()
  const result = await db.auth.admin.listUsers({ page: params.page, perPage: params.pageSize })
  if (result.error) throw result.error
  const query = params.query?.trim().toLocaleLowerCase()
  const candidates = result.data.users.filter(
    (user) =>
      !query || user.id.includes(query) || (user.email ?? "").toLocaleLowerCase().includes(query),
  )
  const ids = candidates.map((user) => user.id)
  if (!ids.length) return { users: [] as AdminUserListItem[], total: result.data.total }
  const [
    { data: profiles },
    { data: roles },
    { data: settings },
    { data: projects },
    { data: requests },
  ] = await Promise.all([
    db.from("profiles").select("id, display_name, language, timezone").in("id", ids),
    db.from("user_roles").select("user_id, role").in("user_id", ids),
    db
      .from("admin_user_settings")
      .select("user_id, account_status, alpha_access, plan, daily_ai_limit")
      .in("user_id", ids),
    db.from("learning_projects").select("user_id").in("user_id", ids).is("deleted_at", null),
    db
      .from("ai_requests")
      .select("user_id")
      .in("user_id", ids)
      .gte("created_at", new Date(new Date().setUTCHours(0, 0, 0, 0)).toISOString()),
  ])
  const profileById = new Map((profiles ?? []).map((row) => [row.id, row]))
  const roleById = new Map((roles ?? []).map((row) => [row.user_id, row.role]))
  const settingById = new Map((settings ?? []).map((row) => [row.user_id, row]))
  const countById = (rows: readonly { user_id: string }[]) =>
    rows.reduce<Map<string, number>>(
      (counts, row) => counts.set(row.user_id, (counts.get(row.user_id) ?? 0) + 1),
      new Map(),
    )
  const projectCounts = countById(projects ?? [])
  const requestCounts = countById(requests ?? [])
  const users = candidates
    .map((user): AdminUserListItem => {
      const profile = profileById.get(user.id)
      const setting = settingById.get(user.id)
      return {
        id: user.id,
        email: user.email ?? "—",
        createdAt: user.created_at,
        lastSignInAt: user.last_sign_in_at ?? null,
        displayName: profile?.display_name ?? null,
        language: profile?.language ?? "ru",
        timezone: profile?.timezone ?? null,
        role: roleById.get(user.id) ?? "user",
        accountStatus: setting?.account_status ?? "active",
        alphaAccess: setting?.alpha_access ?? false,
        plan: setting?.plan ?? "free",
        dailyAiLimit: setting?.daily_ai_limit ?? null,
        projectCount: projectCounts.get(user.id) ?? 0,
        aiRequestsToday: requestCounts.get(user.id) ?? 0,
      }
    })
    .filter(
      (user) =>
        (!params.role || user.role === params.role) &&
        (!params.status || user.accountStatus === params.status),
    )
  return { users, total: result.data.total }
}

export async function getAdminUser(userId: string) {
  const db = createServiceSupabaseClient()
  const userResult = await db.auth.admin.getUserById(userId)
  if (userResult.error) return null
  const [
    { data: profile },
    { data: role },
    { data: settings },
    { data: projects },
    { data: requests },
    { data: submissions },
    { data: evaluations },
  ] = await Promise.all([
    db.from("profiles").select("*").eq("id", userId).maybeSingle(),
    db.from("user_roles").select("*").eq("user_id", userId).maybeSingle(),
    db.from("admin_user_settings").select("*").eq("user_id", userId).maybeSingle(),
    db
      .from("learning_projects")
      .select("id, title, status, updated_at")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false })
      .limit(20),
    db
      .from("ai_requests")
      .select("request_id, task_type, status, error_code, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(20),
    db
      .from("practice_submissions")
      .select("id, status, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(20),
    db
      .from("evaluation_runs")
      .select("id, status, score, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(20),
  ])
  return {
    user: userResult.data.user,
    profile,
    role,
    settings,
    projects: projects ?? [],
    requests: requests ?? [],
    submissions: submissions ?? [],
    evaluations: evaluations ?? [],
  }
}

export async function listAdminProjects(params: {
  query?: string
  page: number
  pageSize: number
}) {
  const db = createServiceSupabaseClient()
  let request = db
    .from("learning_projects")
    .select("id, user_id, title, raw_goal, status, updated_at, deleted_at", { count: "exact" })
    .order("updated_at", { ascending: false })
    .range((params.page - 1) * params.pageSize, params.page * params.pageSize - 1)
  if (params.query) request = request.ilike("title", `%${params.query.trim()}%`)
  const { data, error, count } = await request
  if (error) throw error
  return { projects: data ?? [], total: count ?? 0 }
}

export async function getAdminProject(projectId: string) {
  const db = createServiceSupabaseClient()
  const { data: project } = await db
    .from("learning_projects")
    .select("*")
    .eq("id", projectId)
    .maybeSingle()
  if (!project) return null
  const [
    { data: interview },
    { data: roadmaps },
    { data: lessons },
    { data: tasks },
    { data: submissions },
  ] = await Promise.all([
    db
      .from("project_interviews")
      .select("id, status, learning_profile")
      .eq("project_id", projectId)
      .maybeSingle(),
    db
      .from("roadmaps")
      .select("id, version, status, title")
      .eq("project_id", projectId)
      .order("version", { ascending: false }),
    db.from("lessons").select("id, title, status, node_id").eq("project_id", projectId),
    db.from("practice_tasks").select("id, title, status, node_id").eq("project_id", projectId),
    db
      .from("practice_submissions")
      .select("id, status, node_id, created_at")
      .eq("project_id", projectId)
      .order("created_at", { ascending: false })
      .limit(50),
  ])
  const roadmapIds = (roadmaps ?? []).map((roadmap) => roadmap.id)
  const [{ data: nodes }, { data: evaluations }] = await Promise.all([
    roadmapIds.length
      ? db
          .from("roadmap_nodes")
          .select("id, title, status, order_index")
          .in("roadmap_id", roadmapIds)
          .order("order_index")
      : Promise.resolve({ data: [] }),
    db
      .from("evaluations")
      .select("id, final_status, final_score, submission_id")
      .in(
        "submission_id",
        (submissions ?? []).map((row) => row.id).length
          ? (submissions ?? []).map((row) => row.id)
          : ["00000000-0000-0000-0000-000000000000"],
      ),
  ])
  return {
    project,
    interview,
    roadmaps: roadmaps ?? [],
    nodes: nodes ?? [],
    lessons: lessons ?? [],
    tasks: tasks ?? [],
    submissions: submissions ?? [],
    evaluations: evaluations ?? [],
  }
}
