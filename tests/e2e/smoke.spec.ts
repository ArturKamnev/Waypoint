import { expect, test } from "@playwright/test"

test("renders the product shell without browser errors", async ({ page }, testInfo) => {
  const browserErrors: string[] = []
  page.on("console", (message) => {
    if (message.type() === "error") browserErrors.push(message.text())
  })
  page.on("pageerror", (error) => browserErrors.push(error.message))

  await page.goto("/")
  await page.waitForLoadState("networkidle")

  await expect(page).toHaveTitle(/Learn2Future/)
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Учитесь последовательно")
  await expect(page.getByText("Разработка MVP")).toBeVisible()
  await expect(page.getByRole("link", { name: "Войти в приложение" })).toHaveAttribute(
    "href",
    "/auth/sign-in",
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
