import { Link, useLocation } from 'react-router-dom';
import { Moon, Monitor, Sun, Type } from 'lucide-react';
import { type ThemePreference, useTheme } from '@/hooks/useTheme';
import { useSerifFont } from '@/hooks/useSerifFont';

const THEME_OPTIONS: Array<{
  value: ThemePreference;
  label: string;
  icon: typeof Sun;
}> = [
  { value: 'system', label: 'Авто', icon: Monitor },
  { value: 'light', label: 'Бумага', icon: Sun },
  { value: 'dark', label: 'Чернила', icon: Moon },
];

const NAV_LINKS = [
  { to: '/', label: 'Карта' },
  { to: '/review', label: 'Повтор' },
  { to: '/field-logs', label: 'Записи' },
  { to: '/design-proof', label: 'Витрина' },
];

export function Header() {
  const { preference, setPreference } = useTheme();
  const { serifFont, toggleSerifFont } = useSerifFont();
  const location = useLocation();

  return (
    <header
      className="border-b"
      style={{
        borderColor: 'var(--border-hairline)',
        backgroundColor: 'var(--bg-canvas)',
      }}
    >
      <div className="mx-auto flex max-w-[960px] flex-wrap items-center justify-between gap-3 px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-4">
          <Link
            to="/"
            className="font-editorial inline-flex min-h-[44px] items-center text-xl font-semibold tracking-tight"
            style={{ color: 'var(--text-primary)' }}
          >
            Skill OS
          </Link>

          <nav aria-label="Основная навигация" className="flex items-center gap-1">
            {NAV_LINKS.map((link) => {
              const active =
                link.to === '/'
                  ? location.pathname === '/' || location.pathname.startsWith('/unit/')
                  : location.pathname === link.to;
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  className="inline-flex min-h-[44px] items-center rounded px-2.5 text-sm font-medium transition-colors"
                  style={{
                    color: active ? 'var(--accent-primary)' : 'var(--text-secondary)',
                    backgroundColor: active ? 'var(--bg-subtle)' : 'transparent',
                  }}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={toggleSerifFont}
            title="Переключить шрифт заголовков (Source Serif 4 / Literata)"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors"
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
            {THEME_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const active = preference === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setPreference(opt.value)}
                  aria-pressed={active}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded px-2.5 text-xs font-medium transition-colors sm:text-sm"
                  style={{
                    backgroundColor: active ? 'var(--bg-surface)' : 'transparent',
                    color: active ? 'var(--text-primary)' : 'var(--text-muted)',
                    border: active
                      ? '1px solid var(--border-hairline)'
                      : '1px solid transparent',
                  }}
                >
                  <Icon size={14} strokeWidth={1.75} aria-hidden="true" />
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
