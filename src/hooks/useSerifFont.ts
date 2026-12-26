import { useCallback, useState } from 'react';

export type SerifFont = 'source-serif-4' | 'literata';

const STORAGE_KEY = 'skill-os-serif-font';

export function readStoredSerifFont(): SerifFont {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === 'source-serif-4' || raw === 'literata') {
      return raw;
    }
  } catch {
    // Ignore storage errors
  }
  return 'source-serif-4';
}

export function applySerifFontToDocument(font: SerifFont): void {
  document.documentElement.setAttribute('data-serif', font);
}

export function initSerifFont(): void {
  applySerifFontToDocument(readStoredSerifFont());
}

export function useSerifFont() {
  const [serifFont, setSerifFontState] = useState<SerifFont>(() =>
    readStoredSerifFont(),
  );

  const setSerifFont = useCallback((next: SerifFont) => {
    setSerifFontState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
    applySerifFontToDocument(next);
  }, []);

  const toggleSerifFont = useCallback(() => {
    setSerifFont(serifFont === 'source-serif-4' ? 'literata' : 'source-serif-4');
  }, [serifFont, setSerifFont]);

  return { serifFont, setSerifFont, toggleSerifFont };
}
