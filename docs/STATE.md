# STATE.md — Текущий статус и журнал решений Skill OS

**Последнее обновление:** 26 декабря 2026
**Текущая фаза:** Проектирование и handoff-пакет завершены (аудит пройден). Готово к параллельному запуску Агента-Разработчика и Агента-Контента.

> **Правило совместного редактирования (против merge-конфликтов):**
> Каждый агент обновляет **только свою секцию** ниже (и общую таблицу «Контрактные запросы»), делая `git pull --rebase` перед пушем в `main`.

---

## Статус разработки (Агент-Разработчик)
- **Этап 1 (Скелет + дизайн-система + CI):** выполнен. Поднят Vite + React + TS + Tailwind v4, `Warm Paper` / `Warm Ink` токены из `DESIGN.md`, строгий CSP (`default-src 'self'`, без `unsafe-eval`), точечный `@fontsource` (`cyrillic` + `latin`: `~196 КБ` все `.woff2`, закрыт `D3`), витрина с проверкой `api.github.com` (`D1`, `D2`) и `.github/workflows/deploy.yml` (`D8`). Референсные `.jpeg` перенесены и сжаты в `docs/assets/` (`D7`).
- **Этап 2 (`src/schemas/content.ts` + валидатор + демо):** выполнен. Созданы `src/schemas/content.ts` (по `SPEC.md` и `CR-01..CR-06`), `src/schemas/progress.ts`, гибридный безопасный движок `P1` без `eval` (`src/engine/safe-expr.ts` + `src/engine/p1-models.ts`, 6 моделей + `custom_formula`), скрипт `scripts/validate-content.ts` (встроен в `npm run build`, закрывает `D9`), загрузчик `src/content/loader.ts` и 2 полных демо-юнита в `content/demo/` (`m0-01-gross-margin-demo.json`, `m1-a-01-strategy-core-demo.json`).
- **Этап 2.5 (`CR-07..CR-12` + выбор шрифта):** выполнен. Починены 4 предметные модели в `src/engine/p1-models.ts` (`CR-11`), расширены `src/schemas/content.ts` и `src/schemas/progress.ts` (`CR-07..CR-10`), добавлен CI-линтер `ru-native` (`src/schemas/contentLint.ts`, `CR-12`) в `scripts/validate-content.ts`, добавлен переключатель шрифта `Source Serif 4` (ближайший кириллический аналог `Ivar` со `stripe.press`) vs `Literata` в шапке.
- **Этап 3 (Учебный движок, карта курса и `P1-P7` под `375px`):** выполнен. Реализованы State Machine (`src/store/progressStore.tsx`, двойная ошибка `Far Transfer` с `+1` дн. и блокировкой `mastered`, гранулярный `m0_diagnostic`, честный `P6` без спойлера `topic_id`), планировщик повторений (`src/store/retrieval.ts`, квота `4-5/день`, `retrieval_cards[]`), монотонный `src/sync/merge.ts`, карта курса (`CourseMapPage`, `CourseMapGrid` с `block_epitome`), 5-ступенчатый урок (`UnitPage`, `ProductiveFailureCard`, `EditorialTheoryStepper` с пилюлями `[Интуиция]`/`[Линза БИ]`, вкладками кейсов, адаптивными таблицами, `objection_checks`, `deep_dive`), виджеты `P1-P4`, `FarTransferShell`, `InterleavedExamShell`, `OptionalChatDrawer`, `RetrievalPage`, `FieldLogsPage`.
- **Этап 3.5 (Фиксация дизайна и KaTeX LaTeX-формулы):** выполнен. Зафиксированы палитра `Deep Navy` (`#0F172A`) + акцент `Terracotta` (`#E08A60`), сохранён переключатель 4 фонов в шапке («Фон»: `Синий`, `Сланец`, `Графит`, `Бумага`), зафиксирован книжный `Source Serif 4 Variable` (`460`, `18px`, `1.65`, `auto`) для чтения + `Source Sans 3 Variable` для UI/таблиц (`tabular-nums`), удалены 10 неиспользованных пакетов шрифтов. Встроен оффлайн-рендер формул на **KaTeX** (`src/components/MathFormula.tsx` + `src/utils/formulaToLatex.ts` без `dangerouslySetInnerHTML`, с пробелами в многословных терминах, отбивкой индексов и CI-проверкой в `scripts/validate-content.ts`); в `anchor` типа `formula` добавлено опциональное поле `latex?: string`.
- **Этап 4 (Private Gist Sync + Offline-First PWA):** выполнен. Реализованы `src/sync/gistClient.ts` и `src/sync/syncManager.ts` (`GET If-None-Match: ETag -> 304/200 -> Zod -> mergeSyncPayload -> PATCH`, таймаут 9 с, backoff с jitter, остановка очереди при `401/403/404`, автопоиск `[skill-os-sync-v1]`), `SyncStatusPill` в шапке, `SettingsBackupModal` (предупреждение для iOS Safari vs установленной PWA `D5`, Экспорт/Импорт JSON с Zod-проверкой), а также Offline-First PWA на `vite-plugin-pwa` (`manifest.webmanifest`, `sw.js`, кастомная иконка в `public/icons/`, `UpdatePromptBanner`). Деплой GitHub Pages подключён к `https://never0mind.github.io/Knowlege-for-Ai/` (`D8`).
- **Следующий шаг:** завершить проверку Шага 5-6 (синхронизация MacBook ↔ iPhone по 4G без VPN `D1`, `D5`).

