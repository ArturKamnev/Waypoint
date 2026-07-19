# Waypoint

Русская версия конкурсного README. **Waypoint** — текущее название продукта; **Learn2Future** — историческое имя репозитория.

[Production](https://learn2future-alpha.vercel.app) · [конкурсные документы](docs/BUILD_WEEK_SUBMISSION.md) · [English README](README.md)

Waypoint — AI-наставник, который помогает сформулировать учебную цель, пройти короткое интервью, подтвердить личный маршрут и двигаться по нему через уроки и практику. Следующая тема открывается сервером только после проверки обязательной практики.

```text
Цель → Интервью → Личный маршрут → Урок → Практика → Проверка → Следующая тема
```

Ключевые возможности: персональный маршрут, уроки по мере продвижения, рубрики, серверное решение о прогрессе, русский интерфейс, строгая проверка AI-ответов и административный AI control plane.

## Запуск

Нужны Node.js 22.x и pnpm 11.11.0.

```bash
pnpm install --frozen-lockfile
Copy-Item .env.example .env.local
pnpm dev
```

Заполните публичные Supabase variables в `.env.local`; server-only ключи не публикуйте. Подробный сценарий — в [JUDGE_QUICKSTART.md](docs/JUDGE_QUICKSTART.md).

```bash
pnpm typecheck
pnpm build
```

## Ограничения

Waypoint находится в alpha, интерфейс Russian-first, бесплатные AI-модели могут быть нестабильны, а платных тарифов пока нет.

Важно: meaningful GPT-5.6 integration в текущем продукте не подтверждена. Это зафиксированный submission blocker в [CODEX_AND_GPT56.md](docs/CODEX_AND_GPT56.md).

Подробнее: [архитектура](docs/ARCHITECTURE.md), [новая работа Build Week](docs/NEW_WORK_DURING_BUILD_WEEK.md), [privacy and safety](docs/PRIVACY_AND_SAFETY.md).
