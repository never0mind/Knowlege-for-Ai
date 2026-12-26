import { describe, expect, it } from 'vitest';
import { evaluateSafeExpression, SafeExprError } from '@/engine/safe-expr';
import { evaluateP1Model } from '@/engine/p1-models';
import type { P1SliderWidget } from '@/schemas/content';

describe('safe-expr parser & evaluator', () => {
  it('evaluates arithmetic with operator precedence and parentheses', () => {
    expect(evaluateSafeExpression('2 + 3 * 4', {})).toBe(14);
    expect(evaluateSafeExpression('(2 + 3) * 4 ^ 2', {})).toBe(80);
    expect(
      evaluateSafeExpression('-price * (1 - discount / 100)', {
        price: 1000,
        discount: 20,
      }),
    ).toBe(-800);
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

describe('P1 declarative models (CR-01 + CR-11 + custom_formula)', () => {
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
      constants: {
        cogs: 900,
        commission_pct: 18,
        logistics_forward: 120,
        logistics_return: 150,
        monthly_orders: 300,
      },
      goal: {
        description: '>= 500 ₽',
        metric_key: 'gross_profit_per_unit',
        operator: '>=',
        target_value: 500,
        success_feedback: 'Цель достигнута',
      },
    };

    const lowBuyout = evaluateP1Model(widget, { buyout_pct: 35 });
    const highBuyout = evaluateP1Model(widget, { buyout_pct: 80 });
    expect(lowBuyout.goalMet).toBe(false);
    expect(highBuyout.goalMet).toBe(true);
    expect(highBuyout.series[0]?.points.length).toBeGreaterThan(3);
  });

  it('CR-11: binet_brand_activation peaks around 55-65% brand on 24m and favors activation on 4m', () => {
    const widget: P1SliderWidget = {
      id: 'w-binet',
      type: 'P1',
      title: 'Бренд и активация',
      prompt: 'Найдите оптимум',
      model_id: 'binet_brand_activation',
      sliders: [
        { key: 'brand_share_pct', label: 'Бренд', min: 0, max: 100, step: 5, default_value: 60 },
        { key: 'horizon_months', label: 'Горизонт', min: 3, max: 24, step: 1, default_value: 24 },
      ],
      goal: {
        description: 'Profit',
        metric_key: 'total_profit',
        operator: '>',
        target_value: 0,
        success_feedback: 'OK',
      },
    };

    let bestBrandShare = -1;
    let bestProfit = -Infinity;
    for (let share = 0; share <= 100; share += 5) {
      const res = evaluateP1Model(widget, { brand_share_pct: share, horizon_months: 24 });
      const profit = res.kpis.find((k) => k.key === 'total_profit')?.value ?? 0;
      if (profit > bestProfit) {
        bestProfit = profit;
        bestBrandShare = share;
      }
    }
    expect(bestBrandShare).toBeGreaterThanOrEqual(55);
    expect(bestBrandShare).toBeLessThanOrEqual(65);

    const shortAct = evaluateP1Model(widget, { brand_share_pct: 20, horizon_months: 4 });
    const shortBrand = evaluateP1Model(widget, { brand_share_pct: 80, horizon_months: 4 });
    const shortActProfit = shortAct.kpis.find((k) => k.key === 'total_profit')?.value ?? 0;
    const shortBrandProfit = shortBrand.kpis.find((k) => k.key === 'total_profit')?.value ?? 0;
    expect(shortActProfit).toBeGreaterThan(shortBrandProfit);
  });

  it('CR-11: wtp_elasticity_tiers has bell-shaped profit (high price & weak fence hurt profit)', () => {
    const widget: P1SliderWidget = {
      id: 'w-wtp',
      type: 'P1',
      title: 'WTP и тарифы',
      prompt: 'Тест',
      model_id: 'wtp_elasticity_tiers',
      sliders: [
        { key: 'base_price', label: 'База', min: 500, max: 2000, step: 100, default_value: 990 },
        { key: 'pro_price', label: 'Pro', min: 1500, max: 12000, step: 100, default_value: 2490 },
        { key: 'fence_strength', label: 'Барьер', min: 0, max: 1, step: 0.1, default_value: 0.7 },
      ],
      goal: {
        description: 'Profit',
        metric_key: 'gross_profit',
        operator: '>',
        target_value: 0,
        success_feedback: 'OK',
      },
    };

    const sweetSpot = evaluateP1Model(widget, { pro_price: 2490, fence_strength: 0.7 });
    const overpriced = evaluateP1Model(widget, { pro_price: 10000, fence_strength: 0.7 });
    const weakFence = evaluateP1Model(widget, { pro_price: 2490, fence_strength: 0.1 });

    const profitSweet = sweetSpot.kpis.find((k) => k.key === 'gross_profit')?.value ?? 0;
    const profitOver = overpriced.kpis.find((k) => k.key === 'gross_profit')?.value ?? 0;
    const profitWeak = weakFence.kpis.find((k) => k.key === 'gross_profit')?.value ?? 0;
    const cannWeak = weakFence.kpis.find((k) => k.key === 'cannibalization_pct')?.value ?? 0;
    const cannSweet = sweetSpot.kpis.find((k) => k.key === 'cannibalization_pct')?.value ?? 0;

    expect(profitSweet).toBeGreaterThan(profitOver);
    expect(profitSweet).toBeGreaterThan(profitWeak);
    expect(cannWeak).toBeGreaterThan(cannSweet);
  });

  it('CR-11: cac_ltv_payback returns 999 ("Не окупается") when LTV <= CAC and increases with churn', () => {
    const widget: P1SliderWidget = {
      id: 'w-cac',
      type: 'P1',
      title: 'CAC/LTV',
      prompt: 'Тест',
      model_id: 'cac_ltv_payback',
      sliders: [
        { key: 'cac', label: 'CAC', min: 500, max: 10000, step: 100, default_value: 3000 },
        { key: 'avg_check', label: 'Чек', min: 500, max: 3000, step: 100, default_value: 1000 },
        { key: 'gross_margin_pct', label: 'Маржа', min: 20, max: 80, step: 5, default_value: 50 },
        { key: 'monthly_churn_pct', label: 'Отток', min: 2, max: 30, step: 1, default_value: 10 },
      ],
      goal: {
        description: 'LTV/CAC >= 2',
        metric_key: 'ltv_cac_ratio',
        operator: '>=',
        target_value: 2,
        success_feedback: 'OK',
      },
    };

    const unprofitable = evaluateP1Model(widget, { cac: 5000, avg_check: 1000, gross_margin_pct: 50, monthly_churn_pct: 20 });
    const paybackUnprof = unprofitable.kpis.find((k) => k.key === 'payback_months');
    expect(paybackUnprof?.value).toBe(999);
    expect(paybackUnprof?.formatted).toBe('Не окупается');

    const lowChurn = evaluateP1Model(widget, { cac: 1500, monthly_churn_pct: 5 });
    const highChurn = evaluateP1Model(widget, { cac: 1500, monthly_churn_pct: 15 });
    const pLow = lowChurn.kpis.find((k) => k.key === 'payback_months')?.value ?? 0;
    const pHigh = highChurn.kpis.find((k) => k.key === 'payback_months')?.value ?? 0;
    expect(pHigh).toBeGreaterThan(pLow);
    expect(pLow).toBeLessThan(999);
  });

  it('CR-11: cep_reach_duplication uses concave diminishing returns and 2 clean chart series', () => {
    const widget: P1SliderWidget = {
      id: 'w-cep',
      type: 'P1',
      title: 'CEP',
      prompt: 'Тест',
      model_id: 'cep_reach_duplication',
      sliders: [
        { key: 'broad_reach_share_pct', label: 'Охват', min: 0, max: 100, step: 5, default_value: 70 },
      ],
      goal: {
        description: 'Penetration',
        metric_key: 'category_penetration_pct',
        operator: '>',
        target_value: 10,
        success_feedback: 'OK',
      },
    };

    const lowReach = evaluateP1Model(widget, { broad_reach_share_pct: 20 });
    const midReach = evaluateP1Model(widget, { broad_reach_share_pct: 50 });
    const highReach = evaluateP1Model(widget, { broad_reach_share_pct: 80 });
    const pLow = lowReach.kpis.find((k) => k.key === 'category_penetration_pct')?.value ?? 0;
    const pMid = midReach.kpis.find((k) => k.key === 'category_penetration_pct')?.value ?? 0;
    const pHigh = highReach.kpis.find((k) => k.key === 'category_penetration_pct')?.value ?? 0;

    expect(pHigh).toBeGreaterThan(pLow);
    expect(pMid - pLow).toBeGreaterThan(pHigh - pMid);
    expect(highReach.series.length).toBe(2);
  });

  it('evaluates incrementality_iroas and custom_formula safely', () => {
    const iroasRes = evaluateP1Model(
      {
        id: 'w-iroas',
        type: 'P1',
        title: 'iROAS',
        prompt: 'Test',
        model_id: 'incrementality_iroas',
        sliders: [{ key: 'organic_cannibalization_pct', label: 'Каннибализация', min: 0, max: 90, step: 5, default_value: 30 }],
        goal: { description: 'iROAS', metric_key: 'iroas', operator: '>', target_value: 1, success_feedback: 'OK' },
      },
      {},
    );
    expect(iroasRes.goalMet).toBe(true);

    const customRes = evaluateP1Model(
      {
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
          kpis: [{ key: 'deals', label: 'Сделки', expression: 'round(leads * cr / 100, 0)', precision: 0 }],
          series_x_label: 'Сценарии',
          series_points: [
            { label: 'Текущий', expression: 'deals' },
            { label: 'x2 CR', expression: 'leads * (cr * 2) / 100' },
          ],
        },
        goal: { description: '>= 20', metric_key: 'deals', operator: '>=', target_value: 20, success_feedback: 'OK' },
      },
      {},
    );
    expect(customRes.kpis[0]?.value).toBe(25);
    expect(customRes.goalMet).toBe(true);
  });
});
