import { useEffect, useRef } from 'react';
import katex from 'katex';
import { expressionToLatex } from '@/utils/formulaToLatex';

interface MathFormulaProps {
  expression: string;
  latex?: string;
  displayMode?: boolean;
  className?: string;
}

/**
 * Рендерит математическую формулу через KaTeX напрямую в DOM (без dangerouslySetInnerHTML).
 */
export function MathFormula({
  expression,
  latex,
  displayMode = true,
  className = '',
}: MathFormulaProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const resolved = expressionToLatex(expression, latex);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    katex.render(resolved, el, {
      displayMode,
      throwOnError: false,
      strict: false,
      trust: false,
    });
  }, [resolved, displayMode]);

  return (
    <div
      ref={containerRef}
      aria-label={expression}
      className={`overflow-x-auto py-1 ${className}`.trim()}
    />
  );
}
