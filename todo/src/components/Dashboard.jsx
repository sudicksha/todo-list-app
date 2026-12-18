import {
  formatDateTime,
  getDueInfo,
  PRIORITIES,
  PRIORITY_META,
  sortPendingTasks,
} from '../utils'
import {
  ArrowLeftIcon,
  CheckCircleIcon,
  ClockIcon,
  ListIcon,
  PlusIcon,
  TimerIcon,
  TrendingIcon,
} from './icons'

const SUMMARY_CARDS = [
  {
    key: 'total',
    label: 'Total tasks',
    hint: 'Everything on your list',
    Icon: ListIcon,
    iconClass: 'bg-brand-soft text-brand-strong',
    valueClass: 'text-ink',
  },
  {
    key: 'completed',
    label: 'Completed',
    hint: 'Wins in the bank',
    Icon: CheckCircleIcon,
    iconClass: 'bg-success-soft text-success',
    valueClass: 'text-success',
  },
  {
    key: 'pending',
    label: 'Pending',
    hint: 'Still in progress',
    Icon: ClockIcon,
    iconClass: 'bg-warning-soft text-warning',
    valueClass: 'text-ink',
  },
  {
    key: 'rate',
    label: 'Completion rate',
    hint: 'Completed vs. total',
    Icon: TrendingIcon,
    iconClass: 'bg-brand-soft text-brand-strong',
    valueClass: 'text-brand-strong',
  },
]

