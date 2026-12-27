import { useEffect, useId, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import type { P4BranchingWidget as P4BranchingWidgetType } from '@/schemas/content';

interface P4BranchingWidgetProps {
  widget: P4BranchingWidgetType;
  onComplete: (payload: unknown, isCorrect: boolean) => void;
}

interface TrailStep {
  nodeId: string;
  prompt: string;
  choiceId: string;
  choiceLabel: string;
  feedback: string;
  isOptimal?: boolean;
}

export function P4BranchingWidget({
  widget,
  onComplete,
}: P4BranchingWidgetProps) {
  const firstNodeId = widget.nodes[0]?.id ?? null;
  const [currentNodeId, setCurrentNodeId] = useState<string | null>(firstNodeId);
  const [trail, setTrail] = useState<TrailStep[]>([]);
  const [isFinished, setIsFinished] = useState(false);
  const [hintOpen, setHintOpen] = useState(false);
  const headingId = useId();

  useEffect(() => {
    setCurrentNodeId(widget.nodes[0]?.id ?? null);
    setTrail([]);
    setIsFinished(false);
    setHintOpen(false);
  }, [widget]);

  const currentNode =
    currentNodeId !== null
      ? widget.nodes.find((n) => n.id === currentNodeId)
      : undefined;

  const handleChoice = (choiceId: string) => {
    if (!currentNode || isFinished) return;
    const choice = currentNode.choices.find((c) => c.id === choiceId);
    if (!choice) return;

    const nextTrail: TrailStep[] = [
      ...trail,
      {
        nodeId: currentNode.id,
        prompt: currentNode.prompt,
        choiceId: choice.id,
        choiceLabel: choice.label,
        feedback: choice.feedback,
        isOptimal: choice.is_optimal,
      },
    ];
    setTrail(nextTrail);

    if (choice.next_node_id === null) {
      setCurrentNodeId(null);
      setIsFinished(true);
      const allOptimalOrFinished = nextTrail.every(
        (step) => step.isOptimal !== false,
      );
      onComplete({ path: nextTrail }, allOptimalOrFinished);
      return;
    }

    const nextNodeExists = widget.nodes.some(
      (n) => n.id === choice.next_node_id,
    );
    if (!nextNodeExists) {
      setCurrentNodeId(null);
      setIsFinished(true);
      const allOptimalOrFinished = nextTrail.every(
        (step) => step.isOptimal !== false,
      );
      onComplete({ path: nextTrail }, allOptimalOrFinished);
      return;
    }

    setCurrentNodeId(choice.next_node_id);
  };

  const handleRestart = () => {
    setCurrentNodeId(widget.nodes[0]?.id ?? null);
    setTrail([]);
    setIsFinished(false);
  };

  return (
    <section
      aria-labelledby={headingId}
      className="rounded-lg border p-4 sm:p-5"
      style={{
        borderColor: 'var(--border-hairline)',
        backgroundColor: 'var(--bg-surface)',
      }}
    >
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3
            id={headingId}
            className="font-editorial text-lg font-semibold leading-snug"
            style={{ color: 'var(--text-primary)' }}
          >
            {widget.title}
          </h3>
          {widget.context ? (
            <p
              className="mt-1 text-sm leading-relaxed"
              style={{ color: 'var(--text-secondary)' }}
            >
              {widget.context}
            </p>
          ) : null}
        </div>
        {widget.optional ? (
          <span
            className="rounded border px-2 py-0.5 text-xs font-medium"
            style={{
              borderColor: 'var(--border-hairline)',
              backgroundColor: 'var(--bg-subtle)',
              color: 'var(--text-muted)',
            }}
          >
            Опционально
          </span>
        ) : null}
      </div>

      {trail.length > 0 ? (
        <ol className="mb-4 space-y-2.5" aria-label="История решений">
          {trail.map((step, idx) => {
            const borderColor =
              step.isOptimal === false
                ? 'var(--accent-warn)'
                : step.isOptimal === true
                  ? 'var(--accent-success)'
                  : 'var(--border-hairline)';

            return (
              <li
                key={`${step.nodeId}-${idx}`}
                className="rounded-md border px-3.5 py-2.5 text-sm"
                style={{
                  borderColor,
                  backgroundColor: 'var(--bg-subtle)',
                }}
              >
                <div className="mb-1 flex items-center gap-2 text-xs">
                  <span
                    className="font-mono-num font-semibold"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Шаг {idx + 1}
                  </span>
                  {step.isOptimal === true ? (
                    <span
                      className="font-medium"
                      style={{ color: 'var(--accent-success)' }}
                    >
                      Сильный ход
                    </span>
                  ) : step.isOptimal === false ? (
                    <span
                      className="font-medium"
                      style={{ color: 'var(--accent-warn)' }}
                    >
                      Рискованный ход
                    </span>
                  ) : null}
                </div>
                <div
                  className="font-medium"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {step.choiceLabel}
                </div>
                <p
                  className="mt-1 text-xs leading-relaxed"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {step.feedback}
                </p>
              </li>
            );
          })}
        </ol>
      ) : null}

      {!isFinished && currentNode ? (
        <div
          className="mb-4 rounded-md border p-4"
          style={{
            borderColor: 'var(--border-hairline)',
            backgroundColor: 'var(--bg-canvas)',
          }}
        >
          <div
            className="font-mono-num mb-1.5 text-xs font-medium"
            style={{ color: 'var(--text-muted)' }}
          >
            Решение {trail.length + 1}
          </div>
          <p
            className="mb-3 text-sm font-medium leading-relaxed"
            style={{ color: 'var(--text-primary)' }}
          >
            {currentNode.prompt}
          </p>

          {currentNode.metrics_snapshot &&
          currentNode.metrics_snapshot.length > 0 ? (
            <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {currentNode.metrics_snapshot.map((metric, idx) => (
                <div
                  key={`${metric.label}-${idx}`}
                  className="rounded border px-3 py-2"
                  style={{
                    borderColor: 'var(--border-hairline)',
                    backgroundColor: 'var(--bg-surface)',
                  }}
                >
                  <div
                    className="text-xs"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {metric.label}
                  </div>
                  <div
                    className="font-mono-num text-sm font-semibold"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {metric.value}
                  </div>
                </div>
              ))}
            </div>
          ) : null}

          <div className="space-y-2">
            {currentNode.choices.map((choice) => (
              <button
                key={choice.id}
                type="button"
                onClick={() => handleChoice(choice.id)}
                className="flex min-h-[44px] w-full items-center rounded-md border px-3.5 py-2.5 text-left text-sm leading-snug transition-colors"
                style={{
                  borderColor: 'var(--border-hairline)',
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--text-primary)',
                }}
              >
                {choice.label}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {isFinished ? (
        <div
          className="mb-4 rounded-md border px-4 py-3.5 text-sm leading-relaxed"
          style={{
            borderColor: 'var(--accent-info)',
            backgroundColor: 'var(--bg-canvas)',
            color: 'var(--text-primary)',
          }}
        >
          <div
            className="mb-1 text-xs font-semibold uppercase tracking-wide"
            style={{ color: 'var(--accent-info)' }}
          >
            Разбор сценария
          </div>
          <p>{widget.debrief}</p>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-3">
        {isFinished || trail.length > 0 ? (
          <button
            type="button"
            onClick={handleRestart}
            className="inline-flex min-h-[44px] items-center justify-center rounded-md border px-4 text-sm font-medium"
            style={{
              borderColor: 'var(--border-hairline)',
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-primary)',
            }}
          >
            Пройти сценарий заново
          </button>
        ) : null}

        {widget.just_in_time_hint ? (
          <button
            type="button"
            onClick={() => setHintOpen((prev) => !prev)}
            aria-expanded={hintOpen}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border px-3 text-sm font-medium"
            style={{
              borderColor: 'var(--border-hairline)',
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-secondary)',
            }}
          >
            <span>Подсказка</span>
            {hintOpen ? (
              <ChevronUp size={16} strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <ChevronDown size={16} strokeWidth={1.75} aria-hidden="true" />
            )}
          </button>
        ) : null}
      </div>

      {hintOpen && widget.just_in_time_hint ? (
        <div
          className="mt-3 rounded-md border px-3.5 py-3 text-sm leading-relaxed"
          style={{
            borderColor: 'var(--border-hairline)',
            backgroundColor: 'var(--bg-subtle)',
            color: 'var(--text-secondary)',
          }}
        >
          {widget.just_in_time_hint}
        </div>
      ) : null}
    </section>
  );
}
