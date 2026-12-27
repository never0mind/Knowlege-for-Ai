import { useState } from 'react';
import { useProgress } from '@/store/progressStore';

interface FieldLogDrawerProps {
  defaultModuleId?: string;
  defaultBlockId?: string;
  contextTags?: string[];
  missionUnitId?: string;
  onSaved?: () => void;
}

const DEFAULT_TAGS = ['Рынок', 'Продукт', 'Цена', 'Переговоры', 'Наблюдение'];

export function FieldLogDrawer({
  defaultModuleId = 'm1',
  defaultBlockId = 'm1-block-a',
  contextTags = DEFAULT_TAGS,
  missionUnitId,
  onSaved,
}: FieldLogDrawerProps) {
  const { addFieldLog } = useProgress();
  const [selectedTag, setSelectedTag] = useState(contextTags[0] ?? 'Рынок');
  const [actionNote, setActionNote] = useState('');
  const [realOutcome, setRealOutcome] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!actionNote.trim()) return;
    addFieldLog(
      {
        module_id: defaultModuleId,
        block_id: defaultBlockId,
        context_tag: selectedTag,
        action_note: actionNote.trim(),
        real_outcome: realOutcome.trim() || 'Зафиксировано наблюдение',
      },
      missionUnitId,
    );
    setActionNote('');
    setRealOutcome('');
    setSavedNotice(true);
    onSaved?.();
    window.setTimeout(() => setSavedNotice(false), 3000);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-lg border p-4 sm:p-5"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-hairline)',
      }}
    >
      <div>
        <p
          className="text-sm font-medium"
          style={{ color: 'var(--text-primary)' }}
        >
          Контекст наблюдения
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {contextTags.map((tag) => {
            const active = selectedTag === tag;
            return (
              <button
                key={tag}
                type="button"
                onClick={() => setSelectedTag(tag)}
                className="min-h-[44px] rounded-md border px-3 text-xs font-medium transition-colors"
                style={{
                  backgroundColor: active
                    ? 'var(--accent-primary)'
                    : 'var(--bg-subtle)',
                  color: active ? 'var(--text-on-accent)' : 'var(--text-primary)',
                  borderColor: active
                    ? 'var(--accent-primary)'
                    : 'var(--border-hairline)',
                }}
              >
                {tag}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <label
          htmlFor="field-action-note"
          className="block text-sm font-medium"
          style={{ color: 'var(--text-primary)' }}
        >
          Что заметили или сделали в реальности
        </label>
        <textarea
          id="field-action-note"
          rows={3}
          value={actionNote}
          onChange={(e) => setActionNote(e.target.value)}
          placeholder="Например: разобрал тарифы сервиса подписки и нашёл приманку в среднем тарифе..."
          className="mt-1.5 w-full rounded-md border px-3 py-2 outline-none"
          style={{
            backgroundColor: 'var(--bg-canvas)',
            borderColor: 'var(--border-hairline)',
            color: 'var(--text-primary)',
          }}
          required
        />
      </div>

      <div>
        <label
          htmlFor="field-real-outcome"
          className="block text-sm font-medium"
          style={{ color: 'var(--text-primary)' }}
        >
          Вывод или рыночный исход (по желанию)
        </label>
        <input
          id="field-real-outcome"
          type="text"
          value={realOutcome}
          onChange={(e) => setRealOutcome(e.target.value)}
          placeholder="Короткий результат или гипотеза..."
          className="mt-1.5 min-h-[44px] w-full rounded-md border px-3 py-2 outline-none"
          style={{
            backgroundColor: 'var(--bg-canvas)',
            borderColor: 'var(--border-hairline)',
            color: 'var(--text-primary)',
          }}
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          className="min-h-[44px] rounded-md px-4 py-2 text-sm font-semibold"
          style={{
            backgroundColor: 'var(--accent-primary)',
            color: 'var(--text-on-accent)',
          }}
        >
          Сохранить запись
        </button>

        {savedNotice && (
          <span
            className="text-sm font-medium"
            style={{ color: 'var(--accent-success)' }}
          >
            Запись сохранена
          </span>
        )}
      </div>
    </form>
  );
}
