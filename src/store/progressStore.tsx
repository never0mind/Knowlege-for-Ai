import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  type BlockExamUnit,
  type ContentUnit,
} from '@/schemas/content';
import {
  type CaseAttempt,
  type Confidence,
  type FieldLog,
  type LessonStepKey,
  type SyncPayload,
  SyncPayloadSchema,
  type UnitProgress,
} from '@/schemas/progress';
import { addDaysIso, getNextReviewIntervalDays } from '@/store/retrieval';
import { mergeSyncPayload } from '@/sync/merge';
import {
  browserSyncStorage,
  calcBackoffMs,
  syncOnce,
  type SyncStatus,
} from '@/sync/syncManager';

const STORAGE_KEY = 'skill-os-progress-v1';

const EMPTY_PAYLOAD: SyncPayload = {
  schema_version: 1,
  user_progress: {},
  case_attempts: [],
  field_logs: [],
};

function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function loadProgressFromStorage(): SyncPayload {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_PAYLOAD;
    const parsed = SyncPayloadSchema.safeParse(JSON.parse(raw));
    if (parsed.success) {
      return parsed.data;
    }
  } catch {
    // Ignore corrupted storage
  }
  return EMPTY_PAYLOAD;
}

function saveProgressToStorage(payload: SyncPayload): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore quota errors
  }
}

function defaultUnitProgress(nowIso: string): UnitProgress {
  return {
    status: 'not_started',
    review_stage: 0,
    next_review_at: null,
    updated_at: nowIso,
  };
}

export interface ExamAnswerRecord {
  questionId: string;
  topicId: string;
  selectedOptionId: string;
  isCorrect: boolean;
  confidence: Confidence;
}

/**
 * Чистые функции переходов State Machine (удобны для unit-тестов без DOM).
 */
