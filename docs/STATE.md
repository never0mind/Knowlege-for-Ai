# STATE.md — Текущий статус и журнал решений Skill OS

**Последнее обновление:** 26 декабря 2026
**Текущая фаза:** Завершение UX-проектирования, методики и выбора дизайн-референсов (до `DESIGN.md` и кода).

## Что уже готово
- Инициализирован Git-репозиторий в `Knowlege_for_Ai-Inception/`.
- `docs/PEDAGOGY_UX_SYSTEM.md` — научная UX-методика для всех 5 модулей (6 паттернов `P1–P6`, матрица виджетов, редстандарт `ru-native`).
- `docs/MODULE_1_STRATEGY_MARKETING_PSYCH.md` — проверенная «золотая середина» пилота М1 (порог входа М0 с 5 понятиями + 16 тем с *7 Powers*, *Playing to Win*, *CEPs*, *Monetizing Innovation*, *Атрибуцией/MMM* + 4 полевые миссии).
- `docs/DESIGN_REFERENCES.md` — 6 живых референсов дизайна и Anti-AI-Slop правила.
- `docs/SPEC.md` и `AGENTS.md` обновлены под статический хостинг **GitHub Pages + Private Gist Sync (Offline-first)**.

## Что дальше (следующие шаги)
1. Выбрать 1–2 визуальных референса из `docs/DESIGN_REFERENCES.md` и создать `DESIGN.md`.
2. Собрать первые 5–6 эталонных юнитов (М0 + начало Блока A М1) в `/content/modules/01-strategy-marketing-psych/`.
3. Поднять минимальный статический скелет (Vite + React + TS + GitHub Pages + Private Gist Sync) под `DESIGN.md`.

## Журнал ключевых решений (Decision Log)
- **2026-12-26 — Выбор хостинга v1: GitHub Pages + Private Gist Sync:** после отказа от встроенного LLM API серверный бэкенд и Postgres в v1 не нужны. Выбран бесплатный статический деплой на GitHub Pages с синхронизацией прогресса через 1 приватный Gist (Fine-grained PAT только с правом Gists в `localStorage` PWA, `GET If-None-Match: ETag -> Zod -> merge -> PATCH`, offline-first очередь и экспорт JSON).
- **2026-12-26 — Итоги двойного аудита (программа + статика/дизайн):**
  - *Технический контур:* разрешено противоречие SW (кэш App Shell + `/content/` для метро), добавлены ETag-merge для `case_attempts`, ротация >500 записей, CSP, `base` для Vite и примерка референсов на 3 экрана (добавлен тренажёрно-мобильный ориентир Execute Program / Things 3).
  - *Методика и М1:* в М0 добавлены *CAC Payback* и *контрольная группа / корреляция ≠ причинность* (+ 5-мин тест-пропуск для ВШЭ); починены зависимости Ядро/Глубокий в Миссиях B/C и Т16; «фейковые конструкторы» без LLM заменены на честные `P1–P4` механики.
- **2026-12-26 — Отказ от «просто как Duolingo» в пользу Explorable UX:** для нечётких бизнес-навыков зафиксированы 6 доказательных паттернов (`P1–P6` в духе Brilliant, Growth.Design и Explorable Explanations) + редстандарт `ru-native` против AI-текстов.
- **2026-12-26 — Закрепление «золотой середины» М1 и порога входа М0:** в М1 добавлены *Playing to Win*, *7 Powers*, *Category Entry Points*, *Monetizing Innovation (WTP)* и *Инкрементальность/MMM*; добавлен явный 25-минутный вход М0.
- **2026-12-25 — Отказ от LLM API внутри сайта и откладывание P-stack:** диалоги вынесены во внешний чат; из P-stack взяты только базовые принципы верификации в `AGENTS.md`.
