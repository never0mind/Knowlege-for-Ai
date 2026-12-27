import { useState } from 'react';
import type { TopicUnit } from '@/schemas/content';
import type { Confidence } from '@/schemas/progress';

const CONFIDENCE_LEVELS: Array<{ value: Confidence; label: string }> = [
  { value: 1, label: '1: Угадываю' },
  { value: 2, label: '2: Сомневаюсь' },
  { value: 3, label: '3: Уверен' },
];

export function FarTransferShell({
  farTransfer,
  zoomOutSynthesis,
  onAttempt,
  onComplete,
}: {
  farTransfer: TopicUnit['steps']['far_transfer_case'];
  zoomOutSynthesis?: string;
  onAttempt: (outcome: {
    isCorrect: boolean;
    usedBackup: boolean;
    confidence: Confidence;
    payload: unknown;
  }) => void;
  onComplete: () => void;
}) {
  const [phase, setPhase] = useState<'primary' | 'backup'>('primary');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [confidence, setConfidence] = useState<Confidence | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const usedBackup = phase === 'backup';
  const task = usedBackup ? farTransfer.isomorphic_backup : farTransfer.primary;
  const selectedOption = task.options.find((o) => o.id === selectedId);
  const isCorrect = Boolean(selectedOption?.is_correct);

  const isSolved = submitted && isCorrect;
  const isPrimaryFailed = submitted && !usedBackup && !isCorrect;
  const isDoubleFailed = submitted && usedBackup && !isCorrect;
  const canCheck = !submitted && selectedId !== null && confidence !== null;

  function handleCheck(event: React.FormEvent) {
    event.preventDefault();
    if (!selectedOption || !confidence || submitted) return;
    setSubmitted(true);
    onAttempt({
      isCorrect: selectedOption.is_correct,
      usedBackup,
      confidence,
      payload: {
        selectedOptionId: selectedOption.id,
        industry: task.industry,
      },
    });
  }

  function handleSwitchToBackup() {
    setPhase('backup');
    setSelectedId(null);
    setConfidence(null);
    setSubmitted(false);
  }

  return (
    <section
      aria-labelledby="far-transfer-heading"
      className="mx-auto w-full max-w-[720px] rounded-lg border p-5 sm:p-6"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-hairline)',
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p
          className="font-mono-num text-xs uppercase tracking-wider"
          style={{ color: 'var(--text-muted)' }}
        >
          Этап 4 · {usedBackup ? 'Изоморфный кейс B' : 'Дальний перенос · Кейс A'}
        </p>

        <span
          className="rounded border px-2.5 py-0.5 text-xs font-medium"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            borderColor: 'var(--border-hairline)',
            color: 'var(--text-secondary)',
          }}
        >
          {task.industry}
        </span>
      </div>

      <h2
        id="far-transfer-heading"
        className="mt-2 text-xl font-semibold leading-snug sm:text-2xl"
        style={{ color: 'var(--text-primary)' }}
      >
        {usedBackup
          ? 'Перенос принципа на новую отрасль: вторая попытка'
          : 'Примените принцип в новой отрасли без подсказок'}
      </h2>

      <div
        className="prose-measure mt-4 rounded-md border p-4 text-sm leading-relaxed sm:text-base"
        style={{
          backgroundColor: 'var(--bg-subtle)',
          borderColor: 'var(--border-hairline)',
          color: 'var(--text-primary)',
        }}
      >
        {task.scenario}
      </div>

      {task.noise_data && task.noise_data.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {task.noise_data.map((chip, idx) => (
            <span
              key={idx}
              className="font-mono-num inline-flex items-center gap-1.5 rounded border px-2.5 py-1 text-xs"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-secondary)',
              }}
            >
              <span style={{ color: 'var(--text-muted)' }}>{chip.label}:</span>
              <span className="font-medium" style={{ color: 'var(--text-primary)' }}>
                {chip.value}
              </span>
            </span>
          ))}
        </div>
      )}

      <form onSubmit={handleCheck} className="mt-5 space-y-5">
        <div>
          <p
            id="far-transfer-question"
            className="prose-measure text-base font-medium"
            style={{ color: 'var(--text-primary)' }}
          >
            {task.question}
          </p>

          <div
            role="radiogroup"
            aria-labelledby="far-transfer-question"
            className="mt-3 space-y-2.5"
          >
            {task.options.map((option) => {
              const isSelected = selectedId === option.id;
              let borderColor = isSelected
                ? 'var(--accent-primary)'
                : 'var(--border-hairline)';

              if (submitted) {
                if (option.is_correct) {
                  borderColor = 'var(--accent-success)';
                } else if (isSelected) {
                  borderColor = 'var(--accent-error)';
                } else {
                  borderColor = 'var(--border-hairline)';
                }
              }

              return (
                <div
                  key={option.id}
                  className="rounded-md border transition-colors"
                  style={{
                    backgroundColor: isSelected
                      ? 'var(--bg-subtle)'
                      : 'var(--bg-surface)',
                    borderColor,
                  }}
                >
                  <button
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    disabled={submitted}
                    onClick={() => setSelectedId(option.id)}
                    className="flex min-h-[44px] w-full items-start gap-3 px-4 py-3 text-left text-sm disabled:cursor-default sm:text-base"
                    style={{ color: 'var(--text-primary)' }}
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

                  {submitted && (
                    <div
                      className="border-t px-4 py-2.5 text-sm leading-relaxed"
                      style={{
                        borderColor: 'var(--border-hairline)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      <span
                        className="font-semibold"
                        style={{
                          color: option.is_correct
                            ? 'var(--accent-success)'
                            : isSelected
                              ? 'var(--accent-error)'
                              : 'var(--text-muted)',
                        }}
                      >
                        {option.is_correct
                          ? 'Верно: '
                          : isSelected
                            ? 'Ваш выбор (неверно): '
                            : 'Разбор: '}
                      </span>
                      {option.explanation}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div>
          <p
            id="far-transfer-confidence-label"
            className="text-sm font-medium"
            style={{ color: 'var(--text-secondary)' }}
          >
            Уверенность в решении
          </p>
          <div
            role="radiogroup"
            aria-labelledby="far-transfer-confidence-label"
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
                  disabled={submitted}
                  onClick={() => setConfidence(item.value)}
                  className="font-mono-num min-h-[44px] rounded-md border px-3 py-2 text-sm font-medium transition-colors disabled:cursor-default"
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

        {!submitted && (
          <button
            type="submit"
            disabled={!canCheck}
            className="inline-flex min-h-[44px] w-full items-center justify-center rounded-md px-5 py-2.5 text-sm font-semibold transition-opacity disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--text-on-accent)',
            }}
          >
            Проверить ответ
          </button>
        )}
      </form>

      {isPrimaryFailed && (
        <div
          className="mt-5 rounded-md border p-4"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            borderColor: 'var(--accent-warn)',
          }}
        >
          <p
            className="text-sm font-semibold"
            style={{ color: 'var(--accent-warn)' }}
          >
            Кейс A решён с ошибкой и зафиксирован
          </p>
          <p
            className="prose-measure mt-1.5 text-sm leading-relaxed"
            style={{ color: 'var(--text-secondary)' }}
          >
            Чтобы проверить понимание механизма, решите изоморфный кейс B из
            другой отрасли без повторного возврата к кейсу A.
          </p>
          <button
            type="button"
            onClick={handleSwitchToBackup}
            className="mt-3 inline-flex min-h-[44px] items-center justify-center rounded-md px-5 py-2 text-sm font-semibold"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--text-on-accent)',
            }}
          >
            Решить изоморфный кейс B
          </button>
        </div>
      )}

      {isDoubleFailed && (
        <div
          className="mt-5 rounded-md border p-4"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            borderColor: 'var(--accent-info)',
          }}
        >
          <p
            className="text-sm font-semibold"
            style={{ color: 'var(--text-primary)' }}
          >
            Тема отмечена как пройденная, но требует закрепления
          </p>
          <p
            className="prose-measure mt-1.5 text-sm leading-relaxed"
            style={{ color: 'var(--text-secondary)' }}
          >
            Оба кейса решены с ошибкой. Тема получила статус пройдена и
            поставлена в план повторения через +1 день, чтобы закрыть пробел
            при следующем коротком разборе.
          </p>
          <button
            type="button"
            onClick={onComplete}
            className="mt-3 inline-flex min-h-[44px] items-center justify-center rounded-md px-5 py-2 text-sm font-semibold"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--text-on-accent)',
            }}
          >
            Завершить тему
          </button>
        </div>
      )}

      {isSolved && (
        <div className="mt-5 space-y-4">
          {zoomOutSynthesis && (
            <div
              className="rounded-md border p-4"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--accent-success)',
                borderLeftWidth: '3px',
              }}
            >
              <p
                className="font-mono-num text-xs uppercase tracking-wider"
                style={{ color: 'var(--accent-success)' }}
              >
                Синтез темы
              </p>
              <p
                className="prose-measure mt-1.5 text-sm leading-relaxed sm:text-base"
                style={{ color: 'var(--text-primary)' }}
              >
                {zoomOutSynthesis}
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={onComplete}
            className="inline-flex min-h-[44px] items-center justify-center rounded-md px-5 py-2.5 text-sm font-semibold"
            style={{
              backgroundColor: 'var(--accent-success)',
              color: 'var(--text-on-accent)',
            }}
          >
            Завершить тему
          </button>
        </div>
      )}
    </section>
  );
}
