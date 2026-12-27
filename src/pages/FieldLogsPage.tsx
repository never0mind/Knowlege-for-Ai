import { useProgress } from '@/store/progressStore';
import { FieldLogDrawer } from '@/components/FieldLogDrawer';

export function FieldLogsPage() {
  const { payload } = useProgress();

  return (
    <main className="mx-auto w-full max-w-[720px] flex-1 space-y-8 px-4 py-8">
      <div>
        <p
          className="font-mono-num text-xs uppercase tracking-wider"
          style={{ color: 'var(--text-muted)' }}
        >
          Сквозной слой · Field Logs
        </p>
        <h1 className="mt-1 text-3xl font-semibold" style={{ color: 'var(--text-primary)' }}>
          Полевые записи
        </h1>
        <p className="mt-2 text-sm" style={{ color: 'var(--text-secondary)' }}>
          Короткая фиксация реальных наблюдений на рынке, чтобы модели из курса
          привязывались к живой практике.
        </p>
      </div>

      <FieldLogDrawer />

      <section className="space-y-3">
        <h2 className="text-xl font-semibold" style={{ color: 'var(--text-primary)' }}>
          История записей ({payload.field_logs.length})
        </h2>

        {payload.field_logs.length === 0 ? (
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            Пока записей нет. Добавьте первое наблюдение в форме выше.
          </p>
        ) : (
          <div className="space-y-3">
            {payload.field_logs.map((log) => (
              <article
                key={log.id}
                className="rounded-lg border p-4"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-hairline)',
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className="rounded border px-2 py-0.5 text-xs font-medium"
                    style={{
                      borderColor: 'var(--border-hairline)',
                      backgroundColor: 'var(--bg-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    {log.context_tag}
                  </span>
                  <span className="font-mono-num text-xs" style={{ color: 'var(--text-muted)' }}>
                    {new Date(log.created_at).toLocaleDateString('ru-RU')}
                  </span>
                </div>
                <p className="mt-2 text-sm" style={{ color: 'var(--text-primary)' }}>
                  {log.action_note}
                </p>
                {log.real_outcome && (
                  <p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
                    Исход: {log.real_outcome}
                  </p>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