export const progressReducers = {
  recordPreChallenge(
    prev: SyncPayload,
    unitId: string,
    optionId: string,
    confidence: Confidence,
    now = new Date(),
  ): SyncPayload {
    const nowIso = now.toISOString();
    const current = prev.user_progress[unitId] ?? defaultUnitProgress(nowIso);
    const nextStatus =
      current.status === 'not_started' ? 'in_progress' : current.status;

    const attempt: CaseAttempt = {
      id: createId('att'),
      unit_id: unitId,
      widget_type: 'pre_challenge',
      confidence,
      payload: { optionId },
      is_correct: true,
      created_at: nowIso,
    };

    return {
      ...prev,
      user_progress: {
        ...prev.user_progress,
        [unitId]: {
          ...current,
          status: nextStatus,
          pre_challenge_choice_id: optionId,
          pre_challenge_confidence: confidence,
          current_step: 'theory',
          step_subindex: 0,
          updated_at: nowIso,
        },
      },
      case_attempts: [attempt, ...prev.case_attempts].slice(0, 500),
    };
  },

  saveStepPosition(
    prev: SyncPayload,
    unitId: string,
    step: LessonStepKey,
    subindex = 0,
    now = new Date(),
  ): SyncPayload {
    const nowIso = now.toISOString();
    const current = prev.user_progress[unitId] ?? defaultUnitProgress(nowIso);
    const nextStatus =
      current.status === 'not_started' ? 'in_progress' : current.status;

    return {
      ...prev,
      user_progress: {
        ...prev.user_progress,
        [unitId]: {
          ...current,
          status: nextStatus,
          current_step: step,
          step_subindex: subindex,
          updated_at: nowIso,
        },
      },
    };
  },

  recordPracticeAttempt(
    prev: SyncPayload,
    unitId: string,
    widgetType: 'P1' | 'P2' | 'P3' | 'P4',
    confidence: Confidence,
    payload: unknown,
    isCorrect: boolean,
    now = new Date(),
  ): SyncPayload {
    const nowIso = now.toISOString();
    const current = prev.user_progress[unitId] ?? defaultUnitProgress(nowIso);
    const nextStatus =
      current.status === 'not_started' ? 'in_progress' : current.status;

    const attempt: CaseAttempt = {
      id: createId('att'),
      unit_id: unitId,
      widget_type: widgetType,
      confidence,
      payload,
      is_correct: isCorrect,
      created_at: nowIso,
    };

    return {
      ...prev,
      user_progress: {
        ...prev.user_progress,
        [unitId]: {
          ...current,
          status: nextStatus,
          updated_at: nowIso,
        },
      },
      case_attempts: [attempt, ...prev.case_attempts].slice(0, 500),
    };
  },

  recordFarTransferOutcome(
    prev: SyncPayload,
    unitId: string,
    outcome: {
      isCorrect: boolean;
      usedBackup: boolean;
      confidence: Confidence;
      payload: unknown;
    },
    now = new Date(),
  ): SyncPayload {
    const nowIso = now.toISOString();
    const current = prev.user_progress[unitId] ?? defaultUnitProgress(nowIso);

    const attempt: CaseAttempt = {
      id: createId('att'),
      unit_id: unitId,
      widget_type: 'far_transfer',
      confidence: outcome.confidence,
      payload: {
        ...(typeof outcome.payload === 'object' && outcome.payload !== null
          ? outcome.payload
          : { value: outcome.payload }),
        usedBackup: outcome.usedBackup,
      },
      is_correct: outcome.isCorrect,
      created_at: nowIso,
    };

    // Primary error before backup: stay in_progress and let UI switch to isomorphic_backup
    if (!outcome.isCorrect && !outcome.usedBackup) {
      return {
        ...prev,
        user_progress: {
          ...prev.user_progress,
          [unitId]: {
            ...current,
            status:
              current.status === 'not_started' ? 'in_progress' : current.status,
            updated_at: nowIso,
          },
        },
        case_attempts: [attempt, ...prev.case_attempts].slice(0, 500),
      };
    }

    // Double error (primary + isomorphic_backup): CR-07 -> completed with needs_far_transfer_retry: true & +1d review
    if (!outcome.isCorrect && outcome.usedBackup) {
      const nextStatus =
        current.status === 'mastered' ? 'mastered' : 'completed';
      return {
        ...prev,
        user_progress: {
          ...prev.user_progress,
          [unitId]: {
            ...current,
            status: nextStatus,
            needs_far_transfer_retry: nextStatus === 'mastered' ? false : true,
            next_review_at: addDaysIso(now, 1),
            current_step: 'summary',
            updated_at: nowIso,
          },
        },
        case_attempts: [attempt, ...prev.case_attempts].slice(0, 500),
      };
    }

    // Solved (either primary or backup)
    const nextStatus =
      current.status === 'mastered' ? 'mastered' : 'completed';
    return {
      ...prev,
      user_progress: {
        ...prev.user_progress,
        [unitId]: {
          ...current,
          status: nextStatus,
          needs_far_transfer_retry: false,
          next_review_at: current.next_review_at ?? addDaysIso(now, 3),
          current_step: 'summary',
          updated_at: nowIso,
        },
      },
      case_attempts: [attempt, ...prev.case_attempts].slice(0, 500),
    };
  },

  recordRetrievalResult(
    prev: SyncPayload,
    unitId: string,
    isCorrect: boolean,
    confidence: Confidence,
    payload: unknown,
    now = new Date(),
  ): SyncPayload {
    const nowIso = now.toISOString();
    const current = prev.user_progress[unitId] ?? defaultUnitProgress(nowIso);
    const { nextStage, days } = getNextReviewIntervalDays(
      current.review_stage,
      isCorrect,
    );

    const attempt: CaseAttempt = {
      id: createId('att'),
      unit_id: unitId,
      widget_type: 'P5',
      confidence,
      payload,
      is_correct: isCorrect,
      created_at: nowIso,
    };

    const nextStatus = isCorrect
      ? 'mastered'
      : current.status === 'not_started'
        ? 'completed'
        : current.status;

    return {
      ...prev,
      user_progress: {
        ...prev.user_progress,
        [unitId]: {
          ...current,
          status: nextStatus,
          review_stage: nextStage,
          needs_far_transfer_retry: isCorrect
            ? false
            : current.needs_far_transfer_retry,
          next_review_at: addDaysIso(now, days),
          updated_at: nowIso,
        },
      },
      case_attempts: [attempt, ...prev.case_attempts].slice(0, 500),
    };
  },

  recordExamResult(
    prev: SyncPayload,
    examUnit: BlockExamUnit,
    answers: ExamAnswerRecord[],
    now = new Date(),
  ): SyncPayload {
    const nowIso = now.toISOString();
    const nextProgress = { ...prev.user_progress };
    const total = answers.length;
    const correctCount = answers.filter((a) => a.isCorrect).length;
    const score = total > 0 ? correctCount / total : 0;
    const passed = score >= examUnit.exam_payload.pass_threshold;

    const avgConfidence = (
      total > 0
        ? Math.min(
            3,
            Math.max(
              1,
              Math.round(
                answers.reduce((acc, a) => acc + a.confidence, 0) / total,
              ),
            ),
          )
        : 2
    ) as Confidence;

    if (examUnit.exam_payload.exam_mode === 'm0_diagnostic') {
      // CR-07: per-topic granular credit: correct && confidence >= 2 -> completed
      const byTopic = new Map<string, ExamAnswerRecord[]>();
      for (const ans of answers) {
        const list = byTopic.get(ans.topicId) ?? [];
        list.push(ans);
        byTopic.set(ans.topicId, list);
      }
      for (const [topicId, topicAnswers] of byTopic.entries()) {
        const allOk = topicAnswers.every(
          (a) => a.isCorrect && a.confidence >= 2,
        );
        if (allOk) {
          const existing = nextProgress[topicId] ?? defaultUnitProgress(nowIso);
          if (existing.status === 'not_started' || existing.status === 'in_progress') {
            nextProgress[topicId] = {
              ...existing,
              status: 'completed',
              next_review_at: existing.next_review_at ?? addDaysIso(now, 3),
              updated_at: nowIso,
            };
          }
        }
      }
    } else if (passed) {
      // CR-07: P6 block_exam upgrades ONLY topics with 0 errors and without pending retry debt
      const errorsByTopic = new Set<string>();
      const seenTopics = new Set<string>();
      for (const ans of answers) {
        seenTopics.add(ans.topicId);
        if (!ans.isCorrect) {
          errorsByTopic.add(ans.topicId);
        }
      }
      for (const topicId of examUnit.exam_payload.mixed_topics) {
        if (seenTopics.has(topicId) && !errorsByTopic.has(topicId)) {
          const existing = nextProgress[topicId] ?? defaultUnitProgress(nowIso);
          if (!existing.needs_far_transfer_retry) {
            nextProgress[topicId] = {
              ...existing,
              status: 'mastered',
              review_stage:
                existing.review_stage === 0 ? 1 : existing.review_stage,
              next_review_at: existing.next_review_at ?? addDaysIso(now, 10),
              updated_at: nowIso,
            };
          }
        }
      }
    }

    const examCurrent =
      nextProgress[examUnit.id] ?? defaultUnitProgress(nowIso);
    nextProgress[examUnit.id] = {
      ...examCurrent,
      status: passed
        ? 'mastered'
        : examCurrent.status === 'not_started'
          ? 'in_progress'
          : examCurrent.status,
      updated_at: nowIso,
    };

    const attempt: CaseAttempt = {
      id: createId('att'),
      unit_id: examUnit.id,
      widget_type: 'P6',
      confidence: avgConfidence,
      payload: { score, passed, answers },
      is_correct: passed,
      created_at: nowIso,
    };

    return {
      ...prev,
      user_progress: nextProgress,
      case_attempts: [attempt, ...prev.case_attempts].slice(0, 500),
    };
  },

  saveChatInsight(
    prev: SyncPayload,
    unitId: string,
    insight: string,
    now = new Date(),
  ): SyncPayload {
    const nowIso = now.toISOString();
    const current = prev.user_progress[unitId] ?? defaultUnitProgress(nowIso);
    return {
      ...prev,
      user_progress: {
        ...prev.user_progress,
        [unitId]: {
          ...current,
          chat_insight: insight.trim(),
          updated_at: nowIso,
        },
      },
    };
  },

  addFieldLog(
    prev: SyncPayload,
    input: Omit<FieldLog, 'id' | 'created_at'>,
    missionUnitId?: string,
    now = new Date(),
  ): SyncPayload {
    const nowIso = now.toISOString();
    const log: FieldLog = {
      ...input,
      id: createId('log'),
      created_at: nowIso,
    };
    const nextProgress = { ...prev.user_progress };
    if (missionUnitId) {
      const current =
        nextProgress[missionUnitId] ?? defaultUnitProgress(nowIso);
      nextProgress[missionUnitId] = {
        ...current,
        status: 'completed',
        updated_at: nowIso,
      };
    }

    return {
      ...prev,
      user_progress: nextProgress,
      field_logs: [log, ...prev.field_logs],
    };
  },
};

