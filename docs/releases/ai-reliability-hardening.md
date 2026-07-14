# AI reliability hardening

## Карта отказов до изменений

| AI-задача | Фактическая модель и provider | Формат / схема | Риск нестабильности | Исправление |
| --- | --- | --- | --- | --- |
| `goal_validation` | `openrouter/free` в free-режиме; иначе `AI_ROUTING_RULES` | strict JSON Schema + Zod `goalValidationOutputSchema` | случайный free-router, один итоговый статус без устойчивого fallback | capability-filtered цепочка, языковая проверка и детерминированные вопросы |
| `interview_generation` | Маршрут сконфигурирован, но вызовов в продукте нет | нет активного контракта | «мёртвая» задача может быть неверно настроена незаметно | обязательная полная routing-конфигурация и capability gate |
| `interview_summary` | `openrouter/free` в free-режиме; иначе routing JSON | strict JSON Schema + Zod `learningProfileOutputSchema` | нет repair/детерминированного результата, статус интервью может остаться незавершённым | общий pipeline, bounded fallback и terminal state |
| `roadmap_generation` | фиксированный free primary, затем `openrouter/free`; иначе routing JSON | strict JSON Schema + Zod + graph validation | отдельный feature flow, запись roadmap/nodes/edges несколькими операциями | общий pipeline, atomic RPC, compact retry и шаблонный roadmap |
| `lesson_generation` | фиксированный free primary, затем `openrouter/free`; иначе routing JSON | strict JSON Schema + Zod | stale `generating` определяется только по `updated_at`, нет fallback-ready | generation metadata, unique reservation, compact output и безопасный lesson fallback |
| `practice_generation` | фиксированный free primary, затем `openrouter/free`; иначе routing JSON | strict JSON Schema + Zod/rubric checks | аналогично уроку; нет детерминированного задания | общий pipeline, unique reservation и универсальное задание |
| `answer_evaluation` | fixed free primary, затем `openrouter/free`; иначе routing JSON | strict JSON Schema + Zod, затем доменная нормализация | отдельный вызов; повторная проверка параллельных submissions возможна | общий pipeline, idempotent evaluation reservation и terminal failures |
| `evaluation_review` | тот же routing | strict JSON Schema + Zod | не имеет отдельного бюджета/capability policy | task timeout, capability gate и bounded chain |
| `hint_generation` | маршрут сконфигурирован, но вызовов в продукте нет | нет активного контракта | не тестируется и может нарушить contract при включении | полная config validation; без feature-вызова не используется |

Общие первопричины: модельная стратегия смешивала фиксированную free-модель и случайный free router; feature-модули напрямую вызывали `AiRouter.execute`; capability check проверял только structured-output и только для OpenRouter; retry/fallback мог выполнить до четырёх provider-вызовов; отсутствие единого terminal-state контракта приводило к разным обработчикам ошибок.

## Результаты

### Внесённые изменения

- Добавлены режимы `AI_RELIABILITY_MODE=stable|free_alpha`. В `stable` маршруты и цены обязательны из server-side JSON. В `free_alpha` для критических задач используются две фиксированные free-модели; `openrouter/free` не является ни primary, ни fallback для критических structured-задач.
- Все feature-вызовы structured AI проходят через `executeStructuredAiTask`; он создаёт server-only router, включает строгую JSON Schema, capability gate, лимиты, Zod/domain validation и metadata-only logging.
- OpenRouter получает cached (5 минут) runtime capability catalogue; модели без `structured_outputs`/`json_schema`/required parameters исключаются до provider call. Router ограничен тремя provider calls, одним коротким retry для transient errors, одним JSON repair и compact retry для truncation.
- Добавлены task-specific timeouts и in-memory circuit breaker: пять timeout/5xx/invalid-structured failures за 10 минут отключают provider/model на 15 минут.
- Проверка языка перенесена в общий pipeline. При существенной доле английского допускается ровно одна JSON-schema correction; если она не прошла, результат не сохраняется.
- Миграция `202607140003_add_ai_generation_terminal_metadata.sql` добавляет terminal metadata и `fallback_ready` к lesson/practice состояниям, сохраняя уникальность активной сущности.

### Проверки

- TypeScript: пройдено локально.
- Unit tests: 63 passed, 1 skipped (`live-ai-smoke`, без разрешённого реального provider call).
- Production migration, Vercel deployment, Playwright authenticated E2E, 10 mock E2E и live canary не запускались: для этого в данной среде нет подключённого Supabase/Vercel plugin и отдельного разрешения на реальные AI-запросы.

### Оставшиеся блокеры

- Миграция ещё не применена в Supabase production.
- Детеминированные fallback-фабрики для roadmap, lesson, practice и profile не реализованы в этой поставке; поэтому alpha нельзя объявлять полностью стабилизированной.
- Сквозные mock E2E, failure-matrix, production smoke и live canary остаются обязательными до production handoff.
