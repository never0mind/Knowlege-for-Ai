import { useCallback, useEffect, useState } from 'react';

export type PaletteChoice = 'navy' | 'slate' | 'graphite' | 'paper';

const PALETTE_KEY = 'skill-os-palette';
const LAST_DARK_KEY = 'skill-os-last-dark-palette';
const CHANGE_EVENT = 'skill-os-appearance-change';

const ALLOWED_PALETTES: readonly PaletteChoice[] = [
  'navy',
  'slate',
  'graphite',
  'paper',
];

function readPalette(
  key: string,
  allowed: readonly PaletteChoice[],
  fallback: PaletteChoice,
): PaletteChoice {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw && (allowed as readonly string[]).includes(raw)) {
      return raw as PaletteChoice;
    }
  } catch {
    // Ignore storage errors
  }
  return fallback;
}

function applyPaletteToDom(palette: PaletteChoice): void {
  document.documentElement.setAttribute('data-palette', palette);
}

export function initAppearance(): void {
  applyPaletteToDom(readPalette(PALETTE_KEY, ALLOWED_PALETTES, 'navy'));
}

export function useAppearance() {
  const [palette, setPaletteState] = useState<PaletteChoice>(() =>
    readPalette(PALETTE_KEY, ALLOWED_PALETTES, 'navy'),
  );

  useEffect(() => {
    const sync = () =>
      setPaletteState(readPalette(PALETTE_KEY, ALLOWED_PALETTES, 'navy'));
    window.addEventListener(CHANGE_EVENT, sync);
    return () => window.removeEventListener(CHANGE_EVENT, sync);
  }, []);

  const setPalette = useCallback((next: PaletteChoice) => {
    try {
      window.localStorage.setItem(PALETTE_KEY, next);
      if (next !== 'paper') {
        window.localStorage.setItem(LAST_DARK_KEY, next);
      }
    } catch {
      // Ignore storage errors
    }
    applyPaletteToDom(next);
    setPaletteState(next);
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }, []);

  const toggleDayNight = useCallback(() => {
    if (palette === 'paper') {
      const lastDark = readPalette(
        LAST_DARK_KEY,
        ['navy', 'slate', 'graphite'],
        'navy',
      );
      setPalette(lastDark);
    } else {
      setPalette('paper');
    }
  }, [palette, setPalette]);

  return {
    palette,
    isLight: palette === 'paper',
    setPalette,
    toggleDayNight,
  };
}
