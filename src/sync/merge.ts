import type {
  SyncPayload,
  UnitProgress,
  UnitStatus,
} from '@/schemas/progress';

const STATUS_RANK: Record<UnitStatus, number> = {
  not_started: 0,
  in_progress: 1,
  completed: 2,
  mastered: 3,
};

function maxStatus(a: UnitStatus, b: UnitStatus): UnitStatus {
  return STATUS_RANK[a] >= STATUS_RANK[b] ? a : b;
}

function maxReviewStage(
  a: UnitProgress['review_stage'],
  b: UnitProgress['review_stage'],
): UnitProgress['review_stage'] {
  return a >= b ? a : b;
}

/**
 * Монотонное слияние прогресса по одной теме (CR-07):
 * старый кэш с оффлайн-устройства не может откатить completed/mastered в in_progress.
 */
export function mergeUnitProgress(
  remote: UnitProgress,
  local: UnitProgress,
): UnitProgress {
  const localTime = Date.parse(local.updated_at) || 0;
  const remoteTime = Date.parse(remote.updated_at) || 0;
  const newer = localTime >= remoteTime ? local : remote;
  const older = localTime >= remoteTime ? remote : local;

  const mergedStatus = maxStatus(remote.status, local.status);
  const mergedStage = maxReviewStage(remote.review_stage, local.review_stage);

  // If newer record cleared needs_far_transfer_retry, keep false; if mergedStatus is mastered, retry is resolved
  const needsRetry =
    mergedStatus === 'mastered'
      ? false
      : newer.needs_far_transfer_retry ?? older.needs_far_transfer_retry;

  return {
    status: mergedStatus,
    review_stage: mergedStage,
    chat_insight: newer.chat_insight || older.chat_insight,
    next_review_at: newer.next_review_at ?? older.next_review_at,
    updated_at: newer.updated_at,
    current_step: newer.current_step ?? older.current_step,
    step_subindex: newer.step_subindex ?? older.step_subindex,
    pre_challenge_choice_id:
      newer.pre_challenge_choice_id ?? older.pre_challenge_choice_id,
    pre_challenge_confidence:
      newer.pre_challenge_confidence ?? older.pre_challenge_confidence,
    needs_far_transfer_retry: needsRetry,
  };
}

/**
 * Слияние полного состояния для Gist Sync и JSON-бэкапа (D6 + CR-07).
 */
export function mergeSyncPayload(
  remote: SyncPayload,
  local: SyncPayload,
): SyncPayload {
  const mergedProgress: Record<string, UnitProgress> = {};
  const allUnitIds = new Set([
    ...Object.keys(remote.user_progress),
    ...Object.keys(local.user_progress),
  ]);

  for (const unitId of allUnitIds) {
    const r = remote.user_progress[unitId];
    const l = local.user_progress[unitId];
    if (r && l) {
      mergedProgress[unitId] = mergeUnitProgress(r, l);
    } else if (r) {
      mergedProgress[unitId] = r;
    } else if (l) {
      mergedProgress[unitId] = l;
    }
  }

  // Union case_attempts by id, sort desc by created_at, then rotate to 500 (D6)
  const attemptsMap = new Map(
    remote.case_attempts.map((a) => [a.id, a]),
  );
  for (const attempt of local.case_attempts) {
    if (!attemptsMap.has(attempt.id)) {
      attemptsMap.set(attempt.id, attempt);
    }
  }
  const mergedAttempts = Array.from(attemptsMap.values())
    .sort((a, b) => (Date.parse(b.created_at) || 0) - (Date.parse(a.created_at) || 0))
    .slice(0, 500);

  // Union field_logs by id, sort desc by created_at
  const logsMap = new Map(remote.field_logs.map((l) => [l.id, l]));
  for (const log of local.field_logs) {
    if (!logsMap.has(log.id)) {
      logsMap.set(log.id, log);
    }
  }
  const mergedLogs = Array.from(logsMap.values()).sort(
    (a, b) => (Date.parse(b.created_at) || 0) - (Date.parse(a.created_at) || 0),
  );

  return {
    schema_version: 1,
    user_progress: mergedProgress,
    case_attempts: mergedAttempts,
    field_logs: mergedLogs,
  };
}
