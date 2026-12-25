# Промпты для генерации визуальных карт Skill OS

> **Важный нюанс про генераторы изображений и русский текст:**
> Даже топовые модели (Nano Banana / Midjourney / GPT Image) часто искажают мелкий кириллический текст на сложных схемах с 15+ блоками.
> **Лучший рабочий способ (и самый дешёвый по токенам):**
> 1. Генерируй картинку-основу с **короткими английскими заголовками** (или вообще без мелкого текста, оставив чистые карточки и иконки).
> 2. При желании за 5 минут наложи точный русский текст в **Figma Education**, которая у тебя уже есть.

---

## Промпт 1. Глобальная визуальная карта всей системы Skill OS (5 модулей + сквозной слой)

Используй в любом генераторе (соотношение сторон `16:9`, высокое разрешение):

```text
Clean modern architectural mind-map infographic on a dark slate-navy background (#0F172A), minimal Apple/Linear aesthetic, crisp vector-like UI cards with subtle glassmorphism and thin glowing cyan and amber connecting arrows.

Title at top: "SKILL OS — 2026–2031 LEARNING ARCHITECTURE".

5 connected horizontal-to-vertical modules arranged in a clear logical flow:
1. Card 1 (Foundation, blue accent): "M1: CRITICAL THINKING & UNIT ECONOMICS" with small clean icons (magnifying glass, chart).
2. Card 2 (Pilot Core, bright amber/gold highlight border): "M2: STRATEGY, MARKETING & CHOICE PSYCHOLOGY (PILOT)" with small icons (chess piece, target, brain).
3. Card 3 (purple accent): "M3: PRODUCT TASTE & BUSINESS MOATS" with small icons (diamond, layers).
4. Card 4 (teal accent): "M4: AI ARCHITECTURE & ORCHESTRATION" with small icons (nodes, workflow).
5. Card 5 (coral accent): "M5: NEGOTIATION, SALES & TRUST" with small icons (handshake, shield).

Below all 5 cards, a wide sleek horizontal foundation bar connecting to every module via upward dotted lines: "CONTINUOUS LAYER: HIGH AGENCY & REAL-WORLD FIELD MISSIONS".

No clutter, no tiny unreadable paragraphs, generous whitespace, ultra-clean typography, flat modern editorial tech diagram, 4k resolution.
```

---

## Промпт 2. Детальная карта Пилотного Модуля (Стратегия → Маркетинг → Психология выбора → Практика)

Используй в соотношении сторон `16:9` или `4:3`:

```text
Editorial high-craft visual curriculum map on a clean off-white warm paper background (#F8FAFC) with crisp dark charcoal typography and structured bento-grid layout, inspired by Stripe and Dieter Rams design.

Top header: "MODULE 1: STRATEGY, MARKETING & PSYCHOLOGY OF CHOICE".

4 distinct vertical columns connected left-to-right by clean directional arrows:
Column 1 (Deep Navy header): "A. STRATEGY & DIAGNOSIS" — 4 clean mini-cards inside: "1. Strategy Kernel (Rumelt)", "2. Choice & Sacrifice", "3. Market Research", "4. Behavioral Segmentation".
Column 2 (Royal Blue header): "B. GROWTH & MARKETING" — 5 clean mini-cards inside: "5. Positioning 3Cs (Ritson)", "6. Mental & Physical Availability (Sharp)", "7. Distinctiveness", "8. 4Ps & Pricing", "9. Agentic Commerce".
Column 3 (Warm Terracotta header): "C. PSYCHOLOGY OF CHOICE" — 5 clean mini-cards inside: "10. System 1 & 2 (Kahneman)", "11. Heuristics", "12. Loss Aversion (Thaler)", "13. Choice Architecture", "14. Alchemy & Influence (Sutherland / Cialdini)".
Column 4 (Emerald Green header): "D. INTEGRATION" — 2 larger highlight cards: "15. Full Brand Teardown", "16. Real-World Field Mission + AI Chat Packet".

Minimalist geometric icons, zero visual noise, sharp legible sans-serif labels, high contrast, modern educational poster style.
```

---

## Промпт 3. Единый стиль обложек для модулей курса (для карточки в интерфейсе)

Если захочешь сгенерировать обложки для каждого из 5 модулей в одном стиле (`1:1` или `16:9`), меняй только `[OBJECT]` в шаблоне:

```text
Minimalist 3D isometric matte ceramic and frosted glass geometric sculpture on a clean dark charcoal studio background (#111827), subtle rim lighting in warm amber and cool cyan, representing [OBJECT: e.g. "a chess knight and glowing prism" / "interlocking architectural blocks" / "two balanced spheres connected by a golden bridge"], ultra-clean product design aesthetic, no text, 8k octane render style.
```
