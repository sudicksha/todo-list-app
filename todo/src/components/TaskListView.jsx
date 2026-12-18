import { useMemo, useState } from 'react'
import { classNames, PRIORITIES, sortCompletedTasks, sortPendingTasks } from '../utils'
import { CheckCircleIcon, FilterIcon, InboxIcon, PlusIcon, SearchIcon } from './icons'
import { TaskCard } from './TaskCard'

const selectClass =
  'h-10 w-full rounded-xl border border-line bg-card px-3 text-sm font-semibold text-ink outline-none transition hover:border-brand/40 focus:border-brand focus:ring-4 focus:ring-brand/15'

function SectionHeading({ title, count, tone }) {
  return (
    <div className="mb-3 flex items-center gap-2">
      <h2 className="text-sm font-extrabold uppercase tracking-wider text-muted">{title}</h2>
      <span
        className={classNames(
          'inline-flex min-w-6 items-center justify-center rounded-full px-2 py-0.5 text-[11px] font-bold',
          tone === 'success' ? 'bg-success-soft text-success' : 'bg-brand-soft text-brand-strong',
        )}
      >
        {count}
      </span>
    </div>
  )
}

export function TaskListView({
  tasks,
  now,
  completingIds,
  deletingIds,
  onNewTask,
  onToggle,
  onEdit,
  onDelete,
  onClearCompleted,
  onMarkAllDone,
  onPriorityChange,
  onRename,
  completedCount,
  pendingCount,
}) {
  const [status, setStatus] = useState('all')
  const [priority, setPriority] = useState('all')
  const [query, setQuery] = useState('')

  const filteredTasks = useMemo(() => {
    const needle = query.trim().toLowerCase()

    return tasks.filter((task) => {
      const matchesStatus =
        status === 'all' ||
        (status === 'pending' && !task.completed) ||
        (status === 'completed' && task.completed)
      const matchesPriority = priority === 'all' || task.priority === priority
      const matchesQuery =
        !needle ||
        task.title.toLowerCase().includes(needle) ||
        task.description.toLowerCase().includes(needle)

      return matchesStatus && matchesPriority && matchesQuery
    })
  }, [tasks, status, priority, query])

  const pendingTasks = useMemo(
    () => sortPendingTasks(filteredTasks.filter((task) => !task.completed)),
    [filteredTasks],
  )
  const completedTasks = useMemo(
    () => sortCompletedTasks(filteredTasks.filter((task) => task.completed)),
    [filteredTasks],
  )

  const hasFilters = status !== 'all' || priority !== 'all' || Boolean(query.trim())
  const showPending = status !== 'completed'
  const showCompleted = status !== 'pending' && completedTasks.length > 0
  const noMatches = filteredTasks.length === 0

  function clearFilters() {
    setStatus('all')
    setPriority('all')
    setQuery('')
  }

  return (
    <div className="animate-fade-in">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
            Your tasks
          </h1>
          <p className="mt-1 text-sm text-muted">
            {tasks.length === 0
              ? 'A clear list is a clear mind. Add your first task to get started.'
              : `${tasks.filter((task) => !task.completed).length} pending · ${tasks.filter((task) => task.completed).length} completed`}
          </p>
        </div>

        <button
          type="button"
          onClick={onNewTask}
          className="inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-bold text-on-brand shadow-soft transition hover:-translate-y-0.5 hover:bg-brand-strong hover:shadow-lift active:translate-y-0"
        >
          <PlusIcon className="h-4 w-4" strokeWidth={2.5} />
          New task
        </button>
      </div>

      <div className="mb-6 rounded-xl border border-line bg-card p-3 shadow-soft">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={onMarkAllDone} disabled={pendingCount === 0} className="rounded-lg border border-line bg-card px-3 py-1.5 text-xs font-bold text-ink transition hover:bg-brand-soft disabled:opacity-50">Mark All Done</button>
            <button type="button" onClick={onClearCompleted} disabled={completedCount === 0} className="rounded-lg border border-line bg-card px-3 py-1.5 text-xs font-bold text-ink transition hover:bg-danger-soft disabled:opacity-50">Clear Completed</button>
          </div>
        </div>
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
          <div className="relative min-w-0 flex-1">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <label htmlFor="task-search" className="sr-only">
              Search tasks
            </label>
            <input
              id="task-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by title or description…"
              className="h-10 w-full rounded-xl border border-line bg-elevated pl-9 pr-3 text-sm font-medium text-ink outline-none transition placeholder:text-muted/70 hover:border-brand/40 focus:border-brand focus:ring-4 focus:ring-brand/15"
            />
          </div>

          <div
            role="group"
            aria-label="Filter tasks by status"
            className="flex items-center gap-1 rounded-xl border border-line bg-elevated p-1"
          >
            {[
              { id: 'all', label: 'All' },
              { id: 'pending', label: 'Active' },
              { id: 'completed', label: 'Completed' },
            ].map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => setStatus(option.id)}
                aria-pressed={status === option.id}
                className={classNames(
                  'flex-1 rounded-lg px-3 py-1.5 text-xs font-bold transition lg:flex-none',
                  status === option.id
                    ? 'bg-card text-ink shadow-sm ring-1 ring-line'
                    : 'text-muted hover:text-ink',
                )}
              >
                {option.label}
              </button>
            ))}
          </div>

          <div className="relative lg:w-44">
            <FilterIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <label htmlFor="priority-filter" className="sr-only">
              Filter by priority
            </label>
            <select
              id="priority-filter"
              value={priority}
              onChange={(event) => setPriority(event.target.value)}
              className={`${selectClass} pl-9`}
            >
              <option value="all">All priorities</option>
              {PRIORITIES.map((level) => (
                <option key={level} value={level}>
                  {level} priority
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {noMatches ? (
        <div className="rounded-xl border border-dashed border-line bg-card/60 px-6 py-14 text-center shadow-soft">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-brand-soft text-brand-strong">
            {tasks.length === 0 ? <InboxIcon className="h-7 w-7" /> : <SearchIcon className="h-7 w-7" />}
          </span>
          <h2 className="mt-4 text-lg font-bold text-ink">
            {tasks.length === 0 ? 'Your list is clear' : 'No matching tasks'}
          </h2>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted">
            {tasks.length === 0
              ? 'Add your first task and start making progress, one small win at a time.'
              : 'Try a different search term, or reset your filters to see everything.'}
          </p>
          <button
            type="button"
            onClick={tasks.length === 0 ? onNewTask : clearFilters}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-bold text-on-brand shadow-soft transition hover:-translate-y-0.5 hover:bg-brand-strong hover:shadow-lift"
          >
            {tasks.length === 0 ? (
              <>
                <PlusIcon className="h-4 w-4" strokeWidth={2.5} />
                Add your first task
              </>
            ) : (
              'Clear filters'
            )}
          </button>
        </div>
      ) : (
        <div className="space-y-7">
          {showPending && (
            <section aria-labelledby="pending-heading">
              <div id="pending-heading">
                <SectionHeading title="Pending" count={pendingTasks.length} />
              </div>

              {pendingTasks.length > 0 ? (
                <div className="space-y-3">
                  {pendingTasks.map((task) => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      now={now}
                      isCompleting={completingIds.has(task.id)}
                      isDeleting={deletingIds.has(task.id)}
                      onToggle={onToggle}
                      onEdit={onEdit}
                      onDelete={onDelete}
                      onPriorityChange={onPriorityChange}
                      onRename={onRename}
                    />
                  ))}
                </div>
              ) : (
                <div className="flex items-center gap-3 rounded-xl border border-dashed border-success/30 bg-success-soft/50 px-4 py-5">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-card text-success shadow-sm">
                    <CheckCircleIcon className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-ink">All caught up</p>
                    <p className="text-xs text-muted">
                      {hasFilters
                        ? 'No pending tasks match these filters.'
                        : 'Nice work — nothing is waiting on you right now.'}
                    </p>
                  </div>
                </div>
              )}
            </section>
          )}

          {showCompleted && (
            <section aria-labelledby="completed-heading">
              <div id="completed-heading">
                <SectionHeading title="Completed" count={completedTasks.length} tone="success" />
              </div>
              <div className="space-y-3">
                {completedTasks.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    now={now}
                    isCompleting={completingIds.has(task.id)}
                    isDeleting={deletingIds.has(task.id)}
                    onToggle={onToggle}
                    onEdit={onEdit}
                    onDelete={onDelete}
                    onPriorityChange={onPriorityChange}
                    onRename={onRename}
                  />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  )
}
