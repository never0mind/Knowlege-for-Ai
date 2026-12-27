import type { ContentUnit, RetrievalCardSchema, TopicUnit } from '@/schemas/content';
import type { ReviewStage, UnitProgress } from '@/schemas/progress';
import type { z } from 'zod';

export type RetrievalCard = z.infer<typeof RetrievalCardSchema>;

const STAGE_DAYS: Record<ReviewStage, number> = {
  0: 3,
  1: 10,
  2: 30,
  3: 30,
};

export function addDaysIso(fromDate: Date, days: number): string {
  const next = new Date(fromDate.getTime() + days * 24 * 60 * 60 * 1000);
  return next.toISOString();
}

export function getNextReviewIntervalDays(
  stage: ReviewStage,
  isCorrect: boolean,
): { nextStage: ReviewStage; days: number } {
  if (!isCorrect) {
    return { nextStage: stage, days: 1 };
  }
  const nextStage = (stage < 3 ? stage + 1 : 3) as ReviewStage;
  return {
    nextStage,
    days: STAGE_DAYS[stage],
  };
}

export function getUnitRetrievalCards(unit: TopicUnit): RetrievalCard[] {
  if (unit.steps.retrieval_cards && unit.steps.retrieval_cards.length > 0) {
    return unit.steps.retrieval_cards;
  }
  if (unit.steps.retrieval_card) {
    return [unit.steps.retrieval_card];
  }
  return [];
}

export function pickRetrievalCardForStage(
  unit: TopicUnit,
  reviewStage: ReviewStage,
): RetrievalCard | null {
  const cards = getUnitRetrievalCards(unit);
  if (cards.length === 0) return null;
  const idx = Math.min(reviewStage, cards.length - 1);
  return cards[idx] ?? cards[0] ?? null;
}

export interface RetrievalQueueItem {
  unit: TopicUnit;
  progress: UnitProgress;
  card: RetrievalCard;
  isRetryDebt: boolean;
}

/**
 * Дневная очередь повторений: квота 4-5 карточек/день без красных счётчиков долга.
 * Приоритет: 1) needs_far_transfer_retry, 2) просроченные stage 0/1, 3) остальные просроченные.
 */
export function buildDailyRetrievalQueue(
  units: ContentUnit[],
  userProgress: Record<string, UnitProgress>,
  now = new Date(),
  maxQuota = 5,
): RetrievalQueueItem[] {
  const nowMs = now.getTime();
  const candidates: Array<{
    item: RetrievalQueueItem;
    priority: number;
    dueMs: number;
  }> = [];

  for (const unit of units) {
    if (unit.kind !== 'topic') continue;
    const progress = userProgress[unit.id];
    if (!progress) continue;
    if (progress.status !== 'completed' && progress.status !== 'mastered') {
      continue;
    }

    const dueMs = progress.next_review_at
      ? Date.parse(progress.next_review_at)
      : Number.POSITIVE_INFINITY;
    if (!Number.isFinite(dueMs) || dueMs > nowMs) {
      continue;
    }

    const card = pickRetrievalCardForStage(unit, progress.review_stage);
    if (!card) continue;

    const isRetryDebt = Boolean(progress.needs_far_transfer_retry);
    const priority = isRetryDebt
      ? 0
      : progress.review_stage <= 1
        ? 1
        : 2;

    candidates.push({
      item: { unit, progress, card, isRetryDebt },
      priority,
      dueMs,
    });
  }

  candidates.sort((a, b) => {
    if (a.priority !== b.priority) return a.priority - b.priority;
    return a.dueMs - b.dueMs;
  });

  return candidates.slice(0, maxQuota).map((c) => c.item);
}
