import { describe, expect, it } from 'vitest';
import katex from 'katex';
import { expressionToLatex } from '@/utils/formulaToLatex';

function assertKatexValid(latex: string) {
  const html = katex.renderToString(latex, {
    displayMode: true,
    throwOnError: true,
    strict: false,
    trust: false,
  });
  expect(html.length).toBeGreaterThan(20);
}

describe('formulaToLatex + KaTeX rendering', () => {
  const realFormulas = [
    'Gross Margin % = (Net Price - COGS - Commission - Effective Logistics) / Net Price * 100%',
    'Вклад = Цена - (Закупка + Комиссия + Логистика_на_выкуп); Логистика_на_выкуп = Прямая / p + Обратная * (1 - p) / p',
    'LTV_подписки = (Чек * Маржа) / Отток; Поток(t) = -CAC + Сумма_{k=0..t-1} Вклад * (1 - Отток)^k',
    'Общая ценность = (WTP - Price) [клиент] + (Price - Cost) [бизнес] + (Cost - WTS) [сотрудник/поставщик]',
  ];

  it('converts all 4 real course formulas into valid KaTeX LaTeX without parse errors', () => {
    for (const expr of realFormulas) {
      assertKatexValid(expressionToLatex(expr));
    }
  });

  it('preserves multi-word Cyrillic spaces and subscript kerning', () => {
    const gm = expressionToLatex(realFormulas[1] ?? '');
    const ltv = expressionToLatex(realFormulas[2] ?? '');
    const valueStick = expressionToLatex(realFormulas[3] ?? '');

    expect(gm).toContain('_{\\,\\text{на выкуп}}');
    expect(ltv).toContain('\\sum_{k=0}^{t-1}\\,');
    expect(valueStick).toContain('\\text{Общая ценность}');
    expect(valueStick).toContain('\\underbrace{');
  });

  it('supports future M1-M5 formulas (Bayes, SE/CI, elasticity, piecewise)', () => {
    const futureFormulas = [
      'P(A|B) = (P(B|A) * P(A)) / P(B)',
      'SE = sqrt(p * (1 - p) / n); CI = p +- 1.96 * SE',
      'E = (Delta Q / Q) / (Delta P / P)',
      'LTV >= 3 * CAC; Churn != 0; Рост -> Масштаб',
      'v(x) = \\begin{cases} x^\\alpha & x \\ge 0 \\\\ -\\lambda(-x)^\\beta & x < 0 \\end{cases}',
    ];

    for (const expr of futureFormulas) {
      assertKatexValid(expressionToLatex(expr));
    }

    expect(expressionToLatex(futureFormulas[0] ?? '')).toContain('\\mid');
    expect(expressionToLatex(futureFormulas[1] ?? '')).toContain('\\sqrt{');
    expect(expressionToLatex(futureFormulas[1] ?? '')).toContain('\\pm');
    expect(expressionToLatex(futureFormulas[2] ?? '')).toContain('\\Delta');
  });

  it('passes explicit raw LaTeX through untouched', () => {
    const raw = '\\text{ROAS}_{\\text{инкр}} = \\frac{\\Delta R}{B}';
    expect(expressionToLatex('ignored', raw)).toBe(raw);
    expect(expressionToLatex(raw)).toBe(raw);
  });
});
