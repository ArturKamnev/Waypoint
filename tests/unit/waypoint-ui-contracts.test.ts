import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

const read = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8")

describe("Waypoint UI polish contracts", () => {
  it("keeps the desktop sidebar on the 256px/72px grid and one 40px collapsed axis", () => {
    const shell = read("apps/web/src/features/navigation/components/app-shell.tsx")

    expect(shell).toContain(
      'collapsed ? "md:grid-cols-[72px_minmax(0,1fr)]" : "md:grid-cols-[256px_minmax(0,1fr)]"',
    )
    expect(shell).toContain('collapsed ? "mx-auto w-10 justify-center p-0"')
    expect(shell).toContain('collapsed ? "px-0" : "px-2"')
    expect(shell).toContain('collapsed ? "size-10 justify-center" : "gap-2"')
    expect(shell).toContain('className="flex size-10 shrink-0 items-center justify-center"')
    expect(shell).toContain("w-full min-w-0 max-w-full self-start flex-col overflow-x-hidden overflow-y-auto")
    expect(shell).toContain("document.cookie = `waypoint-sidebar-collapsed=")
    expect(shell).toContain("<CollapsedTooltip")
    expect(shell).toMatch(/<Navigation\s+locale=\{locale\}\s+project=\{project\}\s+onNavigate=/)
  })

  it("uses the requested Lucide navigation semantics and compact icon sizes", () => {
    const shell = read("apps/web/src/features/navigation/components/app-shell.tsx")
    const theme = read("apps/web/src/features/navigation/components/theme-switcher.tsx")

    for (const icon of [
      "House",
      "GraduationCap",
      "Route",
      "BookOpen",
      "Plus",
      "UserRound",
      "Settings",
      "Shield",
      "LogOut",
      "PanelLeftClose",
      "PanelLeftOpen",
    ]) {
      expect(shell).toContain(icon)
    }
    expect(shell).not.toContain("ChartNoAxesColumnIncreasing")
    for (const icon of ["Palette", "Sun", "Moon", "Monitor"]) expect(theme).toContain(icon)
    expect(shell).toContain('className="block size-[18px]"')
    expect(shell).toContain('className="size-[17px]"')
  })

  it("defines one accessible generation state and uses it throughout learner generation flows", () => {
    const component = read("apps/web/src/components/mentor-generation-state.tsx")
    const interview = read("apps/web/src/features/interviews/components/project-setup-flow.tsx")
    const roadmap = read("apps/web/src/features/roadmaps/components/roadmap-workspace.tsx")
    const lesson = read("apps/web/src/features/lessons/components/lesson-workspace.tsx")
    const practice = read("apps/web/src/features/practice/components/practice-panel.tsx")

    for (const copy of [
      "Изучаем вашу цель",
      "Подготавливаем следующий вопрос",
      "Собираем ваш учебный профиль",
      "Создаём учебный маршрут",
      "Подготавливаем урок",
      "Подбираем практическое задание",
      "Проверяем ваш ответ",
      "Уточняем результат",
      "Подготавливаем подсказку",
    ]) {
      expect(component).toContain(copy)
    }
    expect(component).toContain('aria-live="polite"')
    expect(component).toContain('aria-busy="true"')
    expect(component).toContain("18_000")
    expect(component).toContain("Это занимает немного больше времени, чем обычно.")
    expect(interview).toMatch(/operation="(goal|profile|roadmap)"/)
    expect(roadmap).toContain('operation="roadmap"')
    expect(lesson).toContain('operation="lesson"')
    expect(practice).toContain('operation="practice"')
    expect(practice).toContain('operation="evaluation"')
    expect(practice).toContain('setGenerationOperation("review")')
    expect(practice).toContain("requestInFlight.current")
  })

  it("limits theme animation to colors, skips initial animation, and supports reduced motion", () => {
    const css = read("apps/web/src/app/globals.css")
    const provider = read("apps/web/src/components/theme-provider.tsx")
    const switcher = read("apps/web/src/features/navigation/components/theme-switcher.tsx")
    const logo = read("apps/web/src/features/navigation/components/waypoint-logo.tsx")

    expect(css).toContain("html.theme-transitioning")
    expect(css).toContain(
      "transition-property: background-color, color, border-color, fill, stroke, box-shadow",
    )
    expect(css).not.toMatch(/transition\s*:\s*all/)
    expect(css).not.toContain("transition-all")
    expect(css).toContain("prefers-reduced-motion: reduce")
    expect(provider).not.toContain("disableTransitionOnChange")
    expect(switcher).toContain('root.classList.add("theme-transitioning")')
    expect(switcher).toContain("260")
    expect(logo).toContain("transition-opacity duration-200")
    expect(logo).toContain("dark:opacity-0")
    expect(logo).toContain("dark:opacity-100")
  })
})
