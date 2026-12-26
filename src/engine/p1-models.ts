import type { P1GoalSchema, P1SliderWidget } from '@/schemas/content';
import { evaluateSafeExpression } from './safe-expr';
import type { z } from 'zod';

export interface P1KpiOutput {
  key: string;
  label: string;
  value: number;
  formatted: string;
  unit?: string;
}

export interface P1SeriesPoint {
  xLabel: string;
  y: number;
}

export interface P1ChartSeries {
  name: string;
  tone: 'primary' | 'info' | 'success' | 'warn';
  points: P1SeriesPoint[];
}

export interface P1EvaluationResult {
  kpis: P1KpiOutput[];
  series: P1ChartSeries[];
  goalMet: boolean;
}

function formatNum(value: number, precision = 1, unit?: string): string {
  const fixed = Number(value.toFixed(precision));
  const formatted = new Intl.NumberFormat('ru-RU', {
    maximumFractionDigits: precision,
  }).format(fixed);
  return unit ? `${formatted} ${unit}` : formatted;
}

function checkGoal(
  kpis: P1KpiOutput[],
  goal: z.infer<typeof P1GoalSchema>,
): boolean {
  const targetKpi = kpis.find((k) => k.key === goal.metric_key);
  if (!targetKpi) return false;
  switch (goal.operator) {
    case '>=':
      return targetKpi.value >= goal.target_value;
    case '<=':
      return targetKpi.value <= goal.target_value;
    case '>':
      return targetKpi.value > goal.target_value;
    case '<':
      return targetKpi.value < goal.target_value;
  }
}

function evaluateGrossMarginUnit(
  vars: Record<string, number>,
): Omit<P1EvaluationResult, 'goalMet'> {
  const price = vars.price ?? 2500;
  const discountPct = vars.discount_pct ?? 10;
  const buyoutPct = vars.buyout_pct ?? 60;
  const cogs = vars.cogs ?? 900;
  const commissionPct = vars.commission_pct ?? 18;
  const logisticsForward = vars.logistics_forward ?? 120;
  const logisticsReturn = vars.logistics_return ?? 150;
  const monthlyOrders = vars.monthly_orders ?? 400;

  const netPrice = price * (1 - discountPct / 100);
  const buyoutRate = Math.max(buyoutPct / 100, 0.05);
  const commission = netPrice * (commissionPct / 100);
  const effectiveLogisticsPerBuyout =
    logisticsForward / buyoutRate +
    (logisticsReturn * (1 - buyoutRate)) / buyoutRate;

  const grossProfitPerUnit =
    netPrice - cogs - commission - effectiveLogisticsPerBuyout;
  const grossMarginPct =
    netPrice > 0 ? (grossProfitPerUnit / netPrice) * 100 : 0;
  const monthlyGrossProfit = grossProfitPerUnit * monthlyOrders * buyoutRate;

  const kpis: P1KpiOutput[] = [
    {
      key: 'gross_profit_per_unit',
      label: 'Валовая прибыль / выкуп',
      value: grossProfitPerUnit,
      formatted: formatNum(grossProfitPerUnit, 0, '₽'),
      unit: '₽',
    },
    {
      key: 'gross_margin_pct',
      label: 'Валовая маржа',
      value: grossMarginPct,
      formatted: formatNum(grossMarginPct, 1, '%'),
      unit: '%',
    },
    {
      key: 'monthly_gross_profit',
      label: 'Валовая прибыль / мес.',
      value: monthlyGrossProfit,
      formatted: formatNum(monthlyGrossProfit, 0, '₽'),
      unit: '₽',
    },
  ];

  const buyoutStops = [30, 40, 50, 60, 70, 80, 90];
  const points: P1SeriesPoint[] = buyoutStops.map((b) => {
    const r = b / 100;
    const effLog = logisticsForward / r + (logisticsReturn * (1 - r)) / r;
    const profit = netPrice - cogs - commission - effLog;
    return { xLabel: `${b}%`, y: Math.round(profit) };
  });

  return {
    kpis,
    series: [
      {
        name: 'Прибыль на единицу от процента выкупа',
        tone: 'primary',
        points,
      },
    ],
  };
}

