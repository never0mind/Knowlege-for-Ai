import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { getActiveUnits } from '@/content/loader';
import { useProgress } from '@/store/progressStore';
import { buildDailyRetrievalQueue } from '@/store/retrieval';
import type { Confidence } from '@/schemas/progress';

const CONFIDENCE_OPTIONS: Array<{ value: Confidence; label: string }> = [
  { value: 1, label: 'Угадываю' },
  { value: 2, label: 'Сомневаюсь' },
  { value: 3, label: 'Уверен' },
];

export function RetrievalPage() {
  const { units } = getActiveUnits();
  const { payload, recordRetrievalResult } = useProgress();
  const [queue] = useState(() =>
    buildDailyRetrievalQueue(units, payload.user_progress),
  );
  const [index, setIndex] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [confidence, setConfidence] = useState<Confidence | null>(null);
  const [checked, setChecked] = useState(false);

  const current = queue[index];

  if (queue.length === 0 || !current) {
    return (
      <main className="mx-auto w-full max-w-[720px] flex-1 px-4 py-10">
        <div
          className="rounded-lg border p-6"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <div className="flex items-center gap-2" style={{ color: 'var(--accent-success)' }}>
            <CheckCircle2 size={20} aria-hidden="true" />
            <h1 className="text-2xl font-semibold" style={{ color: 'var(--text-primary)' }}>
              На сегодня повторений нет
            </h1>
          </div>
          <p className="mt-3 text-sm" style={{ color: 'var(--text-secondary)' }}>
            Карточки появляются по интервальной лестнице (3, 10 и 30 дней) после
            завершения тем. Ограничение в 4-5 карточек в день защищает от
            перегрузки.
          </p>
          <Link
            to="/"
            className="mt-5 inline-flex min-h-[44px] items-center rounded-md px-4 py-2 text-sm font-semibold"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--text-on-accent)',
            }}
          >
            Вернуться к карте курса
          </Link>
        </div>
      </main>
    );
  }

  const chosenOption = current.card.options.find((o) => o.id === selectedId);

  function handleCheck() {
    if (!current || !selectedId || !confidence || !chosenOption) return;
    setChecked(true);
    recordRetrievalResult(
      current.unit.id,
      chosenOption.is_correct,
      confidence,
      { optionId: selectedId },
    );
  }

  function handleNext() {
    setIndex((i) => i + 1);
    setSelectedId(null);
    setConfidence(null);
    setChecked(false);
  }

  return (
    <main className="mx-auto w-full max-w-[720px] flex-1 px-4 py-8">
      <div className="mb-4 flex items-center justify-between gap-2">
        <span className="font-mono-num text-xs uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
          Повторение · карточка {index + 1} из {queue.length}
        </span>
        {current.isRetryDebt && (
          <span
            className="rounded border px-2 py-0.5 text-xs font-medium"
            style={{
              borderColor: 'var(--accent-warn)',
              color: 'var(--accent-warn)',
            }}
          >
            Закрытие переноса
          </span>
        )}
      </div>

      <article
        className="space-y-5 rounded-lg border p-5 sm:p-6"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        <div>
          <p className="font-mono-num text-xs" style={{ color: 'var(--accent-info)' }}>
            Отрасль: {current.card.industry} · {current.unit.title}
          </p>
          <p className="prose-measure mt-3 text-base" style={{ color: 'var(--text-primary)' }}>
            {current.card.scenario}
          </p>
        </div>

        <h2 className="text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>
          {current.card.question}
        </h2>

        <div className="space-y-2.5">
          {current.card.options.map((opt) => {
            const isSelected = selectedId === opt.id;
            let borderColor = 'var(--border-hairline)';
            if (checked && opt.is_correct) {
              borderColor = 'var(--accent-success)';
            } else if (checked && isSelected && !opt.is_correct) {
              borderColor = 'var(--accent-error)';
            } else if (isSelected) {
              borderColor = 'var(--accent-primary)';
            }

            return (
              <button
                key={opt.id}
                type="button"
                disabled={checked}
                onClick={() => setSelectedId(opt.id)}
                className="min-h-[44px] w-full rounded-md border px-4 py-3 text-left text-sm transition-colors"
                style={{
                  backgroundColor: isSelected ? 'var(--bg-subtle)' : 'var(--bg-canvas)',
                  borderColor,
                  color: 'var(--text-primary)',
                }}
              >
                <div>{opt.label}</div>
                {checked && (
                  <p
                    className="mt-2 text-xs"
                    style={{
                      color: opt.is_correct
                        ? 'var(--accent-success)'
                        : 'var(--text-secondary)',
                    }}
                  >
                    {opt.explanation}
                  </p>
                )}
              </button>
            );
          })}
        </div>

        {!checked && (
          <div>
            <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
              Насколько вы уверены в ответе?
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {CONFIDENCE_OPTIONS.map((c) => {
                const active = confidence === c.value;
                return (
                  <button
                    key={c.value}
                    type="button"
                    onClick={() => setConfidence(c.value)}
                    className="min-h-[44px] rounded-md border px-3 text-xs font-medium"
                    style={{
                      backgroundColor: active ? 'var(--accent-primary)' : 'var(--bg-subtle)',
                      color: active ? 'var(--text-on-accent)' : 'var(--text-primary)',
                      borderColor: active ? 'var(--accent-primary)' : 'var(--border-hairline)',
                    }}
                  >
                    {c.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="pt-2">
          {!checked ? (
            <button
              type="button"
              disabled={!selectedId || !confidence}
              onClick={handleCheck}
              className="min-h-[44px] rounded-md px-5 py-2 text-sm font-semibold disabled:opacity-50"
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--text-on-accent)',
              }}
            >
              Проверить ответ
            </button>
          ) : (
            <button
              type="button"
              onClick={handleNext}
              className="min-h-[44px] rounded-md px-5 py-2 text-sm font-semibold"
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--text-on-accent)',
              }}
            >
              {index + 1 < queue.length ? 'Следующая карточка' : 'Завершить серию'}
            </button>
          )}
        </div>
      </article>
    </main>
  );
}
