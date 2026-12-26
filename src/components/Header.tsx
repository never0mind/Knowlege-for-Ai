import { Moon, Monitor, Sun, Type } from 'lucide-react';
import { type ThemePreference, useTheme } from '@/hooks/useTheme';
import { useSerifFont } from '@/hooks/useSerifFont';

const OPTIONS: Array<{ value: ThemePreference; label: string; icon: typeof Sun }> = [
  { value: 'system', label: 'Авто', icon: Monitor },
  { value: 'light', label: 'Бумага', icon: Sun },
  { value: 'dark', label: 'Чернила', icon: Moon },
];

export function Header() {
  const { preference, setPreference } = useTheme();
  const { serifFont, toggleSerifFont } = useSerifFont();

  return (
    <header
      className="border-b"
      style={{
        borderColor: 'var(--border-hairline)',
        backgroundColor: 'var(--bg-canvas)',
      }}
    >
      <div className="mx-auto flex max-w-[960px] flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-baseline gap-3">
          <span
            className="font-editorial text-xl font-semibold tracking-tight"
            style={{ color: 'var(--text-primary)' }}
          >
            Skill OS
          </span>
          <span
            className="font-mono-num text-xs"
            style={{ color: 'var(--text-muted)' }}
          >
            v1 · редакционная витрина
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={toggleSerifFont}
            title="Переключить шрифт заголовков (Source Serif 4 / Literata)"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border px-3 text-xs font-medium transition-colors"
            style={{
              borderColor: 'var(--border-hairline)',
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-primary)',
            }}
          >
            <Type size={14} strokeWidth={1.75} aria-hidden="true" />
            <span className="font-editorial">
              {serifFont === 'source-serif-4' ? 'Source Serif 4' : 'Literata'}
            </span>
          </button>

          <nav
            aria-label="Переключение темы"
            className="inline-flex rounded-md border p-0.5"
            style={{
              borderColor: 'var(--border-hairline)',
              backgroundColor: 'var(--bg-subtle)',
            }}
          >
            {OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const active = preference === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setPreference(opt.value)}
                  aria-pressed={active}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded px-3 text-sm font-medium transition-colors"
                  style={{
                    backgroundColor: active ? 'var(--bg-surface)' : 'transparent',
                    color: active ? 'var(--text-primary)' : 'var(--text-muted)',
                    border: active
                      ? '1px solid var(--border-hairline)'
                      : '1px solid transparent',
                  }}
                >
                  <Icon size={15} strokeWidth={1.75} aria-hidden="true" />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>
    </header>
  );
}
