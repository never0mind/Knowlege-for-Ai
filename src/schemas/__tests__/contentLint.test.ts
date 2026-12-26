import { describe, expect, it } from 'vitest';
import { lintModuleContent } from '@/schemas/contentLint';

describe('contentLint (CR-12 ru-native CI linter)', () => {
  it('detects em-dash, en-dash, vertexaisearch URLs, and stop-phrases', () => {
    const dirty = {
      title: 'Тест — заголовок',
      subtitle: 'Диапазон 5–10 дней',
      body: 'В современном мире стоит отметить, что ключ к успеху прост. Давайте разберёмся!',
      source_ref: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/123',
    };
    const issues = lintModuleContent(dirty);
    expect(issues.length).toBeGreaterThanOrEqual(7);
  });

  it('passes clean ru-native prose', () => {
    const clean = {
      title: 'Ядро стратегии против плохой стратегии',
      body: 'Когда компания теряет фокус, ресурс распыляется на 5-10 задач без диагноза. Цена ошибки - потеря маржи.',
      source_ref: 'Rumelt, Good Strategy Bad Strategy (2011)',
    };
    expect(lintModuleContent(clean)).toEqual([]);
  });
});
