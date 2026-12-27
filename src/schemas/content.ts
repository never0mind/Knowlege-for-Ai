import { z } from 'zod';

/**
 * Единый Zod-контракт контента Skill OS (SPEC.md + CR-01..CR-06).
 * Владелец файла: Агент-Разработчик.
 */

export const UnitDepthSchema = z.enum(['core', 'deep']);
export const UnitStabilitySchema = z.enum(['evergreen', 'ephemeral']);
export const UnitFormatSchema = z.enum(['micro', 'standard']);
export const DeviceFitSchema = z.enum(['mobile_quick', 'desktop_deep', 'both']);
export const AiChatRoleSchema = z.enum([
  'AI Tutor',
  'AI Coach',
  'AI Simulator',
  'AI Student',
]);

/* -------------------------------------------------------------------------- */
/* P1: Декларативный движок ползунков (CR-01 + D4)                            */
/* -------------------------------------------------------------------------- */

export const P1ModelIdSchema = z.enum([
  'gross_margin_unit',
  'cac_ltv_payback',
  'cep_reach_duplication',
  'binet_brand_activation',
  'incrementality_iroas',
  'wtp_elasticity_tiers',
  'custom_formula',
]);

export const P1SliderParamSchema = z
  .object({
    key: z.string().min(1).regex(/^[a-zA-Z_][a-zA-Z0-9_]*$/),
    label: z.string().min(1),
    unit: z.string().optional(),
    min: z.number().finite(),
    max: z.number().finite(),
    step: z.number().positive().finite(),
    default_value: z.number().finite(),
  })
  .refine((s) => s.min < s.max, {
    message: 'min must be strictly less than max',
  })
  .refine((s) => s.default_value >= s.min && s.default_value <= s.max, {
    message: 'default_value must be within [min, max]',
  });

export const P1GoalSchema = z.object({
  description: z.string().min(1),
  metric_key: z.string().min(1),
  operator: z.enum(['>=', '<=', '>', '<']),
  target_value: z.number().finite(),
  success_feedback: z.string().min(1),
});

export const P1CustomFormulaSchema = z.object({
  kpis: z
    .array(
      z.object({
        key: z.string().min(1).regex(/^[a-zA-Z_][a-zA-Z0-9_]*$/),
        label: z.string().min(1),
        expression: z.string().min(1),
        unit: z.string().optional(),
        precision: z.number().int().min(0).max(4).optional(),
      }),
    )
    .min(1),
  series_x_label: z.string().optional(),
  series_points: z
    .array(
      z.object({
        label: z.string().min(1),
        expression: z.string().min(1),
      }),
    )
    .optional(),
});

export const P1SliderWidgetSchema = z
  .object({
    id: z.string().min(1),
    type: z.literal('P1'),
    title: z.string().min(1),
    prompt: z.string().min(1),
    model_id: P1ModelIdSchema,
    sliders: z.array(P1SliderParamSchema).min(1).max(5),
    constants: z.record(z.string(), z.number().finite()).optional(),
    custom_formula: P1CustomFormulaSchema.optional(),
    optional: z.boolean().optional(),
    just_in_time_hint: z.string().min(1).optional(),
    goal: P1GoalSchema,
  })
  .superRefine((w, ctx) => {
    const keys = new Set<string>();
    for (const slider of w.sliders) {
      if (keys.has(slider.key)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Duplicate slider key "${slider.key}"`,
          path: ['sliders'],
        });
      }
      keys.add(slider.key);
    }
    if (w.model_id === 'custom_formula' && !w.custom_formula) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'custom_formula is required when model_id is "custom_formula"',
        path: ['custom_formula'],
      });
    }
  });

/* -------------------------------------------------------------------------- */
/* P2, P3, P4: Декларативные виджеты практики (CR-05)                         */
/* -------------------------------------------------------------------------- */

export const ContrastiveItemSchema = z.object({
  label: z.string().min(1),
  summary: z.string().min(1),
  bullets: z.array(z.string().min(1)).optional(),
  metrics: z
    .array(
      z.object({
        label: z.string().min(1),
        value: z.string().min(1),
      }),
    )
    .optional(),
});

export const P2ContrastiveWidgetSchema = z
  .object({
    id: z.string().min(1),
    type: z.literal('P2'),
    title: z.string().min(1),
    item_a: ContrastiveItemSchema,
    item_b: ContrastiveItemSchema,
    question: z.string().min(1),
    options: z
      .array(
        z.object({
          id: z.string().min(1),
          label: z.string().min(1),
        }),
      )
      .min(2)
      .max(5),
    correct_id: z.string().min(1),
    explanations: z.record(z.string(), z.string().min(1)),
    key_difference: z.string().min(1).optional(),
    optional: z.boolean().optional(),
    just_in_time_hint: z.string().min(1).optional(),
  })
  .superRefine((w, ctx) => {
    const optionIds = new Set(w.options.map((o) => o.id));
    if (!optionIds.has(w.correct_id)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `correct_id "${w.correct_id}" must match one of options`,
        path: ['correct_id'],
      });
    }
    for (const opt of w.options) {
      if (!w.explanations[opt.id]) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Missing explanation for option "${opt.id}"`,
          path: ['explanations'],
        });
      }
    }
  });

