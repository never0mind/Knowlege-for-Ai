import { useRegisterSW } from 'virtual:pwa-register/react';

export function UpdatePromptBanner() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  if (!needRefresh) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-4 right-4 z-40 mx-auto flex max-w-[540px] flex-wrap items-center justify-between gap-3 rounded-lg border px-4 py-3"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--accent-primary)',
        color: 'var(--text-primary)',
      }}
    >
      <span className="font-ui text-xs sm:text-sm">
        Доступна новая версия Skill OS и обновлённые материалы.
      </span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => void updateServiceWorker(true)}
          className="min-h-[44px] rounded-md px-3 text-xs font-semibold"
          style={{
            backgroundColor: 'var(--accent-primary)',
            color: 'var(--text-on-accent)',
          }}
        >
          Обновить
        </button>
        <button
          type="button"
          onClick={() => setNeedRefresh(false)}
          className="min-h-[44px] rounded-md border px-3 text-xs font-medium"
          style={{
            borderColor: 'var(--border-hairline)',
            backgroundColor: 'var(--bg-subtle)',
            color: 'var(--text-secondary)',
          }}
        >
          Позже
        </button>
      </div>
    </div>
  );
}
