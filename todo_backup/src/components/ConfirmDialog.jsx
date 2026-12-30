import { useEffect } from 'react'
import { AlertIcon } from './icons'

export function ConfirmDialog({
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  danger = false,
  onConfirm,
  onCancel,
}) {
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onCancel()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onCancel])

  return (
    <div
      className="modal-backdrop fixed inset-0 z-[60] grid place-items-center overflow-y-auto p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCancel()
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-message"
        className="modal-panel w-full max-w-sm overflow-hidden rounded-2xl border border-line bg-card p-5 shadow-lift"
      >
        <div className="flex items-start gap-3">
          <span
            className={[
              'grid h-10 w-10 shrink-0 place-items-center rounded-xl',
              danger ? 'bg-danger-soft text-danger' : 'bg-warning-soft text-warning',
            ].join(' ')}
          >
            <AlertIcon className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h2 id="confirm-title" className="text-lg font-bold text-ink">
              {title}
            </h2>
            <p id="confirm-message" className="mt-1 text-sm leading-relaxed text-muted">
              {message}
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onCancel}
            autoFocus
            className="inline-flex items-center justify-center rounded-xl border border-line bg-card px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-elevated"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={[
              'inline-flex items-center justify-center rounded-xl px-4 py-2.5 text-sm font-bold text-white transition hover:opacity-90',
              danger ? 'bg-danger' : 'bg-brand',
            ].join(' ')}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
