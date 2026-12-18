import { ChartIcon, CheckIcon, GearIcon, ListIcon, PlusIcon } from './icons'

const TABS = [
  { id: 'tasks', label: 'Tasks', Icon: ListIcon },
  { id: 'dashboard', label: 'Dashboard', Icon: ChartIcon },
]

function TabButton({ tab, isActive, onClick, badge }) {
  const { Icon } = tab

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={isActive}
      className={[
        'group relative inline-flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition-colors sm:flex-none',
        isActive
          ? 'bg-brand text-on-brand shadow-sm'
          : 'text-muted hover:bg-elevated hover:text-ink',
      ].join(' ')}
    >
      <Icon className="h-4 w-4" />
      <span>{tab.label}</span>
      {badge > 0 && (
        <span
          className={[
            'inline-flex min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold leading-5',
            isActive ? 'bg-white/20 text-on-brand' : 'bg-brand-soft text-brand-strong',
          ].join(' ')}
        >
          {badge}
        </span>
      )}
    </button>
  )
}

export function Header({
  view,
  onViewChange,
  onOpenSettings,
  onNewTask,
  pendingCount,
  dueCount,
  notificationsEnabled,
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-line/80 bg-page/80 backdrop-blur-xl">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <div className="flex h-16 items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand to-brand-strong text-on-brand shadow-soft">
              <CheckIcon className="h-5 w-5" strokeWidth={2.6} />
            </span>
            <div className="min-w-0">
              <p className="truncate text-lg font-extrabold tracking-tight text-ink">TaskFlow</p>
              <p className="hidden truncate text-xs font-medium text-muted sm:block">
                Plan less. Finish more.
              </p>
            </div>
          </div>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-1 rounded-xl border border-line bg-card/70 p-1 sm:flex"
          >
            {TABS.map((tab) => (
              <TabButton
                key={tab.id}
                tab={tab}
                isActive={view === tab.id}
                onClick={() => onViewChange(tab.id)}
                badge={tab.id === 'tasks' ? pendingCount : 0}
              />
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onNewTask}
              aria-label="New task"
              title="New task"
              className="inline-flex items-center gap-2 rounded-xl bg-brand px-3 py-2.5 text-sm font-semibold text-on-brand shadow-soft transition hover:-translate-y-0.5 hover:bg-brand-strong hover:shadow-lift active:translate-y-0 md:px-3.5"
            >
              <PlusIcon className="h-4 w-4" strokeWidth={2.4} />
              <span className="hidden md:inline">New task</span>
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Open settings"
              className="relative grid h-10 w-10 place-items-center rounded-xl border border-line bg-card text-muted shadow-sm transition hover:-translate-y-0.5 hover:text-ink hover:shadow-lift"
            >
              <GearIcon className="h-5 w-5" />
              {notificationsEnabled && dueCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-danger px-1 text-[10px] font-bold text-white">
                  {dueCount > 9 ? '9+' : dueCount}
                </span>
              )}
            </button>
          </div>
        </div>

        <nav
          aria-label="Mobile navigation"
          className="flex items-center gap-1 border-t border-line/70 py-2.5 sm:hidden"
        >
          {TABS.map((tab) => (
            <TabButton
              key={tab.id}
              tab={tab}
              isActive={view === tab.id}
              onClick={() => onViewChange(tab.id)}
              badge={tab.id === 'tasks' ? pendingCount : 0}
            />
          ))}
        </nav>
      </div>
    </header>
  )
}
