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

## Live smoke test и блокеры

Полный production smoke test и production deployment не выполнены: локальный Vercel CLI отверг недействительный токен, а подключённый Vercel API не возвращает проект для доступной команды. Реальный AI-запрос намеренно не запускался до исправления доступа к Vercel и обновления production-кода. Для завершения нужны действительный Vercel token/проектная привязка, deployment, затем один ограниченный alpha-сценарий.
