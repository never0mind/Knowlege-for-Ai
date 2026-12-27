import { useState } from 'react';
import { Check, CheckCircle2, Copy, RefreshCw, WifiOff } from 'lucide-react';
import {
  type AccentChoice,
  type BodyLineHeight,
  type BodySize,
  type BodyWeight,
  type FontPreset,
  type FontSmoothing,
  type PaletteChoice,
  useAppearance,
} from '@/hooks/useAppearance';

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
  { value: 'slate', label: 'Сланец (#161D29)' },
  { value: 'navy', label: 'Синий (#0F172A)' },
  { value: 'graphite', label: 'Графит (#1C1E22)' },
  { value: 'paper', label: 'Бумага (#FAF8F4)' },
];

const ACCENTS: Array<{ value: AccentChoice; label: string }> = [
  { value: 'cobalt', label: 'Спокойный синий' },
  { value: 'terracotta', label: 'Тёплая терракота' },
];

const FONTS: Array<{ value: FontPreset; label: string; note: string }> = [
  { value: 'source-sans-3', label: 'Source Sans 3', note: 'родная пара Adobe к Source Serif 4' },
  { value: 'ibm-plex-sans', label: 'IBM Plex Sans', note: 'чёткий аналитический характер' },
  { value: 'manrope', label: 'Manrope', note: 'плотная современная кириллица' },
  { value: 'pt-sans', label: 'PT Sans', note: 'русская классика ПараТайп' },
  { value: 'source-serif-text', label: 'Source Serif 4 (книга)', note: 'как на stripe.press' },
];

const WEIGHTS: BodyWeight[] = [400, 430, 460, 500];
const SIZES: BodySize[] = [16, 17, 18];
const LINE_HEIGHTS: BodyLineHeight[] = [1.55, 1.65, 1.75];
const SMOOTHING_OPTIONS: Array<{ value: FontSmoothing; label: string }> = [
  { value: 'auto', label: 'Плотнее (auto)' },
  { value: 'antialiased', label: 'Тоньше (antialiased)' },
];