export const P3BugHuntSegmentSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1),
  is_bug: z.boolean(),
  bug_label: z.string().min(1).optional(),
  explanation: z.string().min(1),
});

export const P3BugHuntWidgetSchema = z
  .object({
    id: z.string().min(1),
    type: z.literal('P3'),
    title: z.string().min(1).optional(),
    document_title: z.string().min(1),
    context: z.string().min(1),
    segments: z.array(P3BugHuntSegmentSchema).min(3),
    target_bug_count: z.number().int().positive(),
    optional: z.boolean().optional(),
    just_in_time_hint: z.string().min(1).optional(),
  })
  .superRefine((w, ctx) => {
    const actualBugs = w.segments.filter((s) => s.is_bug).length;
    if (actualBugs !== w.target_bug_count) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `target_bug_count (${w.target_bug_count}) must equal actual bug segments (${actualBugs})`,
        path: ['target_bug_count'],
      });
    }
  });

export const P4ChoiceSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  next_node_id: z.string().min(1).nullable(),
  feedback: z.string().min(1),
  is_optimal: z.boolean().optional(),
});

export const P4NodeSchema = z.object({
  id: z.string().min(1),
  prompt: z.string().min(1),
  metrics_snapshot: z
    .array(
      z.object({
        label: z.string().min(1),
        value: z.string().min(1),
      }),
    )
    .optional(),
  choices: z.array(P4ChoiceSchema).min(2).max(4),
});

export const P4BranchingWidgetSchema = z
  .object({
    id: z.string().min(1),
    type: z.literal('P4'),
    title: z.string().min(1),
    context: z.string().optional(),
    nodes: z.array(P4NodeSchema).min(1),
    debrief: z.string().min(1),
    optional: z.boolean().optional(),
    just_in_time_hint: z.string().min(1).optional(),
  })
  .superRefine((w, ctx) => {
    const nodeIds = new Set(w.nodes.map((n) => n.id));
    for (const node of w.nodes) {
      for (const choice of node.choices) {
        if (choice.next_node_id !== null) {
          if (!nodeIds.has(choice.next_node_id)) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              message: `next_node_id "${choice.next_node_id}" does not exist in nodes`,
              path: ['nodes'],
            });
          }
          if (choice.next_node_id === node.id) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              message: `Self-loop on node "${node.id}" is forbidden`,
              path: ['nodes'],
            });
          }
        }
      }
    }
  });

export const PracticeWidgetSchema = z.union([
  P1SliderWidgetSchema,
  P2ContrastiveWidgetSchema,
  P3BugHuntWidgetSchema,
  P4BranchingWidgetSchema,
]);

/* -------------------------------------------------------------------------- */
/* Общие блоки вопросов и этапов                                              */
/* -------------------------------------------------------------------------- */

