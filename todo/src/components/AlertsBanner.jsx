import { AlertIcon, ArrowRightIcon, XIcon } from './icons'

export function AlertsBanner({ alerts, onViewTasks, onDismiss }) {
  if (alerts.length === 0) return null

  const overdueCount = alerts.filter((alert) => alert.dueInfo.isOverdue).length
  const headline =
    overdueCount > 0
      ? `${overdueCount} overdue ${overdueCount === 1 ? 'task needs' : 'tasks need'} your attention`
      : `${alerts.length} ${alerts.length === 1 ? 'task is' : 'tasks are'} due soon`

  return (
    <section
      role="alert"
      aria-live="assertive"
      className={[
        'animate-slide-in relative mb-6 overflow-hidden rounded-xl border p-4 shadow-soft',
        overdueCount > 0
          ? 'border-danger/25 bg-danger-soft/70'
          : 'border-warning/25 bg-warning-soft/70',
      ].join(' ')}
    >
      <div className="flex items-start gap-3">
        <span
          className={[
            'grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-card shadow-sm',
            overdueCount > 0 ? 'text-danger' : 'text-warning',
          ].join(' ')}
        >
          <AlertIcon className="h-5 w-5" />
        </span>

        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-ink">Task reminder</p>
          <p className="mt-0.5 text-sm text-muted">{headline}</p>

          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {alerts.slice(0, 4).map(({ task, dueInfo }) => (
              <span
                key={task.id}
                className={[
                  'inline-flex max-w-full items-center gap-1.5 rounded-full border border-line bg-card/80 px-2.5 py-1 text-xs font-semibold',
                  dueInfo.isOverdue ? 'text-danger' : 'text-warning',
                ].join(' ')}
              >
                <span
                  className={[
                    'h-1.5 w-1.5 shrink-0 rounded-full',
                    dueInfo.isOverdue ? 'bg-danger' : 'bg-warning',
                  ].join(' ')}
                />
                <span className="truncate">{task.title}</span>
                <span className="font-medium text-muted">— {dueInfo.label}</span>
              </span>
            ))}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={onViewTasks}
            className="hidden items-center gap-1.5 rounded-lg bg-card px-2.5 py-1.5 text-xs font-bold text-ink shadow-sm transition hover:shadow-lift sm:inline-flex"
          >
            Review
            <ArrowRightIcon className="h-3.5 w-3.5" strokeWidth={2.2} />
          </button>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss reminder banner"
            className="grid h-8 w-8 place-items-center rounded-lg text-muted transition hover:bg-card hover:text-ink"
          >
            <XIcon className="h-4 w-4" />
          </button>
        </div>
      </div>
    </section>
  )
}
