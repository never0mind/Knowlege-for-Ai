# Техническая спецификация Skill OS (v1: GitHub Pages + Private Gist, без LLM API)

## 1. Назначение и рамки v1
**Skill OS** — персональный интерактивный учебник-тренажёр (MacBook + iPhone) с нулевой стоимостью хостинга, без серверного бэкенда и без встроенного LLM API.

### Входит в v1
- Статический веб-сайт на **GitHub Pages** (автодеплой через GitHub Actions при пуше в `main`, в `vite.config.ts` зафиксирован `base: '/<repo>/'`).
- Адаптивный **PWA**-клиент (`manifest.json` + иконка). Service Worker кэширует App Shell (Vite-ассеты с хэшами) и `/content/` по стратегии `StaleWhileRevalidate`/`NetworkFirst`, чтобы приложение открывалось в метро без сети, но быстро обновлялось после `git push`.
- **Синхронизация прогресса MacBook ↔ iPhone через 1 приватный GitHub Gist:**
  - **Безопасность токена:** используется **Fine-grained PAT** со сроком действия и правами строго **только `Gists: Read and write`** (без доступа к репозиториям). Токен **никогда не хранится в коде** — вводится 1 раз в окне настроек (на iPhone — строго **уже внутри установленной PWA**, т.к. её `localStorage` изолирован от Safari!).
  - **Защита от XSS:** строгий `<meta http-equiv="Content-Security-Policy">` (`connect-src 'self' https://api.github.com`) и полный запрет `dangerouslySetInnerHTML`.
  - **Привязка второго устройства и протокол без потерь (ETag + Merge):** хранится явный `gist_id` (при первом входе на втором устройстве — автопоиск по `description` или ввод `gist_id` вручную). Перед каждым `PATCH /gists/:id` выполняется цикл: `GET (If-None-Match: ETag)` → `Zod.safeParse` → `merge(remote, local)` → `PATCH`.
  - **Merge-правило:** `user_progress` сливается по наибольшему `updated_at` каждого `unit_id`; `field_logs` и `case_attempts` объединяются по уникальному `id` (union). Чтобы JSON не превысил лимит 1 МБ GitHub API (`truncated: true`), `case_attempts` хранит последние 500 записей (или ротируется), а полная история при необходимости выгружается вручную.
  - **Отказоустойчивость в РФ и метро:** все запросы с `AbortController` (таймаут 8–10 с), очередь повторов с exponential backoff + jitter, остановка очереди и явный баннер при `401/403/404`. В UI всегда виден индикатор статуса (`Synced / Pending / Offline / Error`).
  - **Страховка:** кнопка «Экспорт / Импорт JSON-бэкапа» (защита от 7-дневной очистки `localStorage` в iOS Safari при долгом простое).
- **Интерактивные форматы без LLM API:** 6 паттернов из `docs/PEDAGOGY_UX_SYSTEM.md` + программная сборка «Пакета для ИИ-чата» в 1 клик.

### Жёстко НЕ входит в v1 (Anti-Scope)
- Серверный бэкенд, Postgres, платный PaaS, встроенный LLM API.
- Публичная регистрация для других пользователей (при открытии курса наружу в v2 потребуется переезд на свой бэкенд/БД).
- Многоходовые ролевые чат-симуляции внутри сайта (вынесены во внешний умный чат).

---

## 2. Целевой стек v1 (единый для всех чатов)
- **Сборка и фронтенд:** Vite (`base: '/<repo>/'`) + React + TypeScript + Tailwind CSS.
- **Роутинг на GitHub Pages:** `HashRouter` (чтобы обновление страницы на GitHub Pages никогда не давало `404`).
- **Валидация контента:** **Zod** — проверка всех JSON-файлов в `/content/` на этапе `npm run build` и валидация JSON при чтении из Gist.
- **Дизайн-система:** будет зафиксирована в корневом `DESIGN.md` **после** выбора визуальных ориентиров из `docs/DESIGN_REFERENCES.md`.
- **Мобильный UX (iOS Safari):** `100dvh`, `env(safe-area-inset-bottom)`, `font-size >= 16px` в полях ввода, отсутствие обязательного длинного ввода текста в дороге.

---

## 3. Структура состояния для синхронизации (JSON в Private Gist)
- `schema_version`: версия формата файла прогресса.
- `user_progress`: словарь `{ [unit_id]: { status, mastery_score, chat_insight?, next_review_at, updated_at } }`.
- `case_attempts`: массив последних 500 попыток `{ id, unit_id, selected_option, selected_reason, is_correct, created_at }`.
- `field_logs`: массив `{ id, module_id, block_id, context_tag, action_note, real_outcome, created_at }`.
- `sync_queue` и `gist_etag`: локальная очередь неотправленных изменений и последний ETag (хранятся только в `localStorage` конкретного устройства).

---

## 4. Формат контента в Git (`/content/modules/<module_slug>/`)
Каждый `.json`-файл — либо **тема-юнит (`topic`)**, либо **полевая миссия блока (`field_mission`, 1 на блок)**, валидируемые через Zod:
- `id`, `module_id`, `block_id`, `order`, `title`, `tier` (`core | deep`)
- `kind`: `topic | field_mission`
- `depends_on`: массив `unit_id` (строгая последовательность)
- `device_fit`: `mobile_quick | desktop_deep | both`
- `layer`: `core` (вечный фундамент) | `ephemeral` (обновляемый слой)
- `steps` *(для `kind: topic`)*:
  - `worked_example`: разбор мышления эксперта + `gold_example` (`evidence_type`, реальный рыночный исход, первоисточник);
  - `interactive_widget`: тип из `P1..P4` + данные виджета;
  - `retrieval_card`: 1-минутный микро-сценарий (макс. 2 карточки/день);
  - `chat_role`: `AI Tutor | AI Coach | AI Simulator | AI Student` (Пакет для ИИ-чата собирается программно из единого шаблона и полей юнита).
