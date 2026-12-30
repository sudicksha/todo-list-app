import { useEffect, useState } from 'react'
import { fromDateTimeLocal, getDueInfo, PRIORITIES, PRIORITY_META, toDateTimeLocal } from '../utils'
import { CalendarIcon, CheckIcon, PencilIcon, PlusIcon, XIcon } from './icons'

const fieldClass =
  'w-full rounded-xl border border-line bg-elevated px-3.5 py-2.5 text-sm font-medium text-ink outline-none transition placeholder:text-muted/70 hover:border-brand/40 focus:border-brand focus:ring-4 focus:ring-brand/15'

export function TaskFormModal({ initialTask, onSubmit, onClose }) {
  const isEditing = Boolean(initialTask)
  const [title, setTitle] = useState(initialTask?.title ?? '')
  const [description, setDescription] = useState(initialTask?.description ?? '')
  const [dueAt, setDueAt] = useState(toDateTimeLocal(initialTask?.dueAt))
  const [priority, setPriority] = useState(initialTask?.priority ?? 'Medium')
  const [error, setError] = useState('')

  useEffect(() => {
    document.body.classList.add('modal-open')
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      document.body.classList.remove('modal-open')
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [onClose])

  const dueInfo = dueAt ? getDueInfo(fromDateTimeLocal(dueAt)) : null

  function handleSubmit(event) {
    event.preventDefault()
    const cleanTitle = title.trim()

    if (!cleanTitle) {
      setError('Please give your task a title.')
      return
    }

    onSubmit({
      title: cleanTitle,
      description: description.trim(),
      dueAt: fromDateTimeLocal(dueAt),
      priority,
    })
  }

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
        aria-labelledby="task-form-title"
        className="modal-panel my-auto w-full max-w-lg overflow-hidden rounded-2xl border border-line bg-card shadow-lift"
      >
        <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-soft text-brand-strong">
              {isEditing ? <PencilIcon className="h-5 w-5" /> : <PlusIcon className="h-5 w-5" />}
            </span>
            <div>
              <h2 id="task-form-title" className="text-lg font-bold text-ink">
                {isEditing ? 'Edit task' : 'Add a new task'}
              </h2>
              <p className="text-xs font-medium text-muted">
                {isEditing ? 'Update the details and save your changes.' : 'Small steps add up. What will you do next?'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close task form"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-muted transition hover:bg-elevated hover:text-ink"
          >
            <XIcon className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-5 py-5 sm:px-6">
          <div>
            <label htmlFor="task-title" className="mb-1.5 block text-sm font-semibold text-ink">
              Task title <span className="text-danger">*</span>
            </label>
            <input
              id="task-title"
              type="text"
              value={title}
              onChange={(event) => {
                setTitle(event.target.value)
                if (error) setError('')
              }}
              maxLength={120}
              autoFocus
              autoComplete="off"
              placeholder="e.g. Finish the project proposal"
              className={fieldClass}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? 'task-title-error' : undefined}
            />
            {error && (
              <p id="task-title-error" role="alert" className="mt-1.5 text-xs font-semibold text-danger">
                {error}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="task-description" className="mb-1.5 block text-sm font-semibold text-ink">
              Description <span className="font-normal text-muted">(optional)</span>
            </label>
            <textarea
              id="task-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              rows={3}
              maxLength={500}
              placeholder="Add a few notes, links or next steps…"
              className={`${fieldClass} resize-none`}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="task-due" className="mb-1.5 block text-sm font-semibold text-ink">
                Due date &amp; time
              </label>
              <div className="relative">
                <CalendarIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  id="task-due"
                  type="datetime-local"
                  value={dueAt}
                  onChange={(event) => setDueAt(event.target.value)}
                  className={`${fieldClass} pl-9`}
                />
              </div>
              <p className="mt-1.5 text-[11px] font-medium text-muted">
                {!dueAt
                  ? 'Optional — add a deadline for reminders.'
                  : dueInfo?.isOverdue
                    ? 'That date is in the past, so it will be flagged as overdue.'
                    : 'We will remind you when it is due.'}
              </p>
            </div>

            <div>
              <span className="mb-1.5 block text-sm font-semibold text-ink">Priority</span>
              <div
                role="group"
                aria-label="Priority level"
                className="grid grid-cols-3 gap-1.5 rounded-xl border border-line bg-elevated p-1"
              >
                {PRIORITIES.map((level) => {
                  const meta = PRIORITY_META[level]
                  const selected = priority === level
                  return (
                    <button
                      key={level}
                      type="button"
                      onClick={() => setPriority(level)}
                      aria-pressed={selected}
                      className={[
                        'inline-flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-bold transition',
                        selected
                          ? 'bg-card text-ink shadow-sm ring-1 ring-line'
                          : 'text-muted hover:text-ink',
                      ].join(' ')}
                    >
                      <span className={`h-2 w-2 rounded-full ${meta.dot}`} />
                      {level}
                    </button>
                  )
                })}
              </div>
              <p className="mt-1.5 text-[11px] font-medium text-muted">
                High-priority tasks appear first when deadlines match.
              </p>
            </div>
          </div>

          <div className="flex flex-col-reverse gap-2.5 border-t border-line pt-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center justify-center rounded-xl border border-line bg-card px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-elevated"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-sm font-bold text-on-brand shadow-soft transition hover:-translate-y-0.5 hover:bg-brand-strong hover:shadow-lift active:translate-y-0"
            >
              <CheckIcon className="h-4 w-4" strokeWidth={2.6} />
              {isEditing ? 'Save changes' : 'Add task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