export const ExplainedOptionSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  is_correct: z.boolean(),
  explanation: z.string().min(1),
});

function validateSingleCorrectOption(
  options: Array<{ is_correct: boolean }>,
  ctx: z.RefinementCtx,
  path: Array<string | number>,
) {
  const correctCount = options.filter((o) => o.is_correct).length;
  if (correctCount !== 1) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: `Expected exactly 1 correct option, got ${correctCount}`,
      path,
    });
  }
}

export const ConcreteAnchorSchema = z.object({
  text: z.string().min(1),
  analogy_limit: z.string().min(1).optional(),
});

export const AltExplanationsSchema = z.object({
  eli5: z.string().min(1).optional(),
  concrete_anchor: ConcreteAnchorSchema.optional(),
  tech_bi_lens: z.string().min(1).optional(),
});

export const FaqCheckSchema = z.object({
  question: z.string().min(1),
  answer: z.string().min(1),
});

export const ObjectionCheckSchema = z
  .object({
    id: z.string().min(1),
    claim: z.string().min(1),
    options: z.array(ExplainedOptionSchema).min(2).max(4),
  })
  .superRefine((obj, ctx) => {
    validateSingleCorrectOption(obj.options, ctx, ['options']);
  });

export const DeepDiveSchema = z.object({
  title: z.string().min(1),
  body: z.string().min(1),
  source_ref: z.string().min(1),
});

export const CaseCardSchema = z.object({
  id: z.string().min(1).optional(),
  title: z.string().min(1),
  region: z.string().min(1),
  role: z.enum(['canonical', 'transfer_pair', 'anti_case', 'edge_case']).optional(),
  evidence_tier: z.union([z.literal(1), z.literal(2), z.literal(3)]).optional(),
  is_primary: z.boolean().optional(),
  is_anti_case: z.boolean().optional(),
  summary: z.string().min(1),
  mechanics: z.string().min(1),
  falsifiability: z.string().min(1),
  source_ref: z.string().min(1),
});

export const BlockEpitomeSchema = z.object({
  block_id: z.string().min(1),
  problem_questions: z.array(z.string().min(1)).min(1),
  nodes: z
    .array(
      z.object({
        id: z.string().min(1),
        title: z.string().min(1),
        summary: z.string().optional(),
      }),
    )
    .optional(),
  edges: z
    .array(
      z.object({
        from: z.string().min(1),
        to: z.string().min(1),
        label: z.string().optional(),
      }),
    )
    .optional(),
});

export const TheoryAnchorSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('table'),
    title: z.string().optional(),
    headers: z.array(z.string().min(1)).min(2),
    rows: z.array(z.array(z.string())).min(1),
  }),
  z.object({
    kind: z.literal('formula'),
    title: z.string().optional(),
    expression: z.string().min(1),
    latex: z.string().min(1).optional(),
    note: z.string().optional(),
  }),
  z.object({
    kind: z.literal('callout'),
    title: z.string().optional(),
    text: z.string().min(1),
  }),
  z.object({
    kind: z.literal('steps'),
    title: z.string().optional(),
    items: z.array(z.string().min(1)).min(2),
  }),
]);

export const StructuralQuestionSchema = z
  .object({
    prompt: z.string().min(1),
    options: z.array(ExplainedOptionSchema).min(2).max(4),
  })
  .superRefine((q, ctx) => {
    validateSingleCorrectOption(q.options, ctx, ['options']);
  });

