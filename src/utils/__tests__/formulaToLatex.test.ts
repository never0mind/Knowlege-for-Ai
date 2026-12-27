import { describe, expect, it } from 'vitest';
import katex from 'katex';
import { expressionToLatex } from '@/utils/formulaToLatex';

describe('formulaToLatex + KaTeX rendering', () => {
  const realFormulas = [
    'Gross Margin % = (Net Price - COGS - Commission - Effective Logistics) / Net Price * 100%',
    'Вклад = Цена - (Закупка + Комиссия + Логистика_на_выкуп); Логистика_на_выкуп = Прямая / p + Обратная * (1 - p) / p',
    'LTV_подписки = (Чек * Маржа) / Отток; Поток(t) = -CAC + Сумма_{k=0..t-1} Вклад * (1 - Отток)^k',
    'Общая ценность = (WTP - Price) [клиент] + (Price - Cost) [бизнес] + (Cost - WTS) [сотрудник/поставщик]',
  ];

  it('converts all 4 real course formulas into valid KaTeX LaTeX without parse errors', () => {
    for (const expr of realFormulas) {
      const latex = expressionToLatex(expr);
      const html = katex.renderToString(latex, {
        displayMode: true,
        throwOnError: true,
        strict: false,
        trust: false,
      });
      expect(html.length).toBeGreaterThan(20);
    }
  });

  it('produces vertical fractions, sums, and underbraces', () => {
    expect(expressionToLatex(realFormulas[0] ?? '')).toContain('\\frac{');
    expect(expressionToLatex(realFormulas[2] ?? '')).toContain('\\sum_{k=0}^{t-1}');
    expect(expressionToLatex(realFormulas[3] ?? '')).toContain('\\underbrace{');
  });

  it('passes explicit raw LaTeX through untouched', () => {
    const raw = '\\text{ROAS}_{\\text{инкр}} = \\frac{\\Delta R}{B}';
    expect(expressionToLatex('ignored', raw)).toBe(raw);
    expect(expressionToLatex(raw)).toBe(raw);
  });
});