## Статус контента (Агент-Контента)
- **Независимый аудит и пересборка по Концепции v2:** пройдена полная доработка и двойная приёмка (автоматический скрипт качества + независимый `flash`-аудит) всех **13 боевых `.json`-юнитов** М0 и Блока A в `content/modules/`.
- **Покрытие модулей:** М0 (`m0-diagnostic` + `m0-01`..`m0-06`, с `deep_dive`, `objection_checks`, `P1-P4`, без 2-вариантных угадаек) и Блок A (`m1-a-01`..`m1-a-04` + `m1-a-exam` на 6 кейсов + `m1-a-mission`, включая все 5 звеньев Playing to Win, 4-точечный Value Stick с `completion_step` и чистый `ru-native`).
- **Сверка программы с подкастами («СОБЕС» и «Жизнь Продакта»):** без создания М6 усилена тема `Т10` (документация, `explainability`, `GEO/AEO`, смена посредника), в `COURSE_MAP.md` зафиксированы опорные блоки М2-М5 и Слоя 0, в `CASE_BANK.md` добавлен кейс `CB-31`.
- **Следующий шаг:** после обратной связи от Димы по прохождению М0 и Блока A приступить к наполнению Блока B (`m1-b-05`..`m1-b-10`, Экзамен B, Миссия B) и Блока C (`m1-c-11`..`m1-c-15`).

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
- **`CR-07 [DONE]` - Макро-карта блока, крайние случаи State Machine, гранулярный `m0_diagnostic` и монотонный Gist-merge:** (схемы `src/schemas/content.ts` и `src/schemas/progress.ts` обновлены; реализация State Machine и `merge.ts` — в Этапе 3)
  - *Карта блока:* optional `block_epitome` (`{ block_id, problem_questions[], nodes[], edges[] }`; на `375px` рендерить списком из 4 вопросов без SVG-графов) + `epitome_node_id?: string` и `zoom_out_synthesis?: string` в `TopicUnitSchema` (после Этапа 4).
  - *`src/schemas/progress.ts` и State Machine:*
    1. В `CaseAttemptSchema.widget_type` добавить `'pre_challenge'` и `'far_transfer'`.
    2. В `UnitProgressSchema` добавить optional: `current_step`, `step_subindex?: number`, `pre_challenge_choice_id?: string`, `pre_challenge_confidence?: 1 | 2 | 3`, `needs_far_transfer_retry?: boolean`.
    3. **Двойная ошибка в `Far Transfer` (`primary` + `isomorphic_backup`):** переводить тему в `completed` с `needs_far_transfer_retry: true` и `next_review_at: +1 день` (без вечного тупика и без мгновенного перебора тех же 3 ответов; статус `mastered` заблокирован до закрытия долга на повторении).
    4. **Покомпонентный зачёт `m0_diagnostic`:** засчитывать `m0-01..m0-06` индивидуально по `question.topic_id` (верный ответ + `confidence >= 2` -> `completed`, ошибки или `confidence === 1` остаются `not_started` для точечного добора).
    5. **Честный `Interleaved Block Exam` (`P6`):** добавить optional `noise_data` в `ExamQuestionSchema`, скрывать `topic_id` и перемешивать вопросы в UI, а в `mastered` переводить только те `topic_id`, где не было ошибки на экзамене.
    6. **Монотонный Merge в Gist Sync:** сливать `user_progress` через `maxRank(status)` и `Math.max(review_stage)`, чтобы оффлайн-телефон не затирал `completed/mastered` обратно в `in_progress`.
