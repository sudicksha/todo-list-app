import { useState } from 'react'
import { classNames, formatShortDate, getDueInfo, PRIORITY_META } from '../utils'
import { CheckIcon, ClockIcon, PencilIcon, TrashIcon } from './icons'

const DUE_TONES = {
  default: 'border-line bg-elevated text-muted',
  warning: 'border-warning/25 bg-warning-soft text-warning',
  danger: 'border-danger/25 bg-danger-soft text-danger',
  muted: 'border-line bg-elevated text-muted',
}

export function TaskCard({
  task,
  now,
  isCompleting,
  isDeleting,
  onToggle,
  onEdit,
  onDelete,
  onPriorityChange,
  onRename,
}) {
  const [editingTitle, setEditingTitle] = useState(false)
  const [titleDraft, setTitleDraft] = useState(task.title)
  const meta = PRIORITY_META[task.priority]
  const dueInfo = getDueInfo(task.dueAt, now)
  const busy = isCompleting || isDeleting

  return (
    <article
      className={classNames(
        'task-card animate-slide-in group relative rounded-xl border border-line border-l-4 bg-card p-4 shadow-soft sm:p-5',
        task.completed ? 'border-l-success bg-elevated/50' : meta.accent,
        isCompleting && 'is-completing',
        isDeleting && 'is-deleting',
      )}
    >
      <div className="flex items-start gap-3 sm:gap-4">
        <button
          type="button"
          onClick={() => onToggle(task.id)}
          disabled={busy}
          aria-label={
            task.completed ? `Mark "${task.title}" as pending` : `Mark "${task.title}" as completed`
          }
          aria-pressed={task.completed}
          className={classNames(
            'check-ring relative mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 transition',
            task.completed || isCompleting
              ? 'border-success bg-success text-white'
              : 'border-line bg-card text-transparent hover:border-brand hover:bg-brand-soft',
          )}
        >
          {(task.completed || isCompleting) && <CheckIcon className="h-3.5 w-3.5" strokeWidth={3} />}
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            {editingTitle ? (
              <form className="flex min-w-0 flex-1 gap-2" onSubmit={(event) => { event.preventDefault(); onRename(task.id, titleDraft); setEditingTitle(false) }}>
                <input aria-label="Edit task title" autoFocus maxLength={120} value={titleDraft} onChange={(event) => setTitleDraft(event.target.value)} className="min-w-0 flex-1 rounded-lg border border-line bg-elevated px-2 py-1 text-sm font-bold text-ink outline-none focus:ring-2 focus:ring-brand/30" />
                <button type="submit" className="rounded-lg bg-brand px-2 py-1 text-xs font-bold text-on-brand">Save</button>
                <button type="button" onClick={() => { setTitleDraft(task.title); setEditingTitle(false) }} className="rounded-lg border border-line px-2 py-1 text-xs font-semibold text-muted">Cancel</button>
              </form>
            ) : <h3
              className={classNames(
                'task-title min-w-0 break-words text-[15px] font-bold leading-snug sm:text-base',
                task.completed ? 'completed-title text-muted' : 'text-ink',
              )}
            >
              {task.title}
            </h3>}

            <div className="flex shrink-0 items-center gap-1 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
              <button
                type="button"
                onClick={() => { setTitleDraft(task.title); setEditingTitle(true) }}
                disabled={busy || editingTitle}
                aria-label={`Rename "${task.title}" inline`}
                title="Rename inline"
                className="rounded-lg px-2 py-1 text-xs font-semibold text-muted transition hover:bg-brand-soft hover:text-brand-strong"
              >Rename</button>
              <button
                type="button"
                onClick={() => onEdit(task)}
                disabled={busy}
                aria-label={`Edit "${task.title}"`}
                title="Edit task"
                className="grid h-8 w-8 place-items-center rounded-lg text-muted transition hover:bg-brand-soft hover:text-brand-strong"
              >
                <PencilIcon className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onDelete(task.id)}
                disabled={busy}
                aria-label={`Delete "${task.title}"`}
                title="Delete task"
                className="grid h-8 w-8 place-items-center rounded-lg text-muted transition hover:bg-danger-soft hover:text-danger"
              >
                <TrashIcon className="h-4 w-4" />
              </button>
            </div>
          </div>

          {task.description && (
            <p
              className={classNames(
                'mt-1 line-clamp-2 break-words text-sm',
                task.completed ? 'text-muted/80' : 'text-muted',
              )}
            >
              {task.description}
            </p>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <span
              className={classNames(
                'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold',
                meta.pill,
              )}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
              {task.priority} priority
            </span>

            {!task.completed && (
              <span role="group" aria-label={`Set ${task.title} priority`} className="inline-flex gap-1">
                {['High', 'Medium', 'Low'].map((level) => (
                  <button key={level} type="button" onClick={() => onPriorityChange(task.id, level)} aria-pressed={task.priority === level}
                    className={classNames('rounded-full border px-2 py-1 text-[10px] font-bold transition', task.priority === level ? 'border-brand bg-brand text-on-brand' : 'border-line bg-card text-muted hover:border-brand hover:text-ink')}>
                    {level}
                  </button>
                ))}
              </span>
            )}

            {task.dueAt && (
              <span
                className={classNames(
                  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold',
                  DUE_TONES[dueInfo.tone] || DUE_TONES.default,
                )}
              >
                <ClockIcon className="h-3 w-3" strokeWidth={2.2} />
                {dueInfo.label}
              </span>
            )}

            {task.completed && task.completedAt && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-elevated px-2.5 py-1 text-[11px] font-semibold text-muted">
                <CheckIcon className="h-3 w-3" strokeWidth={2.6} />
                Completed {formatShortDate(task.completedAt)}
              </span>
            )}
          </div>
        </div>
      </div>
    </article>
  )
}
