import { describe, expect, it } from 'vitest';
import { evaluateSafeExpression, SafeExprError } from '@/engine/safe-expr';
import { evaluateP1Model } from '@/engine/p1-models';
import type { P1SliderWidget } from '@/schemas/content';

describe('safe-expr parser & evaluator', () => {
  it('evaluates arithmetic with operator precedence and parentheses', () => {
    expect(evaluateSafeExpression('2 + 3 * 4', {})).toBe(14);
    expect(evaluateSafeExpression('(2 + 3) * 4 ^ 2', {})).toBe(80);
    expect(evaluateSafeExpression('-price * (1 - discount / 100)', { price: 1000, discount: 20 })).toBe(-800);
  });

  it('supports whitelisted math functions', () => {
    expect(evaluateSafeExpression('clamp(x, 0, 100)', { x: 140 })).toBe(100);
    expect(evaluateSafeExpression('round(10 / 3, 2)', {})).toBe(3.33);
    expect(evaluateSafeExpression('max(a, b, 5)', { a: 2, b: 9 })).toBe(9);
  });

  it('rejects unsafe identifiers, unknown functions, and division by zero', () => {
    expect(() => evaluateSafeExpression('window + 1', {})).toThrow(SafeExprError);
    expect(() => evaluateSafeExpression('eval(1)', {})).toThrow(SafeExprError);
    expect(() => evaluateSafeExpression('10 / x', { x: 0 })).toThrow(SafeExprError);
  });
});

describe('P1 declarative models (CR-01 + custom_formula)', () => {
  const baseGoal = {
    description: 'Тестовая цель',
    metric_key: 'gross_profit_per_unit',
    operator: '>=' as const,
    target_value: 500,
    success_feedback: 'Цель достигнута',
  };

  it('evaluates gross_margin_unit and reflects buyout rate impact', () => {
    const widget: P1SliderWidget = {
      id: 'w-gm',
      type: 'P1',
      title: 'Маржа и выкуп',
      prompt: 'Поднимите выкуп',
      model_id: 'gross_margin_unit',
      sliders: [
        { key: 'price', label: 'Цена', min: 1000, max: 5000, step: 100, default_value: 2500 },
        { key: 'discount_pct', label: 'Скидка', min: 0, max: 40, step: 5, default_value: 10 },
        { key: 'buyout_pct', label: 'Выкуп', min: 20, max: 90, step: 5, default_value: 35 },
      ],
      constants: { cogs: 900, commission_pct: 18, logistics_forward: 120, logistics_return: 150, monthly_orders: 300 },
      goal: baseGoal,
    };

    const lowBuyout = evaluateP1Model(widget, { buyout_pct: 35 });
    const highBuyout = evaluateP1Model(widget, { buyout_pct: 80 });
    expect(lowBuyout.goalMet).toBe(false);
    expect(highBuyout.goalMet).toBe(true);
    expect(highBuyout.series[0]?.points.length).toBeGreaterThan(3);
  });

  it('evaluates all other 5 CR-01 models without errors', () => {
    const models: Array<{ model_id: P1SliderWidget['model_id']; metric_key: string; sliders: P1SliderWidget['sliders'] }> = [
      {
        model_id: 'cac_ltv_payback',
        metric_key: 'ltv_cac_ratio',
        sliders: [{ key: 'cac', label: 'CAC', min: 500, max: 5000, step: 100, default_value: 2000 }],
      },
      {
        model_id: 'cep_reach_duplication',
        metric_key: 'category_penetration_pct',
        sliders: [{ key: 'broad_reach_share_pct', label: 'Охват', min: 0, max: 100, step: 5, default_value: 70 }],
      },
      {
        model_id: 'binet_brand_activation',
        metric_key: 'total_profit',
        sliders: [{ key: 'brand_share_pct', label: 'Бренд', min: 0, max: 100, step: 5, default_value: 60 }],
      },
      {
        model_id: 'incrementality_iroas',
        metric_key: 'iroas',
        sliders: [{ key: 'organic_cannibalization_pct', label: 'Каннибализация', min: 0, max: 90, step: 5, default_value: 30 }],
      },
      {
        model_id: 'wtp_elasticity_tiers',
        metric_key: 'gross_profit',
        sliders: [{ key: 'pro_price', label: 'Pro', min: 1500, max: 5000, step: 100, default_value: 2490 }],
      },
    ];

    for (const m of models) {
      const res = evaluateP1Model(
        {
          id: `w-${m.model_id}`,
          type: 'P1',
          title: m.model_id,
          prompt: 'Test',
          model_id: m.model_id,
          sliders: m.sliders,
          goal: {
            description: 'Check metric exists',
            metric_key: m.metric_key,
            operator: '>',
            target_value: -999999,
            success_feedback: 'OK',
          },
        },
        {},
      );
      expect(res.goalMet).toBe(true);
      expect(res.kpis.some((k) => k.key === m.metric_key)).toBe(true);
    }
  });

  it('evaluates custom_formula safely without eval', () => {
    const widget: P1SliderWidget = {
      id: 'w-custom',
      type: 'P1',
      title: 'Custom',
      prompt: 'Calc',
      model_id: 'custom_formula',
      sliders: [
        { key: 'leads', label: 'Лиды', min: 100, max: 1000, step: 50, default_value: 500 },
        { key: 'cr', label: 'CR %', min: 1, max: 20, step: 1, default_value: 5 },
      ],
      custom_formula: {
        kpis: [
          { key: 'deals', label: 'Сделки', expression: 'round(leads * cr / 100, 0)', precision: 0 },
        ],
        series_x_label: 'Сценарии',
        series_points: [
          { label: 'Текущий', expression: 'deals' },
          { label: 'x2 CR', expression: 'leads * (cr * 2) / 100' },
        ],
      },
      goal: {
        description: '>= 20 сделок',
        metric_key: 'deals',
        operator: '>=',
        target_value: 20,
        success_feedback: 'Готово',
      },
    };

    const res = evaluateP1Model(widget, {});
    expect(res.kpis[0]?.value).toBe(25);
    expect(res.goalMet).toBe(true);
    expect(res.series[0]?.points[1]?.y).toBe(50);
  });
});
