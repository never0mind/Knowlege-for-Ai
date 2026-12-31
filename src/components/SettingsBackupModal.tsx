import { useEffect, useState } from 'react';
import {
  Download,
  Eye,
  EyeOff,
  RefreshCw,
  Upload,
  X,
} from 'lucide-react';
import { useProgress } from '@/store/progressStore';

interface SettingsBackupModalProps {
  open: boolean;
  onClose: () => void;
}

function isIosNonStandalone(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return false;
  }
  const ua = navigator.userAgent || '';
  const isIos = /iPad|iPhone|iPod/.test(ua);
  const nav = navigator as Navigator & { standalone?: boolean };
  const isStandalone =
    Boolean(nav.standalone) ||
    window.matchMedia?.('(display-mode: standalone)').matches;
  return isIos && !isStandalone;
}

export function SettingsBackupModal({ open, onClose }: SettingsBackupModalProps) {
  const {
    syncStatus,
    syncError,
    lastSyncedAt,
    gistId,
    hasToken,
    triggerSync,
    connectGist,
    disconnectGist,
    exportBackup,
    importBackup,
  } = useProgress();

  const [tokenInput, setTokenInput] = useState('');
  const [gistIdInput, setGistIdInput] = useState(gistId ?? '');
  const [showToken, setShowToken] = useState(false);
  const [backupMessage, setBackupMessage] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  useEffect(() => {
    setGistIdInput(gistId ?? '');
  }, [gistId]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const showIosPwaNotice = isIosNonStandalone();

  async function handleConnect(e: React.FormEvent) {
    e.preventDefault();
    if (!tokenInput.trim()) return;
    await connectGist(tokenInput, gistIdInput);
    setTokenInput('');
  }

  function handleDownloadBackup() {
    const json = exportBackup();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `skill-os-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupMessage({ ok: true, text: 'Файл JSON-бэкапа скачан' });
  }

  function handleFileImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const res = importBackup(text);
      setBackupMessage({ ok: res.ok, text: res.message });
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(10, 14, 22, 0.72)' }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="sync-modal-title"
        className="max-h-[90dvh] w-full max-w-[520px] overflow-y-auto rounded-lg border p-5 sm:p-6"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-hairline)',
          color: 'var(--text-primary)',
        }}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="sync-modal-title" className="text-xl font-semibold">
              Синхронизация и бэкап
            </h2>
            <p className="font-ui mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
              Private GitHub Gist · хранение токена только в браузере устройства
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть окно"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border"
            style={{
              borderColor: 'var(--border-hairline)',
              backgroundColor: 'var(--bg-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            <X size={16} />
          </button>
        </div>

        {/* D5: iOS Safari vs Installed PWA warning */}
        {showIosPwaNotice && (
          <div
            className="font-ui mt-4 rounded-md border p-3 text-xs leading-relaxed"
            style={{
              borderColor: 'var(--accent-warn)',
              backgroundColor: 'var(--bg-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            На iPhone установленное приложение (через «На экран Домой») хранит
            данные отдельно от Safari. Сначала добавь Skill OS на экран Домой,
            открой его оттуда и вводи токен уже внутри приложения.
          </div>
        )}

        {/* Current sync status */}
        <div
          className="font-ui mt-4 rounded-md border p-3 text-xs"
          style={{
            borderColor: syncError ? 'var(--accent-error)' : 'var(--border-hairline)',
            backgroundColor: 'var(--bg-canvas)',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span style={{ color: 'var(--text-secondary)' }}>
              Статус:{' '}
              <strong style={{ color: 'var(--text-primary)' }}>
                {syncStatus === 'synced' && 'Синхронизировано'}
                {syncStatus === 'pending' && 'Есть локальные изменения'}
                {syncStatus === 'syncing' && 'Идёт обмен с GitHub...'}
                {syncStatus === 'offline' && 'Нет сети (оффлайн)'}
                {syncStatus === 'error' && 'Ошибка синхронизации'}
                {syncStatus === 'unconfigured' && 'Не подключено'}
              </strong>
            </span>
            {lastSyncedAt && (
              <span className="font-mono-num" style={{ color: 'var(--text-muted)' }}>
                {new Date(lastSyncedAt).toLocaleString('ru-RU')}
              </span>
            )}
          </div>
          {gistId && (
            <p className="font-mono-num mt-1 break-all" style={{ color: 'var(--text-muted)' }}>
              gist_id: {gistId}
            </p>
          )}
          {syncError && (
            <p className="mt-1.5" style={{ color: 'var(--accent-error)' }}>
              {syncError}
            </p>
          )}
        </div>

        {/* PAT Form */}
        <form onSubmit={handleConnect} className="mt-5 space-y-3">
          <div>
            <label
              htmlFor="pat-input"
              className="font-ui block text-xs font-medium"
              style={{ color: 'var(--text-secondary)' }}
            >
              GitHub Fine-grained PAT (права строго Gists: Read and write)
            </label>
            <div className="mt-1.5 flex gap-2">
              <input
                id="pat-input"
                type={showToken ? 'text' : 'password'}
                value={tokenInput}
                onChange={(e) => setTokenInput(e.target.value)}
                placeholder={
                  hasToken
                    ? 'Токен сохранён (введите новый, чтобы заменить)'
                    : 'github_pat_...'
                }
                autoComplete="off"
                className="min-h-[44px] flex-1 rounded-md border px-3 py-2 outline-none"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              />
              <button
                type="button"
                onClick={() => setShowToken((s) => !s)}
                aria-label={showToken ? 'Скрыть токен' : 'Показать токен'}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              >
                {showToken ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="gist-id-input"
              className="font-ui block text-xs font-medium"
              style={{ color: 'var(--text-secondary)' }}
            >
              gist_id (оставь пустым для автопоиска или создания нового)
            </label>
            <input
              id="gist-id-input"
              type="text"
              value={gistIdInput}
              onChange={(e) => setGistIdInput(e.target.value)}
              placeholder="Автопоиск по [skill-os-sync-v1]"
              className="mt-1.5 min-h-[44px] w-full rounded-md border px-3 py-2 outline-none"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            />
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="submit"
              disabled={!tokenInput.trim()}
              className="min-h-[44px] rounded-md px-4 py-2 text-xs font-semibold disabled:opacity-50"
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--text-on-accent)',
              }}
            >
              Сохранить и подключить
            </button>

            {hasToken && (
              <>
                <button
                  type="button"
                  onClick={() => void triggerSync()}
                  disabled={syncStatus === 'syncing'}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border px-3 text-xs font-medium"
                  style={{
                    borderColor: 'var(--border-hairline)',
                    backgroundColor: 'var(--bg-subtle)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <RefreshCw
                    size={14}
                    className={syncStatus === 'syncing' ? 'animate-spin' : ''}
                  />
                  <span>Синхронизировать</span>
                </button>

                <button
                  type="button"
                  onClick={disconnectGist}
                  className="min-h-[44px] rounded-md border px-3 text-xs font-medium"
                  style={{
                    borderColor: 'var(--accent-error)',
                    backgroundColor: 'var(--bg-canvas)',
                    color: 'var(--accent-error)',
                  }}
                >
                  Отключить токен
                </button>
              </>
            )}
          </div>
        </form>

        {/* JSON Export / Import */}
        <div
          className="mt-6 border-t pt-5"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <p className="font-ui text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
            Локальный JSON-бэкап (страховка на случай очистки кэша iOS Safari)
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleDownloadBackup}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border px-3.5 text-xs font-medium"
              style={{
                borderColor: 'var(--border-hairline)',
                backgroundColor: 'var(--bg-subtle)',
                color: 'var(--text-primary)',
              }}
            >
              <Download size={14} />
              <span>Скачать JSON</span>
            </button>

            <label
              className="font-ui inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-md border px-3.5 text-xs font-medium"
              style={{
                borderColor: 'var(--border-hairline)',
                backgroundColor: 'var(--bg-subtle)',
                color: 'var(--text-primary)',
              }}
            >
              <Upload size={14} />
              <span>Импортировать JSON</span>
              <input
                type="file"
                accept="application/json,.json"
                onChange={handleFileImport}
                className="sr-only"
              />
            </label>
          </div>

          {backupMessage && (
            <p
              className="font-ui mt-2 text-xs"
              style={{
                color: backupMessage.ok
                  ? 'var(--accent-success)'
                  : 'var(--accent-error)',
              }}
            >
              {backupMessage.text}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
