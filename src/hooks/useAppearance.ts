import { useCallback, useState } from 'react';

export type PaletteChoice = 'slate' | 'navy' | 'graphite' | 'paper';
export type AccentChoice = 'cobalt' | 'terracotta';
export type FontPreset = 'clean-inter' | 'editorial-serif' | 'soft-onest';

const PALETTE_KEY = 'skill-os-palette';
const LAST_DARK_KEY = 'skill-os-last-dark-palette';
const ACCENT_KEY = 'skill-os-accent';
const FONT_PRESET_KEY = 'skill-os-font-preset';

function readStored<T extends string>(
  key: string,
  allowed: readonly T[],
  fallback: T,
): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw && (allowed as readonly string[]).includes(raw)) {
      return raw as T;
    }
  } catch {
    // Ignore storage errors
  }
  return fallback;
}

function applyAllToDom(
  palette: PaletteChoice,
  accent: AccentChoice,
  fontPreset: FontPreset,
): void {
  const root = document.documentElement;
  root.setAttribute('data-palette', palette);
  root.setAttribute('data-accent', accent);
  root.setAttribute('data-font-preset', fontPreset);
}

export function initAppearance(): void {
  const palette = readStored<PaletteChoice>(
    PALETTE_KEY,
    ['slate', 'navy', 'graphite', 'paper'],
    'slate',
  );
  const accent = readStored<AccentChoice>(
    ACCENT_KEY,
    ['cobalt', 'terracotta'],
    'cobalt',
  );
  const fontPreset = readStored<FontPreset>(
    FONT_PRESET_KEY,
    ['clean-inter', 'editorial-serif', 'soft-onest'],
    'clean-inter',
  );
  applyAllToDom(palette, accent, fontPreset);
}

export function useAppearance() {
  const [palette, setPaletteState] = useState<PaletteChoice>(() =>
    readStored<PaletteChoice>(
      PALETTE_KEY,
      ['slate', 'navy', 'graphite', 'paper'],
      'slate',
    ),
  );
  const [accent, setAccentState] = useState<AccentChoice>(() =>
    readStored<AccentChoice>(ACCENT_KEY, ['cobalt', 'terracotta'], 'cobalt'),
  );
  const [fontPreset, setFontPresetState] = useState<FontPreset>(() =>
    readStored<FontPreset>(
      FONT_PRESET_KEY,
      ['clean-inter', 'editorial-serif', 'soft-onest'],
      'clean-inter',
    ),
  );

  const setPalette = useCallback(
    (next: PaletteChoice) => {
      setPaletteState(next);
      try {
        window.localStorage.setItem(PALETTE_KEY, next);
        if (next !== 'paper') {
          window.localStorage.setItem(LAST_DARK_KEY, next);
        }
      } catch {
        // Ignore storage errors
      }
      applyAllToDom(next, accent, fontPreset);
    },
    [accent, fontPreset],
  );

  const setAccent = useCallback(
    (next: AccentChoice) => {
      setAccentState(next);
      try {
        window.localStorage.setItem(ACCENT_KEY, next);
      } catch {
        // Ignore storage errors
      }
      applyAllToDom(palette, next, fontPreset);
    },
    [palette, fontPreset],
  );

  const setFontPreset = useCallback(
    (next: FontPreset) => {
      setFontPresetState(next);
      try {
        window.localStorage.setItem(FONT_PRESET_KEY, next);
      } catch {
        // Ignore storage errors
      }
      applyAllToDom(palette, accent, next);
    },
    [palette, accent],
  );

  const toggleDayNight = useCallback(() => {
    if (palette === 'paper') {
      const lastDark = readStored<PaletteChoice>(
        LAST_DARK_KEY,
        ['slate', 'navy', 'graphite'],
        'slate',
      );
      setPalette(lastDark);
    } else {
      setPalette('paper');
    }
  }, [palette, setPalette]);

  return {
    palette,
    accent,
    fontPreset,
    isLight: palette === 'paper',
    setPalette,
    setAccent,
    setFontPreset,
    toggleDayNight,
  };
}
