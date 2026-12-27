import { useState } from 'react';
import type { TopicUnit } from '@/schemas/content';
import type { Confidence } from '@/schemas/progress';

const CONFIDENCE_LEVELS: Array<{ value: Confidence; label: string }> = [
  { value: 1, label: '1: Угадываю' },
  { value: 2, label: '2: Сомневаюсь' },
  { value: 3, label: '3: Уверен' },
];

export function ProductiveFailureCard({
  preChallenge,
  initialChoiceId,
  initialConfidence,
  onSubmit,
}: {
  preChallenge: TopicUnit['steps']['pre_challenge'];
  initialChoiceId?: string;
  initialConfidence?: Confidence;
  onSubmit: (optionId: string, confidence: Confidence) => void;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(
    initialChoiceId ?? null,
  );
  const [confidence, setConfidence] = useState<Confidence | null>(
    initialConfidence ?? null,
  );

  const canSubmit = selectedId !== null && confidence !== null;

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!selectedId || !confidence) return;
    onSubmit(selectedId, confidence);
  }

  return (
    <section
      aria-labelledby="pre-challenge-heading"
      className="mx-auto w-full max-w-[720px] rounded-lg border p-5 sm:p-6"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-hairline)',
      }}
    >
      <p
        className="font-mono-num text-xs uppercase tracking-wider"
        style={{ color: 'var(--text-muted)' }}
      >
        Этап 1 · Прогноз до теории
      </p>

      <h2
        id="pre-challenge-heading"
        className="mt-2 text-xl font-semibold leading-snug sm:text-2xl"
        style={{ color: 'var(--text-primary)' }}
      >
        Разберите ситуацию до чтения материала
      </h2>

      <div
        className="prose-measure mt-4 rounded-md border p-4 text-sm sm:text-base"
        style={{
          backgroundColor: 'var(--bg-subtle)',
          borderColor: 'var(--border-hairline)',
          color: 'var(--text-primary)',
        }}
      >
        {preChallenge.scenario}
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-5">
        <div>
          <p
            id="pre-challenge-prompt"
            className="prose-measure text-base font-medium"
            style={{ color: 'var(--text-primary)' }}
          >
            {preChallenge.prompt}
          </p>

          <div
            role="radiogroup"
            aria-labelledby="pre-challenge-prompt"
            className="mt-3 space-y-2.5"
          >
            {preChallenge.options.map((option) => {
              const isSelected = selectedId === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => setSelectedId(option.id)}
                  className="flex min-h-[44px] w-full items-start gap-3 rounded-md border px-4 py-3 text-left text-sm transition-colors sm:text-base"
                  style={{
                    backgroundColor: isSelected
                      ? 'var(--bg-subtle)'
                      : 'var(--bg-surface)',
                    borderColor: isSelected
                      ? 'var(--accent-primary)'
                      : 'var(--border-hairline)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <span
                    aria-hidden="true"
                    className="mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border"
                    style={{
                      borderColor: isSelected
                        ? 'var(--accent-primary)'
                        : 'var(--text-muted)',
                    }}
                  >
                    {isSelected && (
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: 'var(--accent-primary)' }}
                      />
                    )}
                  </span>
                  <span className="leading-relaxed">{option.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <p
            id="pre-challenge-confidence-label"
            className="text-sm font-medium"
            style={{ color: 'var(--text-secondary)' }}
          >
            Оцените уверенность в своём выборе
          </p>
          <div
            role="radiogroup"
            aria-labelledby="pre-challenge-confidence-label"
            className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3"
          >
            {CONFIDENCE_LEVELS.map((item) => {
              const active = confidence === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setConfidence(item.value)}
                  className="font-mono-num min-h-[44px] rounded-md border px-3 py-2 text-sm font-medium transition-colors"
                  style={{
                    backgroundColor: active
                      ? 'var(--bg-subtle)'
                      : 'var(--bg-surface)',
                    borderColor: active
                      ? 'var(--accent-primary)'
                      : 'var(--border-hairline)',
                    color: active
                      ? 'var(--accent-primary)'
                      : 'var(--text-secondary)',
                  }}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-1">
          <button
            type="submit"
            disabled={!canSubmit}
            className="inline-flex min-h-[44px] w-full items-center justify-center rounded-md px-5 py-2.5 text-sm font-semibold transition-opacity disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--text-on-accent)',
            }}
          >
            Проверить и перейти к теории
          </button>
        </div>
      </form>
    </section>
  );
}
