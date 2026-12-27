import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { getActiveUnits } from '@/content/loader';
import { useProgress } from '@/store/progressStore';
import { buildDailyRetrievalQueue } from '@/store/retrieval';
import { CourseMapGrid } from '@/components/CourseMapGrid';

export function CourseMapPage() {
  const { units, source } = getActiveUnits();
  const { payload, isDependencyMet } = useProgress();
  const retrievalQueue = buildDailyRetrievalQueue(units, payload.user_progress);

  const completedCount = units.filter((u) => {
    const st = payload.user_progress[u.id]?.status;
    return st === 'completed' || st === 'mastered';
  }).length;

  return (
    <main className="mx-auto w-full max-w-[960px] flex-1 px-4 py-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p
            className="font-mono-num text-xs uppercase tracking-wider"
            style={{ color: 'var(--text-muted)' }}
          >
            {source === 'demo'
              ? 'Демо-режим (content/demo) · ждёт боевых модулей'
              : 'Боевой курс (content/modules)'}
          </p>
          <h1
            className="mt-1 text-3xl font-semibold sm:text-4xl"
            style={{ color: 'var(--text-primary)' }}
          >
            Карта курса
          </h1>
        </div>

        <div
          className="rounded-md border px-3 py-2 text-sm"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <span style={{ color: 'var(--text-secondary)' }}>Пройдено: </span>
          <span
            className="font-mono-num font-semibold"
            style={{ color: 'var(--text-primary)' }}
          >
            {completedCount} / {units.length}
          </span>
        </div>
      </div>

      {/* Calm Daily Retrieval Banner (no red debt counters) */}
      {retrievalQueue.length > 0 && (
        <div
          className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-lg border p-4"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--accent-info)',
          }}
        >
          <div>
            <p
              className="font-mono-num text-xs uppercase tracking-wider"
              style={{ color: 'var(--accent-info)' }}
            >
              Дневное повторение
            </p>
            <p
              className="mt-1 text-sm"
              style={{ color: 'var(--text-primary)' }}
            >
              Готово карточек на 1 минуту в дороге: {retrievalQueue.length}
            </p>
          </div>

          <Link
            to="/review"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-md px-4 py-2 text-sm font-semibold"
            style={{
              backgroundColor: 'var(--accent-info)',
              color: 'var(--text-on-accent)',
            }}
          >
            <span>Открыть повторение</span>
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      )}

      <CourseMapGrid
        units={units}
        userProgress={payload.user_progress}
        isDependencyMet={isDependencyMet}
      />
    </main>
  );
}