- **`CR-08 [DONE]` - Апгрейд слоёв теории под Концепцию v2 и мобильную плотность `375px`:** (`src/schemas/content.ts` + проверка `pre_challenge_feedback` в `scripts/validate-content.ts`)
  - в `AltExplanationsSchema`: добавить `concrete_anchor?: { text: string; analogy_limit?: string }` (на `375px` рендерить компактными кнопками-пилюлями `[Интуиция]` `[Линза БИ]`, раскрывающими одну карточку по тапу; `eli5` оставить optional для демо);
  - добавить активные `objection_checks?: Array<{ id: string; claim: string; options: ExplainedOption[] }>` в финальном шаге Этапа 2 (`faq_checks` оставить optional);
  - в `TopicUnitSchema.steps`: добавить `deep_dive?: DeepDiveSchema` на уровне темы (1 свёрнутый блок в конце Этапа 2);
  - для боевых юнитов `content/modules/` проверять обязательность `pre_challenge_feedback` в `theory_sections[0]`.
- **`CR-09 [DONE]` - Таксономия кейсов (`375px` вкладки), адаптив таблиц и поля практики 4C/ID:** (`src/schemas/content.ts`)
  - в `CaseCardSchema` (optional): `role?: 'canonical' | 'transfer_pair' | 'anti_case' | 'edge_case'` и `evidence_tier?: 1 | 2 | 3`. На `375px` `2` основных кейса (`is_primary: true`) показывать через вкладки `Кейс 1 | Кейс 2` с `structural_question` сразу под ними, остальные - в свёрнутой полке «Ещё кейсы»; таблицы с текстовыми ячейками длиннее 25-30 символов на `< 640px` рендерить вертикальными карточками `ключ: значение`;
  - в виджетах `P1-P4` (optional): `optional?: boolean` (доп. практика не блокирует `completed`) и `just_in_time_hint?: string` (свёрнутая памятка в Этапе 3, скрыта в Этапе 4).
- **`CR-10 [DONE]` - Массив карточек повторения `retrieval_cards[]` (`1-3` шт. на `3 -> 10 -> 30` дней):** (`src/schemas/content.ts`)
  - в `TopicUnitSchema.steps`: добавить optional `retrieval_cards?: RetrievalCard[]` (`min(1).max(3)`), сохранив `retrieval_card` для совместимости с демо-юнитами.
- **`CR-11 [DONE]` - Починка 4 предметных математических ошибок в `src/engine/p1-models.ts`:** (`src/engine/p1-models.ts` + `src/engine/__tests__/p1-models.test.ts`)
  1. `binet_brand_activation`: убрать чистую линейность по `brandRatio` и `activationRatio` (сейчас оптимум `60/40` невозможен - максимум прибыли всегда при `0%` бренда!). Ввести убывающую отдачу (`brandRatio ** 0.65`, `activationRatio ** 0.55`) и мультипликативную синергию `baseDemand` с активацией, чтобы на горизонте `18-24` мес. максимум прибыли лежал в зоне `~55-65%` бренда, а на `3-6` мес. выигрывала активация.
  2. `wtp_elasticity_tiers`: убрать жёсткий пол `Math.max(0.08, ...)` у `proShare` и независимость спроса от `pro_price` (сейчас задирание `pro_price` до бесконечности линейно растит прибыль!). Ввести эластичное затухание спроса Pro-сегмента выше эталонного `pro_wtp` и параметр `fence_strength` (утечка в базовый тариф при слабом разграничении), чтобы прибыль имела реальный колоколообразный максимум.
  3. `cac_ltv_payback`: считать `payback_months` по когортному кумулятивному потоку с учётом `monthly_churn_pct` (сейчас `cac / monthlyContribution` игнорирует отток и показывает окупаемость даже при `LTV < CAC`!). При `LTV <= CAC` возвращать `value: 999, formatted: 'Не окупается'`.
  4. `cep_reach_duplication`: ввести вогнутость убывающей отдачи (`Math.sqrt`) вместо линейного угла `100%` и задействовать либо удалить мёртвый массив `qPointsNewBuyers`.
- **`CR-12 [DONE]` - Автоматический CI-линтер `ru-native` в `scripts/validate-content.ts`:** (`src/schemas/contentLint.ts` + `scripts/validate-content.ts`)
  - для всех файлов в `content/modules/**/*.json` валидировать строковые поля на отсутствие запрещённых тире (`—`, `–`), временных URL `vertexaisearch.cloud.google.com` и стоп-штампов (`в современном мире`, `стоит отметить`, `давайте разберёмся`, `ключ к успеху`).

---

