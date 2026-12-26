/**
 * CI-линтер редстандарта ru-native для боевых модулей content/modules/ (CR-12).
 */

const STOP_PHRASES = [
  'в современном мире',
  'стоит отметить',
  'давайте разберёмся',
  'ключ к успеху',
];

function checkString(value: string, path: string, issues: string[]): void {
  if (value.includes('—') || value.includes('–')) {
    issues.push(`${path}: contains forbidden em/en-dash (— or –)`);
  }
  if (value.includes('vertexaisearch.cloud.google.com')) {
    issues.push(`${path}: contains temporary vertexaisearch URL`);
  }
  const lower = value.toLowerCase();
  for (const phrase of STOP_PHRASES) {
    if (lower.includes(phrase)) {
      issues.push(`${path}: contains AI-slop stop-phrase "${phrase}"`);
    }
  }
}

function walkStrings(node: unknown, path: string, issues: string[]): void {
  if (typeof node === 'string') {
    checkString(node, path, issues);
    return;
  }
  if (Array.isArray(node)) {
    for (let i = 0; i < node.length; i += 1) {
      walkStrings(node[i], `${path}[${i}]`, issues);
    }
    return;
  }
  if (node !== null && typeof node === 'object') {
    for (const [key, val] of Object.entries(node)) {
      walkStrings(val, path ? `${path}.${key}` : key, issues);
    }
  }
}

export function lintModuleContent(unit: unknown): string[] {
  const issues: string[] = [];
  walkStrings(unit, '', issues);
  return issues;
}