export function Dashboard({ tasks, now, onNewTask, onBackToTasks }) {
  const total = tasks.length
  const completed = tasks.filter((task) => task.completed).length
  const pending = total - completed
  const rate = total === 0 ? 0 : Math.round((completed / total) * 100)
  const pendingRate = total === 0 ? 0 : 100 - rate

  const pendingTasks = sortPendingTasks(tasks.filter((task) => !task.completed))
  const nextUp = pendingTasks.slice(0, 4)
  const overdue = pendingTasks.filter((task) => getDueInfo(task.dueAt, now).isOverdue).length

  const priorityCounts = PRIORITIES.reduce((counts, level) => {
    const matches = tasks.filter((task) => task.priority === level)
    counts[level] = {
      total: matches.length,
      completed: matches.filter((task) => task.completed).length,
    }
    return counts
  }, {})

  const maxPriorityCount = Math.max(1, ...PRIORITIES.map((level) => priorityCounts[level].total))

  const summaryValues = {
    total,
    completed,
    pending,
    rate: `${rate}%`,
  }

  if (total === 0) {
    return (
      <div className="animate-fade-in">
        <div className="rounded-2xl border border-dashed border-line bg-card/60 px-6 py-16 text-center shadow-soft">
          <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-brand-soft text-brand-strong">
            <TrendingIcon className="h-8 w-8" />
          </span>
          <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-ink">
            Your dashboard is warming up
          </h1>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-muted">
            Add a task or two and this space will fill up with live progress, priority
            breakdowns and completion trends.
          </p>
          <button
            type="button"
            onClick={onNewTask}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-bold text-on-brand shadow-soft transition hover:-translate-y-0.5 hover:bg-brand-strong hover:shadow-lift"
          >
            <PlusIcon className="h-4 w-4" strokeWidth={2.5} />
            Add your first task
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="animate-fade-in">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
            Productivity dashboard
          </h1>
          <p className="mt-1 text-sm text-muted">
            A live snapshot of your progress, priorities and deadlines.
          </p>
        </div>
        <button
          type="button"
          onClick={onBackToTasks}
          className="inline-flex items-center gap-2 rounded-xl border border-line bg-card px-3.5 py-2.5 text-sm font-semibold text-ink shadow-sm transition hover:-translate-y-0.5 hover:shadow-lift"
        >
          <ArrowLeftIcon className="h-4 w-4" />
          Back to tasks
        </button>
      </div>

      <section aria-label="Task summary" className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {SUMMARY_CARDS.map((card, index) => {
          const { Icon } = card
          return (
            <article
              key={card.key}
              className="animate-slide-in rounded-xl border border-line bg-card p-4 shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift sm:p-5"
              style={{ animationDelay: `${index * 60}ms` }}
            >
              <div className="flex items-start justify-between gap-2">
                <span className={`grid h-10 w-10 place-items-center rounded-xl ${card.iconClass}`}>
                  <Icon className="h-5 w-5" />
                </span>
                {card.key === 'pending' && overdue > 0 && (
                  <span className="rounded-full bg-danger-soft px-2 py-0.5 text-[10px] font-bold text-danger">
                    {overdue} overdue
                  </span>
                )}
              </div>
              <p className="mt-3 text-xs font-bold uppercase tracking-wider text-muted">
                {card.label}
              </p>
              <p className={`mt-1 text-3xl font-extrabold leading-none ${card.valueClass}`}>
                {summaryValues[card.key]}
              </p>
              <p className="mt-1.5 text-[11px] font-medium text-muted">{card.hint}</p>
            </article>
          )
        })}
      </section>

      <section
        aria-label="Completion progress"
        className="animate-slide-in mt-4 rounded-xl border border-line bg-card p-4 shadow-soft sm:p-6"
        style={{ animationDelay: '120ms' }}
      >
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-muted">Overall progress</h2>
            <p className="mt-1 text-sm text-muted">
              <span className="font-bold text-ink">{completed}</span> of{' '}
              <span className="font-bold text-ink">{total}</span> tasks completed
            </p>
          </div>
          <p className="text-3xl font-extrabold text-brand-strong">{rate}%</p>
        </div>

        <div
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={rate}
          aria-label={`Completion rate ${rate}%`}
          className="mt-4 h-3 overflow-hidden rounded-full bg-elevated ring-1 ring-line"
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-brand to-success transition-[width] duration-700 ease-out"
            style={{ width: `${rate}%` }}
          />
        </div>
        <div className="mt-2 flex items-center justify-between text-[11px] font-semibold text-muted">
          <span>{completed} completed</span>
          <span>{pending} pending</span>
        </div>
      </section>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <section
          aria-label="Status breakdown"
          className="animate-slide-in rounded-xl border border-line bg-card p-4 shadow-soft sm:p-6"
          style={{ animationDelay: '180ms' }}
        >
          <h2 className="text-sm font-bold uppercase tracking-wider text-muted">Status breakdown</h2>
          <p className="mt-1 text-sm text-muted">How your list splits between done and to-do.</p>

          <div className="mt-5 flex flex-col items-center gap-6 sm:flex-row sm:justify-around">
            <div
              className="relative grid h-44 w-44 shrink-0 place-items-center rounded-full"
              style={{
                background: `conic-gradient(var(--success) 0 ${rate}%, var(--brand) ${rate}% 100%)`,
              }}
              role="img"
              aria-label={`${completed} completed and ${pending} pending tasks`}
            >
              <div className="grid h-[7.5rem] w-[7.5rem] place-items-center rounded-full bg-card shadow-inner">
                <div className="text-center">
                  <p className="text-3xl font-extrabold leading-none text-ink">{rate}%</p>
                  <p className="mt-1 text-xs font-semibold text-muted">complete</p>
                </div>
              </div>
            </div>

            <div className="w-full max-w-xs space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-sm font-semibold text-ink">
                  <span className="h-2.5 w-2.5 rounded-full bg-success" />
                  Completed
                </span>
                <span className="text-sm font-bold text-ink">
                  {completed}{' '}
                  <span className="text-xs font-medium text-muted">({rate}%)</span>
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-sm font-semibold text-ink">
                  <span className="h-2.5 w-2.5 rounded-full bg-brand" />
                  Pending
                </span>
                <span className="text-sm font-bold text-ink">
                  {pending}{' '}
                  <span className="text-xs font-medium text-muted">({pendingRate}%)</span>
                </span>
              </div>

              <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-elevated ring-1 ring-line">
                <div className="flex h-full">
                  <span className="h-full bg-success" style={{ width: `${rate}%` }} />
                  <span className="h-full bg-brand" style={{ width: `${pendingRate}%` }} />
                </div>
              </div>
              <p className="text-[11px] font-medium text-muted">
                {rate === 100
                  ? 'Everything is done. Time to plan your next win.'
                  : `${pending} ${pending === 1 ? 'task' : 'tasks'} left to reach 100%.`}
              </p>
            </div>
          </div>
        </section>

        <section
          aria-label="Priority breakdown"
          className="animate-slide-in rounded-xl border border-line bg-card p-4 shadow-soft sm:p-6"
          style={{ animationDelay: '240ms' }}
        >
          <h2 className="text-sm font-bold uppercase tracking-wider text-muted">Priority breakdown</h2>
          <p className="mt-1 text-sm text-muted">Where your workload is concentrated.</p>

          <div className="mt-5 space-y-5">
            {PRIORITIES.slice()
              .reverse()
              .map((level) => {
                const meta = PRIORITY_META[level]
                const counts = priorityCounts[level]
                const width = (counts.total / maxPriorityCount) * 100

                return (
                  <div key={level}>
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-sm font-semibold text-ink">
                        <span className={`h-2.5 w-2.5 rounded-full ${meta.dot}`} />
                        {level}
                      </span>
                      <span className="text-xs font-semibold text-muted">
                        {counts.completed} done · {counts.total - counts.completed} pending
                      </span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-elevated ring-1 ring-line">
                      <div
                        className={`h-full rounded-full ${meta.chart} transition-[width] duration-700 ease-out`}
                        style={{ width: `${width}%` }}
                      />
                    </div>
                  </div>
                )
              })}
          </div>

          <div className="mt-6 rounded-xl border border-line bg-elevated p-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-muted">
              <TimerIcon className="h-4 w-4 text-brand" />
              <span>
                {overdue > 0
                  ? `${overdue} ${overdue === 1 ? 'task is' : 'tasks are'} overdue right now.`
                  : 'No overdue tasks. Your deadlines are under control.'}
              </span>
            </div>
          </div>
        </section>
      </div>

      <section
        aria-label="Next up"
        className="animate-slide-in mt-4 rounded-xl border border-line bg-card p-4 shadow-soft sm:p-6"
        style={{ animationDelay: '300ms' }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-muted">Next up</h2>
            <p className="mt-1 text-sm text-muted">Your closest pending deadlines, at a glance.</p>
          </div>
          <button
            type="button"
            onClick={onBackToTasks}
            className="text-xs font-bold text-brand-strong transition hover:underline"
          >
            View all tasks
          </button>
        </div>

        {nextUp.length > 0 ? (
          <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
            {nextUp.map((task) => {
              const dueInfo = getDueInfo(task.dueAt, now)
              const meta = PRIORITY_META[task.priority]

              return (
                <li
                  key={task.id}
                  className="flex items-center gap-3 rounded-xl border border-line bg-elevated px-3.5 py-3"
                >
                  <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${meta.dot}`} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-ink">{task.title}</p>
                    <p className="text-[11px] font-medium text-muted">
                      {task.dueAt
                        ? `${formatDateTime(task.dueAt)} · ${dueInfo.label}`
                        : 'No due date · ' + task.priority + ' priority'}
                    </p>
                  </div>
                  {dueInfo.isOverdue && (
                    <span className="shrink-0 rounded-full bg-danger-soft px-2 py-0.5 text-[10px] font-bold text-danger">
                      Overdue
                    </span>
                  )}
                </li>
              )
            })}
          </ul>
        ) : (
          <div className="mt-4 flex items-center gap-3 rounded-xl border border-dashed border-success/30 bg-success-soft/50 px-4 py-5">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-card text-success shadow-sm">
              <CheckCircleIcon className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-bold text-ink">All tasks completed</p>
              <p className="text-xs text-muted">
                Nothing is pending right now. Add a new task whenever you are ready.
              </p>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
