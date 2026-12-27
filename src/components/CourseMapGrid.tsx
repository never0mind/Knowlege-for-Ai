import { Link } from 'react-router-dom';
import { Lock, Laptop } from 'lucide-react';
import type { ContentUnit } from '@/schemas/content';
import type { UnitProgress, UnitStatus } from '@/schemas/progress';

const STATUS_META: Record<
  UnitStatus,
  { label: string; color: string; border: string; bg: string }
> = {
  not_started: {
    label: 'Не начато',
    color: 'var(--text-muted)',
    border: 'var(--border-hairline)',
    bg: 'var(--bg-subtle)',
  },
  in_progress: {
    label: 'В процессе',
    color: 'var(--accent-primary)',
    border: 'var(--accent-primary)',
    bg: 'var(--bg-surface)',
  },
  completed: {
    label: 'Пройдено',
    color: 'var(--accent-info)',
    border: 'var(--accent-info)',
    bg: 'var(--bg-surface)',
  },
  mastered: {
    label: 'Закреплено',
    color: 'var(--accent-success)',
    border: 'var(--accent-success)',
    bg: 'var(--bg-surface)',
  },
};

const KIND_LABELS: Record<ContentUnit['kind'], string> = {
  topic: 'Тема',
  block_exam: 'Экзамен блока',
  field_mission: 'Полевая миссия',
};

interface CourseMapGridProps {
  units: ContentUnit[];
  userProgress: Record<string, UnitProgress>;
  isDependencyMet: (unit: ContentUnit) => boolean;
}

export function CourseMapGrid({
  units,
  userProgress,
  isDependencyMet,
}: CourseMapGridProps) {
  // Group by module_id -> block_id
  const modulesMap = new Map<string, Map<string, ContentUnit[]>>();
  for (const unit of units) {
    let blocksMap = modulesMap.get(unit.module_id);
    if (!blocksMap) {
      blocksMap = new Map<string, ContentUnit[]>();
      modulesMap.set(unit.module_id, blocksMap);
    }
    const list = blocksMap.get(unit.block_id) ?? [];
    list.push(unit);
    blocksMap.set(unit.block_id, list);
  }

  return (
    <div className="space-y-10">
      {Array.from(modulesMap.entries()).map(([moduleId, blocksMap]) => (
        <section key={moduleId} className="space-y-6">
          <div
            className="border-b pb-2"
            style={{ borderColor: 'var(--border-hairline)' }}
          >
            <h2
              className="text-2xl font-semibold uppercase tracking-wide"
              style={{ color: 'var(--text-primary)' }}
            >
              Модуль {moduleId.toUpperCase()}
            </h2>
          </div>

          {Array.from(blocksMap.entries()).map(([blockId, blockUnits]) => {
            const epitome = blockUnits.find((u) => u.block_epitome)?.block_epitome;

            return (
              <div key={blockId} className="space-y-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3
                    className="font-mono-num text-sm font-medium uppercase tracking-wider"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {blockId}
                  </h3>
                  <span
                    className="font-mono-num text-xs"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {blockUnits.length} юнит(ов)
                  </span>
                </div>

                {/* CR-07: block_epitome as compact list of open questions (no SVG graphs on 375px) */}
                {epitome && epitome.problem_questions.length > 0 && (
                  <div
                    className="rounded-lg border p-4"
                    style={{
                      backgroundColor: 'var(--bg-subtle)',
                      borderColor: 'var(--border-hairline)',
                    }}
                  >
                    <p
                      className="font-mono-num text-xs uppercase tracking-wider"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      Ключевые вопросы блока
                    </p>
                    <ul className="mt-2 space-y-1.5 text-sm" style={{ color: 'var(--text-secondary)' }}>
                      {epitome.problem_questions.map((q, idx) => (
                        <li key={idx} className="flex gap-2">
                          <span className="font-mono-num" style={{ color: 'var(--accent-primary)' }}>
                            {idx + 1}.
                          </span>
                          <span>{q}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="grid gap-3 sm:grid-cols-2">
                  {blockUnits.map((unit) => {
                    const prog = userProgress[unit.id];
                    const status: UnitStatus = prog?.status ?? 'not_started';
                    const meta = STATUS_META[status];
                    const unlocked = isDependencyMet(unit);

                    return (
                      <Link
                        key={unit.id}
                        to={`/unit/${unit.id}`}
                        className="flex min-h-[44px] flex-col justify-between rounded-lg border p-4 transition-colors"
                        style={{
                          backgroundColor: 'var(--bg-surface)',
                          borderColor: 'var(--border-hairline)',
                          opacity: unlocked ? 1 : 0.78,
                        }}
                      >
                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span
                              className="font-mono-num text-xs"
                              style={{ color: 'var(--text-muted)' }}
                            >
                              {KIND_LABELS[unit.kind]} · {unit.depth === 'core' ? 'Ядро' : 'Глубокий'}
                              {unit.estimated_minutes ? ` · ${unit.estimated_minutes} мин` : ''}
                            </span>

                            <span
                              className="inline-flex items-center rounded border px-2 py-0.5 text-xs font-medium"
                              style={{
                                backgroundColor: meta.bg,
                                color: meta.color,
                                borderColor: meta.border,
                              }}
                            >
                              {meta.label}
                            </span>
                          </div>

                          <h4
                            className="font-editorial mt-2 text-lg font-semibold leading-snug"
                            style={{ color: 'var(--text-primary)' }}
                          >
                            {unit.title}
                          </h4>

                          {unit.subtitle && (
                            <p
                              className="mt-1 text-sm"
                              style={{ color: 'var(--text-secondary)' }}
                            >
                              {unit.subtitle}
                            </p>
                          )}
                        </div>

                        <div className="mt-3 flex flex-wrap items-center gap-2 pt-2">
                          {prog?.needs_far_transfer_retry && (
                            <span
                              className="rounded border px-2 py-0.5 text-xs font-medium"
                              style={{
                                borderColor: 'var(--accent-warn)',
                                color: 'var(--accent-warn)',
                              }}
                            >
                              Нужен повтор переноса (+1 дн.)
                            </span>
                          )}

                          {unit.device_fit === 'desktop_deep' && (
                            <span
                              className="inline-flex items-center gap-1 text-xs md:hidden"
                              style={{ color: 'var(--accent-warn)' }}
                            >
                              <Laptop size={13} aria-hidden="true" />
                              <span>Удобнее на MacBook</span>
                            </span>
                          )}

                          {!unlocked && unit.depends_on.length > 0 && (
                            <span
                              className="inline-flex items-center gap-1 text-xs"
                              style={{ color: 'var(--text-muted)' }}
                            >
                              <Lock size={13} aria-hidden="true" />
                              <span>Сначала: {unit.depends_on.join(', ')}</span>
                            </span>
                          )}
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </section>
      ))}
    </div>
  );
}
