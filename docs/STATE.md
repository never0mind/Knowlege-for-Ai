# STATE.md — Текущий статус и журнал решений Skill OS

**Последнее обновление:** 26 декабря 2026
**Текущая фаза:** Проектирование и handoff-пакет завершены (аудит пройден). Готово к параллельному запуску Агента-Разработчика и Агента-Контента.

> **Правило совместного редактирования (против merge-конфликтов):**
> Каждый агент обновляет **только свою секцию** ниже (и общую таблицу «Контрактные запросы»), делая `git pull --rebase` перед пушем в `main`.

---

## Статус разработки (Агент-Разработчик)
- **Этап 1 (Скелет + дизайн-система + CI):** выполнен. Поднят Vite + React + TS + Tailwind v4, `Warm Paper` / `Warm Ink` токены из `DESIGN.md`, строгий CSP (`default-src 'self'`, без `unsafe-eval`), точечный `@fontsource` (`cyrillic` + `latin`: `~196 КБ` все `.woff2`, закрыт `D3`), витрина с проверкой `api.github.com` (`D1`, `D2`) и `.github/workflows/deploy.yml` (`D8`). Референсные `.jpeg` перенесены и сжаты в `docs/assets/` (`D7`).
- **Этап 2 (`src/schemas/content.ts` + валидатор + демо):** выполнен. Созданы `src/schemas/content.ts` (по `SPEC.md` и `CR-01..CR-06`), `src/schemas/progress.ts`, гибридный безопасный движок `P1` без `eval` (`src/engine/safe-expr.ts` + `src/engine/p1-models.ts`, 6 моделей + `custom_formula`), скрипт `scripts/validate-content.ts` (встроен в `npm run build`, закрывает `D9`), загрузчик `src/content/loader.ts` и 2 полных демо-юнита в `content/demo/` (`m0-01-gross-margin-demo.json`, `m1-a-01-strategy-core-demo.json`).
- **Следующий шаг:** Агент-Контента может писать боевые `.json`-юниты в `content/modules/` под `src/schemas/content.ts` и проверять их через `npm run validate:content` (или `npm run build`). Разработчик после одобрения Димы переходит к Этапу 3 (учебный движок, карта курса и UI виджетов `P1-P7` под `375px`).

## Статус контента (Агент-Контента)
- **Программа М0 + М1 и методика теории:** выверены и обновлены с опорой на мировой бенчмарк (Mark Ritson Mini MBA, HBS Online *Value Stick*, Reforge + Wharton). Устранены 7 логических швов программы в `docs/MODULE_1_STRATEGY_MARKETING_PSYCH.md`; зафиксирована **Концепция v2** (`docs/THEORY_CONCEPT.md` + `docs/PEDAGOGY_UX_SYSTEM.md` + `docs/COURSE_MAP.md`).
- **Аудит коммитов Разработчика (`fef63a6`, `6990e57`):** `CR-01..CR-06` реализованы корректно в `src/schemas/content.ts` и `src/engine/p1-models.ts`; границы ролей соблюдены.
- **Банк кейсов и матрица старта:** создан `docs/CASE_BANK.md` (`26` верифицированных компаний: `16` глобальных + `10` РФ/СНГ, с `evidence_tier`, *ex-ante* и `falsifiability`) и расписана матрица проектирования М0 (`m0-01`..`m0-06`) и Блока A (`m1-a-01`..`m1-a-04` + Экзамен A).
- **Следующий шаг:** наполнять боевые `.json`-юниты М0 и Блока A в `content/modules/` с проверкой `npm run validate:content`, а Разработчику учесть обратно совместимую дельту `CR-07..CR-10` под Концепцию v2 перед Этапом 3 UI.

## Контрактные запросы (Контент ↔ Разработчик)
*Сюда Агент-Контента пишет запросы на новые поля/модели в `src/schemas/content.ts`, а Разработчик отмечает статус (`[OPEN]` / `[DONE]`).*

