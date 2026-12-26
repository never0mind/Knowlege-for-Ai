# Техническая спецификация Skill OS (v1: GitHub Pages + Private Gist, без LLM API)

## 1. Назначение и рамки v1
**Skill OS** — персональный интерактивный учебник-тренажёр (MacBook + iPhone) с нулевой стоимостью хостинга, без серверного бэкенда и без встроенного LLM API.

### Входит в v1
- Статический веб-сайт на **GitHub Pages** (автодеплой через GitHub Actions при пуше в `main`, в `vite.config.ts` зафиксирован `base: '/<repo>/'`).
- Адаптивный **PWA**-клиент (`manifest.json` + иконка). Service Worker кэширует App Shell (Vite-ассеты с хэшами) и `/content/` по стратегии `StaleWhileRevalidate`/`NetworkFirst`, чтобы приложение открывалось в метро без сети, но быстро обновлялось после `git push`.
- **Синхронизация прогресса MacBook ↔ iPhone через 1 приватный GitHub Gist:**
  - **Безопасность токена:** используется **Fine-grained PAT** со сроком действия и правами строго **только `Gists: Read and write`** (без доступа к репозиториям). Токен **никогда не хранится в коде** — вводится 1 раз в окне настроек (на iPhone — строго **уже внутри установленной PWA**, т.к. её `localStorage` изолирован от Safari!).
  - **Защита от XSS и self-hosted шрифты:** строгий `<meta http-equiv="Content-Security-Policy">` (`default-src 'self'; font-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self' https://api.github.com`), шрифты `Literata`, `Golos Text`, `IBM Plex Mono` ставятся локально через `@fontsource` (работают оффлайн в метро), полный запрет `dangerouslySetInnerHTML`.
  - **Привязка второго устройства и протокол без потерь (ETag + Merge):** хранится явный `gist_id` (при первом входе на втором устройстве — автопоиск по `description` или ввод `gist_id` вручную). Перед каждым `PATCH /gists/:id` выполняется `GET (If-None-Match: ETag)`: если `304 Not Modified` — удалённый файл не менялся, можно сразу делать `PATCH` поверх локального кэша; если `200 OK` — выполняется `Zod.safeParse` → `merge(remote, local)` → `PATCH`.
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
- **Дизайн-система:** зафиксирована в корневом `DESIGN.md` (эстетика Stripe Press: *Warm Paper* + *Warm Ink*, локальные шрифты `@fontsource`, Anti-AI-Slop контракт).
- **Мобильный UX (iOS Safari):** `100dvh`, `env(safe-area-inset-bottom)`, `font-size >= 16px` в полях ввода, отсутствие обязательного длинного ввода текста в дороге.

---

## 3. Структура состояния для синхронизации (JSON в Private Gist)
- `schema_version`: версия формата файла прогресса.
- `user_progress`: словарь `{ [unit_id]: { status: 'not_started' | 'in_progress' | 'completed' | 'mastered', review_stage: 0 | 1 | 2 | 3, chat_insight?, next_review_at, updated_at } }`. Переход `completed` → `mastered` происходит при достижении `review_stage >= 1` (`0` = закрыто → `+3д` → `1` → `+10д` → `2` → `+30д` → `3`) ИЛИ при сдаче `block_exam`.
- `case_attempts`: массив последних 500 попыток `{ id, unit_id, widget_type: 'P1' | 'P2' | 'P3' | 'P4' | 'P5' | 'P6', confidence: 1 | 2 | 3, payload, is_correct, created_at }` (`payload` хранит универсальный ответ для слайдера, Bug Hunt, 2-тапового кейса или ветвящегося сценария).
- `field_logs`: массив `{ id, module_id, block_id, context_tag, action_note, real_outcome, created_at }`.
- `sync_queue` и `gist_etag`: локальная очередь неотправленных изменений и последний ETag (хранятся только в `localStorage` конкретного устройства).

---

## 4. Формат контента в Git (`/content/modules/<module_slug>/`)
Каждый `.json`-файл — **тема-юнит (`topic`)**, **смешанный экзамен блока (`block_exam`)** или **бонусная полевая миссия (`field_mission`)**, валидируемые через Zod:
- `id`, `module_id`, `block_id`, `order`, `title`
- `depth`: `core` (обязательное ядро) | `deep` (углублённый слой)
- `stability`: `evergreen` (вечный фундамент) | `ephemeral` (обновляемый слой)
- `kind`: `topic | block_exam | field_mission`
- `depends_on`: массив `unit_id` (строгая последовательность)
- `device_fit`: `mobile_quick | desktop_deep | both`
- `optional_ai_chat_role` *(на уровне корня юнита, опционально)*: `AI Tutor | AI Coach | AI Simulator | AI Student`
- `steps` *(для `kind: topic` — 5-ступенчатый самодостаточный поток)*:
  - `pre_challenge`: вызов до теории (0 новых терминов, `<= 2–3` интуитивных переменных, ограниченный прогноз + confidence);
  - `theory_sections`: 4 секции глубокой теории (первая **явно разбирает выбор из `pre_challenge`**, далее механизм, границы и 2 параллельных кейса + вопрос на структурное сходство);
  - `active_practice`: (опц. `completion_step` для сложных расчётных тем) + интерактив `P1–P4` (`Explorable Slider`, `Contrastive A/B`, `Bug Hunt`, `Branching Scenario`) + `gold_example`;
  - `far_transfer_case`: основная + **изоморфная запасная задача** (при ошибке в первой) с шумовыми данными и объяснительным разбором;
  - `retrieval_card`: 1-минутный микро-сценарий (лестница `3 → 10 → 30 дн.`, квота 4–5/день).
- `exam_payload` *(для `kind: block_exam`)*: `{ questions[], pass_threshold, mixed_topics[] }`.
- `mission_payload` *(для `kind: field_mission`)*: `{ mission_prompt, context_tags[], checklist[] }`.
