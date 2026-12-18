import { useState } from 'react'

export function QuickAdd({ onAdd }) {
  const [title, setTitle] = useState('')

  function submit(event) {
    event.preventDefault()
    if (!title.trim()) return
    onAdd(title)
    setTitle('')
  }

  return (
    <form className="quick-add" onSubmit={submit}>
      <label className="sr-only" htmlFor="new-task">Add a task</label>
      <input id="new-task" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="What needs to get done?" autoComplete="off" maxLength={160} />
      <button type="submit" className="add-button" disabled={!title.trim()}><span aria-hidden="true">+</span> Add task</button>
    </form>
  )
}
