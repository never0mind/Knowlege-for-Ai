import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { getActiveUnits } from '@/content/loader';
import { useProgress } from '@/store/progressStore';
import type { LessonStepKey } from '@/schemas/progress';
import type { PracticeWidget, TopicUnit } from '@/schemas/content';
import { ProductiveFailureCard } from '@/components/lesson/ProductiveFailureCard';
import { EditorialTheoryStepper } from '@/components/lesson/EditorialTheoryStepper';
import { FarTransferShell } from '@/components/lesson/FarTransferShell';
import { OptionalChatDrawer } from '@/components/lesson/OptionalChatDrawer';
import { InterleavedExamShell } from '@/components/exam/InterleavedExamShell';
import { P1SliderWidget } from '@/components/widgets/P1SliderWidget';
import { P2ContrastiveWidget } from '@/components/widgets/P2ContrastiveWidget';
import { P3BugHuntWidget } from '@/components/widgets/P3BugHuntWidget';
import { P4BranchingWidget } from '@/components/widgets/P4BranchingWidget';
import { CompletionStepCard } from '@/components/widgets/CompletionStepCard';
import { GoldExampleCard } from '@/components/widgets/GoldExampleCard';
import { FieldLogDrawer } from '@/components/FieldLogDrawer';

const STEP_TABS: Array<{ key: LessonStepKey; label: string }> = [
  { key: 'pre_challenge', label: '1. Вызов' },
  { key: 'theory', label: '2. Теория' },
  { key: 'practice', label: '3. Практика' },
  { key: 'far_transfer', label: '4. Перенос' },
  { key: 'summary', label: '5. Итог' },
];

function renderPracticeWidget(
  widget: PracticeWidget,
  onComplete: (payload: unknown, isCorrect: boolean) => void,
) {
  switch (widget.type) {
    case 'P1':
      return <P1SliderWidget key={widget.id} widget={widget} onComplete={onComplete} />;
    case 'P2':
      return <P2ContrastiveWidget key={widget.id} widget={widget} onComplete={onComplete} />;
    case 'P3':
      return <P3BugHuntWidget key={widget.id} widget={widget} onComplete={onComplete} />;
    case 'P4':
      return <P4BranchingWidget key={widget.id} widget={widget} onComplete={onComplete} />;
  }
}