export const TheorySectionSchema = z
  .object({
    id: z.string().min(1),
    kind: z.enum([
      'forecast_debrief',
      'mechanism',
      'boundaries',
      'analogical_cases',
    ]),
    title: z.string().min(1),
    body: z.string().min(1),
    pre_challenge_feedback: z.record(z.string(), z.string().min(1)).optional(),
    anchor: TheoryAnchorSchema.optional(),
    alt_explanations: AltExplanationsSchema.optional(),
    faq_checks: z.array(FaqCheckSchema).optional(),
    objection_checks: z.array(ObjectionCheckSchema).optional(),
    deep_dive: DeepDiveSchema.optional(),
    cases: z.array(CaseCardSchema).min(2).max(6).optional(),
    structural_question: StructuralQuestionSchema.optional(),
  })
  .superRefine((sec, ctx) => {
    if (sec.kind === 'analogical_cases') {
      if (!sec.cases || sec.cases.length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'analogical_cases section requires at least 2 cases[]',
          path: ['cases'],
        });
      }
      if (!sec.structural_question) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'analogical_cases section requires structural_question',
          path: ['structural_question'],
        });
      }
    }
  });

export const PreChallengeSchema = z
  .object({
    scenario: z.string().min(1),
    prompt: z.string().min(1),
    options: z
      .array(
        z.object({
          id: z.string().min(1),
          label: z.string().min(1),
        }),
      )
      .min(2)
      .max(4),
    recommended_option_id: z.string().min(1),
    insight_preview: z.string().optional(),
  })
  .superRefine((pc, ctx) => {
    if (!pc.options.some((o) => o.id === pc.recommended_option_id)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `recommended_option_id "${pc.recommended_option_id}" must exist in options`,
        path: ['recommended_option_id'],
      });
    }
  });

export const CompletionStepSchema = z
  .object({
    title: z.string().min(1),
    context: z.string().min(1),
    worked_lines: z.array(z.string().min(1)).min(1),
    prompt: z.string().min(1),
    options: z.array(ExplainedOptionSchema).min(2).max(4),
  })
  .superRefine((cs, ctx) => {
    validateSingleCorrectOption(cs.options, ctx, ['options']);
  });

export const GoldExampleSchema = z.object({
  title: z.string().min(1),
  context_isolation: z.string().min(1),
  mechanics: z.string().min(1),
  falsifiability: z.string().min(1),
  source_ref: z.string().optional(),
});

export const FarTransferTaskSchema = z
  .object({
    industry: z.string().min(1),
    scenario: z.string().min(1),
    noise_data: z
      .array(
        z.object({
          label: z.string().min(1),
          value: z.string().min(1),
        }),
      )
      .optional(),
    question: z.string().min(1),
    options: z.array(ExplainedOptionSchema).min(2).max(4),
  })
  .superRefine((task, ctx) => {
    validateSingleCorrectOption(task.options, ctx, ['options']);
  });

export const RetrievalCardSchema = z
  .object({
    industry: z.string().min(1),
    scenario: z.string().min(1),
    question: z.string().min(1),
    options: z.array(ExplainedOptionSchema).min(2).max(4),
  })
  .superRefine((rc, ctx) => {
    validateSingleCorrectOption(rc.options, ctx, ['options']);
  });

/* -------------------------------------------------------------------------- */
/* 3 типа юнитов: topic, block_exam, field_mission                            */
/* -------------------------------------------------------------------------- */

const BaseUnitFields = {
  id: z.string().min(1).regex(/^[a-z0-9-]+$/),
  module_id: z.string().min(1),
  block_id: z.string().min(1),
  order: z.number().int().positive(),
  title: z.string().min(3),
  subtitle: z.string().optional(),
  format: UnitFormatSchema.default('standard'),
  depth: UnitDepthSchema,
  stability: UnitStabilitySchema,
  depends_on: z.array(z.string()).default([]),
  related_units: z.array(z.string()).default([]),
  device_fit: DeviceFitSchema,
  estimated_minutes: z.number().int().positive().optional(),
  optional_ai_chat_role: AiChatRoleSchema.optional(),
  chat_packet_prompt: z.string().optional(),
  block_epitome: BlockEpitomeSchema.optional(),
};

