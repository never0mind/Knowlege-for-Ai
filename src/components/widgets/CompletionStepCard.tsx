import { useEffect, useId, useState } from 'react';
import type { TopicUnit } from '@/schemas/content';

type CompletionStep = NonNullable<
  TopicUnit['steps']['active_practice']['completion_step']
>;

interface CompletionStepCardProps {
  step: CompletionStep;
  onComplete: () => void;
}

export function CompletionStepCard({
  step,
  onComplete,
}: CompletionStepCardProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const headingId = useId();

  useEffect(() => {
    setSelectedId(null);
  }, [step]);

  const selectedOption =
    selectedId !== null
      ? step.options.find((opt) => opt.id === selectedId)
      : undefined;

  return (
    <section
      aria-labelledby={headingId}
      className="rounded-lg border p-4 sm:p-5"
      style={{
        borderColor: 'var(--border-hairline)',
        backgroundColor: 'var(--bg-surface)',
      }}
    >
      <div
        className="mb-1 text-xs font-medium uppercase tracking-wide"
        style={{ color: 'var(--text-muted)' }}
      >
        Шаг с опорой
      </div>
      <h3
        id={headingId}
        className="font-editorial text-lg font-semibold leading-snug"
        style={{ color: 'var(--text-primary)' }}
      >
        {step.title}
      </h3>
      <p
        className="mt-1.5 text-sm leading-relaxed"
        style={{ color: 'var(--text-secondary)' }}
      >
        {step.context}
      </p>

      <div
        className="my-4 space-y-2 rounded-md border px-4 py-3 text-sm leading-relaxed"
        style={{
          borderColor: 'var(--border-hairline)',
          backgroundColor: 'var(--bg-subtle)',
          color: 'var(--text-primary)',
        }}
      >
        {step.worked_lines.map((line, idx) => (
          <p key={idx}>{line}</p>
        ))}
      </div>

      <p
        className="mb-2.5 text-sm font-semibold leading-relaxed"
        style={{ color: 'var(--text-primary)' }}
      >
        {step.prompt}
      </p>

      <div className="mb-4 space-y-2">
        {step.options.map((opt) => {
          const isSelected = selectedId === opt.id;
          let borderColor = 'var(--border-hairline)';
          let backgroundColor = 'var(--bg-surface)';

          if (isSelected) {
            borderColor = opt.is_correct
              ? 'var(--accent-success)'
              : 'var(--accent-error)';
            backgroundColor = 'var(--bg-subtle)';
          }

          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSelectedId(opt.id)}
              aria-pressed={isSelected}
              className="flex min-h-[44px] w-full items-center rounded-md border px-3.5 py-2.5 text-left text-sm leading-snug transition-colors"
              style={{
                borderColor,
                backgroundColor,
                color: 'var(--text-primary)',
              }}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {selectedOption ? (
        <div
          className="mb-4 rounded-md border px-4 py-3 text-sm leading-relaxed"
          style={{
            borderColor: selectedOption.is_correct
              ? 'var(--accent-success)'
              : 'var(--accent-error)',
            backgroundColor: 'var(--bg-subtle)',
            color: 'var(--text-primary)',
          }}
        >
          <div
            className="mb-1 text-xs font-semibold uppercase tracking-wide"
            style={{
              color: selectedOption.is_correct
                ? 'var(--accent-success)'
                : 'var(--accent-error)',
            }}
          >
            {selectedOption.is_correct ? 'Верный шаг' : 'Почему этот шаг не закрывает задачу'}
          </div>
          <p>{selectedOption.explanation}</p>
        </div>
      ) : null}

      <button
        type="button"
        onClick={onComplete}
        disabled={!selectedOption}
        className="inline-flex min-h-[44px] items-center justify-center rounded-md px-5 text-sm font-medium transition-opacity disabled:opacity-40"
        style={{
          backgroundColor: 'var(--accent-primary)',
          color: 'var(--text-on-accent)',
        }}
      >
        Перейти к практике
      </button>
    </section>
  );
}
