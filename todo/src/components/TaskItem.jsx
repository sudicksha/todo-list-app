import { useState } from 'react'

const PRIORITIES = ['High', 'Medium', 'Low']

export function TaskItem({ task, onToggle, onDelete, onUpdate, onDuplicate, onEdit, clockFormat = '12', dateFormat = 'locale' }) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(task.title)

  function saveTitle(event) {
    event.preventDefault()
    const title = draft.trim()
    if (!title) return
    onUpdate(task.id, { title })
    setEditing(false)
  }

  function cancelEdit() { setDraft(task.title); setEditing(false) }

  return (
    <li className={`task-row${task.completed ? ' is-complete' : ''}`}>
      <button type="button" className="check-button" onClick={() => onToggle(task)} aria-label={task.completed ? `Undo ${task.title}` : `Complete ${task.title}`} aria-pressed={task.completed}>{task.completed && <span aria-hidden="true">✓</span>}</button>
      <div className="task-main">
        {editing ? (
          <form className="edit-form" onSubmit={saveTitle}>
            <label className="sr-only" htmlFor={`edit-${task.id}`}>Edit task title</label>
            <input id={`edit-${task.id}`} autoFocus value={draft} onChange={(event) => setDraft(event.target.value)} maxLength={160} />
            <button type="submit" className="small-action save-action" disabled={!draft.trim()}>Save</button>
            <button type="button" className="small-action" onClick={cancelEdit}>Cancel</button>
          </form>
        ) : (
          <div className="task-title-line"><span className="task-title">{task.title}</span><button type="button" className="icon-action" onClick={() => { setDraft(task.title); setEditing(true) }} aria-label={`Edit ${task.title}`} title="Edit task">✎</button></div>
        )}
        <div className="task-meta">
          <span className={`priority-tag priority-${task.priority.toLowerCase()}`}>{task.priority}</span>
          <div className="priority-options" role="group" aria-label={`Set priority for ${task.title}`}>
            {PRIORITIES.map((priority) => <button key={priority} type="button" className={`priority-choice${task.priority === priority ? ' active' : ''}`} onClick={() => onUpdate(task.id, { priority })} aria-pressed={task.priority === priority}>{priority}</button>)}
          </div>
        </div>
        <div className="task-extra"><p>{task.description || 'No description'}</p><span>{task.dueAt ? `Due ${(() => {const d=new Date(task.dueAt), pad=n=>String(n).padStart(2,'0');const date=dateFormat==='ymd'?`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`:dateFormat==='dmy'?`${pad(d.getDate())}/${pad(d.getMonth()+1)}/${d.getFullYear()}`:dateFormat==='mdy'?`${pad(d.getMonth()+1)}/${pad(d.getDate())}/${d.getFullYear()}`:d.toLocaleDateString();return `${date} ${d.toLocaleTimeString([],{hour:'numeric',minute:'2-digit',hour12:clockFormat!=='24'})}`})()}` : 'No due date'}</span>{task.taskType&&<span className="schedule-type">{task.taskType}</span>}{task.reminderEnabled&&task.reminderAt&&<span>Reminder {new Date(task.reminderAt).toLocaleTimeString([], {hour:'numeric',minute:'2-digit',hour12:clockFormat!=='24'})}</span>}{!task.completed && task.dueAt && new Date(task.dueAt) < new Date() && <b className="overdue-tag">Overdue</b>}</div>
      </div>
      <div className="task-actions">
        {onEdit && <button type="button" className="complete-action" onClick={onEdit}>Details</button>}
        <button type="button" className="complete-action" onClick={() => onToggle(task)}>{task.completed ? 'Undo' : 'Complete'}</button>
        <button type="button" className="duplicate-button" onClick={() => onDuplicate(task)}>Duplicate</button>
        <button type="button" className="delete-button" onClick={() => onDelete(task.id)} aria-label={`Delete ${task.title}`} title="Delete task">×</button>
      </div>
    </li>
  )
}
