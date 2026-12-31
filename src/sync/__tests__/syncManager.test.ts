import { describe, expect, it, vi } from 'vitest';
import { GistApiError } from '@/sync/gistClient';
import {
  calcBackoffMs,
  syncOnce,
  type SyncDependencies,
  type SyncStorage,
} from '@/sync/syncManager';
import type { SyncPayload } from '@/schemas/progress';

function makeMemoryStorage(initial: Partial<Record<string, string | null>> = {}): SyncStorage {
  const map = new Map<string, string>();
  for (const [k, v] of Object.entries(initial)) {
    if (v) map.set(k, v);
  }
  return {
    getToken: () => map.get('token') ?? null,
    setToken: (v) => (v ? map.set('token', v) : map.delete('token')),
    getGistId: () => map.get('gistId') ?? null,
    setGistId: (v) => (v ? map.set('gistId', v) : map.delete('gistId')),
    getEtag: () => map.get('etag') ?? null,
    setEtag: (v) => (v ? map.set('etag', v) : map.delete('etag')),
    isDirty: () => map.get('dirty') === '1',
    setDirty: (d) => (d ? map.set('dirty', '1') : map.delete('dirty')),
    getLastSyncedAt: () => map.get('last') ?? null,
    setLastSyncedAt: (v) => (v ? map.set('last', v) : map.delete('last')),
  };
}

const LOCAL_SAMPLE: SyncPayload = {
  schema_version: 1,
  user_progress: {
    'm0-01': {
      status: 'completed',
      review_stage: 0,
      next_review_at: '2026-12-30T10:00:00.000Z',
      updated_at: '2026-12-27T10:00:00.000Z',
    },
  },
  case_attempts: [],
  field_logs: [],
};

describe('syncManager (ETag 304/200, 401 stop, cold-start recovery)', () => {
  it('304 Not Modified + dirty local -> immediately calls patchGist without re-merging', async () => {
    const storage = makeMemoryStorage({
      token: 'pat-test',
      gistId: 'gist-1',
      etag: '"etag-old"',
      dirty: '1',
    });
    const onMerged = vi.fn();
    const patchGist = vi.fn().mockResolvedValue({ etag: '"etag-new"' });

    const deps: SyncDependencies = {
      fetchGist: vi.fn().mockResolvedValue({ status: 'not_modified', etag: '"etag-old"' }),
      patchGist,
      findSkillOsGist: vi.fn(),
      createSkillOsGist: vi.fn(),
      isOnline: () => true,
      storage,
    };

    const res = await syncOnce(LOCAL_SAMPLE, onMerged, deps);
    expect(res.status).toBe('synced');
    expect(patchGist).toHaveBeenCalledTimes(1);
    expect(onMerged).not.toHaveBeenCalled();
    expect(storage.getEtag()).toBe('"etag-new"');
    expect(storage.isDirty()).toBe(false);
  });

  it('200 OK -> runs monotonic merge, updates local, and patches Gist', async () => {
    const storage = makeMemoryStorage({
      token: 'pat-test',
      gistId: 'gist-1',
      etag: '"etag-1"',
    });
    const remotePayload: SyncPayload = {
      schema_version: 1,
      user_progress: {
        'm0-02': {
          status: 'mastered',
          review_stage: 2,
          next_review_at: '2027-01-10T10:00:00.000Z',
          updated_at: '2026-12-27T09:00:00.000Z',
        },
      },
      case_attempts: [],
      field_logs: [],
    };

    const onMerged = vi.fn();
    const patchGist = vi.fn().mockResolvedValue({ etag: '"etag-2"' });

    const deps: SyncDependencies = {
      fetchGist: vi.fn().mockResolvedValue({
        status: 'ok',
        payload: remotePayload,
        etag: '"etag-remote"',
      }),
      patchGist,
      findSkillOsGist: vi.fn(),
      createSkillOsGist: vi.fn(),
      isOnline: () => true,
      storage,
    };

    const res = await syncOnce(LOCAL_SAMPLE, onMerged, deps);

    expect(res.status).toBe('synced');
    const mergedResult = onMerged.mock.calls[0]?.[0] as SyncPayload | undefined;
    expect(mergedResult?.user_progress['m0-01']?.status).toBe('completed');
    expect(mergedResult?.user_progress['m0-02']?.status).toBe('mastered');
    expect(patchGist).toHaveBeenCalledTimes(1);
  });

  it('401 auth error stops retries immediately', async () => {
    const storage = makeMemoryStorage({ token: 'bad-token', gistId: 'gist-1' });
    const deps: SyncDependencies = {
      fetchGist: vi
        .fn()
        .mockRejectedValue(new GistApiError('auth', 'Токен недействителен', 401)),
      patchGist: vi.fn(),
      findSkillOsGist: vi.fn(),
      createSkillOsGist: vi.fn(),
      isOnline: () => true,
      storage,
    };

    const res = await syncOnce(LOCAL_SAMPLE, vi.fn(), deps);
    expect(res.status).toBe('error');
    expect(res.stopRetries).toBe(true);
  });

  it('D5 cold-start recovery: empty local + no gistId discovers existing Gist and restores progress', async () => {
    const storage = makeMemoryStorage({ token: 'pat-test' });
    const remotePayload: SyncPayload = {
      schema_version: 1,
      user_progress: {
        'm1-a-01': {
          status: 'mastered',
          review_stage: 1,
          next_review_at: '2027-01-05T10:00:00.000Z',
          updated_at: '2026-12-28T10:00:00.000Z',
        },
      },
      case_attempts: [],
      field_logs: [],
    };

    const onMerged = vi.fn();
    const deps: SyncDependencies = {
      fetchGist: vi.fn().mockResolvedValue({
        status: 'ok',
        payload: remotePayload,
        etag: '"etag-r"',
      }),
      patchGist: vi.fn(),
      findSkillOsGist: vi.fn().mockResolvedValue('gist-existing'),
      createSkillOsGist: vi.fn(),
      isOnline: () => true,
      storage,
    };

    const res = await syncOnce(
      { schema_version: 1, user_progress: {}, case_attempts: [], field_logs: [] },
      onMerged,
      deps,
    );

    expect(res.status).toBe('synced');
    expect(storage.getGistId()).toBe('gist-existing');
    const restored = onMerged.mock.calls[0]?.[0] as SyncPayload | undefined;
    expect(restored?.user_progress['m1-a-01']?.status).toBe('mastered');
  });

  it('calculates exponential backoff with jitter within expected bounds', () => {
    expect(calcBackoffMs(0, () => 0)).toBe(2000);
    expect(calcBackoffMs(1, () => 0.5)).toBe(4500);
    expect(calcBackoffMs(10, () => 1)).toBe(75000);
  });
});
