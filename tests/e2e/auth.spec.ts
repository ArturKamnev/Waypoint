import { expect, test, type APIRequestContext } from "@playwright/test"
import { z } from "zod"

const mailListSchema = z.object({
  messages: z.array(
    z.object({
      ID: z.string(),
      Subject: z.string(),
      To: z.array(z.object({ Address: z.string() })),
    }),
  ),
})

function collectStrings(value: unknown): string[] {
  if (typeof value === "string") return [value]
  if (Array.isArray(value)) return value.flatMap(collectStrings)
  if (typeof value === "object" && value !== null) return Object.values(value).flatMap(collectStrings)
  return []
}

async function findAuthEmail(
  request: APIRequestContext,
  email: string,
  excludedMessageId?: string,
) {
  const listResponse = await request.get("http://127.0.0.1:54324/api/v1/messages")
  if (!listResponse.ok()) return null

  const list = mailListSchema.safeParse(await listResponse.json())
  if (!list.success) return null

  const summary = list.data.messages.find(
    (message) =>
      message.ID !== excludedMessageId &&
      message.To.some((recipient) => recipient.Address.toLowerCase() === email.toLowerCase()),
  )
  if (!summary) return null

  const messageResponse = await request.get(
    `http://127.0.0.1:54324/api/v1/message/${encodeURIComponent(summary.ID)}`,
  )
  if (!messageResponse.ok()) return null

  const content: unknown = await messageResponse.json()
  const authUrl = collectStrings(content)
    .flatMap((text) => text.match(/https?:\/\/[^\s"'<>]+/g) ?? [])
    .map((url) => url.replaceAll("&amp;", "&"))
    .find((url) => url.includes("/auth/v1/verify"))

  return authUrl ? { id: summary.ID, url: authUrl } : null
}

test("critical password auth and recovery flow", async ({ page, request }, testInfo) => {
  test.skip(process.env.AUTH_E2E !== "1" || testInfo.project.name !== "desktop-chromium")
  test.setTimeout(90_000)

  const email = `auth-${Date.now()}@example.com`
  const password = "Secure12345"
  const newPassword = "Updated12345"

  await page.goto("/dashboard")
  await expect(page).toHaveURL(/\/auth\?mode=login&next=%2Fdashboard/)

  await page.goto("/auth?mode=register")
  await page.getByLabel("Как к вам обращаться").fill("Тестовый пользователь")
  await page.getByLabel("Эл. почта").fill(email)
  await page.getByLabel("Пароль", { exact: true }).fill(password)
  await page.getByLabel("Повторите пароль").fill(password)
  await page.getByRole("button", { name: "Показать пароль" }).first().click()
  await expect(page.getByLabel("Пароль", { exact: true })).toHaveAttribute("type", "text")
  await page.getByRole("button", { name: "Скрыть пароль" }).click()
  await page.getByRole("button", { name: "Создать аккаунт" }).click()
  await expect(page).toHaveURL(/\/auth\?mode=register/)
  await expect(page.getByRole("heading", { name: "Проверьте почту" })).toBeVisible()

  let confirmation: Awaited<ReturnType<typeof findAuthEmail>> = null
  await expect
    .poll(async () => {
      confirmation = await findAuthEmail(request, email)
      return confirmation?.url
    })
    .toBeTruthy()

  if (!confirmation) throw new Error("Confirmation email was not received")
  await page.goto(confirmation.url)
  await expect(page).toHaveURL(/\/dashboard$/)

  await page.goto("/settings/profile")
  await page.getByRole("button", { name: "Выйти из аккаунта" }).click()
  await expect(page).toHaveURL(/\/auth\?mode=login$/)

  await page.getByLabel("Эл. почта").fill(email)
  await page.getByLabel("Пароль", { exact: true }).fill("Wrong12345")
  await page.getByRole("button", { name: "Войти" }).click()
  await expect(page.getByText("Неверный email или пароль.")).toBeVisible()
  await page.getByLabel("Пароль", { exact: true }).fill(password)
  await page.getByRole("button", { name: "Войти" }).click()
  await expect(page).toHaveURL(/\/dashboard$/)

  await page.goto("/settings/profile")
  await page.getByRole("button", { name: "Выйти из аккаунта" }).click()
  await expect(page).toHaveURL(/\/auth\?mode=login$/)
  await page.goto("/auth?mode=recovery")
  await page.getByLabel("Эл. почта").fill(email)
  await page.getByRole("button", { name: "Отправить ссылку" }).click()
  await expect(page.getByText(/Если аккаунт существует/)).toBeVisible()

  let recovery: Awaited<ReturnType<typeof findAuthEmail>> = null
  await expect
    .poll(async () => {
      recovery = await findAuthEmail(request, email, confirmation.id)
      return recovery?.url
    })
    .toBeTruthy()

  if (!recovery) throw new Error("Recovery email was not received")
  await page.goto(recovery.url)
  await expect(page).toHaveURL(/\/auth\/update-password$/)
  await page.getByLabel("Новый пароль", { exact: true }).fill(newPassword)
  await page.getByLabel("Повторите новый пароль").fill(newPassword)
  await page.getByRole("button", { name: "Сохранить пароль" }).click()
  await expect(page).toHaveURL(/\/dashboard$/)
})