function evaluateCacLtvPayback(
  vars: Record<string, number>,
): Omit<P1EvaluationResult, 'goalMet'> {
  const cac = vars.cac ?? 3000;
  const avgCheck = vars.avg_check ?? 1200;
  const grossMarginPct = vars.gross_margin_pct ?? 65;
  const monthlyChurnPct = Math.max(vars.monthly_churn_pct ?? 12, 1);

  const monthlyContribution = avgCheck * (grossMarginPct / 100);
  const churnRate = monthlyChurnPct / 100;
  const lifetimeMonths = 1 / churnRate;
  const ltv = monthlyContribution * lifetimeMonths;
  const ltvCacRatio = cac > 0 ? ltv / cac : 0;

  // CR-11: cohort cumulative cashflow with churn survival; if LTV <= CAC or never breaks even in 60m -> 999 ("Не окупается")
  const points: P1SeriesPoint[] = [];
  let cumulative = -cac;
  let paybackMonths = 999;
  let foundPayback = false;

  for (let m = 1; m <= 60; m += 1) {
    const prevCum = cumulative;
    const retentionFactor = (1 - churnRate) ** (m - 1);
    cumulative += monthlyContribution * retentionFactor;

    if (!foundPayback && prevCum < 0 && cumulative >= 0) {
      const stepGain = cumulative - prevCum;
      paybackMonths = stepGain > 0 ? m - 1 + -prevCum / stepGain : m;
      foundPayback = true;
    }

    if (m <= 12) {
      points.push({ xLabel: `М${m}`, y: Math.round(cumulative) });
    }
  }

  const cashflowM12 = points[points.length - 1]?.y ?? Math.round(cumulative);
  const neverPaysBack = ltv <= cac || !foundPayback;
  const finalPayback = neverPaysBack ? 999 : paybackMonths;

  const kpis: P1KpiOutput[] = [
    {
      key: 'ltv',
      label: 'LTV клиента',
      value: ltv,
      formatted: formatNum(ltv, 0, '₽'),
      unit: '₽',
    },
    {
      key: 'ltv_cac_ratio',
      label: 'LTV / CAC',
      value: ltvCacRatio,
      formatted: formatNum(ltvCacRatio, 2, 'x'),
      unit: 'x',
    },
    {
      key: 'payback_months',
      label: 'Окупаемость (Payback)',
      value: finalPayback,
      formatted: neverPaysBack
        ? 'Не окупается'
        : formatNum(finalPayback, 1, 'мес.'),
      unit: neverPaysBack ? undefined : 'мес.',
    },
    {
      key: 'cashflow_m12',
      label: 'Денежный поток за 12 мес.',
      value: cashflowM12,
      formatted: formatNum(cashflowM12, 0, '₽'),
      unit: '₽',
    },
  ];

  return {
    kpis,
    series: [
      {
        name: 'Накопленный денежный поток на клиента (12 мес.)',
        tone: 'info',
        points,
      },
    ],
  };
}

function evaluateCepReachDuplication(
  vars: Record<string, number>,
): Omit<P1EvaluationResult, 'goalMet'> {
  const broadReachShare = vars.broad_reach_share_pct ?? 50;
  const basePenetration = vars.base_penetration_pct ?? 8;
  const categorySize = vars.category_size ?? 100000;

  const reachShare = Math.min(1, Math.max(0, broadReachShare / 100));
  const loyalShare = 1 - reachShare;

  // CR-11: concave diminishing returns (Math.sqrt) + clean use of qPointsNewBuyers
  const qPointsPenetration: P1SeriesPoint[] = [];
  const qPointsNewBuyers: P1SeriesPoint[] = [];
  let penetration = basePenetration;
  let totalNewBuyers = 0;

  for (let q = 1; q <= 4; q += 1) {
    const quarterlyGain =
      (Math.sqrt(reachShare) * 3.4 + Math.sqrt(loyalShare) * 0.7) *
      (1 - penetration / 100);
    penetration = Math.min(penetration + quarterlyGain, 95);
    const newBuyers = Math.round((quarterlyGain / 100) * categorySize);
    totalNewBuyers += newBuyers;
    qPointsPenetration.push({
      xLabel: `К${q}`,
      y: Number(penetration.toFixed(1)),
    });
    qPointsNewBuyers.push({ xLabel: `К${q}`, y: newBuyers });
  }

  const kpis: P1KpiOutput[] = [
    {
      key: 'category_penetration_pct',
      label: 'Пенетрация к 4 кв.',
      value: penetration,
      formatted: formatNum(penetration, 1, '%'),
      unit: '%',
    },
    {
      key: 'new_buyers_q4',
      label: 'Новые покупатели за год',
      value: totalNewBuyers,
      formatted: formatNum(totalNewBuyers, 0),
    },
  ];

  return {
    kpis,
    series: [
      {
        name: 'Пенетрация категории (%)',
        tone: 'primary',
        points: qPointsPenetration,
      },
      {
        name: 'Прирост новых покупателей (чел./кв.)',
        tone: 'info',
        points: qPointsNewBuyers,
      },
    ],
  };
}