export const TopicUnitSchema = z
  .object({
    ...BaseUnitFields,
    kind: z.literal('topic'),
    epitome_node_id: z.string().min(1).optional(),
    zoom_out_synthesis: z.string().min(1).optional(),
    steps: z.object({
      pre_challenge: PreChallengeSchema,
      theory_sections: z.array(TheorySectionSchema).min(2).max(4),
      objection_checks: z.array(ObjectionCheckSchema).optional(),
      deep_dive: DeepDiveSchema.optional(),
      active_practice: z.object({
        completion_step: CompletionStepSchema.optional(),
        practices: z.array(PracticeWidgetSchema).min(1).max(3),
        gold_example: GoldExampleSchema,
      }),
      far_transfer_case: z.object({
        primary: FarTransferTaskSchema,
        isomorphic_backup: FarTransferTaskSchema,
      }),
      retrieval_card: RetrievalCardSchema.optional(),
      retrieval_cards: z.array(RetrievalCardSchema).min(1).max(3).optional(),
    }),
  })
  .superRefine((unit, ctx) => {
    if (!unit.steps.retrieval_card && (!unit.steps.retrieval_cards || unit.steps.retrieval_cards.length === 0)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Either retrieval_card or retrieval_cards[] (1..3) is required',
        path: ['steps', 'retrieval_cards'],
      });
    }
    const firstSection = unit.steps.theory_sections[0];
    if (firstSection?.pre_challenge_feedback) {
      for (const opt of unit.steps.pre_challenge.options) {
        if (!firstSection.pre_challenge_feedback[opt.id]) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `pre_challenge_feedback is missing entry for pre_challenge option "${opt.id}"`,
            path: ['steps', 'theory_sections', 0, 'pre_challenge_feedback'],
          });
        }
      }
    }
  });

export const ExamQuestionSchema = z
  .object({
    id: z.string().min(1),
    topic_id: z.string().min(1),
    industry: z.string().min(1),
    scenario: z.string().min(1),
    noise_data: z
      .array(
        z.object({
          label: z.string().min(1),
          value: z.string().min(1),
        }),
      )
      .optional(),
    question: z.string().min(1),
    options: z.array(ExplainedOptionSchema).min(2).max(4),
  })
  .superRefine((q, ctx) => {
    validateSingleCorrectOption(q.options, ctx, ['options']);
  });

export const BlockExamUnitSchema = z.object({
  ...BaseUnitFields,
  kind: z.literal('block_exam'),
  exam_payload: z.object({
    exam_mode: z.enum(['block_exam', 'm0_diagnostic']).default('block_exam'),
    skips_module_id: z.string().optional(),
    pass_threshold: z.number().min(0.5).max(1),
    mixed_topics: z.array(z.string().min(1)).min(1),
    questions: z.array(ExamQuestionSchema).min(2),
  }),
});

export const FieldMissionUnitSchema = z.object({
  ...BaseUnitFields,
  kind: z.literal('field_mission'),
  mission_payload: z.object({
    mission_prompt: z.string().min(1),
    context_tags: z.array(z.string().min(1)).min(1),
    checklist: z.array(z.string().min(1)).min(1),
  }),
});

export const ContentUnitSchema = z.union([
  TopicUnitSchema,
  BlockExamUnitSchema,
  FieldMissionUnitSchema,
]);

export type ContentUnit = z.infer<typeof ContentUnitSchema>;
export type TopicUnit = z.infer<typeof TopicUnitSchema>;
export type BlockExamUnit = z.infer<typeof BlockExamUnitSchema>;
export type FieldMissionUnit = z.infer<typeof FieldMissionUnitSchema>;
export type PracticeWidget = z.infer<typeof PracticeWidgetSchema>;
export type P1SliderWidget = z.infer<typeof P1SliderWidgetSchema>;
export type P2ContrastiveWidget = z.infer<typeof P2ContrastiveWidgetSchema>;
export type P3BugHuntWidget = z.infer<typeof P3BugHuntWidgetSchema>;
export type P4BranchingWidget = z.infer<typeof P4BranchingWidgetSchema>;
export type TheorySection = z.infer<typeof TheorySectionSchema>;
export type FarTransferTask = z.infer<typeof FarTransferTaskSchema>;
