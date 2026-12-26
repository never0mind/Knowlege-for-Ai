import { useState } from 'react';
import { CheckCircle2, RefreshCw, WifiOff } from 'lucide-react';

interface ApiCheckState {
  status: 'idle' | 'loading' | 'ok' | 'error';
  httpStatus?: number;
  latencyMs?: number;
  remaining?: number;
  message?: string;
}

const SAMPLE_METRICS = [
  { metric: 'Валовая маржа', before: '42.0%', after: '48.5%', delta: '+6.5 п.п.' },
  { metric: 'CAC Payback', before: '9.4 мес.', after: '5.2 мес.', delta: '-4.2 мес.' },
  { metric: 'LTV / CAC', before: '2.1x', after: '3.8x', delta: '+1.7x' },
  { metric: 'Доля органики', before: '18%', after: '29%', delta: '+11 п.п.' },
];

const STATUS_BADGES = [
  { label: 'Не начато', bg: 'var(--bg-subtle)', fg: 'var(--text-muted)', border: 'var(--border-hairline)' },
  { label: 'В процессе', bg: 'var(--bg-surface)', fg: 'var(--accent-primary)', border: 'var(--accent-primary)' },
  { label: 'Пройдено', bg: 'var(--bg-surface)', fg: 'var(--accent-info)', border: 'var(--accent-info)' },
  { label: 'Закреплено', bg: 'var(--bg-surface)', fg: 'var(--accent-success)', border: 'var(--accent-success)' },
];

