import { describe, expect, it } from 'vitest';
import { mergeSyncPayload } from '@/sync/merge';
import type { SyncPayload } from '@/schemas/progress';

describe('monotonic Gist sync merge (CR-07 + D6)', () => {
  it('never downgrades completed/mastered back to in_progress from stale offline cache', () => {
    const remote: SyncPayload = {
      schema_version: 1,
      user_progress: {
        'm1-a-01': {
          status: 'completed',
          review_stage: 1,
          next_review_at: '2026-12-29T10:00:00.000Z',
          updated_at: '2026-12-26T10:00:00.000Z',
          chat_insight: 'Сильный фокус',
        },
      },
      case_attempts: [],
      field_logs: [],
    };

    const staleLocal: SyncPayload = {
      schema_version: 1,
      user_progress: {
        'm1-a-01': {
          status: 'in_progress',
          review_stage: 0,
          next_review_at: null,
          updated_at: '2026-12-26T12:00:00.000Z',
          current_step: 'theory',
        },
      },
      case_attempts: [],
      field_logs: [],
    };

    const merged = mergeSyncPayload(remote, staleLocal);
    expect(merged.user_progress['m1-a-01']?.status).toBe('completed');
    expect(merged.user_progress['m1-a-01']?.review_stage).toBe(1);
    expect(merged.user_progress['m1-a-01']?.chat_insight).toBe('Сильный фокус');
  });

  it('D6: unions case_attempts from 2 devices, sorts desc, then rotates to 500', () => {
    const remoteAttempts = Array.from({ length: 400 }, (_, i) => ({
      id: `r-${i}`,
      unit_id: 'm0-01',
      widget_type: 'P1' as const,
      confidence: 2 as const,
      payload: {},
      is_correct: true,
      created_at: new Date(Date.UTC(2026, 0, 1, 0, i)).toISOString(),
    }));

    const localAttempts = Array.from({ length: 200 }, (_, i) => ({
      id: `l-${i}`,
      unit_id: 'm0-01',
      widget_type: 'P2' as const,
      confidence: 3 as const,
      payload: {},
      is_correct: true,
      created_at: new Date(Date.UTC(2026, 11, 26, 0, i)).toISOString(),
    }));

    const merged = mergeSyncPayload(
      {
        schema_version: 1,
        user_progress: {},
        case_attempts: remoteAttempts,
        field_logs: [],
      },
      {
        schema_version: 1,
        user_progress: {},
        case_attempts: localAttempts,
        field_logs: [],
      },
    );

    expect(merged.case_attempts.length).toBe(500);
    // Latest local attempts must all be preserved at the top
    expect(merged.case_attempts[0]?.id).toBe('l-199');
    expect(merged.case_attempts.some((a) => a.id === 'l-0')).toBe(true);
  });
});
