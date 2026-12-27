import { useEffect, useId, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import type { P3BugHuntWidget as P3BugHuntWidgetType } from '@/schemas/content';

interface P3BugHuntWidgetProps {
  widget: P3BugHuntWidgetType;
  onComplete: (payload: unknown, isCorrect: boolean) => void;
}

export function P3BugHuntWidget({ widget, onComplete }: P3BugHuntWidgetProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isChecked, setIsChecked] = useState(false);
  const [hintOpen, setHintOpen] = useState(false);
  const headingId = useId();

  useEffect(() => {
    setSelectedIds([]);
    setIsChecked(false);
    setHintOpen(false);
  }, [widget]);

  const selectedSet = new Set(selectedIds);
  const bugIds = widget.segments.filter((s) => s.is_bug).map((s) => s.id);
  const exactMatch =
    isChecked &&
    selectedIds.length === widget.target_bug_count &&
    bugIds.every((id) => selectedSet.has(id));

  const toggleSegment = (segId: string) => {
    if (isChecked) return;
    setSelectedIds((prev) =>
      prev.includes(segId)
        ? prev.filter((id) => id !== segId)
        : [...prev, segId],
    );
  };

  const handleCheck = () => {
    const isCorrect =
      selectedIds.length === widget.target_bug_count &&
      bugIds.every((id) => selectedSet.has(id));
    setIsChecked(true);
    onComplete({ selectedIds, isCorrect }, isCorrect);
  };

  const handleReset = () => {
    setSelectedIds([]);
    setIsChecked(false);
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
          {widget.title ? (
            <div
              className="mb-0.5 text-xs font-medium uppercase tracking-wide"
              style={{ color: 'var(--text-muted)' }}
            >
              {widget.title}
            </div>
          ) : null}
          <h3
            id={headingId}
            className="font-editorial text-lg font-semibold leading-snug"
            style={{ color: 'var(--text-primary)' }}
          >
            {widget.document_title}
          </h3>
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

      <p
        className="mb-3 text-sm leading-relaxed"
        style={{ color: 'var(--text-secondary)' }}
      >
        {widget.context}
      </p>

      <div
        className="font-mono-num mb-3 inline-block rounded border px-3 py-1.5 text-xs font-medium"
        style={{
          borderColor: 'var(--border-hairline)',
          backgroundColor: 'var(--bg-subtle)',
          color: 'var(--text-primary)',
        }}
      >
        Выбрано {selectedIds.length} из {widget.target_bug_count}
      </div>

      <div className="mb-4 space-y-2.5">
        {widget.segments.map((seg, idx) => {
          const isSelected = selectedSet.has(seg.id);

          let borderColor = 'var(--border-hairline)';
          let backgroundColor = 'var(--bg-canvas)';
          let statusLabel: string | null = null;
          let statusColor = 'var(--text-muted)';

          if (isChecked) {
            if (seg.is_bug && isSelected) {
              borderColor = 'var(--accent-success)';
              backgroundColor = 'var(--bg-subtle)';
              statusLabel = 'Ошибка найдена';
              statusColor = 'var(--accent-success)';
            } else if (seg.is_bug && !isSelected) {
              borderColor = 'var(--accent-warn)';
              backgroundColor = 'var(--bg-subtle)';
              statusLabel = 'Пропущенная ошибка';
              statusColor = 'var(--accent-warn)';
            } else if (!seg.is_bug && isSelected) {
              borderColor = 'var(--accent-error)';
              backgroundColor = 'var(--bg-subtle)';
              statusLabel = 'Ложное срабатывание';
              statusColor = 'var(--accent-error)';
            } else {
              borderColor = 'var(--border-hairline)';
              backgroundColor = 'var(--bg-surface)';
              statusLabel = 'Корректный тезис';
              statusColor = 'var(--text-muted)';
            }
          } else if (isSelected) {
            borderColor = 'var(--accent-primary)';
            backgroundColor = 'var(--bg-subtle)';
          }

          return (
            <div
              key={seg.id}
              className="rounded-md border transition-colors"
              style={{ borderColor, backgroundColor }}
            >
              <button
                type="button"
                onClick={() => toggleSegment(seg.id)}
                disabled={isChecked}
                aria-pressed={isSelected}
                className="flex min-h-[44px] w-full select-none items-start gap-3 px-3.5 py-3 text-left text-sm leading-relaxed"
                style={{ color: 'var(--text-primary)' }}
              >
                <span
                  className="font-mono-num mt-0.5 inline-flex h-6 min-w-[24px] shrink-0 items-center justify-center rounded border px-1.5 text-xs font-medium"
                  style={{
                    borderColor: isSelected
                      ? 'var(--accent-primary)'
                      : 'var(--border-hairline)',
                    backgroundColor: isSelected
                      ? 'var(--accent-primary)'
                      : 'var(--bg-surface)',
                    color: isSelected
                      ? 'var(--text-on-accent)'
                      : 'var(--text-muted)',
                  }}
                >
                  {idx + 1}
                </span>
                <span className="flex-1">{seg.text}</span>
              </button>

              {isChecked ? (
                <div
                  className="border-t px-3.5 py-2.5 text-xs leading-relaxed"
                  style={{
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  <div className="mb-1 flex flex-wrap items-center gap-2">
                    <span
                      className="font-semibold"
                      style={{ color: statusColor }}
                    >
                      {statusLabel}
                    </span>
                    {seg.bug_label ? (
                      <span
                        className="rounded border px-1.5 py-0.5 font-medium"
                        style={{
                          borderColor: 'var(--border-hairline)',
                          backgroundColor: 'var(--bg-surface)',
                          color: 'var(--text-primary)',
                        }}
                      >
                        {seg.bug_label}
                      </span>
                    ) : null}
                  </div>
                  <p>{seg.explanation}</p>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>

      {isChecked ? (
        <div
          className="mb-4 rounded-md border px-3.5 py-3 text-sm"
          style={{
            borderColor: exactMatch
              ? 'var(--accent-success)'
              : 'var(--accent-warn)',
            backgroundColor: 'var(--bg-subtle)',
            color: 'var(--text-primary)',
          }}
        >
          {exactMatch
            ? 'Точное попадание: все проблемные фрагменты определены без лишних выделений.'
            : 'Есть расхождения: сравните свои отметки с разбором каждого фрагмента выше.'}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-3">
        {!isChecked ? (
          <button
            type="button"
            onClick={handleCheck}
            disabled={selectedIds.length === 0}
            className="inline-flex min-h-[44px] items-center justify-center rounded-md px-5 text-sm font-medium transition-opacity disabled:opacity-40"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--text-on-accent)',
            }}
          >
            Проверить выбор
          </button>
        ) : (
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex min-h-[44px] items-center justify-center rounded-md border px-4 text-sm font-medium"
            style={{
              borderColor: 'var(--border-hairline)',
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-primary)',
            }}
          >
            Сбросить и пройти заново
          </button>
        )}

        {widget.just_in_time_hint ? (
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
        ) : null}
      </div>

      {hintOpen && widget.just_in_time_hint ? (
        <div
          className="mt-3 rounded-md border px-3.5 py-3 text-sm leading-relaxed"
          style={{
            borderColor: 'var(--border-hairline)',
            backgroundColor: 'var(--bg-subtle)',
            color: 'var(--text-secondary)',
          }}
        >
          {widget.just_in_time_hint}
        </div>
      ) : null}
    </section>
  );
}
