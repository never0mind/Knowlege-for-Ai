import { useMemo, useState } from 'react';
import { Check, ChevronDown, ChevronRight, Copy } from 'lucide-react';
import type { TopicUnit } from '@/schemas/content';

export function OptionalChatDrawer({
  unit,
  preChallengeChoiceId,
  initialInsight,
  onSaveInsight,
}: {
  unit: TopicUnit;
  preChallengeChoiceId?: string;
  initialInsight?: string;
  onSaveInsight: (insight: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const [insight, setInsight] = useState(initialInsight ?? '');
  const [savedNotice, setSavedNotice] = useState(false);

  const packetText = useMemo(() => {
    const role = unit.optional_ai_chat_role ?? 'AI Tutor';
    const chosenOption = preChallengeChoiceId
      ? unit.steps.pre_challenge.options.find(
          (o) => o.id === preChallengeChoiceId,
        )
      : undefined;

    const lines = [
      `Роль собеседника: ${role}`,
      `Тема: ${unit.title}`,
    ];

    if (chosenOption) {
      lines.push(
        `Мой прогноз на старте темы (${chosenOption.id}): ${chosenOption.label}`,
      );
    }

    if (unit.chat_packet_prompt) {
      lines.push(`Задача для разбора: ${unit.chat_packet_prompt}`);
    } else {
      lines.push(
        'Задача для разбора: задай мне 2 коротких вопроса на проверку понимания этой темы на моём реальном проекте и укажи, где в моих рассуждениях слабые места.',
      );
    }

    lines.push(
      'Правила диалога: не выдавай готовый ответ сразу, опирайся на конкретные факты и проси проверять границы применимости.',
    );

    return lines.join('\n');
  }, [unit, preChallengeChoiceId]);

  async function handleCopy() {
    setCopyError(false);
    try {
      await navigator.clipboard.writeText(packetText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopyError(true);
    }
  }

  function handleSave(event: React.FormEvent) {
    event.preventDefault();
    onSaveInsight(insight);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2500);
  }

  return (
    <aside
      aria-label="Дополнительный разбор во внешнем ИИ-чате"
      className="mx-auto w-full max-w-[720px] rounded-lg border"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-hairline)',
      }}
    >
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="flex min-h-[44px] w-full items-center justify-between gap-3 px-5 py-3.5 text-left"
      >
        <div>
          <span
            className="font-mono-num block text-xs uppercase tracking-wider"
            style={{ color: 'var(--text-muted)' }}
          >
            Опционально · Внешний ИИ-чат
          </span>
          <span
            className="text-sm font-semibold sm:text-base"
            style={{ color: 'var(--text-primary)' }}
          >
            Пакет для обсуждения темы и заметка по инсайту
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
          className="space-y-4 border-t p-5"
          style={{
            borderColor: 'var(--border-hairline)',
            backgroundColor: 'var(--bg-subtle)',
          }}
        >
          <div>
            <p
              className="text-xs font-medium uppercase tracking-wider"
              style={{ color: 'var(--text-muted)' }}
            >
              Пакет для копирования
            </p>
            <pre
              className="mt-2 whitespace-pre-wrap rounded-md border p-3.5 text-sm leading-relaxed"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
                fontFamily: 'var(--font-sans)',
              }}
            >
              {packetText}
            </pre>

            <div className="mt-3 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-md border px-4 py-2 text-sm font-medium transition-colors"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: copied
                    ? 'var(--accent-success)'
                    : 'var(--border-hairline)',
                  color: copied
                    ? 'var(--accent-success)'
                    : 'var(--text-primary)',
                }}
              >
                {copied ? (
                  <Check size={16} aria-hidden="true" />
                ) : (
                  <Copy size={16} aria-hidden="true" />
                )}
                <span>
                  {copied ? 'Пакет скопирован' : 'Скопировать пакет для ИИ-чата'}
                </span>
              </button>

              {copyError && (
                <span
                  className="text-xs"
                  style={{ color: 'var(--accent-error)' }}
                >
                  Не удалось получить доступ к буферу обмена
                </span>
              )}
            </div>
          </div>

          <form
            onSubmit={handleSave}
            className="border-t pt-4"
            style={{ borderColor: 'var(--border-hairline)' }}
          >
            <label
              htmlFor={`chat-insight-${unit.id}`}
              className="block text-sm font-medium"
              style={{ color: 'var(--text-primary)' }}
            >
              Главный инсайт после обсуждения (1 строка)
            </label>
            <div className="mt-2 flex flex-col gap-2 sm:flex-row">
              <input
                id={`chat-insight-${unit.id}`}
                type="text"
                value={insight}
                onChange={(e) => setInsight(e.target.value)}
                placeholder="Зафиксируйте короткий вывод для себя"
                className="min-h-[44px] flex-1 rounded-md border px-3.5 py-2 text-base"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                  fontSize: '16px',
                }}
              />
              <button
                type="submit"
                className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-md px-4 py-2 text-sm font-semibold"
                style={{
                  backgroundColor: 'var(--accent-primary)',
                  color: 'var(--text-on-accent)',
                }}
              >
                Сохранить инсайт
              </button>
            </div>
            {savedNotice && (
              <p
                className="mt-2 text-xs font-medium"
                style={{ color: 'var(--accent-success)' }}
              >
                Инсайт сохранён локально
              </p>
            )}
          </form>
        </div>
      )}
    </aside>
  );
}