- **`CR-01 [DONE]` — Реестр из 6 декларативных моделей `P1` (без `eval`, под CSP `D4`):** (`src/schemas/content.ts`, `src/engine/p1-models.ts` + `custom_formula` на `src/engine/safe-expr.ts`)
  1. `gross_margin_unit` (М0.1): цена, скидка %, процент выкупа % -> валовая прибыль/ед., маржа %, итог за месяц.
  2. `cac_ltv_payback` (М0.2, Т5): CAC, средний чек, валовая маржа %, месячный отток % -> LTV, LTV/CAC, Payback (мес.), денежный поток на 12 мес.
  3. `cep_reach_duplication` (Т6): доля бюджета на широкий охват против повторных касаний лояльных -> пенетрация категории и прирост новых покупателей за 4 кв.
  4. `binet_brand_activation` (Т8): доля «Бренд vs Активация» (`0-100%`), горизонт (`12-24` мес.) -> две кривые (краткосрочный пик и базовый спрос с затуханием) + суммарная прибыль.
  5. `incrementality_iroas` (Т9): бюджет, Last-Click ROAS, доля каннибализации органики % -> реальный iROAS и чистая инкрементальная прибыль.
  6. `wtp_elasticity_tiers` (Т13): цена базового и про-тарифа, порог эластичности -> выручка, валовая прибыль, доля каннибализации старшего тарифа.
- **`CR-02 [DONE]` — Микро-формат М0 и привязка разбора к выбору из Этапа 1:** (`src/schemas/content.ts`: `format`, `theory_sections` `2..4`, `pre_challenge_feedback`)
  - `format?: 'micro' | 'standard'` (по умолчанию `'standard'`);
  - `theory_sections`: разрешить от `2` до `4` секций (`2` для микро-юнитов М0, `4` для тем М1);
  - `pre_challenge_feedback: Record<string, string>` в первой секции теории для явного разбора конкретного выбранного варианта из `pre_challenge`.
- **`CR-03 [DONE]` — Многослойные объяснения и закрытие вопросов внутри теории (требование владельца):** (`src/schemas/content.ts`: `alt_explanations`, `faq_checks`, `deep_dive`)
  - `alt_explanations?: { eli5?: string; tech_bi_lens?: string }` в секции теории (переключатель или спокойные вкладки «На пальцах / Через стек БИ» для понятий, формул и решений);
  - `faq_checks?: Array<{ question: string; answer: string }>` (блок «Возможные вопросы и возражения», закрывающий логические дыры на месте);
  - `deep_dive?: { title: string; body: string; source_ref: string }` (раскрывающийся углублённый разбор первоисточника).
- **`CR-04 [DONE]` — Расширенный банк кейсов и множественная практика (насмотренность):** (`src/schemas/content.ts`: `cases[]` `2..6`, `practices[]` `1..3`)
  - `cases[]` в секции кейсов: `2` основных кейса для `Analogical Encoding` + `2-3` дополнительных актуальных кейса/антикейса (РФ + мир) с полями `title`, `region`, `summary`, `mechanics`, `falsifiability`, `source_ref`;
  - `practices[]` в `active_practice`: массив от `1` до `3` разнотипных практик (`P1-P4`) в одной теме (плюс опциональный `completion_step`) для тренировки насмотренности.
- **`CR-05 [DONE]` — Декларативные контракты `P2`, `P3`, `P4` и пара `Far Transfer`:** (`src/schemas/content.ts`)
  - `P2` (*Contrastive Pair*): `item_a`, `item_b`, `question`, `options[]`, `correct_id`, `explanations`;
  - `P3` (*Bug Hunt*): `document_title`, `context`, `segments[]` (`id`, `text`, `is_bug`, `bug_label?`, `explanation`), `target_bug_count`;
  - `P4` (*Two-Tap / Branching*): линейный массив `nodes[]` (`id`, `prompt`, `metrics_snapshot?`, `choices[] -> { id, label, next_node_id, feedback }`) + финальный `debrief`;
  - `far_transfer_case`: строго пара `{ primary, isomorphic_backup }` (шумовые цифры, `confidence: 1 | 2 | 3`, объяснение каждого варианта).
- **`CR-06 [DONE]` — Мягкая кросс-файловая валидация (`C9`/`D9`):** (`scripts/validate-content.ts`: строгая проверка `depends_on` / `mixed_topics` в наполненных модулях, `[WARN]` для пустых модулей и `related_units`)
  - `depends_on` валидируется строго внутри существующих модулей;
  - добавить `related_units?: string[]` для ссылок на ещё не созданные М2-М5 (без падения сборки).
- **`CR-07 [OPEN]` — Макро-карта блока (`block_epitome`), `Zoom-out` и точка сохранения для iPhone (обратно совместимо):**
  - поддержать опциональный тип/файл карты блока `{ block_id, problem_questions[], nodes[], edges[] }` для *Problem Map* без спойлеров до старта блока;
  - в `TopicUnitSchema` (optional): `epitome_node_id?: string` и `zoom_out_synthesis?: string` (показывается строго после Этапа 4);
  - в `UnitProgressSchema` (`src/schemas/progress.ts`, optional): `current_step?: 'pre_challenge' | 'theory' | 'practice' | 'far_transfer'` и `pre_challenge_choice_id?: string` (сохранение прогресса при делении урока на 2 сессии на iPhone).
