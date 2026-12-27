import { useId } from 'react';
import type { TopicUnit } from '@/schemas/content';

type GoldExample = TopicUnit['steps']['active_practice']['gold_example'];

interface GoldExampleCardProps {
  example: GoldExample;
}

export function GoldExampleCard({ example }: GoldExampleCardProps) {
  const headingId = useId();

  return (
    <article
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
        Эталонный разбор
      </div>
      <h3
        id={headingId}
        className="font-editorial text-lg font-semibold leading-snug"
        style={{ color: 'var(--text-primary)' }}
      >
        {example.title}
      </h3>

      <dl className="mt-4 space-y-3 text-sm leading-relaxed">
        <div
          className="rounded-md border px-3.5 py-2.5"
          style={{
            borderColor: 'var(--border-hairline)',
            backgroundColor: 'var(--bg-canvas)',
          }}
        >
          <dt
            className="text-xs font-semibold uppercase tracking-wide"
            style={{ color: 'var(--text-muted)' }}
          >
            Контекст и условия
          </dt>
          <dd className="mt-1" style={{ color: 'var(--text-primary)' }}>
            {example.context_isolation}
          </dd>
        </div>

        <div
          className="rounded-md border px-3.5 py-2.5"
          style={{
            borderColor: 'var(--border-hairline)',
            backgroundColor: 'var(--bg-subtle)',
          }}
        >
          <dt
            className="text-xs font-semibold uppercase tracking-wide"
            style={{ color: 'var(--accent-success)' }}
          >
            Механика решения
          </dt>
          <dd className="mt-1" style={{ color: 'var(--text-primary)' }}>
            {example.mechanics}
          </dd>
        </div>

        <div
          className="rounded-md border px-3.5 py-2.5"
          style={{
            borderColor: 'var(--border-hairline)',
            backgroundColor: 'var(--bg-canvas)',
          }}
        >
          <dt
            className="text-xs font-semibold uppercase tracking-wide"
            style={{ color: 'var(--accent-warn)' }}
          >
            Граница применимости
          </dt>
          <dd className="mt-1" style={{ color: 'var(--text-secondary)' }}>
            {example.falsifiability}
          </dd>
        </div>
      </dl>

      {example.source_ref ? (
        <p
          className="font-editorial-italic mt-3 text-xs leading-relaxed"
          style={{ color: 'var(--text-muted)' }}
        >
          Источник: {example.source_ref}
        </p>
      ) : null}
    </article>
  );
}
