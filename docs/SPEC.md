# Техническая спецификация Skill OS (v1 — без встроенного LLM API)

## 1. Назначение и рамки v1
**Skill OS** — закрытый персональный интерактивный учебник-тренажёр (1 пользователь, но со схемой БД «на вырост») для работы с MacBook и телефона.

### Входит в v1
- Закрытый вход (логин + пароль внутри приложения, 1 сид-аккаунт, `HttpOnly` cookie на 30 дней — без Magic Link и OAuth, которые ломают Standalone PWA на iOS).
- Адаптивный интерфейс в формате **PWA** (`manifest.json` + иконка, без агрессивного кэширования JS в Service Worker).
- **Синхронизация прогресса MacBook ↔ телефон** через лёгкую БД (Postgres).
- **Интерактивные форматы без ИИ-бэкенда:**
  - Карта курса и перекрёстные ссылки между модулями;
  - Структурированная теория (формат Worked Examples);
  - 2-таповые кейсы на телефоне (Тап 1: выбор решения → Тап 2: выбор аргумента/риска → мгновенный эталонный разбор);
  - Задачи с проверяемым ответом (цифры, логические ошибки);
  - Полевые заметки (`field_logs`) — фиксация реальных наблюдений и действий в жизни;
  - Кнопка **«Скопировать / скачать пакет для ИИ-чата»** (1 клик → готовый промпт с теорией, кейсом и правилами для внешнего умного чата).

### Жёстко НЕ входит в v1 (Anti-Scope)
- Встроенный LLM API, серверные прокси к OpenAI/Anthropic/OpenRouter, биллинг токенов.
- Публичная регистрация, подписки, социальные функции.
- Админ-панель (весь контент лежит в Git в `/content/modules/`).

---

## 2. Целевой стек v1 (единый для всех чатов)
- **Фреймворк:** Next.js (App Router, TypeScript) + Tailwind CSS.
- **База данных:** PostgreSQL (через управляемый российский PaaS с автодеплоем из GitHub и авто-HTTPS для PWA, чтобы сайт стабильно открывался с телефона в РФ без VPN).
- **ORM / Валидация:** Drizzle ORM (или Prisma — фиксируется при старте кода) + **Zod** для валидации всех JSON-файлов контента на этапе `npm run build`.
- **Мобильный UX (iOS Safari):** обязательны `100dvh`, `env(safe-area-inset-bottom)`, `font-size >= 16px` в полях ввода, сохранение черновиков заметок в `localStorage` до `200 OK`.

---

## 3. Минимальная схема БД (Postgres)
Вся работа с БД идёт строго через серверные обработчики с фильтрацией `WHERE user_id = session.userId`:
- `users` (`id`, `login`, `password_hash`, `created_at`)
- `user_progress` (`id`, `user_id`, `unit_id`, `status`, `mastery_score`, `next_review_at`, `updated_at`)
- `case_attempts` (`id`, `user_id`, `unit_id`, `selected_option`, `selected_reason`, `is_correct`, `created_at`)
- `field_logs` (`id`, `user_id`, `module_id`, `context_tag`, `action_note`, `real_outcome`, `created_at`)

---

## 4. Формат контента в Git (`/content/modules/<module_slug>/`)
Каждый юнит хранится в JSON/Markdown и валидируется при сборке:
- `id`, `module_id`, `order`, `title`
- `mechanic`: `worked_example | two_tap_case | logic_drill | field_mission`
- `device_fit`: `mobile_quick | desktop_deep | both`
- `layer`: `core` (вечный фундамент) | `ephemeral` (обновляемый слой)
- `cross_refs`: массив `unit_id` из других модулей (для графа связей)
- `content`: теория/кейс + `gold_example` (реальный рыночный исход + первоисточник)
- `ai_chat_packet`: готовый шаблон контекста и ролевой инструкции для копирования во внешний ИИ-чат.
