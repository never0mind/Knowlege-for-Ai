/**
 * Преобразует читаемые текстовые бизнес-формулы из JSON в красивый LaTeX для KaTeX.
 * Если формула уже содержит LaTeX-команды (\frac, \sum и т.д.), возвращает как есть.
 */

const RAW_LATEX_RE = /\\(frac|sum|text|begin|times|cdot|sqrt|underbrace|left|right)\b/;

function replaceBalancedSqrt(input: string): string {
  let out = input;
  const marker = '@@_@@(';
  let idx = out.indexOf(marker);
  while (idx !== -1) {
    let depth = 0;
    let endIdx = -1;
    for (let i = idx + marker.length - 1; i < out.length; i += 1) {
      if (out[i] === '(') depth += 1;
      else if (out[i] === ')') {
        depth -= 1;
        if (depth === 0) {
          endIdx = i;
          break;
        }
      }
    }
    if (endIdx === -1) break;
    const inner = out.slice(idx + marker.length, endIdx).trim();
    out = `${out.slice(0, idx)}\\sqrt{${inner}}${out.slice(endIdx + 1)}`;
    idx = out.indexOf(marker, idx + 6);
  }
  return out;
}

function convertFractions(expr: string): string {
  let out = expr;
  // Pass 1: (numerator) / (denominator) or (numerator) / token — recurse inside numerator & denominator
  out = out.replace(
    /\(([^()]+)\)\s*\/\s*(\([^()]+\)|[^\s+\-*=;,(){}]+)/g,
    (_m, num: string, den: string) => {
      const cleanDen =
        den.startsWith('(') && den.endsWith(')') ? den.slice(1, -1) : den;
      return `\\frac{${convertFractions(num.trim())}}{${convertFractions(cleanDen.trim())}}`;
    },
  );
  // Pass 2: term * (expr) / token
  out = out.replace(
    /([^\s+\-=;,(){}]+\s*\*\s*\([^()]+\))\s*\/\s*([^\s+\-*=;,(){}]+)/g,
    (_m, num: string, den: string) =>
      `\\frac{${convertFractions(num.trim())}}{${den.trim()}}`,
  );
  // Pass 3: simple token / token (e.g. Прямая / p, Delta Q / Q)
  out = out.replace(
    /([^\s+\-*=;,(){}]+)\s*\/\s*(\([^()]+\)|[^\s+\-*=;,(){}]+)/g,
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

  // 2. Sum notation: Сумма_{k=0..t-1} -> \sum_{k=0}^{t-1}\,
  out = out.replace(
    /(?:Сумма|Sum|Σ)_\{([^.}]+)\.\.([^}]+)\}/g,
    (_m, start: string, end: string) =>
      `${hold(`\\sum_{${start.trim()}}^{${end.trim()}}\\,`)}`,
  );

  // 3. Delta keyword / symbol & protect sqrt( before label wrapping
  out = out.replace(/Δ\s*/g, () => hold('\\Delta '));
  out = out.replace(/\bDelta\s+/g, () => hold('\\Delta '));
  out = out.replace(/\bDelta\b/g, () => hold('\\Delta '));
  out = out.replace(/\bsqrt\(/g, '@@_@@(');

  // 4. Subscripted identifiers first (e.g. Логистика_на_выкуп, LTV_подписки) with thin space kerning \,
  out = out.replace(
    /([А-Яа-яЁёA-Za-z][А-Яа-яЁёA-Za-z0-9]*)_([А-Яа-яЁёA-Za-z0-9_]+)/g,
    (_m, base: string, rawSub: string) => {
      const sub = rawSub.replace(/_/g, ' ');
      return hold(`\\text{${base}}_{\\,\\text{${sub}}}`);
    },
  );

  // 5. Multi-word Cyrillic phrases OR multi-word / >=2-char Latin labels as single \text{...}
  out = out.replace(
    /([А-Яа-яЁё][А-Яа-яЁё0-9]*(?:\s+[А-Яа-яЁё][А-Яа-яЁё0-9]*)*|[A-Za-z]{2,}(?:\s+[A-Za-z]{2,})*)/g,
    (match) => hold(`\\text{${match}}`),
  );

  // 6. Convert fractions on clean space-free tokens, then balanced sqrt(...)
  out = convertFractions(out);
  out = replaceBalancedSqrt(out);

  // 7. Comparison & logic operators for M1-M5
  out = out.replace(/->|→/g, () => hold(' \\to '));
  out = out.replace(/<=\s*|≤/g, () => hold(' \\le '));
  out = out.replace(/>=\s*|≥/g, () => hold(' \\ge '));
  out = out.replace(/!=\s*|≠/g, () => hold(' \\neq '));
  out = out.replace(/\+-|±/g, () => hold(' \\pm '));
  out = out.replace(/\|/g, () => hold(' \\mid '));

  // 8. Arithmetic operators and percentages
  out = out.replace(/\*\s*100\s*%/g, '\\times 100\\%');
  out = out.replace(/\*/g, ' \\cdot ');
  out = out.replace(/%/g, '\\%');

  // 9. Restore held LaTeX tokens
  out = out.replace(/@@T(\d+)@@/g, (_m, idxStr: string) => {
    return tokens[Number(idxStr)] ?? '';
  });

  // 10. Subtle breathing room when a subscripted text sits right before ')'
  out = out.replace(/\}\)\s*$/g, '}\\,)');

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
