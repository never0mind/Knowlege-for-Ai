import { z } from 'zod';

/**
 * Zod-схема состояния пользователя для Private Gist Sync и JSON-бэкапа (SPEC.md).
 */

export const UnitStatusSchema = z.enum([
  'not_started',
  'in_progress',
  'completed',
  'mastered',
]);

export const ReviewStageSchema = z.union([
  z.literal(0),
  z.literal(1),
  z.literal(2),
  z.literal(3),
]);

export const ConfidenceSchema = z.union([
  z.literal(1),
  z.literal(2),
  z.literal(3),
]);

export const LessonStepKeySchema = z.enum([
  'pre_challenge',
  'theory',
  'practice',
  'far_transfer',
  'summary',
]);

export const UnitProgressSchema = z.object({
  status: UnitStatusSchema,
  review_stage: ReviewStageSchema,
  chat_insight: z.string().optional(),
  next_review_at: z.string().nullable(),
  updated_at: z.string(),
  current_step: LessonStepKeySchema.optional(),
  step_subindex: z.number().int().nonnegative().optional(),
  pre_challenge_choice_id: z.string().optional(),
  pre_challenge_confidence: ConfidenceSchema.optional(),
  needs_far_transfer_retry: z.boolean().optional(),
});

export const CaseAttemptSchema = z.object({
  id: z.string().min(1),
  unit_id: z.string().min(1),
  widget_type: z.enum([
    'P1',
    'P2',
    'P3',
    'P4',
    'P5',
    'P6',
    'pre_challenge',
    'far_transfer',
  ]),
  confidence: ConfidenceSchema,
  payload: z.unknown(),
  is_correct: z.boolean(),
  created_at: z.string(),
});

export const FieldLogSchema = z.object({
  id: z.string().min(1),
  module_id: z.string().min(1),
  block_id: z.string().min(1),
  context_tag: z.string().min(1),
  action_note: z.string().min(1),
  real_outcome: z.string(),
  created_at: z.string(),
});

export const SyncPayloadSchema = z.object({
  schema_version: z.literal(1),
  user_progress: z.record(z.string(), UnitProgressSchema),
  case_attempts: z.array(CaseAttemptSchema),
  field_logs: z.array(FieldLogSchema),
});

export type LessonStepKey = z.infer<typeof LessonStepKeySchema>;
export type UnitStatus = z.infer<typeof UnitStatusSchema>;
export type ReviewStage = z.infer<typeof ReviewStageSchema>;
export type Confidence = z.infer<typeof ConfidenceSchema>;
export type UnitProgress = z.infer<typeof UnitProgressSchema>;
export type CaseAttempt = z.infer<typeof CaseAttemptSchema>;
export type FieldLog = z.infer<typeof FieldLogSchema>;
export type SyncPayload = z.infer<typeof SyncPayloadSchema>;