export function DesignProofPage() {
  const [apiCheck, setApiCheck] = useState<ApiCheckState>({ status: 'idle' });
  const [noteInput, setNoteInput] = useState('');

  async function runGithubApiCheck() {
    setApiCheck({ status: 'loading' });
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 8000);
    const startedAt = performance.now();

    try {
      const response = await fetch('https://api.github.com/rate_limit', {
        method: 'GET',
        signal: controller.signal,
        headers: {
          Accept: 'application/vnd.github+json',
        },
      });
      const latencyMs = Math.round(performance.now() - startedAt);
      const remainingHeader = response.headers.get('x-ratelimit-remaining');
      const remaining = remainingHeader !== null ? Number(remainingHeader) : undefined;

      if (!response.ok) {
        setApiCheck({
          status: 'error',
          httpStatus: response.status,
          latencyMs,
          message: `Сервер вернул HTTP ${response.status}`,
        });
        return;
      }

      setApiCheck({
        status: 'ok',
        httpStatus: response.status,
        latencyMs,
        remaining,
        message: 'Соединение с api.github.com установлено',
      });
    } catch (err) {
      const latencyMs = Math.round(performance.now() - startedAt);
      const isTimeout = err instanceof DOMException && err.name === 'AbortError';
      setApiCheck({
        status: 'error',
        latencyMs,
        message: isTimeout
          ? 'Таймаут 8 с: api.github.com не ответил вовремя'
          : 'Сетевая ошибка при обращении к api.github.com',
      });
    } finally {
      window.clearTimeout(timeoutId);
    }
  }

  return (
    <main className="mx-auto w-full max-w-[960px] flex-1 px-4 py-8 sm:py-12">
      {/* Main editorial column: max 720px */}
      <article className="mx-auto max-w-[720px]">
        <p
          className="font-mono-num text-xs uppercase tracking-wider"
          style={{ color: 'var(--text-muted)' }}
        >
          Этап 1 · Проверка типографики, палитры и сети (D1, D2, D3)
        </p>

        <h1
          className="mt-2 text-3xl font-bold leading-tight sm:text-4xl"
          style={{ color: 'var(--text-primary)' }}
        >
          Почему выручка растёт, а компания теряет деньги на каждом заказе
        </h1>

        <p
          className="prose-measure mt-4 text-base sm:text-lg"
          style={{ color: 'var(--text-secondary)' }}
        >
          Образец редакционной вёрстки в палитрах Warm Paper и Warm Ink. Шрифты
          Literata, Golos Text и IBM Plex Mono подключены локально без внешних CDN
          и работают в метро без сети.
        </p>

        <div
          className="mt-6 rounded-lg border p-5"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <h2
            className="text-xl font-semibold"
            style={{ color: 'var(--text-primary)' }}
          >
            Проверка связи с GitHub API (риск D1)
          </h2>
          <p className="mt-2 text-sm" style={{ color: 'var(--text-secondary)' }}>
            Откройте эту страницу с iPhone через мобильную сеть без VPN и
            нажмите кнопку ниже. Запрос идёт с таймаутом 8 с на{' '}
            <code className="font-mono-num">api.github.com/rate_limit</code>.
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={runGithubApiCheck}
              disabled={apiCheck.status === 'loading'}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-md px-4 py-2 text-sm font-semibold transition-opacity disabled:opacity-60"
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--text-on-accent)',
              }}
            >
              <RefreshCw
                size={16}
                className={apiCheck.status === 'loading' ? 'animate-spin' : ''}
                aria-hidden="true"
              />
              <span>
                {apiCheck.status === 'loading'
                  ? 'Проверяю соединение...'
                  : 'Проверить api.github.com'}
              </span>
            </button>

            {apiCheck.status === 'ok' && (
              <span
                className="inline-flex items-center gap-1.5 text-sm font-medium"
                style={{ color: 'var(--accent-success)' }}
              >
                <CheckCircle2 size={16} aria-hidden="true" />
                <span className="font-mono-num">
                  HTTP {apiCheck.httpStatus} · {apiCheck.latencyMs} мс
                  {apiCheck.remaining !== undefined
                    ? ` · лимит ${apiCheck.remaining}`
                    : ''}
                </span>
              </span>
            )}

            {apiCheck.status === 'error' && (
              <span
                className="inline-flex items-center gap-1.5 text-sm font-medium"
                style={{ color: 'var(--accent-error)' }}
              >
                <WifiOff size={16} aria-hidden="true" />
                <span>
                  {apiCheck.message}
                  {apiCheck.latencyMs !== undefined
                    ? ` (${apiCheck.latencyMs} мс)`
                    : ''}
                </span>
              </span>
            )}
          </div>
        </div>

        <section className="mt-8 space-y-4">
          <h2
            className="text-2xl font-semibold"
            style={{ color: 'var(--text-primary)' }}
          >
            Проверка ритма чтения и контраста (D2)
          </h2>
          <p className="prose-measure" style={{ color: 'var(--text-primary)' }}>
            Когда маркетплейс снижает процент выкупа с 75% до 38%, прямая
            доставка в обе стороны съедает маржу даже при высокой наценке.
            Проблема кроется не в объёме продаж, а в экономике возвратной
            логистики на каждую отгруженную единицу.
          </p>
          <blockquote
            className="rounded-r-md border-l-2 px-4 py-3 text-sm"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--accent-primary)',
              color: 'var(--text-secondary)',
            }}
          >
            <p className="font-editorial-italic text-base" style={{ color: 'var(--text-primary)' }}>
              «Хорошая стратегия начинается с диагностики главного ограничения, а не
              со списка желаемых показателей роста».
            </p>
            <footer className="font-editorial-italic mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
              Richard Rumelt, Good Strategy Bad Strategy
            </footer>
          </blockquote>
        </section>

        <section className="mt-8">
          <h3
            className="text-lg font-semibold"
            style={{ color: 'var(--text-primary)' }}
          >
            Статусы тем и семантические акценты
          </h3>
          <div className="mt-3 flex flex-wrap gap-2">
            {STATUS_BADGES.map((badge) => (
              <span
                key={badge.label}
                className="inline-flex min-h-[36px] items-center rounded-md border px-3 text-xs font-medium"
                style={{
                  backgroundColor: badge.bg,
                  color: badge.fg,
                  borderColor: badge.border,
                }}
              >
                {badge.label}
              </span>
            ))}
            <span
              className="inline-flex min-h-[36px] items-center rounded-md border px-3 text-xs font-medium"
              style={{
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--accent-warn)',
                borderColor: 'var(--accent-warn)',
              }}
            >
              Граница применимости
            </span>
          </div>
        </section>
      </article>

      {/* Breakout table container: max 960px */}
      <section className="mt-10">
        <div
          className="overflow-x-auto rounded-lg border"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <table className="w-full min-w-[520px] border-collapse text-left text-sm">
            <thead>
              <tr
                className="border-b"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-muted)',
                }}
              >
                <th className="px-4 py-3 font-medium">Показатель</th>
                <th className="px-4 py-3 font-medium">До разбора</th>
                <th className="px-4 py-3 font-medium">После пересчёта</th>
                <th className="px-4 py-3 font-medium">Сдвиг</th>
              </tr>
            </thead>
            <tbody>
              {SAMPLE_METRICS.map((row) => (
                <tr
                  key={row.metric}
                  className="border-b last:border-b-0"
                  style={{ borderColor: 'var(--border-hairline)' }}
                >
                  <td className="px-4 py-3 font-medium" style={{ color: 'var(--text-primary)' }}>
                    {row.metric}
                  </td>
                  <td className="font-mono-num px-4 py-3" style={{ color: 'var(--text-muted)' }}>
                    {row.before}
                  </td>
                  <td className="font-mono-num px-4 py-3" style={{ color: 'var(--text-primary)' }}>
                    {row.after}
                  </td>
                  <td
                    className="font-mono-num px-4 py-3 font-medium"
                    style={{ color: 'var(--accent-success)' }}
                  >
                    {row.delta}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Mobile input ergonomics check */}
      <section className="mx-auto mt-8 max-w-[720px]">
        <label
          htmlFor="ios-zoom-check"
          className="block text-sm font-medium"
          style={{ color: 'var(--text-secondary)' }}
        >
          Проверка поля ввода на iPhone (16px против авто-зума Safari)
        </label>
        <input
          id="ios-zoom-check"
          type="text"
          value={noteInput}
          onChange={(e) => setNoteInput(e.target.value)}
          placeholder="Короткий инсайт по теме..."
          className="mt-2 min-h-[44px] w-full rounded-md border px-3 py-2 outline-none"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-hairline)',
            color: 'var(--text-primary)',
          }}
        />
      </section>
    </main>
  );
}