function evaluateBinetBrandActivation(
  vars: Record<string, number>,
): Omit<P1EvaluationResult, 'goalMet'> {
  const brandSharePct = vars.brand_share_pct ?? 50;
  const horizonMonths = Math.max(1, Math.round(vars.horizon_months ?? 18));
  const monthlyBudget = vars.monthly_budget ?? 1000;

  const brandRatio = Math.min(1, Math.max(0, brandSharePct / 100));
  const activationRatio = 1 - brandRatio;

  // CR-11: concave diminishing returns + multiplicative synergy between baseDemand & activation
  // So at 18-24m profit peaks around ~55-65% brand, while at 3-6m short-term activation wins
  const brandEff = brandRatio ** 0.65;
  const actEff = activationRatio ** 0.55;

  const brandPoints: P1SeriesPoint[] = [];
  const totalPoints: P1SeriesPoint[] = [];

  let baseDemand = 100;
  let totalProfit = 0;
  let shortTermPeak = 0;

  for (let m = 1; m <= horizonMonths; m += 1) {
    baseDemand = baseDemand * 0.94 + brandEff * (monthlyBudget * 0.010);
    const synergyMultiplier = 1 + Math.max(0, baseDemand - 100) / 140;
    const activationLift =
      actEff *
      (monthlyBudget * 0.095) *
      synergyMultiplier *
      (1 - Math.exp(-m / 1.5));
    const monthlyProfit = baseDemand + activationLift - monthlyBudget * 0.06;
    totalProfit += monthlyProfit;
    if (m <= 3 && monthlyProfit > shortTermPeak) {
      shortTermPeak = monthlyProfit;
    }
    brandPoints.push({ xLabel: `М${m}`, y: Math.round(baseDemand) });
    totalPoints.push({ xLabel: `М${m}`, y: Math.round(monthlyProfit) });
  }

  const kpis: P1KpiOutput[] = [
    {
      key: 'total_profit',
      label: 'Суммарная прибыль',
      value: totalProfit,
      formatted: formatNum(totalProfit, 0, 'т.₽'),
      unit: 'т.₽',
    },
    {
      key: 'end_base_demand',
      label: 'Базовый спрос в конце',
      value: baseDemand,
      formatted: formatNum(baseDemand, 0, 'т.₽'),
      unit: 'т.₽',
    },
    {
      key: 'short_term_peak',
      label: 'Пик первых 3 мес.',
      value: shortTermPeak,
      formatted: formatNum(shortTermPeak, 0, 'т.₽'),
      unit: 'т.₽',
    },
  ];

  return {
    kpis,
    series: [
      { name: 'Суммарная отдача', tone: 'primary', points: totalPoints },
      { name: 'Базовый спрос бренда', tone: 'info', points: brandPoints },
    ],
  };
}

