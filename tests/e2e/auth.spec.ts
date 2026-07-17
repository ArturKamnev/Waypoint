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
  if (typeof value === "object" && value !== null) {
    return Object.values(value).flatMap(collectStrings)
  }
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

test("critical password auth, profile, logout, and recovery flow", async ({
  page,
  request,
}, testInfo) => {
  test.skip(process.env.AUTH_E2E !== "1" || testInfo.project.name !== "desktop-chromium")
  test.setTimeout(90_000)

  const email = `auth-${Date.now()}@example.com`
  const password = "Secure12345"
  const newPassword = "Updated12345"

  await page.goto("/dashboard")
  await expect(page).toHaveURL(/\/auth\/sign-in\?next=%2Fdashboard/)

  await page.goto("/auth/sign-up")
  await page.getByLabel("Как к вам обращаться").fill("Тестовый пользователь")
  await page.getByLabel("Эл. почта").fill(email)
  await page.getByLabel("Пароль", { exact: true }).fill(password)
  await page.getByLabel("Повторите пароль").fill(password)
  await page.getByRole("button", { name: "Показать пароль" }).first().click()
  await expect(page.getByLabel("Пароль", { exact: true })).toHaveAttribute("type", "text")
  await page.getByRole("button", { name: "Скрыть пароль" }).click()
  await page.getByRole("button", { name: "Создать аккаунт" }).click()
  await expect(page).toHaveURL(/\/auth\/confirm\?status=pending/)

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
  await expect(
    page.getByRole("heading", { name: "Здравствуйте, Тестовый пользователь" }),
  ).toBeVisible({ timeout: 15_000 })

  const sidebar = page.getByTestId("desktop-sidebar")
  await expect(sidebar).toHaveCSS("width", "256px")
  const expandedBox = await sidebar.boundingBox()
  expect(expandedBox?.width).toBe(256)

  const collapseToggle = sidebar.getByRole("button", { name: "Свернуть меню" })
  await collapseToggle.focus()
  await page.keyboard.press("Enter")
  await expect(sidebar).toHaveAttribute("data-collapsed", "true")
  await expect(sidebar).toHaveCSS("width", "72px")
  await expect.poll(async () => (await sidebar.boundingBox())?.width).toBe(72)
  const collapsedBox = await sidebar.boundingBox()
  const collapsedAxis = (collapsedBox?.x ?? 0) + (collapsedBox?.width ?? 0) / 2

  const collapsedTargets = [
    sidebar.getByRole("button", { name: "Развернуть меню" }),
    sidebar.getByRole("link", { name: /Waypoint:/ }),
    sidebar.getByRole("link", { name: "Новое направление" }),
    ...(await sidebar.locator("nav a").all()),
    sidebar.getByRole("link", { name: "Настройки" }),
    sidebar.getByRole("button", { name: "Открыть меню пользователя" }),
  ]
  const centers = await Promise.all(
    collapsedTargets.map(async (target) => {
      const box = await target.boundingBox()
      expect(box?.width).toBe(40)
      expect(box?.height).toBe(40)
      return (box?.x ?? 0) + (box?.width ?? 0) / 2
    }),
  )
  for (const center of centers) {
    expect(Math.abs(center - collapsedAxis)).toBeLessThanOrEqual(0.5)
  }

  const activeBefore = await sidebar.getByRole("link", { name: "Главная" }).boundingBox()
  await sidebar.getByRole("link", { name: "Моё обучение" }).click()
  await expect(page).toHaveURL(/\/projects$/)
  const activeAfter = await sidebar.getByRole("link", { name: "Моё обучение" }).boundingBox()
  expect(activeAfter?.width).toBe(activeBefore?.width)
  expect(activeAfter?.height).toBe(activeBefore?.height)
  const activeAfterCenter = (activeAfter?.x ?? 0) + (activeAfter?.width ?? 0) / 2
  expect(Math.abs(activeAfterCenter - collapsedAxis)).toBeLessThanOrEqual(0.5)

  for (const label of ["Главная", "Моё обучение", "Настройки"]) {
    await page.mouse.move(0, 0)
    await sidebar.getByRole("link", { name: label }).hover()
    await expect(page.getByRole("tooltip", { name: label })).toBeVisible()
  }

  const collapsedWidth = (await sidebar.boundingBox())?.width
  await sidebar.getByRole("button", { name: "Открыть меню пользователя" }).click()
  await expect(page.getByRole("menu")).toBeVisible()
  expect((await sidebar.boundingBox())?.width).toBe(collapsedWidth)
  await page.keyboard.press("Escape")

  await page.reload()
  await expect(sidebar).toHaveAttribute("data-collapsed", "true")
  await expect(sidebar).toHaveCSS("width", "72px")
  await sidebar.getByRole("button", { name: "Развернуть меню" }).click()
  await expect(sidebar).toHaveCSS("width", "256px")

  await page.goto("/settings/profile")
  await expect(page.getByLabel("Как к вам обращаться")).toHaveValue("Тестовый пользователь")
  await page.getByLabel("Как к вам обращаться").fill("Обновлённый пользователь")
  await page.getByLabel("Язык интерфейса").click()
  await page.getByRole("option", { name: "Английский" }).click()
  await page.getByLabel("Часовой пояс").click()
  await page.getByRole("option", { name: "Asia/Almaty" }).click()
  await page.getByRole("button", { name: "Сохранить изменения" }).click()
  await expect(page.getByText("Профиль сохранён.")).toBeVisible()
  await page.getByRole("button", { name: "Выйти из аккаунта" }).click()
  await expect(page).toHaveURL(/\/auth\/sign-in$/)

  await page.getByLabel("Эл. почта").fill(email)
  await page.getByLabel("Пароль", { exact: true }).fill("Wrong12345")
  await page.getByRole("button", { name: "Войти" }).click()
  await expect(page.getByText("Неверный email или пароль.")).toBeVisible()
  await page.getByLabel("Пароль", { exact: true }).fill(password)
  await page.getByRole("button", { name: "Войти" }).click()
  await expect(page).toHaveURL(/\/dashboard$/)

  await page.goto("/projects/new")
  await page.getByLabel("Название направления").fill("Python backend: первый проект")
  await page.getByLabel("Чему хотите научиться?").fill("Коротко")
  await page.getByRole("button", { name: "Сохранить и продолжить" }).click()
  await expect(page.getByText("Опишите цель минимум в 10 символах.")).toBeVisible()
  await page
    .getByLabel("Чему хотите научиться?")
    .fill("Освоить Python для создания backend-сервисов с понятной практикой.")
  await page.getByLabel("Направление").click()
  await page.getByRole("option", { name: "Python Backend" }).click()
  await page.getByLabel("Ваш текущий уровень").click()
  await page.getByRole("option", { name: "Знаю основы" }).click()
  await page.getByLabel("Времени в неделю").fill("6")
  await page.getByRole("button", { name: "Сохранить и продолжить" }).click()
  await expect(page).toHaveURL(/\/projects\/[\da-f-]+$/)
  await expect(page.getByRole("heading", { name: "Python backend: первый проект" })).toBeVisible()

  await page.getByRole("button", { name: "Редактировать" }).click()
  await page.getByLabel("Название направления").fill("Python backend: обновлённый проект")
  await page.getByRole("button", { name: "Сохранить изменения" }).click()
  await expect(page.getByText("Изменения сохранены.")).toBeVisible()
  await expect(
    page.getByRole("heading", { name: "Python backend: обновлённый проект" }),
  ).toBeVisible()

  await page.getByRole("button", { name: "Действия с проектом" }).click()
  await page.getByRole("menuitem", { name: "Поставить на паузу" }).click()
  await expect(page.getByText("Проект поставлен на паузу.")).toBeVisible()
  await page.getByRole("button", { name: "Действия с проектом" }).click()
  await page.getByRole("menuitem", { name: "Архивировать" }).click()
  await expect(page.getByText("Проект перемещён в архив.")).toBeVisible()
  await page.getByRole("button", { name: "Действия с проектом" }).click()
  await page.getByRole("menuitem", { name: "Восстановить" }).click()
  await expect(page.getByText("Проект восстановлен как черновик.")).toBeVisible()
  await page.getByRole("button", { name: "Действия с проектом" }).click()
  await page.getByRole("menuitem", { name: "Удалить" }).click()
  await page.getByRole("button", { name: "Удалить" }).last().click()
  await expect(page.getByText("Проект удалён.")).toBeVisible()
  await page.goto("/projects")
  await expect(page.getByText("Пока нет направлений обучения")).toBeVisible()

  await page.goto("/settings/profile")
  await page.getByRole("button", { name: "Выйти из аккаунта" }).click()
  await expect(page).toHaveURL(/\/auth\/sign-in$/)
  await page.goto("/auth/forgot-password")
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

  await page.goto("/settings/profile")
  await expect(page.getByLabel("Как к вам обращаться")).toHaveValue("Обновлённый пользователь")
})
