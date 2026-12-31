import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Moon, Palette, Sun } from 'lucide-react';
import { type PaletteChoice, useAppearance } from '@/hooks/useAppearance';
import { SyncStatusPill } from '@/components/SyncStatusPill';
import { SettingsBackupModal } from '@/components/SettingsBackupModal';

const NAV_LINKS = [
  { to: '/', label: 'Карта' },
  { to: '/review', label: 'Повтор' },
  { to: '/field-logs', label: 'Записи' },
  { to: '/design-proof', label: 'Витрина' },
];

const PALETTE_OPTIONS: Array<{ value: PaletteChoice; label: string; swatch: string }> = [
  { value: 'navy', label: 'Синий', swatch: '#0F172A' },
  { value: 'slate', label: 'Сланец', swatch: '#161D29' },
  { value: 'graphite', label: 'Графит', swatch: '#1C1E22' },
  { value: 'paper', label: 'Бумага', swatch: '#FAF8F4' },
];

export function Header() {
  const { palette, isLight, setPalette, toggleDayNight } = useAppearance();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [syncModalOpen, setSyncModalOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setMenuOpen(false);
    }
    function handleClickOutside(e: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    window.addEventListener('keydown', handleKey);
    window.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('keydown', handleKey);
      window.removeEventListener('mousedown', handleClickOutside);
    };
  }, [menuOpen]);

  return (
    <>
      <header
        className="border-b"
        style={{
          borderColor: 'var(--border-hairline)',
          backgroundColor: 'var(--bg-canvas)',
        }}
      >
        <div className="mx-auto flex max-w-[960px] flex-wrap items-center justify-between gap-2 px-4 py-2.5">
          <div className="flex flex-wrap items-center gap-2 sm:gap-4">
            <Link
              to="/"
              className="font-editorial inline-flex min-h-[44px] items-center text-lg font-semibold tracking-tight sm:text-xl"
              style={{ color: 'var(--text-primary)' }}
            >
              Skill OS
            </Link>

            <nav aria-label="Основная навигация" className="flex items-center gap-0.5 sm:gap-1">
              {NAV_LINKS.map((link) => {
                const active =
                  link.to === '/'
                    ? location.pathname === '/' || location.pathname.startsWith('/unit/')
                    : location.pathname === link.to;
                return (
                  <Link
                    key={link.to}
                    to={link.to}
                    className="inline-flex min-h-[44px] items-center rounded px-2 text-xs font-medium transition-colors sm:px-2.5 sm:text-sm"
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

          <div ref={panelRef} className="relative flex items-center gap-1.5">
            <SyncStatusPill onClick={() => setSyncModalOpen(true)} />

            <button
              type="button"
              onClick={toggleDayNight}
              aria-label={isLight ? 'Переключить на тёмный фон' : 'Переключить на светлый фон'}
              title={isLight ? 'Тёмный режим' : 'Светлый режим'}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border transition-colors"
              style={{
                borderColor: 'var(--border-hairline)',
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-primary)',
              }}
            >
              {isLight ? (
                <Moon size={16} strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <Sun size={16} strokeWidth={1.75} aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-expanded={menuOpen}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors sm:px-3 sm:text-sm"
              style={{
                borderColor: menuOpen ? 'var(--accent-primary)' : 'var(--border-hairline)',
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-primary)',
              }}
            >
              <Palette size={15} strokeWidth={1.75} aria-hidden="true" />
              <span className="hidden sm:inline">Фон</span>
            </button>

            {menuOpen && (
              <div
                role="dialog"
                aria-label="Выбор цвета заднего фона"
                className="absolute right-0 top-[calc(100%+8px)] z-50 w-[240px] max-w-[calc(100vw-2rem)] space-y-2.5 rounded-lg border p-3.5"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-hairline)',
                }}
              >
                <p
                  className="font-mono-num text-xs uppercase tracking-wider"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Цвет заднего фона
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {PALETTE_OPTIONS.map((opt) => {
                    const active = palette === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => {
                          setPalette(opt.value);
                          setMenuOpen(false);
                        }}
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-md border px-2.5 text-xs font-medium"
                        style={{
                          backgroundColor: active ? 'var(--bg-subtle)' : 'var(--bg-canvas)',
                          borderColor: active ? 'var(--accent-primary)' : 'var(--border-hairline)',
                          color: 'var(--text-primary)',
                        }}
                      >
                        <span
                          className="h-3.5 w-3.5 shrink-0 rounded-full border"
                          style={{
                            backgroundColor: opt.swatch,
                            borderColor: 'var(--border-hairline)',
                          }}
                          aria-hidden="true"
                        />
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      <SettingsBackupModal
        open={syncModalOpen}
        onClose={() => setSyncModalOpen(false)}
      />
    </>
  );
}
