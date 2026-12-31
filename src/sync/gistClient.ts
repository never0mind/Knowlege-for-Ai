import { SyncPayloadSchema, type SyncPayload } from '@/schemas/progress';

export const GIST_FILENAME = 'skill-os-progress.json';
export const GIST_MARKER = '[skill-os-sync-v1]';
export const GIST_DESCRIPTION = `Skill OS Progress ${GIST_MARKER}`;
const REQUEST_TIMEOUT_MS = 9000;
const API_BASE = 'https://api.github.com/gists';

export type GistErrorCode =
  | 'auth'
  | 'not_found'
  | 'rate_limit'
  | 'timeout'
  | 'network'
  | 'invalid_payload'
  | 'server';

export class GistApiError extends Error {
  constructor(
    public readonly code: GistErrorCode,
    message: string,
    public readonly httpStatus?: number,
  ) {
    super(message);
    this.name = 'GistApiError';
  }
}

function authHeaders(token: string, extra?: Record<string, string>): HeadersInit {
  return {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${token.trim()}`,
    'X-GitHub-Api-Version': '2022-11-28',
    ...extra,
  };
}

async function requestWithTimeout(
  url: string,
  init: RequestInit,
): Promise<Response> {
  const controller = new AbortController();
  const timer = globalThis.setTimeout(
    () => controller.abort(),
    REQUEST_TIMEOUT_MS,
  );
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new GistApiError(
        'timeout',
        'Таймаут 9 с: GitHub API не ответил вовремя',
      );
    }
    throw new GistApiError(
      'network',
      'Сетевая ошибка при обращении к api.github.com',
    );
  } finally {
    globalThis.clearTimeout(timer);
  }
}

function throwForHttpStatus(res: Response): never {
  if (res.status === 401 || res.status === 403) {
    const remaining = res.headers.get('x-ratelimit-remaining');
    if (res.status === 403 && remaining === '0') {
      throw new GistApiError(
        'rate_limit',
        'Превышен лимит запросов GitHub API',
        403,
      );
    }
    throw new GistApiError(
      'auth',
      'Токен недействителен или нет прав Gists (Read and write)',
      res.status,
    );
  }
  if (res.status === 404) {
    throw new GistApiError(
      'not_found',
      'Указанный Gist не найден (проверьте gist_id)',
      404,
    );
  }
  if (res.status === 429) {
    throw new GistApiError('rate_limit', 'Слишком много запросов к GitHub', 429);
  }
  throw new GistApiError(
    'server',
    `GitHub API вернул HTTP ${res.status}`,
    res.status,
  );
}

export type FetchGistResult =
  | { status: 'not_modified'; etag: string | null }
  | { status: 'ok'; payload: SyncPayload | null; etag: string | null };

interface RawGistFile {
  content?: string;
  truncated?: boolean;
  raw_url?: string;
}

interface RawGistResponse {
  id: string;
  description?: string | null;
  files?: Record<string, RawGistFile | undefined>;
}

export async function fetchGist(
  token: string,
  gistId: string,
  etag?: string | null,
): Promise<FetchGistResult> {
  const headers = authHeaders(
    token,
    etag ? { 'If-None-Match': etag } : undefined,
  );
  const res = await requestWithTimeout(`${API_BASE}/${encodeURIComponent(gistId)}`, {
    method: 'GET',
    headers,
  });

  if (res.status === 304) {
    return {
      status: 'not_modified',
      etag: res.headers.get('etag') ?? etag ?? null,
    };
  }

  if (!res.ok) {
    throwForHttpStatus(res);
  }

  const nextEtag = res.headers.get('etag');
  const data = (await res.json()) as RawGistResponse;
  const file = data.files?.[GIST_FILENAME];
  if (!file || typeof file.content !== 'string') {
    return { status: 'ok', payload: null, etag: nextEtag };
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(file.content);
  } catch {
    throw new GistApiError(
      'invalid_payload',
      'Повреждённый JSON в удалённом Gist',
    );
  }

  const validated = SyncPayloadSchema.safeParse(parsedJson);
  if (!validated.success) {
    throw new GistApiError(
      'invalid_payload',
      'Формат прогресса в Gist не прошёл Zod-проверку',
    );
  }

  return { status: 'ok', payload: validated.data, etag: nextEtag };
}

export async function patchGist(
  token: string,
  gistId: string,
  payload: SyncPayload,
): Promise<{ etag: string | null }> {
  const res = await requestWithTimeout(`${API_BASE}/${encodeURIComponent(gistId)}`, {
    method: 'PATCH',
    headers: authHeaders(token, { 'Content-Type': 'application/json' }),
    body: JSON.stringify({
      description: GIST_DESCRIPTION,
      files: {
        [GIST_FILENAME]: {
          content: JSON.stringify(payload, null, 2),
        },
      },
    }),
  });

  if (!res.ok) {
    throwForHttpStatus(res);
  }

  return { etag: res.headers.get('etag') };
}

export async function findSkillOsGist(token: string): Promise<string | null> {
  const res = await requestWithTimeout(`${API_BASE}?per_page=30`, {
    method: 'GET',
    headers: authHeaders(token),
  });

  if (!res.ok) {
    throwForHttpStatus(res);
  }

  const list = (await res.json()) as RawGistResponse[];
  const matched = list.find(
    (g) =>
      (typeof g.description === 'string' &&
        g.description.includes(GIST_MARKER)) ||
      Boolean(g.files?.[GIST_FILENAME]),
  );
  return matched?.id ?? null;
}

export async function createSkillOsGist(
  token: string,
  payload: SyncPayload,
): Promise<{ gistId: string; etag: string | null }> {
  const res = await requestWithTimeout(API_BASE, {
    method: 'POST',
    headers: authHeaders(token, { 'Content-Type': 'application/json' }),
    body: JSON.stringify({
      description: GIST_DESCRIPTION,
      public: false,
      files: {
        [GIST_FILENAME]: {
          content: JSON.stringify(payload, null, 2),
        },
      },
    }),
  });

  if (!res.ok) {
    throwForHttpStatus(res);
  }

  const created = (await res.json()) as RawGistResponse;
  return {
    gistId: created.id,
    etag: res.headers.get('etag'),
  };
}
