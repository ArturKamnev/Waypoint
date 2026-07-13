# Стабилизация Alpha

Дата: 2026-07-14

## Подтверждённые корневые причины

- Free-router OpenRouter выбирал разные модели для строгого JSON. В production это дало ошибки `AI_INVALID_JSON`, `AI_TIMEOUT`, `AI_OUTPUT_TRUNCATED` при создании учебного плана и урока.
- Только roadmap отправлялся со строгой JSON Schema; остальные AI-этапы полагались на post-hoc Zod-проверку.
- Ошибка записи в журнал AI могла заменить исходную ошибку провайдера.
- Header, dashboard и профиль самостоятельно выбирали имя и расходились между `profiles.display_name` и локальной частью e-mail.
- В промптах roadmap, уроков, практики и оценки был английский текст и разрешение отвечать по-английски.

## Внесённые исправления

- Все текущие структурные AI-задачи передают strict JSON Schema и `provider.require_parameters`; итог по-прежнему проходит Zod до записи.
- Введена проверка русского learner-facing контента перед сохранением результата.
- Лог AI сохраняет безопасные `http_status`, `schema_version`, `prompt_version`, `completed_at`; сбой логирования не маскирует исходную ошибку.
- Добавлен единый server-side `getCurrentUserProfile()` с безопасным восстановлением отсутствующего профиля и единым приоритетом имени.
- Пользовательские сообщения учебного плана переведены на русский.

## Миграции

- `202607140001_complete_ai_request_observability.sql` — применена в `Learn2Future Alpha` как `complete_ai_request_observability`.

## Проверки

- `pnpm typecheck` — успешно.
- `pnpm lint` — успешно.
- `pnpm test` — 61 успешно, 1 live-AI тест пропущен.
- `pnpm build` — успешно.
- `pnpm test:e2e` — 6 успешно, 3 auth-теста пропущены без локального Supabase.
- Production schema проверена: новые четыре колонки `ai_requests` существуют; security advisor не показал новых проблем от миграции.

## Production deployment и live smoke test

- Production deployment `dpl_67SUH7PApzjWfvzWosD4zML8TGC8` для commit `42ec1c6` успешно завершён.
- `GET /api/health` и `GET /api/ready` на `learn2future-alpha.vercel.app` вернули `200`.
- Vercel Runtime Errors за 30 минут не показал ошибок; error/fatal logs нового deployment отсутствуют.
- Полный authenticated Alpha smoke test с реальным AI-запросом ещё не выполнялся, чтобы не создавать лишние реальные запросы до явного запуска одного тестового сценария.