function evaluateIncrementalityIroas(
  vars: Record<string, number>,
): Omit<P1EvaluationResult, 'goalMet'> {
  const budget = vars.budget ?? 500000;
  const lastClickRoas = vars.last_click_roas ?? 4.0;
  const organicCannibalizationPct = vars.organic_cannibalization_pct ?? 45;
  const grossMarginPct = vars.gross_margin_pct ?? 50;

  const attributedRevenue = budget * lastClickRoas;
  const incrementalShare = 1 - organicCannibalizationPct / 100;
  const incrementalRevenue = attributedRevenue * incrementalShare;
  const iroas = budget > 0 ? incrementalRevenue / budget : 0;
  const netIncrementalProfit =
    incrementalRevenue * (grossMarginPct / 100) - budget;

  const kpis: P1KpiOutput[] = [
    {
      key: 'iroas',
      label: 'Реальный iROAS',
      value: iroas,
      formatted: formatNum(iroas, 2, 'x'),
      unit: 'x',
    },
    {
      key: 'incremental_revenue',
      label: 'Инкрементальная выручка',
      value: incrementalRevenue,
      formatted: formatNum(incrementalRevenue, 0, '₽'),
      unit: '₽',
    },
    {
      key: 'net_incremental_profit',
      label: 'Чистая инкр. прибыль',
      value: netIncrementalProfit,
      formatted: formatNum(netIncrementalProfit, 0, '₽'),
      unit: '₽',
    },
  ];

  const points: P1SeriesPoint[] = [
    { xLabel: 'Last-Click', y: Math.round(attributedRevenue) },
    { xLabel: 'Инкремент.', y: Math.round(incrementalRevenue) },
    { xLabel: 'Чист. прибыль', y: Math.round(netIncrementalProfit) },
  ];

  return {
    kpis,
    series: [
      { name: 'Сравнение выручки и прибыли', tone: 'warn', points },
    ],
  };
}

function calcWtpTierMetrics(params: {
  basePrice: number;
  proPrice: number;
  elasticity: number;
  fenceStrength: number;
  marketSize: number;
  unitCost: number;
  baseWtp: number;
  proWtp: number;
}) {
  const {
    basePrice,
    proPrice,
    elasticity,
    fenceStrength,
    marketSize,
    unitCost,
    baseWtp,
    proWtp,
  } = params;

  const baseSegment = marketSize * 0.6;
  const proSegment = marketSize * 0.4;

  // CR-11: no artificial floor; elastic exponential demand decay above WTP
  const baseWillingness = Math.exp(
    -elasticity * Math.max(0, (basePrice - baseWtp) / Math.max(baseWtp, 1)) * 1.2,
  );
  const proWillingness = Math.exp(
    -elasticity * Math.max(0, (proPrice - proWtp) / Math.max(proWtp, 1)) * 1.5,
  );

  // Price fencing leakage from Pro to Base when proPrice > basePrice
  const gapRatio =
    proPrice > basePrice
      ? Math.max(0, (proPrice - basePrice) / Math.max(proPrice, 1))
      : 0;
  const clampedFence = Math.min(1, Math.max(0, fenceStrength));
  const leakage = Math.min(0.85, Math.max(0, (1 - clampedFence) * gapRatio * 0.95));

  const potentialPro = proSegment * proWillingness;
  const cannibalized =
    basePrice <= proWtp && proPrice > basePrice
      ? Math.round(potentialPro * leakage)
      : 0;
  const proBuyers = Math.max(0, Math.round(potentialPro) - cannibalized);
  const baseBuyers = Math.round(baseSegment * baseWillingness) + cannibalized;

  const cannibalizationPct =
    potentialPro > 0 ? (cannibalized / potentialPro) * 100 : 0;
  const totalRevenue = baseBuyers * basePrice + proBuyers * proPrice;
  const grossProfit = totalRevenue - (baseBuyers + proBuyers) * unitCost;

  return {
    totalRevenue,
    grossProfit,
    cannibalizationPct,
  };
}

