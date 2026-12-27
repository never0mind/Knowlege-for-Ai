/**
 * Преобразует читаемые текстовые бизнес-формулы из JSON в красивый LaTeX для KaTeX.
 * Если формула уже содержит LaTeX-команды (\frac, \sum и т.д.), возвращает как есть.
 */

const RAW_LATEX_RE = /\\(frac|sum|text|begin|times|cdot|sqrt|underbrace|left|right)\b/;

function formatIdentifier(raw: string): string {
  const subIdx = raw.indexOf('_');
  if (subIdx > 0 && subIdx < raw.length - 1) {
    const base = raw.slice(0, subIdx);
    const sub = raw.slice(subIdx + 1).replace(/_/g, ' ');
    return `\\text{${base}}_{\\text{${sub}}}`;
  }
  return `\\text{${raw}}`;
}

function convertFractions(expr: string): string {
  let out = expr;
  // Pass 1: (numerator) / (denominator) or (numerator) / token
  out = out.replace(
    /\(([^()]+)\)\s*\/\s*(\([^()]+\)|[^\s+\-*=;,()]+)/g,
    (_m, num: string, den: string) => {
      const cleanDen =
        den.startsWith('(') && den.endsWith(')') ? den.slice(1, -1) : den;
      return `\\frac{${num.trim()}}{${cleanDen.trim()}}`;
    },
  );
  // Pass 2: term * (expr) / token  ->  \frac{term * (expr)}{token}
  out = out.replace(
    /([^\s+\-=;,()]+\s*\*\s*\([^()]+\))\s*\/\s*([^\s+\-*=;,()]+)/g,
    (_m, num: string, den: string) => `\\frac{${num.trim()}}{${den.trim()}}`,
  );
  // Pass 3: simple token / token (e.g. Прямая / p)
  out = out.replace(
    /([^\s+\-*=;,()]+)\s*\/\s*(\([^()]+\)|[^\s+\-*=;,()]+)/g,
    (_m, num: string, den: string) => {
      const cleanDen =
        den.startsWith('(') && den.endsWith(')') ? den.slice(1, -1) : den;
      return `\\frac{${num.trim()}}{${cleanDen.trim()}}`;
    },
  );
  return out;
}

function convertSingleLine(line: string): string {
  let out = line.trim();
  const tokens: string[] = [];
  const hold = (latex: string) => {
    const idx = tokens.length;
    tokens.push(latex);
    return `@@T${idx}@@`;
  };

  // 1. Value Stick annotations: (WTP - Price) [клиент]
  out = out.replace(
    /\(([^()]+)\)\s*\[([^\]]+)\]/g,
    (_m, inner: string, label: string) =>
      `${hold('\\underbrace')}{(${inner.trim()})}_{${hold(`\\text{${label.trim()}}`)}}`,
  );

  // 2. Sum notation: Сумма_{k=0..t-1} -> \sum_{k=0}^{t-1}
  out = out.replace(
    /(?:Сумма|Sum|Σ)_\{([^.}]+)\.\.([^}]+)\}/g,
    (_m, start: string, end: string) =>
      `${hold(`\\sum_{${start.trim()}}^{${end.trim()}}`)}`,
  );

  // 3. Wrap multi-word/single Cyrillic & multi-letter Latin labels into space-free placeholders
  out = out.replace(
    /([А-Яа-яЁё][А-Яа-яЁё0-9_]*|[A-Za-z]{2,}(?:_[A-Za-z0-9_]+)*(?:\s+[A-Za-z]{2,})*)/g,
    (match) => hold(formatIdentifier(match)),
  );

  // 4. Convert fractions on clean space-free tokens
  out = convertFractions(out);

  // 5. Operators and percentages
  out = out.replace(/\*\s*100\s*%/g, '\\times 100\\%');
  out = out.replace(/\*/g, ' \\cdot ');
  out = out.replace(/%/g, '\\%');

  // 6. Restore held LaTeX tokens
  out = out.replace(/@@T(\d+)@@/g, (_m, idxStr: string) => {
    return tokens[Number(idxStr)] ?? '';
  });

  return out;
}

export function expressionToLatex(expression: string, explicitLatex?: string): string {
  if (explicitLatex && explicitLatex.trim().length > 0) {
    return explicitLatex.trim();
  }
  const trimmed = expression.trim();
  if (RAW_LATEX_RE.test(trimmed)) {
    return trimmed;
  }

  const lines = trimmed
    .split(';')
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  if (lines.length <= 1) {
    return convertSingleLine(trimmed);
  }

  const aligned = lines
    .map((l) => {
      const converted = convertSingleLine(l);
      const eqIdx = converted.indexOf('=');
      if (eqIdx > 0) {
        return `${converted.slice(0, eqIdx)}&=${converted.slice(eqIdx + 1)}`;
      }
      return converted;
    })
    .join(' \\\\[6pt] ');

  return `\\begin{aligned} ${aligned} \\end{aligned}`;
}
