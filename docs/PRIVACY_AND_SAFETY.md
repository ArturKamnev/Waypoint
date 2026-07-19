# Privacy and safety

Learners provide account details, a learning goal, interview answers, progress, practice submissions, and optional profile preferences. Supabase stores account/session and product data under row-level security. Server-side operations use a service role only where infrastructure requires it; that credential is never sent to the browser.

For an AI task, the server sends the task-relevant learning context, instructions/rubric, and submitted answer to the configured provider. It does not intentionally send server secrets, service-role keys, auth cookies, or unrelated user records. Logs are designed to keep credentials and raw sensitive responses out of operational output.

Progress is persisted to support the learning lifecycle. Account/data deletion is not yet a self-service alpha feature; requests should be handled by the project owner. This is not a statement of certification or guaranteed anonymity.

AI output is treated as untrusted: strict schemas, Zod/domain validation, server-side scoring, and deterministic fallback protect the flow. **ИИ может ошибаться. Проверяйте важную информацию.**