function evaluateWtpElasticityTiers(
  vars: Record<string, number>,
): Omit<P1EvaluationResult, 'goalMet'> {
  const basePrice = vars.base_price ?? 990;
  const proPrice = vars.pro_price ?? 2490;
  const elasticity = vars.elasticity ?? 1.4;
  const fenceStrength = vars.fence_strength ?? 0.6;
  const marketSize = vars.market_size ?? 2000;
  const unitCost = vars.unit_cost ?? 300;
  const baseWtp = vars.base_wtp ?? 1100;
  const proWtp = vars.pro_wtp ?? 2600;

  const current = calcWtpTierMetrics({
    basePrice,
    proPrice,
    elasticity,
    fenceStrength,
    marketSize,
    unitCost,
    baseWtp,
    proWtp,
  });

  const kpis: P1KpiOutput[] = [
    {
      key: 'total_revenue',
      label: 'Выручка',
      value: current.totalRevenue,
      formatted: formatNum(current.totalRevenue, 0, '₽'),
      unit: '₽',
    },
    {
      key: 'gross_profit',
      label: 'Валовая прибыль',
      value: current.grossProfit,
      formatted: formatNum(current.grossProfit, 0, '₽'),
      unit: '₽',
    },
    {
      key: 'cannibalization_pct',
      label: 'Каннибализация тарифа',
      value: current.cannibalizationPct,
      formatted: formatNum(current.cannibalizationPct, 1, '%'),
      unit: '%',
    },
  ];

  const multipliers = [0.6, 0.85, 1.0, 1.3, 1.8];
  const points: P1SeriesPoint[] = multipliers.map((mult) => {
    const p = Math.round(proPrice * mult);
    const res = calcWtpTierMetrics({
      basePrice,
      proPrice: p,
      elasticity,
      fenceStrength,
      marketSize,
      unitCost,
      baseWtp,
      proWtp,
    });
    return { xLabel: `${p}₽`, y: Math.round(res.grossProfit) };
  });

  return {
    kpis,
    series: [
      { name: 'Валовая прибыль при изменении Pro-цены', tone: 'success', points },
    ],
  };
}

function evaluateCustomFormula(
  widget: P1SliderWidget,
  vars: Record<string, number>,
): Omit<P1EvaluationResult, 'goalMet'> {
  const cf = widget.custom_formula;
  if (!cf) {
    throw new Error(`Widget "${widget.id}" missing custom_formula`);
  }

  const scope: Record<string, number> = { ...vars };
  const kpis: P1KpiOutput[] = cf.kpis.map((item) => {
    const val = evaluateSafeExpression(item.expression, scope);
    scope[item.key] = val;
    return {
      key: item.key,
      label: item.label,
      value: val,
      formatted: formatNum(val, item.precision ?? 1, item.unit),
      unit: item.unit,
    };
  });

  const series: P1ChartSeries[] =
    cf.series_points && cf.series_points.length > 0
      ? [
          {
            name: cf.series_x_label ?? widget.title,
            tone: 'primary',
            points: cf.series_points.map((pt) => ({
              xLabel: pt.label,
              y: evaluateSafeExpression(pt.expression, scope),
            })),
          },
        ]
      : [];

  return { kpis, series };
}

export function evaluateP1Model(
  widget: P1SliderWidget,
  sliderValues: Record<string, number>,
): P1EvaluationResult {
  const vars: Record<string, number> = {
    ...(widget.constants ?? {}),
  };
  for (const s of widget.sliders) {
    vars[s.key] = sliderValues[s.key] ?? s.default_value;
  }

  let output: Omit<P1EvaluationResult, 'goalMet'>;
  switch (widget.model_id) {
    case 'gross_margin_unit':
      output = evaluateGrossMarginUnit(vars);
      break;
    case 'cac_ltv_payback':
      output = evaluateCacLtvPayback(vars);
      break;
    case 'cep_reach_duplication':
      output = evaluateCepReachDuplication(vars);
      break;
    case 'binet_brand_activation':
      output = evaluateBinetBrandActivation(vars);
      break;
    case 'incrementality_iroas':
      output = evaluateIncrementalityIroas(vars);
      break;
    case 'wtp_elasticity_tiers':
      output = evaluateWtpElasticityTiers(vars);
      break;
    case 'custom_formula':
      output = evaluateCustomFormula(widget, vars);
      break;
  }

  return {
    ...output,
    goalMet: checkGoal(output.kpis, widget.goal),
  };
}
