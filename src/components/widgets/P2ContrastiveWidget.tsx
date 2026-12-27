import { useEffect, useId, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import type { P2ContrastiveWidget as P2ContrastiveWidgetType } from '@/schemas/content';

interface P2ContrastiveWidgetProps {
  widget: P2ContrastiveWidgetType;
  onComplete: (payload: unknown, isCorrect: boolean) => void;
}

type ContrastiveItem = P2ContrastiveWidgetType['item_a'];

function ContrastiveCard({
  tag,
  item,
}: {
  tag: 'A' | 'B';
  item: ContrastiveItem;
}) {
  return (
    <div
      className="flex h-full flex-col rounded-md border p-4"
      style={{
        borderColor: 'var(--border-hairline)',
        backgroundColor: 'var(--bg-canvas)',
      }}
    >
      <div className="mb-2 flex items-baseline gap-2">
        <span
          className="font-mono-num inline-flex h-6 min-w-[24px] items-center justify-center rounded border px-1.5 text-xs font-semibold"
          style={{
            borderColor: 'var(--border-hairline)',
            backgroundColor: 'var(--bg-surface)',
            color: 'var(--accent-info)',
          }}
        >
          {tag}
        </span>
        <h4
          className="font-editorial text-base font-semibold leading-snug"
          style={{ color: 'var(--text-primary)' }}
        >
          {item.label}
        </h4>
      </div>

      <p
        className="text-sm leading-relaxed"
        style={{ color: 'var(--text-secondary)' }}
      >
        {item.summary}
      </p>

      {item.bullets && item.bullets.length > 0 ? (
        <ul
          className="mt-3 list-disc space-y-1.5 pl-4 text-sm leading-relaxed"
          style={{ color: 'var(--text-secondary)' }}
        >
          {item.bullets.map((bullet, idx) => (
            <li key={idx}>{bullet}</li>
          ))}
        </ul>
      ) : null}

      {item.metrics && item.metrics.length > 0 ? (
        <div
          className="mt-3 overflow-x-auto rounded border"
          style={{
            borderColor: 'var(--border-hairline)',
            backgroundColor: 'var(--bg-surface)',
          }}
        >
          <table className="w-full border-collapse text-left text-sm">
            <tbody>
              {item.metrics.map((metric, idx) => (
                <tr
                  key={`${metric.label}-${idx}`}
                  className={idx > 0 ? 'border-t' : undefined}
                  style={{ borderColor: 'var(--border-hairline)' }}
                >
                  <td
                    className="px-3 py-2 text-xs"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {metric.label}
                  </td>
                  <td
                    className="font-mono-num px-3 py-2 text-right font-semibold whitespace-nowrap"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {metric.value}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}

export function P2ContrastiveWidget({
  widget,
  onComplete,
}: P2ContrastiveWidgetProps) {
  const [activeTab, setActiveTab] = useState<'A' | 'B'>('A');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isChecked, setIsChecked] = useState(false);
  const [hintOpen, setHintOpen] = useState(false);
  const headingId = useId();

  useEffect(() => {
    setActiveTab('A');
    setSelectedId(null);
    setIsChecked(false);
    setHintOpen(false);
  }, [widget]);

  const handleSelect = (optionId: string) => {
    setSelectedId(optionId);
    setIsChecked(false);
  };

  const handleCheck = () => {
    if (!selectedId) return;
    setIsChecked(true);
    const isCorrect = selectedId === widget.correct_id;
    onComplete({ selectedId, isCorrect }, isCorrect);
  };

  const selectedExplanation =
    isChecked && selectedId ? widget.explanations[selectedId] : undefined;
  const isCorrectSelection =
    isChecked && selectedId !== null && selectedId === widget.correct_id;

  return (
    <section
      aria-labelledby={headingId}
      className="rounded-lg border p-4 sm:p-5"
      style={{
        borderColor: 'var(--border-hairline)',
        backgroundColor: 'var(--bg-surface)',
      }}
    >
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <h3
          id={headingId}
          className="font-editorial text-lg font-semibold leading-snug"
          style={{ color: 'var(--text-primary)' }}
        >
          {widget.title}
        </h3>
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

      {/* Mobile <768px: A | B tabs */}
      <div className="mb-4 md:hidden">
        <div
          role="tablist"
          aria-label="Сравнение вариантов A и B"
          className="mb-3 grid grid-cols-2 rounded-md border p-1"
          style={{
            borderColor: 'var(--border-hairline)',
            backgroundColor: 'var(--bg-subtle)',
          }}
        >
          {(['A', 'B'] as const).map((tab) => {
            const active = activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab)}
                className="min-h-[44px] rounded px-3 text-sm font-medium transition-colors"
                style={{
                  backgroundColor: active ? 'var(--bg-surface)' : 'transparent',
                  color: active ? 'var(--text-primary)' : 'var(--text-muted)',
                  border: active
                    ? '1px solid var(--border-hairline)'
                    : '1px solid transparent',
                }}
              >
                Вариант {tab}
              </button>
            );
          })}
        </div>

        <ContrastiveCard
          tag={activeTab}
          item={activeTab === 'A' ? widget.item_a : widget.item_b}
        />
      </div>

      {/* Desktop >=768px: side-by-side */}
      <div className="mb-4 hidden md:grid md:grid-cols-2 md:gap-4">
        <ContrastiveCard tag="A" item={widget.item_a} />
        <ContrastiveCard tag="B" item={widget.item_b} />
      </div>

      <div className="mb-4">
        <p
          className="mb-2.5 text-sm font-semibold leading-relaxed"
          style={{ color: 'var(--text-primary)' }}
        >
          {widget.question}
        </p>

        <div className="space-y-2">
          {widget.options.map((opt) => {
            const isSelected = selectedId === opt.id;
            let borderColor = 'var(--border-hairline)';
            let backgroundColor = 'var(--bg-surface)';

            if (isChecked && isSelected) {
              borderColor = isCorrectSelection
                ? 'var(--accent-success)'
                : 'var(--accent-error)';
              backgroundColor = 'var(--bg-subtle)';
            } else if (isSelected) {
              borderColor = 'var(--accent-primary)';
              backgroundColor = 'var(--bg-subtle)';
            }

            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleSelect(opt.id)}
                aria-pressed={isSelected}
                className="flex min-h-[44px] w-full items-center justify-between gap-3 rounded-md border px-3.5 py-2.5 text-left text-sm transition-colors"
                style={{
                  borderColor,
                  backgroundColor,
                  color: 'var(--text-primary)',
                }}
              >
                <span className="leading-snug">{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={handleCheck}
          disabled={!selectedId}
          className="inline-flex min-h-[44px] items-center justify-center rounded-md px-5 text-sm font-medium transition-opacity disabled:opacity-40"
          style={{
            backgroundColor: 'var(--accent-primary)',
            color: 'var(--text-on-accent)',
          }}
        >
          Проверить ответ
        </button>
      </div>

      {selectedExplanation ? (
        <div
          className="mb-4 rounded-md border px-4 py-3 text-sm leading-relaxed"
          style={{
            borderColor: isCorrectSelection
              ? 'var(--accent-success)'
              : 'var(--accent-error)',
            backgroundColor: 'var(--bg-subtle)',
            color: 'var(--text-primary)',
          }}
        >
          <div
            className="mb-1 text-xs font-semibold uppercase tracking-wide"
            style={{
              color: isCorrectSelection
                ? 'var(--accent-success)'
                : 'var(--accent-error)',
            }}
          >
            {isCorrectSelection ? 'Верный разбор' : 'Проверьте допущение'}
          </div>
          <p>{selectedExplanation}</p>
        </div>
      ) : null}

      {isChecked && widget.key_difference ? (
        <div
          className="mb-4 rounded-md border px-4 py-3 text-sm leading-relaxed"
          style={{
            borderColor: 'var(--accent-info)',
            backgroundColor: 'var(--bg-canvas)',
            color: 'var(--text-primary)',
          }}
        >
          <div
            className="mb-1 text-xs font-semibold uppercase tracking-wide"
            style={{ color: 'var(--accent-info)' }}
          >
            Ключевое отличие
          </div>
          <p>{widget.key_difference}</p>
        </div>
      ) : null}

      {widget.just_in_time_hint ? (
        <div>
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
            <span>Подсказка</span>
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
    </section>
  );
}
