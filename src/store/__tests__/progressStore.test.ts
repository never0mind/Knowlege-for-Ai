import { describe, expect, it } from 'vitest';
import { progressReducers } from '@/store/progressStore';
import type { SyncPayload } from '@/schemas/progress';
import type { BlockExamUnit } from '@/schemas/content';

const EMPTY: SyncPayload = {
  schema_version: 1,
  user_progress: {},
  case_attempts: [],
  field_logs: [],
};

describe('progressStore State Machine (CR-07)', () => {
  it('handles double Far Transfer error -> completed + needs_far_transfer_retry + +1d review, then clears on retrieval', () => {
    const now = new Date('2026-12-26T12:00:00.000Z');
    const afterPrimaryErr = progressReducers.recordFarTransferOutcome(
      EMPTY,
      'm1-a-01',
      { isCorrect: false, usedBackup: false, confidence: 2, payload: { opt: 'a' } },
      now,
    );
    expect(afterPrimaryErr.user_progress['m1-a-01']?.status).toBe('in_progress');

    const afterDoubleErr = progressReducers.recordFarTransferOutcome(
      afterPrimaryErr,
      'm1-a-01',
      { isCorrect: false, usedBackup: true, confidence: 1, payload: { opt: 'b' } },
      now,
    );
    const prog = afterDoubleErr.user_progress['m1-a-01'];
    expect(prog?.status).toBe('completed');
    expect(prog?.needs_far_transfer_retry).toBe(true);
    expect(prog?.next_review_at).toBe('2026-12-27T12:00:00.000Z');

    // Solving retrieval later clears retry debt and upgrades to mastered
    const afterReview = progressReducers.recordRetrievalResult(
      afterDoubleErr,
      'm1-a-01',
      true,
      3,
      { opt: 'ok' },
      new Date('2026-12-27T12:00:00.000Z'),
    );
    expect(afterReview.user_progress['m1-a-01']?.status).toBe('mastered');
    expect(afterReview.user_progress['m1-a-01']?.needs_far_transfer_retry).toBe(false);
  });

  it('m0_diagnostic grants per-topic credit ONLY when correct && confidence >= 2', () => {
    const diagUnit: BlockExamUnit = {
      id: 'm0-diagnostic',
      module_id: 'm0',
      block_id: 'm0-core',
      order: 99,
      title: 'Входной тест М0',
      format: 'micro',
      depth: 'core',
      stability: 'evergreen',
      depends_on: [],
      related_units: [],
      device_fit: 'both',
      kind: 'block_exam',
      exam_payload: {
        exam_mode: 'm0_diagnostic',
        skips_module_id: 'm0',
        pass_threshold: 0.7,
        mixed_topics: ['m0-01', 'm0-02', 'm0-03'],
        questions: [
          {
            id: 'q1',
            topic_id: 'm0-01',
            industry: 'Retail',
            scenario: 'S1',
            question: 'Q1',
            options: [
              { id: 'a', label: 'A', is_correct: true, explanation: 'OK' },
              { id: 'b', label: 'B', is_correct: false, explanation: 'No' },
            ],
          },
          {
            id: 'q2',
            topic_id: 'm0-02',
            industry: 'SaaS',
            scenario: 'S2',
            question: 'Q2',
            options: [
              { id: 'a', label: 'A', is_correct: true, explanation: 'OK' },
              { id: 'b', label: 'B', is_correct: false, explanation: 'No' },
            ],
          },
        ],
      },
    };

    const next = progressReducers.recordExamResult(EMPTY, diagUnit, [
      { questionId: 'q1', topicId: 'm0-01', selectedOptionId: 'a', isCorrect: true, confidence: 2 },
      { questionId: 'q2', topicId: 'm0-02', selectedOptionId: 'a', isCorrect: true, confidence: 1 },
    ]);

    expect(next.user_progress['m0-01']?.status).toBe('completed');
    expect(next.user_progress['m0-02']).toBeUndefined();
  });

  it('P6 block_exam upgrades ONLY topics with 0 errors to mastered', () => {
    const examUnit: BlockExamUnit = {
      id: 'm1-exam-a',
      module_id: 'm1',
      block_id: 'm1-block-a',
      order: 99,
      title: 'Экзамен Блока A',
      format: 'standard',
      depth: 'core',
      stability: 'evergreen',
      depends_on: [],
      related_units: [],
      device_fit: 'desktop_deep',
      kind: 'block_exam',
      exam_payload: {
        exam_mode: 'block_exam',
        pass_threshold: 0.5,
        mixed_topics: ['m1-a-01', 'm1-a-02'],
        questions: [
          {
            id: 'q1',
            topic_id: 'm1-a-01',
            industry: 'B2B',
            scenario: 'S1',
            question: 'Q1',
            options: [
              { id: 'a', label: 'A', is_correct: true, explanation: 'OK' },
              { id: 'b', label: 'B', is_correct: false, explanation: 'No' },
            ],
          },
          {
            id: 'q2',
            topic_id: 'm1-a-02',
            industry: 'B2C',
            scenario: 'S2',
            question: 'Q2',
            options: [
              { id: 'a', label: 'A', is_correct: true, explanation: 'OK' },
              { id: 'b', label: 'B', is_correct: false, explanation: 'No' },
            ],
          },
        ],
      },
    };

    const next = progressReducers.recordExamResult(EMPTY, examUnit, [
      { questionId: 'q1', topicId: 'm1-a-01', selectedOptionId: 'a', isCorrect: true, confidence: 3 },
      { questionId: 'q2', topicId: 'm1-a-02', selectedOptionId: 'b', isCorrect: false, confidence: 2 },
    ]);

    expect(next.user_progress['m1-a-01']?.status).toBe('mastered');
    expect(next.user_progress['m1-a-02']?.status).not.toBe('mastered');
  });
});
