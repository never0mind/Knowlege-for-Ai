import { Cloud, CloudOff, AlertCircle, RefreshCw } from 'lucide-react';
import { useProgress } from '@/store/progressStore';
import type { SyncStatus } from '@/sync/syncManager';

const STATUS_CONFIG: Record<
  SyncStatus,
  { label: string; color: string; dotColor: string; Icon: typeof Cloud }
> = {
  synced: {
    label: 'Синхр.',
    color: 'var(--accent-success)',
    dotColor: 'var(--accent-success)',
    Icon: Cloud,
  },
  pending: {
    label: 'Ждёт',
    color: 'var(--accent-warn)',
    dotColor: 'var(--accent-warn)',
    Icon: Cloud,
  },
  syncing: {
    label: 'Обмен...',
    color: 'var(--accent-info)',
    dotColor: 'var(--accent-info)',
    Icon: RefreshCw,
  },
  offline: {
    label: 'Оффлайн',
    color: 'var(--text-muted)',
    dotColor: 'var(--text-muted)',
    Icon: CloudOff,
  },
  error: {
    label: 'Ошибка',
    color: 'var(--accent-error)',
    dotColor: 'var(--accent-error)',
    Icon: AlertCircle,
  },
  unconfigured: {
    label: 'Бэкап',
    color: 'var(--text-secondary)',
    dotColor: 'var(--text-muted)',
    Icon: CloudOff,
  },
};

export function SyncStatusPill({ onClick }: { onClick: () => void }) {
  const { syncStatus } = useProgress();
  const cfg = STATUS_CONFIG[syncStatus];
  const Icon = cfg.Icon;

  return (
    <button
      type="button"
      onClick={onClick}
      title="Настройки синхронизации Gist и JSON-бэкап"
      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors sm:text-sm"
      style={{
        borderColor:
          syncStatus === 'error'
            ? 'var(--accent-error)'
            : 'var(--border-hairline)',
        backgroundColor: 'var(--bg-surface)',
        color: cfg.color,
      }}
    >
      <Icon
        size={14}
        strokeWidth={1.75}
        className={syncStatus === 'syncing' ? 'animate-spin' : ''}
        aria-hidden="true"
      />
      <span className="hidden sm:inline">{cfg.label}</span>
    </button>
  );
}