- **`CR-08 [OPEN]` — Апгрейд слоёв теории под Концепцию v2 (обратно совместимо):**
  - в `AltExplanationsSchema`: добавить `concrete_anchor?: { text: string; analogy_limit?: string }` (лейбл в UI «Интуиция / Бытовая модель», `eli5` оставить optional);
  - добавить активные `objection_checks?: Array<{ id: string; claim: string; options: ExplainedOption[] }>` в конце теории (вместо пассивного `faq_checks`, который остаётся optional);
  - в `TopicUnitSchema.steps`: добавить `deep_dive?: DeepDiveSchema` на уровне темы (строго 1 свёрнутый блок в конце Этапа 2).
- **`CR-09 [OPEN]` — Таксономия кейсов (Variation Theory) и поля практики 4C/ID (обратно совместимо):**
  - в `CaseCardSchema` (optional): `role?: 'canonical' | 'transfer_pair' | 'anti_case' | 'edge_case'` и `evidence_tier?: 1 | 2 | 3` (UI: `2` кейса с `is_primary: true` рядом в паре, остальные в свёрнутую полку «Ещё кейсы»);
  - в виджетах `P1-P4` (optional): `optional?: boolean` (доп. практика не блокирует `completed`) и `just_in_time_hint?: string` (свёрнутая памятка в Этапе 3, скрыта в Этапе 4).
- **`CR-10 [OPEN]` — Массив карточек повторения `retrieval_cards[]` (`1-3` шт. на `3 -> 10 -> 30` дней):**
  - в `TopicUnitSchema.steps`: добавить optional `retrieval_cards?: RetrievalCard[]` (`min(1).max(3)`), сохранив `retrieval_card` для совместимости с демо-юнитами.

---

## Журнал ключевых решений (Decision Log)
- **2026-12-26 - Концепция v2 теории, аудит швов М1, 26-кейсовый `CASE_BANK.md` и дельта `CR-07..CR-10`:** после независимого ревью 2 субагентов и сверки с Mark Ritson Mini MBA, HBS Online (*Value Stick*) и Reforge/Wharton устранены 7 швов в `MODULE_1` (Блок A перестроен в `Diagnosis -> Strategy`, базовая инкрементальность `Т9` переведена в Ядро, синтез Sharp vs Ritson уточнён по 3 осям), зафиксирована `docs/THEORY_CONCEPT.md`, собран банк `docs/CASE_BANK.md` и добавлены обратно совместимые запросы `CR-07..CR-10` для Разработчика.
- **2026-12-26 - Аудит `C1-C3`, `C6`, `C8`, стандарт глубины контента и пакет `CR-01..CR-06`:** по итогам проверки эталона (`m0-01` + `m1-a-01`) зафиксирован многослойный формат теории (`eli5` + `tech_bi_lens`, `faq_checks`, `deep_dive`), расширенный банк реальных кейсов (`3-5` кейсов РФ + мир на тему) и множественная практика (`practices[]`). Контрактные запросы `CR-01..CR-06` (включая 6 формульных моделей `P1` под CSP) переданы Разработчику.
- **2026-12-26 — Handoff-пакет и разделение двух агентов:** созданы `CONTENT_RESEARCH_AGENT_CONTEXT.md`, `DEV_AGENT_CONTEXT.md`, `STARTER_PROMPTS.md` с реестрами допущений `C1–C9` и `D1–D9`. Пройден аудит стыковки: выделена папка `content/demo/` для 2 демо-юнитов, зафиксировано разделение секций в `STATE.md` и правило эволюции `src/schemas/content.ts` (владелец — Разработчик).
- **2026-12-26 — Самодостаточность без обязательного ИИ-чата + экспериментальная педагогика:** курс переведён на 5-ступенчатый поток (*Productive Failure → Глубокая теория с Analogical Encoding → Практика P1–P4 → Far Transfer → Retrieval & Смешанный экзамен блока*). Внешний ИИ-чат стал опциональным бонусом.
- **2026-12-26 — Фиксация стиля в `DESIGN.md`:** выбран редакционный премиум Stripe Press (светлый *Warm Paper* + тёплый тёмный *Warm Ink* без холодного неона) + тактильный интерактив Brilliant / Execute Program.
- **2026-12-26 — Выбор хостинга v1: GitHub Pages + Private Gist Sync:** бесплатный статический деплой, offline-first синхронизация с ETag-merge и Fine-grained PAT.
