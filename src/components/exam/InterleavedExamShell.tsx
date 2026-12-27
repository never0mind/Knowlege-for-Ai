import { useMemo, useState } from 'react';
import type { BlockExamUnit } from '@/schemas/content';
import type { Confidence } from '@/schemas/progress';
import type { ExamAnswerRecord } from '@/store/progressStore';

const CONFIDENCE_LEVELS: Array<{ value: Confidence; label: string }> = [
  { value: 1, label: '1: Угадываю' },
  { value: 2, label: '2: Сомневаюсь' },
  { value: 3, label: '3: Уверен' },
];

function shuffleQuestions<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const current = copy[i];
    const target = copy[j];
    if (current !== undefined && target !== undefined) {
      copy[i] = target;
      copy[j] = current;
    }
  }
  return copy;
}

export function InterleavedExamShell({
  examUnit,
  onComplete,
}: {
  examUnit: BlockExamUnit;
  onComplete: (answers: ExamAnswerRecord[]) => void;
}) {
  const questions = useMemo(
    () => shuffleQuestions(examUnit.exam_payload.questions),
    [examUnit.id, examUnit.exam_payload.questions],
  );

  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [confidence, setConfidence] = useState<Confidence | null>(null);
  const [answers, setAnswers] = useState<ExamAnswerRecord[]>([]);
  const [isCompleted, setIsCompleted] = useState(false);

  const currentQuestion = questions[currentIdx];
  const totalQuestions = questions.length;
  const isLastQuestion = currentIdx === totalQuestions - 1;
  const canProceed = selectedId !== null && confidence !== null;

  function handleNext(event: React.FormEvent) {
    event.preventDefault();
    if (!currentQuestion || !selectedId || !confidence) return;

    const chosenOption = currentQuestion.options.find(
      (o) => o.id === selectedId,
    );
    if (!chosenOption) return;

    const nextRecord: ExamAnswerRecord = {
      questionId: currentQuestion.id,
      topicId: currentQuestion.topic_id,
      selectedOptionId: chosenOption.id,
      isCorrect: chosenOption.is_correct,
      confidence,
    };

    const updatedAnswers = [...answers, nextRecord];
    setAnswers(updatedAnswers);

    if (isLastQuestion) {
      setIsCompleted(true);
      onComplete(updatedAnswers);
      return;
    }

    setCurrentIdx((prev) => prev + 1);
    setSelectedId(null);
    setConfidence(null);
  }

  if (isCompleted) {
    const correctCount = answers.filter((a) => a.isCorrect).length;
    const score = totalQuestions > 0 ? correctCount / totalQuestions : 0;
    const scorePercent = Math.round(score * 100);
    const thresholdPercent = Math.round(
      examUnit.exam_payload.pass_threshold * 100,
    );
    const passed = score >= examUnit.exam_payload.pass_threshold;
    const isDiagnostic = examUnit.exam_payload.exam_mode === 'm0_diagnostic';

    const topicCreditMap = new Map<string, boolean>();
    const answersByTopic = new Map<string, ExamAnswerRecord[]>();
    for (const ans of answers) {
      const list = answersByTopic.get(ans.topicId) ?? [];
      list.push(ans);
      answersByTopic.set(ans.topicId, list);
    }

    for (const [topicId, topicAnswers] of answersByTopic.entries()) {
      if (isDiagnostic) {
        topicCreditMap.set(
          topicId,
          topicAnswers.every((a) => a.isCorrect && a.confidence >= 2),
        );
      } else {
        const inMixed = examUnit.exam_payload.mixed_topics.includes(topicId);
        topicCreditMap.set(
          topicId,
          passed && inMixed && topicAnswers.every((a) => a.isCorrect),
        );
      }
    }

    return (
      <section
        aria-labelledby="exam-summary-heading"
        className="mx-auto w-full max-w-[720px] space-y-5"
      >
        <div
          className="rounded-lg border p-5 sm:p-6"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: passed
              ? 'var(--accent-success)'
              : 'var(--accent-warn)',
          }}
        >
          <p
            className="font-mono-num text-xs uppercase tracking-wider"
            style={{ color: 'var(--text-muted)' }}
          >
            {isDiagnostic
              ? 'Итог входной диагностики'
              : 'Итог смешанного экзамена'}
          </p>

          <h2
            id="exam-summary-heading"
            className="mt-2 text-2xl font-semibold"
            style={{ color: 'var(--text-primary)' }}
          >
            {passed
              ? 'Порог пройден'
              : isDiagnostic
                ? 'Диагностика завершена'
                : 'Порог не достигнут'}
          </h2>

          <div className="mt-4 flex flex-wrap gap-3">
            <div
              className="rounded-md border px-4 py-2.5"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              <span
                className="block text-xs"
                style={{ color: 'var(--text-muted)' }}
              >
                Результат
              </span>
              <span
                className="font-mono-num text-lg font-semibold"
                style={{
                  color: passed
                    ? 'var(--accent-success)'
                    : 'var(--accent-warn)',
                }}
              >
                {correctCount} из {totalQuestions} ({scorePercent}%)
              </span>
            </div>

            <div
              className="rounded-md border px-4 py-2.5"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              <span
                className="block text-xs"
                style={{ color: 'var(--text-muted)' }}
              >
                Порог зачёта
              </span>
              <span
                className="font-mono-num text-lg font-semibold"
                style={{ color: 'var(--text-primary)' }}
              >
                {thresholdPercent}%
              </span>
            </div>
          </div>

          <p
            className="prose-measure mt-4 text-sm leading-relaxed"
            style={{ color: 'var(--text-secondary)' }}
          >
            {isDiagnostic
              ? 'Темы с верным ответом и уверенностью от 2 (Сомневаюсь или Уверен) автоматически засчитаны и доступны для пропуска.'
              : passed
                ? 'Темы блока без единой ошибки переведены в статус закреплено, если по ним нет незакрытого долга по дальнему переносу.'
                : 'Ниже показан разбор по каждому вопросу с привязкой к темам, которые стоит повторить перед следующей попыткой.'}
          </p>
        </div>

        <div className="space-y-3">
          {questions.map((q, idx) => {
            const ans = answers[idx];
            if (!ans) return null;
            const selectedOpt = q.options.find(
              (o) => o.id === ans.selectedOptionId,
            );
            const correctOpt = q.options.find((o) => o.is_correct);
            const topicEarned = Boolean(topicCreditMap.get(q.topic_id));

            return (
              <article
                key={q.id}
                className="rounded-lg border p-4 sm:p-5"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-hairline)',
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="font-mono-num text-xs"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      Вопрос {idx + 1} · {q.industry}
                    </span>
                    <span
                      className="font-mono-num rounded border px-2 py-0.5 text-xs"
                      style={{
                        backgroundColor: 'var(--bg-subtle)',
                        borderColor: 'var(--border-hairline)',
                        color: 'var(--accent-info)',
                      }}
                    >
                      Тема: {q.topic_id}
                    </span>
                  </div>

                  <span
                    className="rounded border px-2.5 py-0.5 text-xs font-medium"
                    style={{
                      backgroundColor: 'var(--bg-subtle)',
                      borderColor: topicEarned
                        ? 'var(--accent-success)'
                        : 'var(--border-hairline)',
                      color: topicEarned
                        ? 'var(--accent-success)'
                        : 'var(--text-secondary)',
                    }}
                  >
                    {isDiagnostic
                      ? topicEarned
                        ? 'Зачёт (можно пропустить)'
                        : 'Нужно пройти тему'
                      : topicEarned
                        ? 'Статус темы: закреплено'
                        : 'Без повышения статуса'}
                  </span>
                </div>

                <p
                  className="prose-measure mt-3 text-sm font-medium sm:text-base"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {q.question}
                </p>

                <div
                  className="mt-3 rounded-md border p-3 text-sm leading-relaxed"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: ans.isCorrect
                      ? 'var(--accent-success)'
                      : 'var(--accent-error)',
                  }}
                >
                  <p style={{ color: 'var(--text-primary)' }}>
                    <span
                      className="font-semibold"
                      style={{
                        color: ans.isCorrect
                          ? 'var(--accent-success)'
                          : 'var(--accent-error)',
                      }}
                    >
                      {ans.isCorrect ? 'Ваш ответ верный: ' : 'Ваш ответ (ошибка): '}
                    </span>
                    {selectedOpt?.label}
                    <span
                      className="font-mono-num ml-2 text-xs"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      (уверенность {ans.confidence}/3)
                    </span>
                  </p>
                  {selectedOpt && (
                    <p
                      className="mt-1.5"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {selectedOpt.explanation}
                    </p>
                  )}
                  {!ans.isCorrect && correctOpt && (
                    <div
                      className="mt-2.5 border-t pt-2.5"
                      style={{ borderColor: 'var(--border-hairline)' }}
                    >
                      <p style={{ color: 'var(--text-primary)' }}>
                        <span
                          className="font-semibold"
                          style={{ color: 'var(--accent-success)' }}
                        >
                          Верный вариант:{' '}
                        </span>
                        {correctOpt.label}
                      </p>
                      <p
                        className="mt-1"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {correctOpt.explanation}
                      </p>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>
    );
  }

  if (!currentQuestion) {
    return null;
  }

  return (
    <section
      aria-labelledby="exam-question-heading"
      className="mx-auto w-full max-w-[720px] rounded-lg border p-5 sm:p-6"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-hairline)',
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p
          className="font-mono-num text-xs uppercase tracking-wider"
          style={{ color: 'var(--text-muted)' }}
        >
          Вопрос {currentIdx + 1} из {totalQuestions}
        </p>

        <span
          className="rounded border px-2.5 py-0.5 text-xs font-medium"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            borderColor: 'var(--border-hairline)',
            color: 'var(--text-secondary)',
          }}
        >
          {currentQuestion.industry}
        </span>
      </div>

      <h2
        id="exam-question-heading"
        className="mt-2 text-xl font-semibold leading-snug sm:text-2xl"
        style={{ color: 'var(--text-primary)' }}
      >
        {examUnit.title}
      </h2>

      <div
        className="prose-measure mt-4 rounded-md border p-4 text-sm leading-relaxed sm:text-base"
        style={{
          backgroundColor: 'var(--bg-subtle)',
          borderColor: 'var(--border-hairline)',
          color: 'var(--text-primary)',
        }}
      >
        {currentQuestion.scenario}
      </div>

      {currentQuestion.noise_data && currentQuestion.noise_data.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {currentQuestion.noise_data.map((chip, idx) => (
            <span
              key={idx}
              className="font-mono-num inline-flex items-center gap-1.5 rounded border px-2.5 py-1 text-xs"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-secondary)',
              }}
            >
              <span style={{ color: 'var(--text-muted)' }}>{chip.label}:</span>
              <span
                className="font-medium"
                style={{ color: 'var(--text-primary)' }}
              >
                {chip.value}
              </span>
            </span>
          ))}
        </div>
      )}

      <form onSubmit={handleNext} className="mt-5 space-y-5">
        <div>
          <p
            id="exam-question-prompt"
            className="prose-measure text-base font-medium"
            style={{ color: 'var(--text-primary)' }}
          >
            {currentQuestion.question}
          </p>

          <div
            role="radiogroup"
            aria-labelledby="exam-question-prompt"
            className="mt-3 space-y-2.5"
          >
            {currentQuestion.options.map((option) => {
              const isSelected = selectedId === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => setSelectedId(option.id)}
                  className="flex min-h-[44px] w-full items-start gap-3 rounded-md border px-4 py-3 text-left text-sm transition-colors sm:text-base"
                  style={{
                    backgroundColor: isSelected
                      ? 'var(--bg-subtle)'
                      : 'var(--bg-surface)',
                    borderColor: isSelected
                      ? 'var(--accent-primary)'
                      : 'var(--border-hairline)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <span
                    aria-hidden="true"
                    className="mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border"
                    style={{
                      borderColor: isSelected
                        ? 'var(--accent-primary)'
                        : 'var(--text-muted)',
                    }}
                  >
                    {isSelected && (
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: 'var(--accent-primary)' }}
                      />
                    )}
                  </span>
                  <span className="leading-relaxed">{option.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <p
            id="exam-confidence-label"
            className="text-sm font-medium"
            style={{ color: 'var(--text-secondary)' }}
          >
            Уверенность в ответе
          </p>
          <div
            role="radiogroup"
            aria-labelledby="exam-confidence-label"
            className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3"
          >
            {CONFIDENCE_LEVELS.map((item) => {
              const active = confidence === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setConfidence(item.value)}
                  className="font-mono-num min-h-[44px] rounded-md border px-3 py-2 text-sm font-medium transition-colors"
                  style={{
                    backgroundColor: active
                      ? 'var(--bg-subtle)'
                      : 'var(--bg-surface)',
                    borderColor: active
                      ? 'var(--accent-primary)'
                      : 'var(--border-hairline)',
                    color: active
                      ? 'var(--accent-primary)'
                      : 'var(--text-secondary)',
                  }}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="submit"
          disabled={!canProceed}
          className="inline-flex min-h-[44px] w-full items-center justify-center rounded-md px-5 py-2.5 text-sm font-semibold transition-opacity disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
          style={{
            backgroundColor: 'var(--accent-primary)',
            color: 'var(--text-on-accent)',
          }}
        >
          {isLastQuestion ? 'Завершить экзамен' : 'Следующий вопрос'}
        </button>
      </form>
    </section>
  );
}
