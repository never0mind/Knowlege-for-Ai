import type { SyncPayload } from '@/schemas/progress';
import {
  GistApiError,
  createSkillOsGist,
  fetchGist,
  findSkillOsGist,
  patchGist,
} from '@/sync/gistClient';
import { mergeSyncPayload } from '@/sync/merge';

export type SyncStatus =
  | 'unconfigured'
  | 'synced'
  | 'pending'
  | 'syncing'
  | 'offline'
  | 'error';

const TOKEN_KEY = 'skill-os-gist-token';
const GIST_ID_KEY = 'skill-os-gist-id';
const ETAG_KEY = 'skill-os-gist-etag';
const DIRTY_KEY = 'skill-os-sync-dirty';
const LAST_SYNC_KEY = 'skill-os-last-synced';

export interface SyncStorage {
  getToken: () => string | null;
  setToken: (token: string | null) => void;
  getGistId: () => string | null;
  setGistId: (id: string | null) => void;
  getEtag: () => string | null;
  setEtag: (etag: string | null) => void;
  isDirty: () => boolean;
  setDirty: (dirty: boolean) => void;
  getLastSyncedAt: () => string | null;
  setLastSyncedAt: (iso: string | null) => void;
}

function safeGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key: string, val: string | null): void {
  try {
    if (val === null || val === '') {
      window.localStorage.removeItem(key);
    } else {
      window.localStorage.setItem(key, val);
    }
  } catch {
    // Ignore storage errors
  }
}

export const browserSyncStorage: SyncStorage = {
  getToken: () => safeGet(TOKEN_KEY),
  setToken: (v) => safeSet(TOKEN_KEY, v),
  getGistId: () => safeGet(GIST_ID_KEY),
  setGistId: (v) => safeSet(GIST_ID_KEY, v),
  getEtag: () => safeGet(ETAG_KEY),
  setEtag: (v) => safeSet(ETAG_KEY, v),
  isDirty: () => safeGet(DIRTY_KEY) === '1',
  setDirty: (d) => safeSet(DIRTY_KEY, d ? '1' : null),
  getLastSyncedAt: () => safeGet(LAST_SYNC_KEY),
  setLastSyncedAt: (v) => safeSet(LAST_SYNC_KEY, v),
};

export interface SyncDependencies {
  fetchGist: typeof fetchGist;
  patchGist: typeof patchGist;
  findSkillOsGist: typeof findSkillOsGist;
  createSkillOsGist: typeof createSkillOsGist;
  isOnline: () => boolean;
  storage: SyncStorage;
}

export const defaultSyncDeps: SyncDependencies = {
  fetchGist,
  patchGist,
  findSkillOsGist,
  createSkillOsGist,
  isOnline: () =>
    typeof navigator === 'undefined' ? true : navigator.onLine !== false,
  storage: browserSyncStorage,
};

export interface SyncOutcome {
  status: SyncStatus;
  gistId?: string | null;
  syncedAt?: string;
  errorMessage?: string;
  stopRetries: boolean;
}

export function calcBackoffMs(attempt: number, randomFn = Math.random): number {
  const base = Math.min(60000, 2000 * 2 ** Math.min(attempt, 5));
  const jitter = Math.round(base * 0.25 * randomFn());
  return base + jitter;
}

/**
 * Полный цикл синхронизации (SPEC.md):
 * GET (If-None-Match: ETag) -> 304 (PATCH если dirty) | 200 (Zod -> merge -> PATCH).
 */
export async function syncOnce(
  localPayload: SyncPayload,
  onMerged: (merged: SyncPayload) => void,
  deps: SyncDependencies = defaultSyncDeps,
): Promise<SyncOutcome> {
  const token = deps.storage.getToken();
  if (!token) {
    return { status: 'unconfigured', stopRetries: true };
  }

  if (!deps.isOnline()) {
    return { status: 'offline', stopRetries: false };
  }

  try {
    let gistId = deps.storage.getGistId();

    if (!gistId) {
      gistId = await deps.findSkillOsGist(token);
      if (gistId) {
        deps.storage.setGistId(gistId);
      } else {
        const created = await deps.createSkillOsGist(token, localPayload);
        const syncedAt = new Date().toISOString();
        deps.storage.setGistId(created.gistId);
        deps.storage.setEtag(created.etag);
        deps.storage.setDirty(false);
        deps.storage.setLastSyncedAt(syncedAt);
        return {
          status: 'synced',
          gistId: created.gistId,
          syncedAt,
          stopRetries: true,
        };
      }
    }

    const etag = deps.storage.getEtag();
    const dirty = deps.storage.isDirty();
    const fetchRes = await deps.fetchGist(token, gistId, etag);

    if (fetchRes.status === 'not_modified') {
      if (dirty) {
        const patched = await deps.patchGist(token, gistId, localPayload);
        deps.storage.setEtag(patched.etag);
        deps.storage.setDirty(false);
      } else if (fetchRes.etag) {
        deps.storage.setEtag(fetchRes.etag);
      }
      const syncedAt = new Date().toISOString();
      deps.storage.setLastSyncedAt(syncedAt);
      return { status: 'synced', gistId, syncedAt, stopRetries: true };
    }

    // 200 OK
    const merged = fetchRes.payload
      ? mergeSyncPayload(fetchRes.payload, localPayload)
      : localPayload;

    onMerged(merged);

    const needsPatch =
      dirty ||
      !fetchRes.payload ||
      JSON.stringify(merged) !== JSON.stringify(fetchRes.payload);

    if (needsPatch) {
      const patched = await deps.patchGist(token, gistId, merged);
      deps.storage.setEtag(patched.etag);
    } else {
      deps.storage.setEtag(fetchRes.etag);
    }

    deps.storage.setDirty(false);
    const syncedAt = new Date().toISOString();
    deps.storage.setLastSyncedAt(syncedAt);
    return { status: 'synced', gistId, syncedAt, stopRetries: true };
  } catch (err) {
    if (err instanceof GistApiError) {
      const stopRetries =
        err.code === 'auth' ||
        err.code === 'not_found' ||
        err.code === 'invalid_payload';
      return {
        status: 'error',
        errorMessage: err.message,
        stopRetries,
      };
    }
    return {
      status: 'error',
      errorMessage: 'Непредвиденная ошибка синхронизации',
      stopRetries: false,
    };
  }
}