## Журнал ключевых решений (Decision Log)
- **2026-12-31 - Аудит двух подкастов и обновление контуров М1 (Т10), М2-М5 и Слоя 0:** решено не добавлять М6. Расширена `Т10` (`Глубокий` слой в Блоке B М1), в `COURSE_MAP.md` зафиксированы опорные блоки для М2 (`Capacity / Bottleneck`, качество данных CRM, стоимость гипотезы), М3 (`Pre-sales / Concierge MVP`, `Time-to-Value`, этичный `Hooked`), М4 (управленческо-архитектурный уровень: «системы и дорожки», `Build vs Buy / TCO`, `Domain Modeling`, Закон Конвея, `SOP + HITL + Approval Gates + evals`), М5 (`Signal-based`, консультативные продажи, `Speech Analytics`, опциональный трек найма `Agentic Interview`) и Слоя 0 (`postmortem`). Хайп-прогнозы, конкретные сервисы и непроверенные цифры спикеров отсечены.
- **2026-12-27 - Боевые юниты М0 (`7` файлов) и М1 Блока A (`6` файлов):** в `content/modules/` загружены `m0-diagnostic`, `m0-01`..`m0-06`, `m1-a-01`..`m1-a-04`, `m1-a-exam` и `m1-a-mission` по Концепции v2 (`block_epitome`, `concrete_anchor` с `analogy_limit`, `tech_bi_lens`, `objection_checks`, `deep_dive`, `retrieval_cards[]`, `just_in_time_hint`, межтемный `P6` и `ru-native` CI-линтер).
- **2026-12-26 - Независимый 4-фронтовый аудит, математические правки `CR-11` и CI-линтер `CR-12`:** проверены математика `p1-models.ts` (найдены и описаны в `CR-11` 4 формульных бага), крайние случаи State Machine и монотонный Gist-merge (`CR-07`), адаптив `375px` (`CR-08..CR-09`), баланс М1 (`14` Ядро + `2` Глубокий, разгрузка `Т4` с выносом продуктовых рвов в `М3`) и банк из `30` кейсов без отраслевых пересечений с `Far Transfer`.
- **2026-12-26 - Концепция v2 теории, аудит швов М1, 26-кейсовый `CASE_BANK.md` и дельта `CR-07..CR-10`:** после независимого ревью 2 субагентов и сверки с Mark Ritson Mini MBA, HBS Online (*Value Stick*) и Reforge/Wharton устранены 7 швов в `MODULE_1` (Блок A перестроен в `Diagnosis -> Strategy`, базовая инкрементальность `Т9` переведена в Ядро, синтез Sharp vs Ritson уточнён по 3 осям), зафиксирована `docs/THEORY_CONCEPT.md`, собран банк `docs/CASE_BANK.md` и добавлены обратно совместимые запросы `CR-07..CR-10` для Разработчика.
- **2026-12-26 - Аудит `C1-C3`, `C6`, `C8`, стандарт глубины контента и пакет `CR-01..CR-06`:** по итогам проверки эталона (`m0-01` + `m1-a-01`) зафиксирован многослойный формат теории (`eli5` + `tech_bi_lens`, `faq_checks`, `deep_dive`), расширенный банк реальных кейсов (`3-5` кейсов РФ + мир на тему) и множественная практика (`practices[]`). Контрактные запросы `CR-01..CR-06` (включая 6 формульных моделей `P1` под CSP) переданы Разработчику.
- **2026-12-26 — Handoff-пакет и разделение двух агентов:** созданы `CONTENT_RESEARCH_AGENT_CONTEXT.md`, `DEV_AGENT_CONTEXT.md`, `STARTER_PROMPTS.md` с реестрами допущений `C1–C9` и `D1–D9`. Пройден аудит стыковки: выделена папка `content/demo/` для 2 демо-юнитов, зафиксировано разделение секций в `STATE.md` и правило эволюции `src/schemas/content.ts` (владелец — Разработчик).
- **2026-12-26 — Самодостаточность без обязательного ИИ-чата + экспериментальная педагогика:** курс переведён на 5-ступенчатый поток (*Productive Failure → Глубокая теория с Analogical Encoding → Практика P1–P4 → Far Transfer → Retrieval & Смешанный экзамен блока*). Внешний ИИ-чат стал опциональным бонусом.
- **2026-12-26 — Фиксация стиля в `DESIGN.md`:** выбран редакционный премиум Stripe Press (светлый *Warm Paper* + тёплый тёмный *Warm Ink* без холодного неона) + тактильный интерактив Brilliant / Execute Program.
- **2026-12-26 — Выбор хостинга v1: GitHub Pages + Private Gist Sync:** бесплатный статический деплой, offline-first синхронизация с ETag-merge и Fine-grained PAT.
