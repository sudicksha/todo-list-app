import { useEffect } from 'react'
import {
  AlertIcon,
  BellIcon,
  CheckIcon,
  MoonIcon,
  SunIcon,
  TrashIcon,
  XIcon,
} from './icons'

function Toggle({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={[
        'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors',
        checked ? 'bg-brand' : 'bg-line',
      ].join(' ')}
    >
      <span
        className={[
          'inline-block h-5 w-5 rounded-full bg-white shadow-sm transition-transform',
          checked ? 'translate-x-[1.375rem]' : 'translate-x-0.5',
        ].join(' ')}
      />
    </button>
  )
}

function SettingRow({ icon, title, description, children }) {
  return (
    <div className="flex items-start gap-3 py-4">
      <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-elevated text-brand-strong">
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold text-ink">{title}</p>
        <p className="mt-0.5 text-xs leading-relaxed text-muted">{description}</p>
      </div>
      <div className="shrink-0 pt-1">{children}</div>
    </div>
  )
}

const PERMISSION_COPY = {
  granted: { text: 'Browser notifications are allowed.', tone: 'text-success' },
  denied: { text: 'Blocked. Update this site’s notification permission in your browser.', tone: 'text-danger' },
  default: { text: 'Not requested yet. Enable them to get reminders outside the tab.', tone: 'text-muted' },
  unsupported: { text: 'This browser does not support native notifications.', tone: 'text-muted' },
}

