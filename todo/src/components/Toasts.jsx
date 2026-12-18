import { AlertIcon, ArrowRightIcon, BellIcon, CheckCircleIcon, XIcon } from './icons'

const VARIANTS = {
  success: {
    Icon: CheckCircleIcon,
    icon: 'bg-success-soft text-success',
    bar: 'bg-success',
  },
  info: {
    Icon: BellIcon,
    icon: 'bg-brand-soft text-brand-strong',
    bar: 'bg-brand',
  },
  warning: {
    Icon: AlertIcon,
    icon: 'bg-warning-soft text-warning',
    bar: 'bg-warning',
  },
  danger: {
    Icon: AlertIcon,
    icon: 'bg-danger-soft text-danger',
    bar: 'bg-danger',
  },
}

export function Toasts({ toasts, onDismiss }) {
  return (
    <div
      aria-live="polite"
      aria-label="Notifications"
      className="pointer-events-none fixed bottom-4 right-4 z-[70] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2.5"
    >
      {toasts.map((toast) => {
        const variant = VARIANTS[toast.variant] || VARIANTS.success
        const { Icon } = variant

        return (
          <div
            key={toast.id}
            className={[
              'pointer-events-auto relative overflow-hidden rounded-xl border border-line bg-card p-3.5 shadow-lift',
              toast.leaving ? 'toast-exit' : 'toast-enter',
            ].join(' ')}
          >
            <div className="flex items-start gap-3">
              <span
                className={[
                  'grid h-9 w-9 shrink-0 place-items-center rounded-lg',
                  variant.icon,
                ].join(' ')}
              >
                <Icon className="h-5 w-5" />
              </span>

              <p className="min-w-0 flex-1 pt-1.5 text-sm font-semibold leading-snug text-ink">
                {toast.message}
              </p>

              <button
                type="button"
                onClick={() => onDismiss(toast.id)}
                aria-label="Dismiss notification"
                className="-mr-1 -mt-1 grid h-7 w-7 shrink-0 place-items-center rounded-lg text-muted transition hover:bg-elevated hover:text-ink"
              >
                <XIcon className="h-4 w-4" />
              </button>
            </div>

            {toast.actionLabel && (
              <button
                type="button"
                onClick={() => {
                  toast.onAction?.()
                  onDismiss(toast.id)
                }}
                className="ml-12 mt-2 inline-flex items-center gap-1.5 rounded-lg bg-brand-soft px-2.5 py-1.5 text-xs font-bold text-brand-strong transition hover:brightness-95"
              >
                {toast.actionLabel}
                <ArrowRightIcon className="h-3.5 w-3.5" strokeWidth={2.2} />
              </button>
            )}

            <span className="absolute inset-x-0 bottom-0 h-0.5 bg-line/60">
              <span
                className={`toast-progress block h-full ${variant.bar}`}
                style={{ animationDuration: `${toast.duration}ms` }}
              />
            </span>
          </div>
        )
      })}
    </div>
  )
}
