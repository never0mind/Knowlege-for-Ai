import { useState } from 'react';
import { CheckCircle2, RefreshCw, WifiOff } from 'lucide-react';
import { type PaletteChoice, useAppearance } from '@/hooks/useAppearance';
import { MathFormula } from '@/components/MathFormula';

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
  { metric: 'Оборот (выручка)', before: '1 087 400 ₽', after: '1 640 200 ₽', delta: '+552 800 ₽' },
];

const STATUS_BADGES = [
  { label: 'Не начато', bg: 'var(--bg-subtle)', fg: 'var(--text-muted)', border: 'var(--border-hairline)' },
  { label: 'В процессе', bg: 'var(--bg-surface)', fg: 'var(--accent-primary)', border: 'var(--accent-primary)' },
  { label: 'Пройдено', bg: 'var(--bg-surface)', fg: 'var(--accent-info)', border: 'var(--accent-info)' },
  { label: 'Закреплено', bg: 'var(--bg-surface)', fg: 'var(--accent-success)', border: 'var(--accent-success)' },
];

const PALETTES: Array<{ value: PaletteChoice; label: string }> = [
  { value: 'navy', label: 'Синий (#0F172A)' },
  { value: 'slate', label: 'Сланец (#161D29)' },
  { value: 'graphite', label: 'Графит (#1C1E22)' },
  { value: 'paper', label: 'Бумага (#FAF8F4)' },
];

export function DesignProofPage() {
  const [apiCheck, setApiCheck] = useState<ApiCheckState>({ status: 'idle' });
  const [noteInput, setNoteInput] = useState('');
  const { palette, setPalette } = useAppearance();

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
    <main className="mx-auto w-full max-w-[960px] flex-1 px-4 py-8 sm:py-10">
      <article className="mx-auto max-w-[720px]">
        <p
          className="font-mono-num text-xs uppercase tracking-wider"
          style={{ color: 'var(--text-muted)' }}
        >
          Витрина · Deep Navy + Terracotta · Source Serif 4 (460 / 18px) + KaTeX
        </p>

        <h1
          className="mt-2 text-3xl font-semibold leading-tight sm:text-4xl"
          style={{ color: 'var(--text-primary)' }}
        >
          Почему выручка растёт, а компания теряет деньги на каждом заказе
        </h1>

        <section
          className="mt-6 rounded-lg border p-5"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <p className="font-ui text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
            Переключение заднего фона (доступно также в шапке через «Фон»)
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {PALETTES.map((p) => {
              const active = palette === p.value;
              return (
                <button
                  key={p.value}
                  type="button"
                  onClick={() => setPalette(p.value)}
                  className="min-h-[44px] rounded-md border px-3 text-xs font-medium"
                  style={{
                    backgroundColor: active ? 'var(--accent-primary)' : 'var(--bg-subtle)',
                    color: active ? 'var(--text-on-accent)' : 'var(--text-primary)',
                    borderColor: active ? 'var(--accent-primary)' : 'var(--border-hairline)',
                  }}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
        </section>

        <section className="mt-8 space-y-4">
          <h2 className="text-2xl font-semibold" style={{ color: 'var(--text-primary)' }}>
            Книжный ритм чтения и цитаты
          </h2>
          <p className="prose-measure" style={{ color: 'var(--text-primary)' }}>
            Когда маркетплейс снижает процент выкупа с 75% до 38%, обратная
            логистика съедает маржу даже при высокой наценке.{' '}
            <strong className="font-semibold">
              Проблема кроется не в объёме продаж, а в экономике возвратов на
              каждую оплаченную единицу:
            </strong>{' '}
            бизнес масштабирует убыток, глядя только на растущую выручку в
            кабинете.
          </p>

          <blockquote
            className="rounded-r-md border-l-2 px-4 py-3 text-sm"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--accent-primary)',
              color: 'var(--text-secondary)',
            }}
          >
            <p className="font-editorial-italic text-lg" style={{ color: 'var(--text-primary)' }}>
              «Хорошая стратегия начинается с диагностики главного ограничения, а не
              со списка желаемых показателей роста».
            </p>
            <footer className="font-editorial-italic mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
              Richard Rumelt, Good Strategy Bad Strategy
            </footer>
          </blockquote>
        </section>

        {/* LaTeX KaTeX Showcase */}
        <section className="mt-8 space-y-4">
          <h2 className="text-2xl font-semibold" style={{ color: 'var(--text-primary)' }}>
            Математические формулы (KaTeX LaTeX, оффлайн)
          </h2>

          <div
            className="space-y-4 rounded-lg border p-5"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            <div>
              <p className="font-ui text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                1. Вклад на покрытие и логистика невыкупа (m0-01)
              </p>
              <MathFormula expression="Вклад = Цена - (Закупка + Комиссия + Логистика_на_выкуп); Логистика_на_выкуп = Прямая / p + Обратная * (1 - p) / p" />
            </div>

            <div className="border-t pt-4" style={{ borderColor: 'var(--border-hairline)' }}>
              <p className="font-ui text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                2. Когортный денежный поток с оттоком (m0-02)
              </p>
              <MathFormula expression="LTV_подписки = (Чек * Маржа) / Отток; Поток(t) = -CAC + Сумма_{k=0..t-1} Вклад * (1 - Отток)^k" />
            </div>

            <div className="border-t pt-4" style={{ borderColor: 'var(--border-hairline)' }}>
              <p className="font-ui text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                3. Модель Value Stick (m1-a-04)
              </p>
              <MathFormula expression="Общая ценность = (WTP - Price) [клиент] + (Price - Cost) [бизнес] + (Cost - WTS) [поставщик]" />
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-2">
            {STATUS_BADGES.map((badge) => (
              <span
                key={badge.label}
                className="font-ui inline-flex min-h-[36px] items-center rounded-md border px-3 text-xs font-medium"
                style={{
                  backgroundColor: badge.bg,
                  color: badge.fg,
                  borderColor: badge.border,
                }}
              >
                {badge.label}
              </span>
            ))}
          </div>
        </section>
      </article>

      {/* Breakout table container: max 960px */}
      <section className="mt-8">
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

      {/* D1 Connectivity Check + Mobile input ergonomics */}
      <section className="mx-auto mt-8 max-w-[720px] space-y-6">
        <div
          className="rounded-lg border p-5"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <h2
            className="text-lg font-semibold"
            style={{ color: 'var(--text-primary)' }}
          >
            Проверка связи с GitHub API (риск D1)
          </h2>
          <p className="font-ui mt-2 text-sm" style={{ color: 'var(--text-secondary)' }}>
            Откройте эту страницу с iPhone через мобильную сеть без VPN и
            нажмите кнопку ниже.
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

        <div>
          <label
            htmlFor="ios-zoom-check"
            className="font-ui block text-sm font-medium"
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
        </div>
      </section>
    </main>
  );
}