export function SettingsModal({
  settings,
  onUpdate,
  onClose,
  notificationSupported,
  notificationPermission,
  onRequestPermission,
  completedCount,
  onClearCompleted,
  onResetData,
  escapeDisabled = false,
}) {
  useEffect(() => {
    document.body.classList.add('modal-open')
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !escapeDisabled) onClose()
    }
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      document.body.classList.remove('modal-open')
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [onClose, escapeDisabled])

  const permission = PERMISSION_COPY[notificationPermission] || PERMISSION_COPY.default
  const isDark = settings.theme === 'dark'

  return (
    <div
      className="modal-backdrop fixed inset-0 z-50 grid place-items-center overflow-y-auto p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        className="modal-panel my-auto w-full max-w-xl overflow-hidden rounded-2xl border border-line bg-card shadow-lift"
      >
        <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4 sm:px-6">
          <div>
            <h2 id="settings-title" className="text-lg font-bold text-ink">
              Settings
            </h2>
            <p className="text-xs font-medium text-muted">
              Make TaskFlow feel right for the way you work.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-muted transition hover:bg-elevated hover:text-ink"
          >
            <XIcon className="h-5 w-5" />
          </button>
        </div>

        <div className="max-h-[70vh] overflow-y-auto px-5 py-2 sm:px-6">
          <section aria-labelledby="settings-appearance">
            <h3
              id="settings-appearance"
              className="pt-3 text-xs font-extrabold uppercase tracking-wider text-muted"
            >
              Appearance
            </h3>
            <div className="py-4">
              <p className="text-sm font-bold text-ink">Theme</p>
              <p className="mt-0.5 text-xs text-muted">
                Switch between a bright workspace and a calm dark mode.
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => onUpdate('theme', 'light')}
                  aria-pressed={!isDark}
                  className={[
                    'flex items-center gap-2.5 rounded-xl border px-3 py-3 text-sm font-semibold transition',
                    !isDark
                      ? 'border-brand bg-brand-soft text-brand-strong ring-1 ring-brand/30'
                      : 'border-line bg-elevated text-muted hover:text-ink',
                  ].join(' ')}
                >
                  <SunIcon className="h-5 w-5" />
                  Light mode
                  {!isDark && <CheckIcon className="ml-auto h-4 w-4" strokeWidth={2.5} />}
                </button>
                <button
                  type="button"
                  onClick={() => onUpdate('theme', 'dark')}
                  aria-pressed={isDark}
                  className={[
                    'flex items-center gap-2.5 rounded-xl border px-3 py-3 text-sm font-semibold transition',
                    isDark
                      ? 'border-brand bg-brand-soft text-brand-strong ring-1 ring-brand/30'
                      : 'border-line bg-elevated text-muted hover:text-ink',
                  ].join(' ')}
                >
                  <MoonIcon className="h-5 w-5" />
                  Dark mode
                  {isDark && <CheckIcon className="ml-auto h-4 w-4" strokeWidth={2.5} />}
                </button>
              </div>
            </div>
          </section>

          <div className="border-t border-line" />

          <section aria-labelledby="settings-alerts">
            <h3
              id="settings-alerts"
              className="pt-4 text-xs font-extrabold uppercase tracking-wider text-muted"
            >
              Alerts &amp; motion
            </h3>

            <SettingRow
              icon={<BellIcon className="h-5 w-5" />}
              title="Notifications"
              description="Show toast pop-ups and alert banners for tasks that are due or overdue."
            >
              <Toggle
                checked={settings.notifications}
                onChange={(value) => onUpdate('notifications', value)}
                label="Enable notifications"
              />
            </SettingRow>

            <div className="-mt-2 rounded-xl border border-line bg-elevated p-3">
              <p className={`text-xs font-semibold ${permission.tone}`}>{permission.text}</p>
              {notificationSupported && notificationPermission !== 'granted' && (
                <button
                  type="button"
                  onClick={onRequestPermission}
                  className="mt-2 inline-flex items-center gap-2 rounded-lg bg-brand px-3 py-1.5 text-xs font-bold text-on-brand transition hover:bg-brand-strong"
                >
                  <BellIcon className="h-3.5 w-3.5" />
                  Enable browser notifications
                </button>
              )}
            </div>

            <SettingRow
              icon={<AlertIcon className="h-5 w-5" />}
              title="Animations"
              description="Turn off card motion, toasts sliding and hover lifts for a calmer, reduced-motion experience."
            >
              <Toggle
                checked={settings.animations}
                onChange={(value) => onUpdate('animations', value)}
                label="Enable animations"
              />
            </SettingRow>
          </section>

          <div className="border-t border-line" />

          <section aria-labelledby="settings-data">
            <h3
              id="settings-data"
              className="pt-4 text-xs font-extrabold uppercase tracking-wider text-muted"
            >
              Data management
            </h3>

            <div className="space-y-2.5 py-4">
              <div className="flex flex-col gap-2 rounded-xl border border-line bg-elevated p-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-bold text-ink">Clear completed tasks</p>
                  <p className="text-xs text-muted">
                    Permanently remove {completedCount} completed{' '}
                    {completedCount === 1 ? 'task' : 'tasks'}.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onClearCompleted}
                  disabled={completedCount === 0}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-line bg-card px-3 py-2 text-xs font-bold text-ink transition hover:bg-card/70 hover:shadow-sm disabled:opacity-40"
                >
                  <TrashIcon className="h-3.5 w-3.5" />
                  Clear completed
                </button>
              </div>

              <div className="flex flex-col gap-2 rounded-xl border border-danger/20 bg-danger-soft/50 p-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-bold text-ink">Reset app data</p>
                  <p className="text-xs text-muted">
                    Delete every task and restore the default settings.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onResetData}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-danger px-3 py-2 text-xs font-bold text-white transition hover:opacity-90"
                >
                  <AlertIcon className="h-3.5 w-3.5" />
                  Reset data
                </button>
              </div>
            </div>
          </section>
        </div>

        <div className="flex justify-end border-t border-line px-5 py-4 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-sm font-bold text-on-brand shadow-soft transition hover:bg-brand-strong"
          >
            <CheckIcon className="h-4 w-4" strokeWidth={2.6} />
            Done
          </button>
        </div>
      </div>
    </div>
  )
}
