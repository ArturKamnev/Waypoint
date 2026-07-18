import { expect, test } from "@playwright/test"

test("renders the Waypoint shell without browser errors", async ({ page }, testInfo) => {
  const browserErrors: string[] = []
  page.on("console", (message) => {
    if (message.type() === "error") browserErrors.push(message.text())
  })
  page.on("pageerror", (error) => browserErrors.push(error.message))

  await page.goto("/")
  await page.waitForLoadState("networkidle")

  await expect(page).toHaveTitle(/Waypoint/)
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Учитесь последовательно")
  await expect(page.getByText("Ранний доступ")).toBeVisible()
  await expect(page.getByRole("link", { name: "Перейти к обучению" })).toHaveAttribute(
    "href",
    "/auth?mode=login",
  )

  const bodyWidth = await page.locator("body").evaluate((element) => element.scrollWidth)
  expect(bodyWidth).toBeLessThanOrEqual(testInfo.project.use.viewport?.width ?? bodyWidth)
  expect(browserErrors).toEqual([])
})

test("exposes liveness and readiness endpoints", async ({ request }) => {
  const health = await request.get("/api/health")
  expect(health.status()).toBe(200)
  await expect(health.json()).resolves.toMatchObject({ status: "ok", service: "learn2future-web" })

  const ready = await request.get("/api/ready")
  expect(ready.status()).toBe(200)
  await expect(ready.json()).resolves.toEqual({ status: "ready", checks: { configuration: "ok" } })
})

test("switches and persists light, dark, and system themes without changing geometry", async ({
  page,
}) => {
  await page.goto("/")
  const themeButton = page.getByRole("button", { name: /Тема:/ })
  const before = await page.locator("header").boundingBox()

  await themeButton.click()
  await page.getByRole("menuitemradio", { name: /Тёмная/ }).click()
  await expect(page.locator("html")).toHaveClass(/dark/)
  await expect(page.locator("html")).not.toHaveClass(/theme-transitioning/, { timeout: 500 })
  expect(await page.locator("header").boundingBox()).toEqual(before)

  await page.reload()
  await expect(page.locator("html")).toHaveClass(/dark/)
  await themeButton.click()
  await page.getByRole("menuitemradio", { name: /Светлая/ }).click()
  await expect(page.locator("html")).not.toHaveClass(/dark/)

  await themeButton.click()
  await page.getByRole("menuitemradio", { name: /Как в системе/ }).click()
  await expect.poll(() => page.evaluate(() => localStorage.getItem("theme"))).toBe("system")
})