function TopicFlowView({ unit }: { unit: TopicUnit }) {
  const {
    getUnitProgress,
    recordPreChallenge,
    saveStepPosition,
    recordPracticeAttempt,
    recordFarTransferOutcome,
    saveChatInsight,
  } = useProgress();

  const prog = getUnitProgress(unit.id);
  const [step, setStep] = useState<LessonStepKey>(
    prog?.current_step ?? 'pre_challenge',
  );
  const [completionDone, setCompletionDone] = useState(
    !unit.steps.active_practice.completion_step,
  );
  const [completedPracticeIds, setCompletedPracticeIds] = useState<Record<string, boolean>>({});

  function goToStep(next: LessonStepKey, subindex = 0) {
    setStep(next);
    saveStepPosition(unit.id, next, subindex);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const requiredPractices = unit.steps.active_practice.practices.filter(
    (w) => !w.optional,
  );
  const allRequiredPracticesDone = requiredPractices.every(
    (w) => completedPracticeIds[w.id],
  );

  return (
    <div className="space-y-6">
      {/* 5-step stepper navigation */}
      <nav
        aria-label="Этапы урока"
        className="flex gap-1.5 overflow-x-auto pb-1"
      >
        {STEP_TABS.map((tab) => {
          const active = step === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => goToStep(tab.key)}
              className="min-h-[44px] shrink-0 rounded-md border px-3 text-xs font-medium transition-colors"
              style={{
                backgroundColor: active ? 'var(--bg-surface)' : 'var(--bg-subtle)',
                borderColor: active ? 'var(--accent-primary)' : 'var(--border-hairline)',
                color: active ? 'var(--text-primary)' : 'var(--text-muted)',
              }}
            >
              {tab.label}
            </button>
          );
        })}
      </nav>

      {step === 'pre_challenge' && (
        <ProductiveFailureCard
          preChallenge={unit.steps.pre_challenge}
          initialChoiceId={prog?.pre_challenge_choice_id}
          initialConfidence={prog?.pre_challenge_confidence}
          onSubmit={(optionId, confidence) => {
            recordPreChallenge(unit.id, optionId, confidence);
            setStep('theory');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      )}

      {step === 'theory' && (
        <EditorialTheoryStepper
          sections={unit.steps.theory_sections}
          preChallengeChoiceId={prog?.pre_challenge_choice_id}
          epitomeNodeId={unit.epitome_node_id}
          unitObjectionChecks={unit.steps.objection_checks}
          unitDeepDive={unit.steps.deep_dive}
          initialSectionIndex={prog?.step_subindex ?? 0}
          onSectionChange={(idx) => saveStepPosition(unit.id, 'theory', idx)}
          onComplete={() => goToStep('practice')}
        />
      )}

      {step === 'practice' && (
        <div className="space-y-6">
          {unit.steps.active_practice.completion_step && !completionDone && (
            <CompletionStepCard
              step={unit.steps.active_practice.completion_step}
              onComplete={() => setCompletionDone(true)}
            />
          )}

          {completionDone && (
            <>
              {unit.steps.active_practice.practices.map((widget) =>
                renderPracticeWidget(widget, (attemptPayload, isCorrect) => {
                  recordPracticeAttempt(
                    unit.id,
                    widget.type,
                    2,
                    attemptPayload,
                    isCorrect,
                  );
                  setCompletedPracticeIds((prev) => ({
                    ...prev,
                    [widget.id]: true,
                  }));
                }),
              )}

              <GoldExampleCard example={unit.steps.active_practice.gold_example} />

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => goToStep('theory')}
                  className="min-h-[44px] rounded-md border px-4 py-2 text-sm font-medium"
                  style={{
                    borderColor: 'var(--border-hairline)',
                    backgroundColor: 'var(--bg-surface)',
                    color: 'var(--text-primary)',
                  }}
                >
                  Назад к теории
                </button>
                <button
                  type="button"
                  onClick={() => goToStep('far_transfer')}
                  className="min-h-[44px] rounded-md px-5 py-2 text-sm font-semibold"
                  style={{
                    backgroundColor: 'var(--accent-primary)',
                    color: 'var(--text-on-accent)',
                    opacity: allRequiredPracticesDone ? 1 : 0.85,
                  }}
                >
                  {allRequiredPracticesDone
                    ? 'Перейти к задаче на перенос'
                    : 'Пропустить к задаче на перенос'}
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {step === 'far_transfer' && (
        <FarTransferShell
          farTransfer={unit.steps.far_transfer_case}
          zoomOutSynthesis={unit.zoom_out_synthesis}
          onAttempt={(outcome) => recordFarTransferOutcome(unit.id, outcome)}
          onComplete={() => goToStep('summary')}
        />
      )}

      {step === 'summary' && (
        <div className="space-y-6">
          <div
            className="rounded-lg border p-5 sm:p-6"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            <div className="flex items-center gap-2" style={{ color: 'var(--accent-success)' }}>
              <CheckCircle2 size={20} aria-hidden="true" />
              <h2 className="text-2xl font-semibold" style={{ color: 'var(--text-primary)' }}>
                Тема завершена
              </h2>
            </div>

            {prog?.needs_far_transfer_retry ? (
              <p className="mt-3 text-sm" style={{ color: 'var(--accent-warn)' }}>
                Оба кейса переноса не сошлись, поэтому тема переведена в статус
                «Пройдено» с пометкой повтора через 1 день. Закрепление откроется
                после короткой проверки завтра.
              </p>
            ) : (
              <p className="mt-3 text-sm" style={{ color: 'var(--text-secondary)' }}>
                Статус темы: {prog?.status === 'mastered' ? 'Закреплено' : 'Пройдено'}.
                Следующее интервальное повторение по лестнице 3, 10 и 30 дней
                появится на карте курса автоматически.
              </p>
            )}

            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                to="/"
                className="inline-flex min-h-[44px] items-center rounded-md px-5 py-2 text-sm font-semibold"
                style={{
                  backgroundColor: 'var(--accent-primary)',
                  color: 'var(--text-on-accent)',
                }}
              >
                К карте курса
              </Link>
              <button
                type="button"
                onClick={() => goToStep('theory')}
                className="min-h-[44px] rounded-md border px-4 py-2 text-sm font-medium"
                style={{
                  borderColor: 'var(--border-hairline)',
                  backgroundColor: 'var(--bg-subtle)',
                  color: 'var(--text-primary)',
                }}
              >
                Повторить теорию
              </button>
            </div>
          </div>

          <OptionalChatDrawer
            unit={unit}
            preChallengeChoiceId={prog?.pre_challenge_choice_id}
            initialInsight={prog?.chat_insight}
            onSaveInsight={(insight) => saveChatInsight(unit.id, insight)}
          />
        </div>
      )}
    </div>
  );
}

export function UnitPage() {
  const { unitId } = useParams<{ unitId: string }>();
  const { units } = getActiveUnits();
  const { recordExamResult, getUnitProgress } = useProgress();
  const unit = units.find((u) => u.id === unitId);

  if (!unit) {
    return (
      <main className="mx-auto w-full max-w-[720px] flex-1 px-4 py-10">
        <p className="text-base" style={{ color: 'var(--text-primary)' }}>
          Юнит «{unitId}» не найден.
        </p>
        <Link
          to="/"
          className="mt-4 inline-flex min-h-[44px] items-center gap-2 text-sm font-medium"
          style={{ color: 'var(--accent-primary)' }}
        >
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Вернуться к карте курса</span>
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-[720px] flex-1 px-4 py-6 sm:py-8">
      <div className="mb-6">
        <Link
          to="/"
          className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium"
          style={{ color: 'var(--text-muted)' }}
        >
          <ArrowLeft size={15} aria-hidden="true" />
          <span>Карта курса</span>
        </Link>

        <p
          className="font-mono-num mt-2 text-xs uppercase tracking-wider"
          style={{ color: 'var(--text-muted)' }}
        >
          {unit.module_id.toUpperCase()} · {unit.block_id}
          {unit.estimated_minutes ? ` · ${unit.estimated_minutes} мин` : ''}
        </p>

        <h1
          className="mt-1 text-2xl font-semibold leading-tight sm:text-3xl"
          style={{ color: 'var(--text-primary)' }}
        >
          {unit.title}
        </h1>
        {unit.subtitle && (
          <p className="mt-2 text-sm sm:text-base" style={{ color: 'var(--text-secondary)' }}>
            {unit.subtitle}
          </p>
        )}
      </div>

      {unit.kind === 'topic' && <TopicFlowView unit={unit} />}

      {unit.kind === 'block_exam' && (
        <InterleavedExamShell
          examUnit={unit}
          onComplete={(answers) => recordExamResult(unit, answers)}
        />
      )}

      {unit.kind === 'field_mission' && (
        <div className="space-y-6">
          <div
            className="rounded-lg border p-5"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            <p className="prose-measure text-base" style={{ color: 'var(--text-primary)' }}>
              {unit.mission_payload.mission_prompt}
            </p>
            <ul className="mt-4 space-y-2 text-sm" style={{ color: 'var(--text-secondary)' }}>
              {unit.mission_payload.checklist.map((item, idx) => (
                <li key={idx} className="flex gap-2">
                  <span className="font-mono-num" style={{ color: 'var(--accent-primary)' }}>
                    {idx + 1}.
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            {getUnitProgress(unit.id)?.status === 'completed' && (
              <p className="mt-4 text-sm font-medium" style={{ color: 'var(--accent-success)' }}>
                Миссия засчитана в полевых записях.
              </p>
            )}
          </div>

          <FieldLogDrawer
            defaultModuleId={unit.module_id}
            defaultBlockId={unit.block_id}
            contextTags={unit.mission_payload.context_tags}
            missionUnitId={unit.id}
          />
        </div>
      )}
    </main>
  );
}