export function DesignProofPage() {
  const [apiCheck, setApiCheck] = useState<ApiCheckState>({ status: 'idle' });
  const [noteInput, setNoteInput] = useState('');
  const [copiedConfig, setCopiedConfig] = useState(false);

  const {
    palette,
    accent,
    fontPreset,
    bodyWeight,
    bodySize,
    bodyLineHeight,
    smoothing,
    setPalette,
    setAccent,
    setFontPreset,
    setBodyWeight,
    setBodySize,
    setBodyLineHeight,
    setSmoothing,
  } = useAppearance();

  async function handleCopyChoice() {
    const summary = `Фон: ${palette} | Акцент: ${accent} | Шрифт: ${fontPreset} | Вес: ${bodyWeight} | Кегль: ${bodySize}px | Интервал: ${bodyLineHeight} | Рендер: ${smoothing}`;
    try {
      await navigator.clipboard.writeText(summary);
      setCopiedConfig(true);
      window.setTimeout(() => setCopiedConfig(false), 2500);
    } catch {
      // Ignore clipboard failure
    }
  }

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
          Лаборатория типографики и палитр · настройки применяются ко всему сайту
        </p>

        <h1
          className="mt-2 text-3xl font-semibold leading-tight sm:text-4xl"
          style={{ color: 'var(--text-primary)' }}
        >
          Почему выручка растёт, а компания теряет деньги на каждом заказе
        </h1>

        {/* Live Appearance & Typography Studio */}
        <section
          className="mt-6 space-y-5 rounded-lg border p-5"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              className="text-lg font-semibold"
              style={{ color: 'var(--text-primary)' }}
            >
              Кастомизация в реальном времени
            </h2>
            <button
              type="button"
              onClick={handleCopyChoice}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border px-3 text-xs font-medium"
              style={{
                borderColor: copiedConfig ? 'var(--accent-success)' : 'var(--border-hairline)',
                backgroundColor: 'var(--bg-subtle)',
                color: copiedConfig ? 'var(--accent-success)' : 'var(--text-primary)',
              }}
            >
              {copiedConfig ? <Check size={14} /> : <Copy size={14} />}
              <span>{copiedConfig ? 'Конфиг скопирован' : 'Скопировать мой выбор'}</span>
            </button>
          </div>

          {/* Background & Accent */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                Задний фон
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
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
            </div>

            <div>
              <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                Акцент
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {ACCENTS.map((a) => {
                  const active = accent === a.value;
                  return (
                    <button
                      key={a.value}
                      type="button"
                      onClick={() => setAccent(a.value)}
                      className="min-h-[44px] rounded-md border px-3 text-xs font-medium"
                      style={{
                        backgroundColor: active ? 'var(--accent-primary)' : 'var(--bg-subtle)',
                        color: active ? 'var(--text-on-accent)' : 'var(--text-primary)',
                        borderColor: active ? 'var(--accent-primary)' : 'var(--border-hairline)',
                      }}
                    >
                      {a.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 5 Paragraph Font Presets */}
          <div>
            <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
              Шрифт абзацев (к заголовкам Source Serif 4)
            </p>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {FONTS.map((f) => {
                const active = fontPreset === f.value;
                return (
                  <button
                    key={f.value}
                    type="button"
                    onClick={() => setFontPreset(f.value)}
                    className="flex min-h-[44px] flex-col items-start justify-center rounded-md border px-3 py-2 text-left"
                    style={{
                      backgroundColor: active ? 'var(--bg-subtle)' : 'var(--bg-canvas)',
                      borderColor: active ? 'var(--accent-primary)' : 'var(--border-hairline)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <span className="text-sm font-semibold">{f.label}</span>
                    <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      {f.note}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Weight, Size, Line Height, Mac Smoothing */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                Жирность текста
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {WEIGHTS.map((w) => {
                  const active = bodyWeight === w;
                  return (
                    <button
                      key={w}
                      type="button"
                      onClick={() => setBodyWeight(w)}
                      className="font-mono-num min-h-[44px] rounded-md border px-2.5 text-xs font-medium"
                      style={{
                        backgroundColor: active ? 'var(--accent-primary)' : 'var(--bg-subtle)',
                        color: active ? 'var(--text-on-accent)' : 'var(--text-primary)',
                        borderColor: active ? 'var(--accent-primary)' : 'var(--border-hairline)',
                      }}
                    >
                      {w}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                Кегль (размер)
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {SIZES.map((sz) => {
                  const active = bodySize === sz;
                  return (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setBodySize(sz)}
                      className="font-mono-num min-h-[44px] rounded-md border px-2.5 text-xs font-medium"
                      style={{
                        backgroundColor: active ? 'var(--accent-primary)' : 'var(--bg-subtle)',
                        color: active ? 'var(--text-on-accent)' : 'var(--text-primary)',
                        borderColor: active ? 'var(--accent-primary)' : 'var(--border-hairline)',
                      }}
                    >
                      {sz}px
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                Межстрочный
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {LINE_HEIGHTS.map((lh) => {
                  const active = bodyLineHeight === lh;
                  return (
                    <button
                      key={lh}
                      type="button"
                      onClick={() => setBodyLineHeight(lh)}
                      className="font-mono-num min-h-[44px] rounded-md border px-2.5 text-xs font-medium"
                      style={{
                        backgroundColor: active ? 'var(--accent-primary)' : 'var(--bg-subtle)',
                        color: active ? 'var(--text-on-accent)' : 'var(--text-primary)',
                        borderColor: active ? 'var(--accent-primary)' : 'var(--border-hairline)',
                      }}
                    >
                      {lh}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                Рендер на Mac
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {SMOOTHING_OPTIONS.map((opt) => {
                  const active = smoothing === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setSmoothing(opt.value)}
                      className="min-h-[44px] rounded-md border px-2.5 text-xs font-medium"
                      style={{
                        backgroundColor: active ? 'var(--accent-primary)' : 'var(--bg-subtle)',
                        color: active ? 'var(--text-on-accent)' : 'var(--text-primary)',
                        borderColor: active ? 'var(--accent-primary)' : 'var(--border-hairline)',
                      }}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            Подсказка: значения 430 и 460 плавно работают на переменных шрифтах
            (Source Sans 3, Manrope, Source Serif 4). Статичные IBM Plex Sans и
            PT Sans используют ближайшие 400 / 500 / 700.
          </p>
        </section>

        {/* Test 1: Real Editorial Paragraph + Bold Emphasis + Quote */}
        <section className="mt-8 space-y-4">
          <p className="font-mono-num text-xs uppercase tracking-wider" style={{ color: 'var(--accent-info)' }}>
            Тест 1 · Пятно абзаца, акценты и цитата
          </p>
          <h2 className="text-2xl font-semibold" style={{ color: 'var(--text-primary)' }}>
            Иллюзия масштаба на маркетплейсах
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
          <p className="prose-measure" style={{ color: 'var(--text-secondary)' }}>
            Чтобы увидеть реальную картину, сначала пересчитайте стоимость
            логистики на один фактический выкуп. После этого проверьте, какой
            процент заказов оставляет положительный вклад в покрытие постоянных
            расходов офиса и команды.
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

        {/* Test 2 & 3: Cyrillic Stress-Tests */}
        <section
          className="mt-8 space-y-4 rounded-lg border p-5"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <div>
            <p className="font-mono-num text-xs uppercase tracking-wider" style={{ color: 'var(--accent-info)' }}>
              Тест 2 · Эффект «забора» (ш, щ, и, л, п, т)
            </p>
            <p className="prose-measure mt-2" style={{ color: 'var(--text-primary)' }}>
              Лишившись тишины, шишки и щипцы дышащего производства быстро снизили
              ритмичность линий и лишили штат чёткого ритма.
            </p>
          </div>

          <div className="border-t pt-4" style={{ borderColor: 'var(--border-hairline)' }}>
            <p className="font-mono-num text-xs uppercase tracking-wider" style={{ color: 'var(--accent-info)' }}>
              Тест 3 · Ловушки кириллицы (д, ж, к, л, ф, щ, ё, б и похожие символы)
            </p>
            <p className="prose-measure mt-2" style={{ color: 'var(--text-primary)' }}>
              Джедай фыркнул: жёсткий клён, бдительный взгляд, щёлочь и мягкий
              объём. Сверка похожих символов: З3, О0, lI1, гтп, длб.
            </p>
          </div>
        </section>

        {/* Test 4: Formula & Statuses */}
        <section className="mt-8 space-y-4">
          <p className="font-mono-num text-xs uppercase tracking-wider" style={{ color: 'var(--accent-info)' }}>
            Тест 4 · Формула (JetBrains Mono), статусы и таблица с цифрами
          </p>
          <div
            className="rounded-lg border p-4"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
              Формула (JetBrains Mono)
            </p>
            <p className="font-formula mt-1.5 text-sm sm:text-base" style={{ color: 'var(--text-primary)' }}>
              Gross Margin % = (Net Price - COGS - Commission - Effective Logistics) / Net Price * 100%
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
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
      <section className="mt-6">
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
          <p className="mt-2 text-sm" style={{ color: 'var(--text-secondary)' }}>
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
        </div>
      </section>
    </main>
  );
}