interface ProgressContextValue {
  payload: SyncPayload;
  getUnitProgress: (unitId: string) => UnitProgress | undefined;
  isDependencyMet: (unit: ContentUnit) => boolean;
  recordPreChallenge: (
    unitId: string,
    optionId: string,
    confidence: Confidence,
  ) => void;
  saveStepPosition: (
    unitId: string,
    step: LessonStepKey,
    subindex?: number,
  ) => void;
  recordPracticeAttempt: (
    unitId: string,
    widgetType: 'P1' | 'P2' | 'P3' | 'P4',
    confidence: Confidence,
    payload: unknown,
    isCorrect: boolean,
  ) => void;
  recordFarTransferOutcome: (
    unitId: string,
    outcome: {
      isCorrect: boolean;
      usedBackup: boolean;
      confidence: Confidence;
      payload: unknown;
    },
  ) => void;
  recordRetrievalResult: (
    unitId: string,
    isCorrect: boolean,
    confidence: Confidence,
    payload: unknown,
  ) => void;
  recordExamResult: (
    examUnit: BlockExamUnit,
    answers: ExamAnswerRecord[],
  ) => void;
  saveChatInsight: (unitId: string, insight: string) => void;
  addFieldLog: (
    input: Omit<FieldLog, 'id' | 'created_at'>,
    missionUnitId?: string,
  ) => void;
  replacePayload: (next: SyncPayload) => void;
  syncStatus: SyncStatus;
  syncError: string | null;
  lastSyncedAt: string | null;
  gistId: string | null;
  hasToken: boolean;
  triggerSync: () => Promise<void>;
  connectGist: (token: string, manualGistId?: string) => Promise<void>;
  disconnectGist: () => void;
  exportBackup: () => string;
  importBackup: (jsonText: string) => { ok: boolean; message: string };
}

