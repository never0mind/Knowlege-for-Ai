import { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import type { TheorySection, TopicUnit } from '@/schemas/content';

type CaseItem = NonNullable<TheorySection['cases']>[number];
type ObjectionCheckItem = NonNullable<TheorySection['objection_checks']>[number];
type DeepDiveItem = NonNullable<TheorySection['deep_dive']>;

const ROLE_LABELS: Record<NonNullable<CaseItem['role']>, string> = {
  canonical: 'Канонический',
  transfer_pair: 'Пара переноса',
  anti_case: 'Антикейс',
  edge_case: 'Граничный случай',
};

function clampIndex(index: number | undefined, length: number): number {
  if (length <= 0) return 0;
  if (typeof index !== 'number' || Number.isNaN(index)) return 0;
  return Math.max(0, Math.min(length - 1, Math.trunc(index)));
}

function AnchorBlock({ anchor }: { anchor: NonNullable<TheorySection['anchor']> }) {
  if (anchor.kind === 'table') {
    const hasLongCell =
      anchor.headers.some((h) => h.length > 26) ||
      anchor.rows.some((row) => row.some((cell) => cell.length > 26));

    return (
      <div
        className="mt-5 rounded-md border p-4"
        style={{
          backgroundColor: 'var(--bg-subtle)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        {anchor.title && (
          <h3
            className="mb-3 text-base font-semibold"
            style={{ color: 'var(--text-primary)' }}
          >
            {anchor.title}
          </h3>
        )}

        {hasLongCell && (
          <div className="space-y-3 sm:hidden">
            {anchor.rows.map((row, rowIdx) => (
              <div
                key={rowIdx}
                className="rounded-md border p-3"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-hairline)',
                }}
              >
                <dl className="space-y-2 text-sm">
                  {anchor.headers.map((header, colIdx) => (
                    <div key={colIdx}>
                      <dt
                        className="text-xs font-medium"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {header}
                      </dt>
                      <dd
                        className="mt-0.5 leading-relaxed"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {row[colIdx] ?? ''}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
          </div>
        )}

        <div className={hasLongCell ? 'hidden sm:block overflow-x-auto' : 'overflow-x-auto'}>
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr
                className="border-b"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                {anchor.headers.map((header, idx) => (
                  <th
                    key={idx}
                    className="py-2 pr-4 font-semibold"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {anchor.rows.map((row, rowIdx) => (
                <tr
                  key={rowIdx}
                  className="border-b last:border-b-0"
                  style={{ borderColor: 'var(--border-hairline)' }}
                >
                  {anchor.headers.map((_, colIdx) => (
                    <td
                      key={colIdx}
                      className="py-2.5 pr-4 align-top leading-relaxed"
                      style={{
                        color:
                          colIdx === 0
                            ? 'var(--text-primary)'
                            : 'var(--text-secondary)',
                      }}
                    >
                      {row[colIdx] ?? ''}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (anchor.kind === 'formula') {
    return (
      <div
        className="mt-5 rounded-md border p-4"
        style={{
          backgroundColor: 'var(--bg-subtle)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        {anchor.title && (
          <p
            className="text-xs font-medium uppercase tracking-wider"
            style={{ color: 'var(--text-muted)' }}
          >
            {anchor.title}
          </p>
        )}
        <p
          className="font-mono-num mt-2 overflow-x-auto text-base font-medium sm:text-lg"
          style={{ color: 'var(--text-primary)' }}
        >
          {anchor.expression}
        </p>
        {anchor.note && (
          <p
            className="prose-measure mt-2 text-sm"
            style={{ color: 'var(--text-secondary)' }}
          >
            {anchor.note}
          </p>
        )}
      </div>
    );
  }

  if (anchor.kind === 'callout') {
    return (
      <div
        className="mt-5 rounded-md border p-4"
        style={{
          backgroundColor: 'var(--bg-subtle)',
          borderColor: 'var(--border-hairline)',
          borderLeftWidth: '3px',
          borderLeftColor: 'var(--accent-info)',
        }}
      >
        {anchor.title && (
          <p
            className="text-sm font-semibold"
            style={{ color: 'var(--text-primary)' }}
          >
            {anchor.title}
          </p>
        )}
        <p
          className="prose-measure mt-1.5 text-sm leading-relaxed sm:text-base"
          style={{ color: 'var(--text-secondary)' }}
        >
          {anchor.text}
        </p>
      </div>
    );
  }

  return (
    <div
      className="mt-5 rounded-md border p-4"
      style={{
        backgroundColor: 'var(--bg-subtle)',
        borderColor: 'var(--border-hairline)',
      }}
    >
      {anchor.title && (
        <h3
          className="mb-3 text-base font-semibold"
          style={{ color: 'var(--text-primary)' }}
        >
          {anchor.title}
        </h3>
      )}
      <ol className="space-y-2.5 text-sm sm:text-base">
        {anchor.items.map((item, idx) => (
          <li
            key={idx}
            className="prose-measure leading-relaxed"
            style={{ color: 'var(--text-primary)' }}
          >
            {item}
          </li>
        ))}
      </ol>
    </div>
  );
}

function CaseCardView({
  item,
  showExtraBadges,
}: {
  item: CaseItem;
  showExtraBadges: boolean;
}) {
  const roleLabel = item.role
    ? ROLE_LABELS[item.role]
    : item.is_anti_case
      ? 'Антикейс'
      : null;

  return (
    <div
      className="flex h-full flex-col rounded-md border p-4"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-hairline)',
      }}
    >
      <div className="flex flex-wrap items-center gap-2">
        <span
          className="font-mono-num rounded border px-2 py-0.5 text-xs"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            borderColor: 'var(--border-hairline)',
            color: 'var(--text-muted)',
          }}
        >
          {item.region}
        </span>

        {showExtraBadges && roleLabel && (
          <span
            className="rounded border px-2 py-0.5 text-xs font-medium"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor:
                item.role === 'anti_case' || item.is_anti_case
                  ? 'var(--accent-warn)'
                  : 'var(--border-hairline)',
              color:
                item.role === 'anti_case' || item.is_anti_case
                  ? 'var(--accent-warn)'
                  : 'var(--text-secondary)',
            }}
          >
            {roleLabel}
          </span>
        )}

        {showExtraBadges && item.evidence_tier !== undefined && (
          <span
            className="font-mono-num rounded border px-2 py-0.5 text-xs"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--accent-info)',
            }}
          >
            Tier {item.evidence_tier}
          </span>
        )}
      </div>

      <h4
        className="mt-2.5 text-base font-semibold leading-snug"
        style={{ color: 'var(--text-primary)' }}
      >
        {item.title}
      </h4>

      <p
        className="mt-2 text-sm leading-relaxed"
        style={{ color: 'var(--text-secondary)' }}
      >
        {item.summary}
      </p>

      <div
        className="mt-3 space-y-2 border-t pt-3 text-sm"
        style={{ borderColor: 'var(--border-hairline)' }}
      >
        <p style={{ color: 'var(--text-primary)' }}>
          <span className="font-semibold">Механика: </span>
          {item.mechanics}
        </p>
        <p style={{ color: 'var(--text-secondary)' }}>
          <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
            Фальсифицируемость:{' '}
          </span>
          {item.falsifiability}
        </p>
      </div>

      <p
        className="mt-3 pt-2 text-xs"
        style={{ color: 'var(--text-muted)' }}
      >
        Источник: {item.source_ref}
      </p>
    </div>
  );
}

function ObjectionCheckCard({ check }: { check: ObjectionCheckItem }) {
  const [chosenId, setChosenId] = useState<string | null>(null);
  const chosenOption = check.options.find((o) => o.id === chosenId);

  return (
    <div
      className="rounded-md border p-4"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-hairline)',
      }}
    >
      <p
        className="font-mono-num text-xs uppercase tracking-wider"
        style={{ color: 'var(--text-muted)' }}
      >
        Проверка возражения
      </p>
      <p
        className="prose-measure mt-1.5 text-sm font-medium sm:text-base"
        style={{ color: 'var(--text-primary)' }}
      >
        {check.claim}
      </p>

      <div className="mt-3 space-y-2">
        {check.options.map((opt) => {
          const isChosen = chosenId === opt.id;
          const showResult = chosenId !== null;
          let borderColor = 'var(--border-hairline)';
          if (showResult) {
            if (opt.is_correct) {
              borderColor = 'var(--accent-success)';
            } else if (isChosen) {
              borderColor = 'var(--accent-error)';
            }
          }

          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setChosenId(opt.id)}
              aria-pressed={isChosen}
              className="flex min-h-[44px] w-full items-center rounded-md border px-3.5 py-2.5 text-left text-sm transition-colors"
              style={{
                backgroundColor: isChosen
                  ? 'var(--bg-subtle)'
                  : 'var(--bg-surface)',
                borderColor,
                color: 'var(--text-primary)',
              }}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {chosenOption && (
        <div
          className="mt-3 rounded-md border p-3 text-sm leading-relaxed"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            borderColor: chosenOption.is_correct
              ? 'var(--accent-success)'
              : 'var(--accent-error)',
            color: 'var(--text-primary)',
          }}
        >
          <span
            className="font-semibold"
            style={{
              color: chosenOption.is_correct
                ? 'var(--accent-success)'
                : 'var(--accent-error)',
            }}
          >
            {chosenOption.is_correct ? 'Верно: ' : 'Неверно: '}
          </span>
          {chosenOption.explanation}
        </div>
      )}
    </div>
  );
}

function DeepDivePanel({ item }: { item: DeepDiveItem }) {
  const [open, setOpen] = useState(false);

  return (
    <div
      className="mt-5 rounded-md border"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-hairline)',
      }}
    >
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="flex min-h-[44px] w-full items-center justify-between gap-3 px-4 py-3 text-left"
      >
        <div>
          <span
            className="font-mono-num block text-xs uppercase tracking-wider"
            style={{ color: 'var(--text-muted)' }}
          >
            Углубление
          </span>
          <span
            className="text-sm font-semibold sm:text-base"
            style={{ color: 'var(--text-primary)' }}
          >
            {item.title}
          </span>
        </div>
        {open ? (
          <ChevronDown
            size={18}
            aria-hidden="true"
            style={{ color: 'var(--text-muted)' }}
          />
        ) : (
          <ChevronRight
            size={18}
            aria-hidden="true"
            style={{ color: 'var(--text-muted)' }}
          />
        )}
      </button>

      {open && (
        <div
          className="border-t px-4 py-3.5 text-sm leading-relaxed"
          style={{
            borderColor: 'var(--border-hairline)',
            backgroundColor: 'var(--bg-subtle)',
            color: 'var(--text-secondary)',
          }}
        >
          <p className="prose-measure" style={{ color: 'var(--text-primary)' }}>
            {item.body}
          </p>
          <p className="mt-2.5 text-xs" style={{ color: 'var(--text-muted)' }}>
            Источник: {item.source_ref}
          </p>
        </div>
      )}
    </div>
  );
}

