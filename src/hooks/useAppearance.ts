import { useCallback, useEffect, useState } from 'react';

export type PaletteChoice = 'slate' | 'navy' | 'graphite' | 'paper';
export type AccentChoice = 'cobalt' | 'terracotta';
export type FontPreset =
  | 'source-sans-3'
  | 'ibm-plex-sans'
  | 'manrope'
  | 'pt-sans'
  | 'source-serif-text';
export type BodyWeight = 400 | 430 | 460 | 500;
export type BodySize = 16 | 17 | 18;
export type BodyLineHeight = 1.55 | 1.65 | 1.75;
export type FontSmoothing = 'auto' | 'antialiased';

const PALETTE_KEY = 'skill-os-palette';
const LAST_DARK_KEY = 'skill-os-last-dark-palette';
const ACCENT_KEY = 'skill-os-accent';
const FONT_PRESET_KEY = 'skill-os-font-preset';
const BODY_WEIGHT_KEY = 'skill-os-body-weight';
const BODY_SIZE_KEY = 'skill-os-body-size';
const BODY_LH_KEY = 'skill-os-body-lh';
const SMOOTHING_KEY = 'skill-os-smoothing';
const CHANGE_EVENT = 'skill-os-appearance-change';

export interface AppearanceState {
  palette: PaletteChoice;
  accent: AccentChoice;
  fontPreset: FontPreset;
  bodyWeight: BodyWeight;
  bodySize: BodySize;
  bodyLineHeight: BodyLineHeight;
  smoothing: FontSmoothing;
}

function readString<T extends string>(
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

function readNumber<T extends number>(
  key: string,
  allowed: readonly T[],
  fallback: T,
): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw !== null) {
      const parsed = Number(raw);
      if ((allowed as readonly number[]).includes(parsed)) {
        return parsed as T;
      }
    }
  } catch {
    // Ignore storage errors
  }
  return fallback;
}

function readAllState(): AppearanceState {
  return {
    palette: readString<PaletteChoice>(
      PALETTE_KEY,
      ['slate', 'navy', 'graphite', 'paper'],
      'slate',
    ),
    accent: readString<AccentChoice>(
      ACCENT_KEY,
      ['cobalt', 'terracotta'],
      'cobalt',
    ),
    fontPreset: readString<FontPreset>(
      FONT_PRESET_KEY,
      [
        'source-sans-3',
        'ibm-plex-sans',
        'manrope',
        'pt-sans',
        'source-serif-text',
      ],
      'source-sans-3',
    ),
    bodyWeight: readNumber<BodyWeight>(
      BODY_WEIGHT_KEY,
      [400, 430, 460, 500],
      430,
    ),
    bodySize: readNumber<BodySize>(BODY_SIZE_KEY, [16, 17, 18], 17),
    bodyLineHeight: readNumber<BodyLineHeight>(
      BODY_LH_KEY,
      [1.55, 1.65, 1.75],
      1.65,
    ),
    smoothing: readString<FontSmoothing>(
      SMOOTHING_KEY,
      ['auto', 'antialiased'],
      'auto',
    ),
  };
}

function applyAllToDom(s: AppearanceState): void {
  const root = document.documentElement;
  root.setAttribute('data-palette', s.palette);
  root.setAttribute('data-accent', s.accent);
  root.setAttribute('data-font-preset', s.fontPreset);
  root.setAttribute('data-smoothing', s.smoothing);
  root.style.setProperty('--body-weight', String(s.bodyWeight));
  root.style.setProperty('--body-size', `${s.bodySize}px`);
  root.style.setProperty('--body-lh', String(s.bodyLineHeight));
}

export function initAppearance(): void {
  applyAllToDom(readAllState());
}

export function useAppearance() {
  const [state, setState] = useState<AppearanceState>(() => readAllState());

  useEffect(() => {
    const sync = () => setState(readAllState());
    window.addEventListener(CHANGE_EVENT, sync);
    return () => window.removeEventListener(CHANGE_EVENT, sync);
  }, []);

  const updateKey = useCallback(
    (key: string, val: string, extra?: () => void) => {
      try {
        window.localStorage.setItem(key, val);
        extra?.();
      } catch {
        // Ignore storage errors
      }
      const next = readAllState();
      applyAllToDom(next);
      setState(next);
      window.dispatchEvent(new Event(CHANGE_EVENT));
    },
    [],
  );

  const setPalette = useCallback(
    (next: PaletteChoice) =>
      updateKey(PALETTE_KEY, next, () => {
        if (next !== 'paper') {
          window.localStorage.setItem(LAST_DARK_KEY, next);
        }
      }),
    [updateKey],
  );

  const setAccent = useCallback(
    (next: AccentChoice) => updateKey(ACCENT_KEY, next),
    [updateKey],
  );

  const setFontPreset = useCallback(
    (next: FontPreset) => updateKey(FONT_PRESET_KEY, next),
    [updateKey],
  );

  const setBodyWeight = useCallback(
    (next: BodyWeight) => updateKey(BODY_WEIGHT_KEY, String(next)),
    [updateKey],
  );

  const setBodySize = useCallback(
    (next: BodySize) => updateKey(BODY_SIZE_KEY, String(next)),
    [updateKey],
  );

  const setBodyLineHeight = useCallback(
    (next: BodyLineHeight) => updateKey(BODY_LH_KEY, String(next)),
    [updateKey],
  );

  const setSmoothing = useCallback(
    (next: FontSmoothing) => updateKey(SMOOTHING_KEY, next),
    [updateKey],
  );

  const toggleDayNight = useCallback(() => {
    if (state.palette === 'paper') {
      const lastDark = readString<PaletteChoice>(
        LAST_DARK_KEY,
        ['slate', 'navy', 'graphite'],
        'slate',
      );
      setPalette(lastDark);
    } else {
      setPalette('paper');
    }
  }, [state.palette, setPalette]);

  return {
    ...state,
    isLight: state.palette === 'paper',
    setPalette,
    setAccent,
    setFontPreset,
    setBodyWeight,
    setBodySize,
    setBodyLineHeight,
    setSmoothing,
    toggleDayNight,
  };
}