const ProgressContext = createContext<ProgressContextValue | null>(null);

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [payload, setPayload] = useState<SyncPayload>(() =>
    loadProgressFromStorage(),
  );
  const payloadRef = useRef(payload);
  payloadRef.current = payload;

  const [hasToken, setHasToken] = useState(() =>
    Boolean(browserSyncStorage.getToken()),
  );
  const [gistId, setGistId] = useState<string | null>(() =>
    browserSyncStorage.getGistId(),
  );
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(() =>
    browserSyncStorage.getLastSyncedAt(),
  );
  const [syncError, setSyncError] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(() => {
    if (!browserSyncStorage.getToken()) return 'unconfigured';
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return 'offline';
    }
    return browserSyncStorage.isDirty() ? 'pending' : 'synced';
  });

  const retryCountRef = useRef(0);
  const debounceTimerRef = useRef<number | null>(null);
  const retryTimerRef = useRef<number | null>(null);
  const inFlightRef = useRef(false);

  const clearTimers = useCallback(() => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    if (retryTimerRef.current !== null) {
      window.clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
  }, []);

  const runSync = useCallback(async () => {
    if (inFlightRef.current) return;
    if (!browserSyncStorage.getToken()) {
      setSyncStatus('unconfigured');
      return;
    }

    inFlightRef.current = true;
    setSyncStatus('syncing');
    setSyncError(null);

    try {
      const outcome = await syncOnce(payloadRef.current, (merged) => {
        payloadRef.current = merged;
        saveProgressToStorage(merged);
        setPayload(merged);
      });

      setGistId(browserSyncStorage.getGistId());
      if (outcome.syncedAt) {
        setLastSyncedAt(outcome.syncedAt);
      }

      if (outcome.status === 'synced') {
        retryCountRef.current = 0;
        setSyncStatus('synced');
      } else if (outcome.status === 'offline') {
        setSyncStatus('offline');
      } else if (outcome.status === 'unconfigured') {
        setSyncStatus('unconfigured');
      } else {
        setSyncStatus('error');
        setSyncError(outcome.errorMessage ?? 'Ошибка синхронизации');
        if (!outcome.stopRetries) {
          const delay = calcBackoffMs(retryCountRef.current);
          retryCountRef.current += 1;
          retryTimerRef.current = window.setTimeout(() => {
            void runSync();
          }, delay);
        }
      }
    } finally {
      inFlightRef.current = false;
    }
  }, []);

  const scheduleDebouncedSync = useCallback(() => {
    if (!browserSyncStorage.getToken()) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setSyncStatus('offline');
      return;
    }
    setSyncStatus('pending');
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
    }
    debounceTimerRef.current = window.setTimeout(() => {
      void runSync();
    }, 2500);
  }, [runSync]);

  useEffect(() => {
    if (browserSyncStorage.getToken()) {
      void runSync();
    }
    const handleOnline = () => {
      if (browserSyncStorage.getToken()) {
        void runSync();
      }
    };
    const handleOffline = () => {
      if (browserSyncStorage.getToken()) {
        setSyncStatus('offline');
      }
    };
    const handleVisibility = () => {
      if (
        document.visibilityState === 'visible' &&
        browserSyncStorage.getToken() &&
        browserSyncStorage.isDirty()
      ) {
        void runSync();
      }
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      clearTimers();
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [runSync, clearTimers]);

  const updatePayload = useCallback(
    (updater: (prev: SyncPayload) => SyncPayload) => {
      setPayload((prev) => {
        const next = updater(prev);
        payloadRef.current = next;
        saveProgressToStorage(next);
        return next;
      });
      browserSyncStorage.setDirty(true);
      scheduleDebouncedSync();
    },
    [scheduleDebouncedSync],
  );

  const connectGist = useCallback(
    async (token: string, manualGistId?: string) => {
      clearTimers();
      retryCountRef.current = 0;
      const cleanToken = token.trim();
      const cleanGistId = manualGistId?.trim() || null;
      browserSyncStorage.setToken(cleanToken);
      browserSyncStorage.setGistId(cleanGistId);
      browserSyncStorage.setEtag(null);
      setHasToken(Boolean(cleanToken));
      setGistId(cleanGistId);
      await runSync();
    },
    [clearTimers, runSync],
  );

  const disconnectGist = useCallback(() => {
    clearTimers();
    browserSyncStorage.setToken(null);
    browserSyncStorage.setGistId(null);
    browserSyncStorage.setEtag(null);
    browserSyncStorage.setDirty(false);
    setHasToken(false);
    setGistId(null);
    setSyncError(null);
    setSyncStatus('unconfigured');
  }, [clearTimers]);

  const exportBackup = useCallback(
    () => JSON.stringify(payloadRef.current, null, 2),
    [],
  );

  const importBackup = useCallback(
    (jsonText: string): { ok: boolean; message: string } => {
      let raw: unknown;
      try {
        raw = JSON.parse(jsonText);
      } catch {
        return { ok: false, message: 'Файл не является корректным JSON' };
      }
      const parsed = SyncPayloadSchema.safeParse(raw);
      if (!parsed.success) {
        return {
          ok: false,
          message: 'Структура JSON не соответствует формату Skill OS',
        };
      }
      const merged = mergeSyncPayload(parsed.data, payloadRef.current);
      payloadRef.current = merged;
      saveProgressToStorage(merged);
      setPayload(merged);
      browserSyncStorage.setDirty(true);
      scheduleDebouncedSync();
      return {
        ok: true,
        message: `Импортировано и объединено тем: ${Object.keys(merged.user_progress).length}`,
      };
    },
    [scheduleDebouncedSync],
  );

  const getUnitProgress = useCallback(
    (unitId: string) => payload.user_progress[unitId],
    [payload.user_progress],
  );

  const isDependencyMet = useCallback(
    (unit: ContentUnit) => {
      if (unit.depends_on.length === 0) return true;
      return unit.depends_on.every((depId) => {
        const st = payload.user_progress[depId]?.status;
        return st === 'completed' || st === 'mastered';
      });
    },
    [payload.user_progress],
  );

  const value = useMemo<ProgressContextValue>(
    () => ({
      payload,
      getUnitProgress,
      isDependencyMet,
      recordPreChallenge: (unitId, optionId, confidence) =>
        updatePayload((p) =>
          progressReducers.recordPreChallenge(p, unitId, optionId, confidence),
        ),
      saveStepPosition: (unitId, step, subindex) =>
        updatePayload((p) =>
          progressReducers.saveStepPosition(p, unitId, step, subindex),
        ),
      recordPracticeAttempt: (
        unitId,
        widgetType,
        confidence,
        attemptPayload,
        isCorrect,
      ) =>
        updatePayload((p) =>
          progressReducers.recordPracticeAttempt(
            p,
            unitId,
            widgetType,
            confidence,
            attemptPayload,
            isCorrect,
          ),
        ),
      recordFarTransferOutcome: (unitId, outcome) =>
        updatePayload((p) =>
          progressReducers.recordFarTransferOutcome(p, unitId, outcome),
        ),
      recordRetrievalResult: (unitId, isCorrect, confidence, attemptPayload) =>
        updatePayload((p) =>
          progressReducers.recordRetrievalResult(
            p,
            unitId,
            isCorrect,
            confidence,
            attemptPayload,
          ),
        ),
      recordExamResult: (examUnit, answers) =>
        updatePayload((p) =>
          progressReducers.recordExamResult(p, examUnit, answers),
        ),
      saveChatInsight: (unitId, insight) =>
        updatePayload((p) =>
          progressReducers.saveChatInsight(p, unitId, insight),
        ),
      addFieldLog: (input, missionUnitId) =>
        updatePayload((p) =>
          progressReducers.addFieldLog(p, input, missionUnitId),
        ),
      replacePayload: (next) => {
        payloadRef.current = next;
        saveProgressToStorage(next);
        setPayload(next);
      },
      syncStatus,
      syncError,
      lastSyncedAt,
      gistId,
      hasToken,
      triggerSync: runSync,
      connectGist,
      disconnectGist,
      exportBackup,
      importBackup,
    }),
    [
      payload,
      getUnitProgress,
      isDependencyMet,
      updatePayload,
      syncStatus,
      syncError,
      lastSyncedAt,
      gistId,
      hasToken,
      runSync,
      connectGist,
      disconnectGist,
      exportBackup,
      importBackup,
    ],
  );

  return (
    <ProgressContext.Provider value={value}>
      {children}
    </ProgressContext.Provider>
  );
}

export function useProgress() {
  const ctx = useContext(ProgressContext);
  if (!ctx) {
    throw new Error('useProgress must be used inside ProgressProvider');
  }
  return ctx;
}