export function EditorialTheoryStepper({
  sections,
  preChallengeChoiceId,
  epitomeNodeId,
  unitObjectionChecks,
  unitDeepDive,
  initialSectionIndex,
  onSectionChange,
  onComplete,
}: {
  sections: TheorySection[];
  preChallengeChoiceId?: string;
  epitomeNodeId?: string;
  unitObjectionChecks?: TopicUnit['steps']['objection_checks'];
  unitDeepDive?: TopicUnit['steps']['deep_dive'];
  initialSectionIndex?: number;
  onSectionChange?: (idx: number) => void;
  onComplete: () => void;
}) {
  const [activeIndex, setActiveIndex] = useState(() =>
    clampIndex(initialSectionIndex, sections.length),
  );
  const [altTabBySection, setAltTabBySection] = useState<
    Record<string, 'intuition' | 'bi_lens' | null>
  >({});
  const [caseTabBySection, setCaseTabBySection] = useState<Record<string, 0 | 1>>({});
  const [extraCasesOpen, setExtraCasesOpen] = useState<Record<string, boolean>>({});
  const [structuralAnswerBySection, setStructuralAnswerBySection] = useState<
    Record<string, string>
  >({});
  const [openFaqKeys, setOpenFaqKeys] = useState<Record<string, boolean>>({});

  const section = sections[activeIndex];
  if (!section) {
    return null;
  }

  const isFirstSection = activeIndex === 0;
  const isLastSection = activeIndex === sections.length - 1;

  function goToSection(nextIdx: number) {
    const clamped = clampIndex(nextIdx, sections.length);
    setActiveIndex(clamped);
    onSectionChange?.(clamped);
  }

  const feedbackText =
    isFirstSection &&
    section.kind === 'forecast_debrief' &&
    preChallengeChoiceId &&
    section.pre_challenge_feedback
      ? section.pre_challenge_feedback[preChallengeChoiceId]
      : undefined;

  const alt = section.alt_explanations;
  const hasIntuition = Boolean(alt?.concrete_anchor || alt?.eli5);
  const hasBiLens = Boolean(alt?.tech_bi_lens);
  const activeAltTab = altTabBySection[section.id] ?? null;

  const allCases = section.cases ?? [];
  const primaryPool = allCases.filter((c) => c.is_primary !== false);
  const primaryCases = primaryPool.slice(0, 2);
  const extraCases = allCases.filter((c) => !primaryCases.includes(c));
  const activeCaseTab = caseTabBySection[section.id] ?? 0;
  const activeMobileCase = primaryCases[activeCaseTab] ?? primaryCases[0];

  const structuralChoiceId = structuralAnswerBySection[section.id];
  const structuralChosenOption = section.structural_question?.options.find(
    (o) => o.id === structuralChoiceId,
  );

  const combinedObjections: ObjectionCheckItem[] = [
    ...(section.objection_checks ?? []),
    ...(isLastSection && unitObjectionChecks ? unitObjectionChecks : []),
  ];

  const collapsedDeepDive =
    section.deep_dive ?? (isLastSection ? unitDeepDive : undefined);

  return (
    <section
      aria-labelledby={`theory-section-${section.id}`}
      className="mx-auto w-full max-w-[720px]"
    >
      <div
        className="rounded-lg border p-5 sm:p-6"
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
            Этап 2 · Раздел {activeIndex + 1} из {sections.length}
          </p>

          <div className="flex items-center gap-1.5" role="tablist" aria-label="Разделы теории">
            {sections.map((sec, idx) => {
              const active = idx === activeIndex;
              return (
                <button
                  key={sec.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => goToSection(idx)}
                  className="font-mono-num min-h-[44px] min-w-[44px] rounded-md border px-2.5 text-xs font-medium transition-colors"
                  style={{
                    backgroundColor: active
                      ? 'var(--bg-subtle)'
                      : 'var(--bg-surface)',
                    borderColor: active
                      ? 'var(--accent-primary)'
                      : 'var(--border-hairline)',
                    color: active
                      ? 'var(--accent-primary)'
                      : 'var(--text-muted)',
                  }}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        </div>

        {isFirstSection && epitomeNodeId && (
          <p
            className="font-mono-num mt-3 inline-block rounded border px-2.5 py-1 text-xs"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-muted)',
            }}
          >
            Узел карты: {epitomeNodeId}
          </p>
        )}

        <h2
          id={`theory-section-${section.id}`}
          className="mt-3 text-xl font-semibold leading-snug sm:text-2xl"
          style={{ color: 'var(--text-primary)' }}
        >
          {section.title}
        </h2>

        {feedbackText && (
          <div
            className="mt-4 rounded-md border p-4"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--accent-primary)',
              borderLeftWidth: '3px',
            }}
          >
            <p
              className="font-mono-num text-xs uppercase tracking-wider"
              style={{ color: 'var(--accent-primary)' }}
            >
              Разбор вашего прогноза
            </p>
            <p
              className="prose-measure mt-1.5 text-sm leading-relaxed sm:text-base"
              style={{ color: 'var(--text-primary)' }}
            >
              {feedbackText}
            </p>
          </div>
        )}

        <p
          className="prose-measure mt-4 text-sm leading-relaxed sm:text-base"
          style={{ color: 'var(--text-primary)' }}
        >
          {section.body}
        </p>

        {section.anchor && <AnchorBlock anchor={section.anchor} />}

        {(hasIntuition || hasBiLens) && (
          <div className="mt-5">
            <div className="flex flex-wrap gap-2">
              {hasIntuition && (
                <button
                  type="button"
                  aria-expanded={activeAltTab === 'intuition'}
                  onClick={() =>
                    setAltTabBySection((prev) => ({
                      ...prev,
                      [section.id]:
                        prev[section.id] === 'intuition' ? null : 'intuition',
                    }))
                  }
                  className="min-h-[44px] rounded-full border px-4 py-2 text-xs font-medium transition-colors sm:text-sm"
                  style={{
                    backgroundColor:
                      activeAltTab === 'intuition'
                        ? 'var(--bg-subtle)'
                        : 'var(--bg-surface)',
                    borderColor:
                      activeAltTab === 'intuition'
                        ? 'var(--accent-info)'
                        : 'var(--border-hairline)',
                    color:
                      activeAltTab === 'intuition'
                        ? 'var(--accent-info)'
                        : 'var(--text-secondary)',
                  }}
                >
                  Интуиция
                </button>
              )}

              {hasBiLens && (
                <button
                  type="button"
                  aria-expanded={activeAltTab === 'bi_lens'}
                  onClick={() =>
                    setAltTabBySection((prev) => ({
                      ...prev,
                      [section.id]:
                        prev[section.id] === 'bi_lens' ? null : 'bi_lens',
                    }))
                  }
                  className="min-h-[44px] rounded-full border px-4 py-2 text-xs font-medium transition-colors sm:text-sm"
                  style={{
                    backgroundColor:
                      activeAltTab === 'bi_lens'
                        ? 'var(--bg-subtle)'
                        : 'var(--bg-surface)',
                    borderColor:
                      activeAltTab === 'bi_lens'
                        ? 'var(--accent-info)'
                        : 'var(--border-hairline)',
                    color:
                      activeAltTab === 'bi_lens'
                        ? 'var(--accent-info)'
                        : 'var(--text-secondary)',
                  }}
                >
                  Линза БИ
                </button>
              )}
            </div>

            {activeAltTab === 'intuition' && (
              <div
                className="mt-3 rounded-md border p-4 text-sm leading-relaxed"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--accent-info)',
                  color: 'var(--text-primary)',
                }}
              >
                {alt?.concrete_anchor ? (
                  <>
                    <p className="prose-measure">{alt.concrete_anchor.text}</p>
                    {alt.concrete_anchor.analogy_limit && (
                      <p
                        className="prose-measure mt-2 text-xs sm:text-sm"
                        style={{ color: 'var(--accent-warn)' }}
                      >
                        Граница аналогии: {alt.concrete_anchor.analogy_limit}
                      </p>
                    )}
                  </>
                ) : (
                  <p className="prose-measure">{alt?.eli5}</p>
                )}
              </div>
            )}

            {activeAltTab === 'bi_lens' && alt?.tech_bi_lens && (
              <div
                className="mt-3 rounded-md border p-4 text-sm leading-relaxed"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--accent-info)',
                  color: 'var(--text-primary)',
                }}
              >
                <p className="prose-measure">{alt.tech_bi_lens}</p>
              </div>
            )}
          </div>
        )}

        {primaryCases.length > 0 && (
          <div className="mt-6 space-y-4">
            {/* Mobile <768px: tabs Кейс 1 | Кейс 2 */}
            <div className="md:hidden">
              {primaryCases.length > 1 && (
                <div
                  role="tablist"
                  aria-label="Основные кейсы"
                  className="mb-3 grid grid-cols-2 gap-2"
                >
                  {primaryCases.map((c, idx) => {
                    const tabIdx = (idx === 0 ? 0 : 1) as 0 | 1;
                    const active = activeCaseTab === tabIdx;
                    return (
                      <button
                        key={c.id ?? idx}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() =>
                          setCaseTabBySection((prev) => ({
                            ...prev,
                            [section.id]: tabIdx,
                          }))
                        }
                        className="min-h-[44px] rounded-md border px-3 py-2 text-sm font-medium transition-colors"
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
                        Кейс {idx + 1}
                      </button>
                    );
                  })}
                </div>
              )}

              {activeMobileCase && (
                <CaseCardView item={activeMobileCase} showExtraBadges={false} />
              )}
            </div>

            {/* Desktop >=768px: 2-column grid */}
            <div className="hidden md:grid md:grid-cols-2 md:gap-4">
              {primaryCases.map((c, idx) => (
                <CaseCardView
                  key={c.id ?? idx}
                  item={c}
                  showExtraBadges={false}
                />
              ))}
            </div>

            {section.structural_question && (
              <div
                className="rounded-md border p-4"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-hairline)',
                }}
              >
                <p
                  className="font-mono-num text-xs uppercase tracking-wider"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Структурное сходство кейсов
                </p>
                <p
                  className="prose-measure mt-1.5 text-sm font-medium sm:text-base"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {section.structural_question.prompt}
                </p>

                <div className="mt-3 space-y-2">
                  {section.structural_question.options.map((opt) => {
                    const isChosen = structuralChoiceId === opt.id;
                    const showResult = Boolean(structuralChoiceId);
                    let borderColor = 'var(--border-hairline)';
                    if (showResult) {
                      if (opt.is_correct) {
                        borderColor = 'var(--accent-success)';
                      } else if (isChosen) {
                        borderColor = 'var(--accent-error)';
                      }
                    }

                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          setStructuralAnswerBySection((prev) => ({
                            ...prev,
                            [section.id]: opt.id,
                          }))
                        }
                        aria-pressed={isChosen}
                        className="flex min-h-[44px] w-full items-center rounded-md border px-3.5 py-2.5 text-left text-sm transition-colors"
                        style={{
                          backgroundColor: 'var(--bg-surface)',
                          borderColor,
                          color: 'var(--text-primary)',
                        }}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                {structuralChosenOption && (
                  <div
                    className="mt-3 rounded-md border p-3 text-sm leading-relaxed"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: structuralChosenOption.is_correct
                        ? 'var(--accent-success)'
                        : 'var(--accent-error)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <span
                      className="font-semibold"
                      style={{
                        color: structuralChosenOption.is_correct
                          ? 'var(--accent-success)'
                          : 'var(--accent-error)',
                      }}
                    >
                      {structuralChosenOption.is_correct ? 'Верно: ' : 'Неверно: '}
                    </span>
                    {structuralChosenOption.explanation}
                  </div>
                )}
              </div>
            )}

            {extraCases.length > 0 && (
              <div
                className="rounded-md border"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-hairline)',
                }}
              >
                <button
                  type="button"
                  onClick={() =>
                    setExtraCasesOpen((prev) => ({
                      ...prev,
                      [section.id]: !prev[section.id],
                    }))
                  }
                  aria-expanded={Boolean(extraCasesOpen[section.id])}
                  className="flex min-h-[44px] w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm font-semibold"
                  style={{ color: 'var(--text-primary)' }}
                >
                  <span>Ещё кейсы ({extraCases.length})</span>
                  {extraCasesOpen[section.id] ? (
                    <ChevronDown
                      size={18}
                      aria-hidden="true"
                      style={{ color: 'var(--text-muted)' }}
                    />
                  ) : (
                    <ChevronRight
                      size={18}
                      aria-hidden="true"
                      style={{ color: 'var(--text-muted)' }}
                    />
                  )}
                </button>

                {extraCasesOpen[section.id] && (
                  <div
                    className="grid grid-cols-1 gap-3 border-t p-4 md:grid-cols-2"
                    style={{
                      borderColor: 'var(--border-hairline)',
                      backgroundColor: 'var(--bg-subtle)',
                    }}
                  >
                    {extraCases.map((c, idx) => (
                      <CaseCardView
                        key={c.id ?? idx}
                        item={c}
                        showExtraBadges={true}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {combinedObjections.length > 0 && (
          <div className="mt-5 space-y-3">
            {combinedObjections.map((check) => (
              <ObjectionCheckCard key={check.id} check={check} />
            ))}
          </div>
        )}

        {section.faq_checks && section.faq_checks.length > 0 && (
          <div className="mt-5 space-y-2">
            {section.faq_checks.map((faq, idx) => {
              const key = `${section.id}-faq-${idx}`;
              const isOpen = Boolean(openFaqKeys[key]);
              return (
                <div
                  key={key}
                  className="rounded-md border"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-hairline)',
                  }}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() =>
                      setOpenFaqKeys((prev) => ({ ...prev, [key]: !prev[key] }))
                    }
                    className="flex min-h-[44px] w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm font-medium"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    <span>{faq.question}</span>
                    {isOpen ? (
                      <ChevronDown
                        size={18}
                        aria-hidden="true"
                        style={{ color: 'var(--text-muted)' }}
                      />
                    ) : (
                      <ChevronRight
                        size={18}
                        aria-hidden="true"
                        style={{ color: 'var(--text-muted)' }}
                      />
                    )}
                  </button>
                  {isOpen && (
                    <div
                      className="border-t px-4 py-3 text-sm leading-relaxed"
                      style={{
                        borderColor: 'var(--border-hairline)',
                        backgroundColor: 'var(--bg-subtle)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {collapsedDeepDive && <DeepDivePanel item={collapsedDeepDive} />}

        <div
          className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t pt-5"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <button
            type="button"
            disabled={isFirstSection}
            onClick={() => goToSection(activeIndex - 1)}
            className="inline-flex min-h-[44px] items-center justify-center rounded-md border px-4 py-2 text-sm font-medium transition-opacity disabled:cursor-not-allowed disabled:opacity-40"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-primary)',
            }}
          >
            Назад
          </button>

          {!isLastSection ? (
            <button
              type="button"
              onClick={() => goToSection(activeIndex + 1)}
              className="inline-flex min-h-[44px] items-center justify-center rounded-md px-5 py-2 text-sm font-semibold"
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--text-on-accent)',
              }}
            >
              Дальше
            </button>
          ) : (
            <button
              type="button"
              onClick={onComplete}
              className="inline-flex min-h-[44px] items-center justify-center rounded-md px-5 py-2 text-sm font-semibold"
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--text-on-accent)',
              }}
            >
              Перейти к практике
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
