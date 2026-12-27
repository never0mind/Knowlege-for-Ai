import { useEffect, useId, useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Minus, Plus } from 'lucide-react';
import type { P1SliderWidget as P1SliderWidgetType } from '@/schemas/content';
import { evaluateP1Model, type P1ChartSeries } from '@/engine/p1-models';

interface P1SliderWidgetProps {
  widget: P1SliderWidgetType;
  onComplete: (payload: unknown, isCorrect: boolean) => void;
}

const TONE_COLOR: Record<P1ChartSeries['tone'], string> = {
  primary: 'var(--accent-primary)',
  info: 'var(--accent-info)',
  success: 'var(--accent-success)',
  warn: 'var(--accent-warn)',
};

function getStepPrecision(step: number): number {
  const str = String(step);
  const dotIdx = str.indexOf('.');
  return dotIdx === -1 ? 0 : str.length - dotIdx - 1;
}

function clampAndRound(value: number, min: number, max: number, step: number): number {
  const clamped = Math.min(max, Math.max(min, value));
  const precision = getStepPrecision(step);
  return Number(clamped.toFixed(precision));
}

function formatCompactAxis(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(1)}M`;
  }
  if (abs >= 10_000) {
    return `${Math.round(value / 1_000)}k`;
  }
  if (abs >= 1_000) {
    return `${(value / 1_000).toFixed(1)}k`;
  }
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

function buildInitialValues(widget: P1SliderWidgetType): Record<string, number> {
  const initial: Record<string, number> = {};
  for (const slider of widget.sliders) {
    initial[slider.key] = slider.default_value;
  }
  return initial;
}

function P1Chart({ series }: { series: P1ChartSeries[] }) {
  if (series.length === 0 || series.every((s) => s.points.length === 0)) {
    return null;
  }

  const width = 480;
  const height = 132;
  const padLeft = 46;
  const padRight = series.length > 1 ? 46 : 16;
  const padTop = 14;
  const padBottom = 22;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const firstSeries = series[0];
  if (!firstSeries) return null;

  const isBarMode = series.length === 1 && firstSeries.points.length <= 4;

  if (isBarMode) {
    const pts = firstSeries.points;
    const rawValues = pts.map((p) => p.y);
    let minY = Math.min(0, ...rawValues);
    let maxY = Math.max(0, ...rawValues);
    if (minY === maxY) {
      maxY = minY + 1;
    }
    const range = maxY - minY;
    const toY = (val: number) => padTop + ((maxY - val) / range) * plotH;
    const zeroY = toY(0);
    const slotW = plotW / pts.length;
    const barW = Math.min(56, slotW * 0.52);

    return (
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-[132px] w-full select-none"
        role="img"
        aria-label={firstSeries.name}
      >
        <line
          x1={padLeft}
          y1={padTop}
          x2={width - padRight}
          y2={padTop}
          stroke="var(--border-hairline)"
          strokeWidth="1"
        />
        <line
          x1={padLeft}
          y1={zeroY}
          x2={width - padRight}
          y2={zeroY}
          stroke="var(--text-muted)"
          strokeWidth="1"
          strokeOpacity="0.6"
        />
        <text
          x={padLeft - 6}
          y={padTop + 4}
          textAnchor="end"
          fontSize="10"
          fill="var(--text-muted)"
          className="font-mono-num"
        >
          {formatCompactAxis(maxY)}
        </text>
        {minY < 0 ? (
          <text
            x={padLeft - 6}
            y={padTop + plotH}
            textAnchor="end"
            fontSize="10"
            fill="var(--text-muted)"
            className="font-mono-num"
          >
            {formatCompactAxis(minY)}
          </text>
        ) : null}

        {pts.map((pt, idx) => {
          const cx = padLeft + slotW * idx + slotW / 2;
          const valY = toY(pt.y);
          const barTop = Math.min(valY, zeroY);
          const barH = Math.max(2, Math.abs(zeroY - valY));
          const fill =
            pt.y < 0 ? 'var(--accent-error)' : TONE_COLOR[firstSeries.tone];
          return (
            <g key={`${pt.xLabel}-${idx}`}>
              <rect
                x={cx - barW / 2}
                y={barTop}
                width={barW}
                height={barH}
                rx="3"
                fill={fill}
              />
              <text
                x={cx}
                y={pt.y >= 0 ? Math.max(10, barTop - 4) : Math.min(height - 16, barTop + barH + 10)}
                textAnchor="middle"
                fontSize="10"
                fill="var(--text-secondary)"
                className="font-mono-num"
              >
                {formatCompactAxis(pt.y)}
              </text>
              <text
                x={cx}
                y={height - 4}
                textAnchor="middle"
                fontSize="10"
                fill="var(--text-muted)"
              >
                {pt.xLabel}
              </text>
            </g>
          );
        })}
      </svg>
    );
  }

  const seriesBounds = series.map((s) => {
    const ys = s.points.map((p) => p.y);
    let min = Math.min(...ys);
    let max = Math.max(...ys);
    if (min === max) {
      const pad = Math.max(1, Math.abs(min) * 0.1);
      min -= pad;
      max += pad;
    }
    return { min, max };
  });

  const firstBounds = seriesBounds[0] ?? { min: 0, max: 1 };
  const secondBounds = seriesBounds[1];
  const hasSeparateScale = (() => {
    if (!secondBounds) return false;
    const span0 = Math.max(1, Math.abs(firstBounds.max));
    const span1 = Math.max(1, Math.abs(secondBounds.max));
    return span0 / span1 > 3 || span1 / span0 > 3;
  })();

  const unifiedMin = Math.min(...seriesBounds.map((b) => b.min));
  const unifiedMax = Math.max(...seriesBounds.map((b) => b.max));

  const getYBounds = (seriesIdx: number) => {
    if (hasSeparateScale) {
      return seriesBounds[seriesIdx] ?? firstBounds;
    }
    return { min: unifiedMin, max: unifiedMax };
  };

  const primaryBounds = getYBounds(0);
  const toY = (val: number, bounds: { min: number; max: number }) => {
    const span = bounds.max - bounds.min || 1;
    return padTop + ((bounds.max - val) / span) * plotH;
  };

  const xLabels = firstSeries.points.map((p) => p.xLabel);
  const pointCount = xLabels.length;
  const toX = (idx: number) => {
    if (pointCount <= 1) return padLeft + plotW / 2;
    return padLeft + (idx / (pointCount - 1)) * plotW;
  };

  const showZeroLine = primaryBounds.min < 0 && primaryBounds.max > 0;
  const zeroY = toY(0, primaryBounds);

  const labelStep = pointCount <= 7 ? 1 : Math.ceil(pointCount / 6);

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-[132px] w-full select-none"
      role="img"
      aria-label={series.map((s) => s.name).join(', ')}
    >
      {[0, 0.5, 1].map((frac) => {
        const y = padTop + frac * plotH;
        return (
          <line
            key={frac}
            x1={padLeft}
            y1={y}
            x2={width - padRight}
            y2={y}
            stroke="var(--border-hairline)"
            strokeWidth="1"
          />
        );
      })}

      {showZeroLine ? (
        <line
          x1={padLeft}
          y1={zeroY}
          x2={width - padRight}
          y2={zeroY}
          stroke="var(--text-muted)"
          strokeWidth="1"
          strokeDasharray="3 3"
          strokeOpacity="0.65"
        />
      ) : null}

      <text
        x={padLeft - 6}
        y={padTop + 4}
        textAnchor="end"
        fontSize="10"
        fill="var(--text-muted)"
        className="font-mono-num"
      >
        {formatCompactAxis(primaryBounds.max)}
      </text>
      <text
        x={padLeft - 6}
        y={padTop + plotH}
        textAnchor="end"
        fontSize="10"
        fill="var(--text-muted)"
        className="font-mono-num"
      >
        {formatCompactAxis(primaryBounds.min)}
      </text>

      {hasSeparateScale && secondBounds ? (
        <>
          <text
            x={width - padRight + 6}
            y={padTop + 4}
            textAnchor="start"
            fontSize="10"
            fill={TONE_COLOR[series[1]?.tone ?? 'info']}
            className="font-mono-num"
          >
            {formatCompactAxis(secondBounds.max)}
          </text>
          <text
            x={width - padRight + 6}
            y={padTop + plotH}
            textAnchor="start"
            fontSize="10"
            fill={TONE_COLOR[series[1]?.tone ?? 'info']}
            className="font-mono-num"
          >
            {formatCompactAxis(secondBounds.min)}
          </text>
        </>
      ) : null}

      {series.map((s, sIdx) => {
        const bounds = getYBounds(sIdx);
        const color = TONE_COLOR[s.tone];
        const coords = s.points.map((pt, idx) => ({
          x: toX(idx),
          y: toY(pt.y, bounds),
        }));
        const polyPoints = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
        const dotRadius = s.points.length > 14 ? 2 : 3;

        return (
          <g key={`${s.name}-${sIdx}`}>
            <polyline
              fill="none"
              stroke={color}
              strokeWidth="2.25"
              strokeLinejoin="round"
              strokeLinecap="round"
              points={polyPoints}
            />
            {coords.map((c, idx) => (
              <circle key={idx} cx={c.x} cy={c.y} r={dotRadius} fill={color} />
            ))}
          </g>
        );
      })}

      {xLabels.map((label, idx) => {
        const isLast = idx === pointCount - 1;
        if (idx % labelStep !== 0 && !isLast) return null;
        return (
          <text
            key={`${label}-${idx}`}
            x={toX(idx)}
            y={height - 4}
            textAnchor="middle"
            fontSize="10"
            fill="var(--text-muted)"
            className="font-mono-num"
          >
            {label}
          </text>
        );
      })}
    </svg>
  );
}

export function P1SliderWidget({ widget, onComplete }: P1SliderWidgetProps) {
  const [values, setValues] = useState<Record<string, number>>(() =>
    buildInitialValues(widget),
  );
  const [hintOpen, setHintOpen] = useState(false);
  const [savedOnce, setSavedOnce] = useState(false);
  const headingId = useId();

  useEffect(() => {
    setValues(buildInitialValues(widget));
    setHintOpen(false);
    setSavedOnce(false);
  }, [widget]);

  const result = useMemo(() => evaluateP1Model(widget, values), [widget, values]);

  const handleSliderChange = (
    key: string,
    raw: number,
    min: number,
    max: number,
    step: number,
  ) => {
    const next = clampAndRound(raw, min, max, step);
    setValues((prev) => ({ ...prev, [key]: next }));
  };

  const handleComplete = () => {
    setSavedOnce(true);
    onComplete({ values, goalMet: result.goalMet }, result.goalMet);
  };

  return (
    <section
      aria-labelledby={headingId}
      className="rounded-lg border p-4 sm:p-5"
      style={{
        borderColor: 'var(--border-hairline)',
        backgroundColor: 'var(--bg-surface)',
      }}
    >
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3
            id={headingId}
            className="font-editorial text-lg font-semibold leading-snug"
            style={{ color: 'var(--text-primary)' }}
          >
            {widget.title}
          </h3>
          <p
            className="mt-1 text-sm leading-relaxed"
            style={{ color: 'var(--text-secondary)' }}
          >
            {widget.prompt}
          </p>
        </div>
        {widget.optional ? (
          <span
            className="rounded border px-2 py-0.5 text-xs font-medium"
            style={{
              borderColor: 'var(--border-hairline)',
              backgroundColor: 'var(--bg-subtle)',
              color: 'var(--text-muted)',
            }}
          >
            Опционально
          </span>
        ) : null}
      </div>

      {result.series.length > 0 ? (
        <div
          className="sticky top-2 z-10 mb-4 max-h-[200px] overflow-hidden rounded-md border px-3 py-2"
          style={{
            borderColor: 'var(--border-hairline)',
            backgroundColor: 'var(--bg-surface)',
          }}
        >
          <div className="mb-1 flex flex-wrap items-center gap-x-4 gap-y-1">
            {result.series.map((s) => (
              <div
                key={s.name}
                className="flex items-center gap-1.5 text-xs"
                style={{ color: 'var(--text-secondary)' }}
              >
                <span
                  className="inline-block h-2 w-2 rounded-full"
                  style={{ backgroundColor: TONE_COLOR[s.tone] }}
                  aria-hidden="true"
                />
                <span>{s.name}</span>
              </div>
            ))}
          </div>
          <P1Chart series={result.series} />
        </div>
      ) : null}

      <div className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
        {result.kpis.map((kpi) => {
          const isGoalMetric = kpi.key === widget.goal.metric_key;
          const borderColor = isGoalMetric
            ? result.goalMet
              ? 'var(--accent-success)'
              : 'var(--accent-primary)'
            : 'var(--border-hairline)';

          return (
            <div
              key={kpi.key}
              className="rounded-md border px-3 py-2.5"
              style={{
                borderColor,
                backgroundColor: 'var(--bg-subtle)',
              }}
            >
              <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {kpi.label}
              </div>
              <div
                className="font-mono-num mt-0.5 text-lg font-semibold"
                style={{
                  color:
                    isGoalMetric && result.goalMet
                      ? 'var(--accent-success)'
                      : 'var(--text-primary)',
                }}
              >
                {kpi.formatted}
              </div>
            </div>
          );
        })}
      </div>

      {/* Horizontal inset >= 24px (px-6) prevents iOS Safari edge back-swipe collision */}
      <div
        className="mb-4 space-y-4 rounded-md border px-6 py-4"
        style={{
          borderColor: 'var(--border-hairline)',
          backgroundColor: 'var(--bg-canvas)',
        }}
      >
        {widget.sliders.map((slider) => {
          const current = values[slider.key] ?? slider.default_value;
          const canDecrement = current > slider.min;
          const canIncrement = current < slider.max;
          const inputId = `${headingId}-${slider.key}`;

          return (
            <div key={slider.key}>
              <div className="mb-1 flex items-baseline justify-between gap-2">
                <label
                  htmlFor={inputId}
                  className="text-sm font-medium"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {slider.label}
                </label>
                <span
                  className="font-mono-num text-sm font-semibold"
                  style={{ color: 'var(--accent-primary)' }}
                >
                  {new Intl.NumberFormat('ru-RU', {
                    maximumFractionDigits: getStepPrecision(slider.step),
                  }).format(current)}
                  {slider.unit ? ` ${slider.unit}` : ''}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    handleSliderChange(
                      slider.key,
                      current - slider.step,
                      slider.min,
                      slider.max,
                      slider.step,
                    )
                  }
                  disabled={!canDecrement}
                  aria-label={`Уменьшить: ${slider.label}`}
                  className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-md border transition-colors disabled:opacity-40"
                  style={{
                    borderColor: 'var(--border-hairline)',
                    backgroundColor: 'var(--bg-surface)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <Minus size={16} strokeWidth={1.75} aria-hidden="true" />
                </button>

                <input
                  id={inputId}
                  type="range"
                  min={slider.min}
                  max={slider.max}
                  step={slider.step}
                  value={current}
                  onChange={(e) =>
                    handleSliderChange(
                      slider.key,
                      Number(e.target.value),
                      slider.min,
                      slider.max,
                      slider.step,
                    )
                  }
                  className="skill-slider w-full"
                />

                <button
                  type="button"
                  onClick={() =>
                    handleSliderChange(
                      slider.key,
                      current + slider.step,
                      slider.min,
                      slider.max,
                      slider.step,
                    )
                  }
                  disabled={!canIncrement}
                  aria-label={`Увеличить: ${slider.label}`}
                  className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-md border transition-colors disabled:opacity-40"
                  style={{
                    borderColor: 'var(--border-hairline)',
                    backgroundColor: 'var(--bg-surface)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <Plus size={16} strokeWidth={1.75} aria-hidden="true" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div
        className="mb-4 rounded-md border px-3.5 py-3 text-sm"
        style={{
          borderColor: result.goalMet
            ? 'var(--accent-success)'
            : 'var(--border-hairline)',
          backgroundColor: 'var(--bg-subtle)',
          color: 'var(--text-primary)',
        }}
      >
        <div className="font-medium">
          Цель: {widget.goal.description}
        </div>
        {result.goalMet ? (
          <p
            className="mt-1.5 text-sm leading-relaxed"
            style={{ color: 'var(--accent-success)' }}
          >
            {widget.goal.success_feedback}
          </p>
        ) : null}
      </div>

      {widget.just_in_time_hint ? (
        <div className="mb-4">
          <button
            type="button"
            onClick={() => setHintOpen((prev) => !prev)}
            aria-expanded={hintOpen}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border px-3 text-sm font-medium"
            style={{
              borderColor: 'var(--border-hairline)',
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-secondary)',
            }}
          >
            <span>Подсказка по расчёту</span>
            {hintOpen ? (
              <ChevronUp size={16} strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <ChevronDown size={16} strokeWidth={1.75} aria-hidden="true" />
            )}
          </button>
          {hintOpen ? (
            <div
              className="mt-2 rounded-md border px-3.5 py-3 text-sm leading-relaxed"
              style={{
                borderColor: 'var(--border-hairline)',
                backgroundColor: 'var(--bg-subtle)',
                color: 'var(--text-secondary)',
              }}
            >
              {widget.just_in_time_hint}
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={handleComplete}
          className="inline-flex min-h-[44px] items-center justify-center rounded-md px-5 text-sm font-medium transition-opacity"
          style={{
            backgroundColor: 'var(--accent-primary)',
            color: 'var(--text-on-accent)',
          }}
        >
          Зафиксировать результат
        </button>
        {savedOnce ? (
          <span
            className="text-xs font-medium"
            style={{
              color: result.goalMet
                ? 'var(--accent-success)'
                : 'var(--text-muted)',
            }}
          >
            {result.goalMet
              ? 'Результат зафиксирован: цель выполнена.'
              : 'Результат зафиксирован: можно продолжить подбор.'}
          </span>
        ) : null}
      </div>
    </section>
  );
}
