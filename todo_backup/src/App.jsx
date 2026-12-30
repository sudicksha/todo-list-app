import { useEffect, useMemo, useState } from 'react'
import { QuickAdd } from './components/QuickAdd'
import { TaskFilters } from './components/TaskFilters'
import { TaskItem } from './components/TaskItem'
import { LoginPage } from './components/LoginPage'
import { SettingsPage } from './components/SettingsPage'

const STORAGE_KEY = 'taskflow.tasks.v1'
const SETTINGS_KEY = 'taskflow.settings.v1'
const AUTH_KEY = 'taskflow.auth.v1'
const PRIORITIES = ['High', 'Medium', 'Low']
const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')
const isMongoId = (id) => /^[a-f\d]{24}$/i.test(id)
const newId = () => typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`

function normalizeTask(task) {
  if (!task || typeof task.title !== 'string' || !task.title.trim()) return null
  return {
    id: String(task.id || task._id || newId()), title: task.title.trim(),
    description: typeof task.description === 'string' ? task.description : '',
    dueAt: typeof task.dueAt === 'string' ? task.dueAt : '',
    priority: PRIORITIES.includes(task.priority) ? task.priority : 'Medium',
    completed: Boolean(task.completed), createdAt: task.createdAt || new Date().toISOString(),
    updatedAt: task.updatedAt || task.createdAt || new Date().toISOString(), completedAt: task.completedAt || null,
  }
}

function loadTasks() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
    return Array.isArray(stored) ? stored.map(normalizeTask).filter(Boolean) : []
  } catch { return [] }
}

async function apiRequest(path, options = {}) {
  const token = localStorage.getItem(AUTH_KEY)
  const response = await fetch(`${API_BASE}/api${path}`, {
    ...options, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers },
  })
  const payload = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(payload.message || `API request failed (${response.status})`)
  return payload
}

const taskPayload = (task) => ({ title: task.title, description: task.description || '', dueAt: task.dueAt || '', priority: task.priority || 'Medium', completed: Boolean(task.completed), completedAt: task.completedAt || null })

function App() {
  const [tasks, setTasks] = useState(loadTasks)
  const [filter, setFilter] = useState('All')
  const [settings, setSettings] = useState(() => { try { return { theme: 'light', notifications: true, sortMode: 'newest', ...JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}') } } catch { return { theme: 'light', notifications: true, sortMode: 'newest' } } })
  const sortMode = settings.sortMode
  const [syncStatus, setSyncStatus] = useState('checking')
  const [authState, setAuthState] = useState('checking')
  const [authConfigured, setAuthConfigured] = useState(null)
  const [connectionError, setConnectionError] = useState('')
  const [user, setUser] = useState(null)
  const [page, setPage] = useState('tasks')

  useEffect(() => {
    let cancelled = false
    async function checkAuth() {
      try {
        const status = await apiRequest('/auth/status')
        if (cancelled) return
        setAuthConfigured(Boolean(status.configured))
        const token = localStorage.getItem(AUTH_KEY)
        if (status.configured && token) {
          try { const result = await apiRequest('/auth/me'); if (!cancelled) { setUser(result.user); setAuthState('signedIn'); return } } catch { localStorage.removeItem(AUTH_KEY) }
        }
        if (!cancelled) setAuthState('signedOut')
      } catch (error) { if (!cancelled) { setConnectionError(error.message); setAuthState('signedOut') } }
    }
    checkAuth()
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)) } catch { /* storage is best effort */ }
    document.documentElement.dataset.theme = settings.theme
  }, [settings])

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks)) } catch { /* storage is best effort */ }
  }, [tasks])

  useEffect(() => {
    let cancelled = false
    if (authState !== 'signedIn') return () => { cancelled = true }
    async function connectAndLoad() {
      try {
        const result = await apiRequest('/tasks')
        let remote = Array.isArray(result.tasks) ? result.tasks.map(normalizeTask).filter(Boolean) : []
        const remoteIds = new Set(remote.map((task) => task.id))
        const offline = loadTasks().filter((task) => !isMongoId(task.id) && !remoteIds.has(task.id))
        for (const task of offline) {
          try {
            const created = await apiRequest('/tasks', { method: 'POST', body: JSON.stringify(taskPayload(task)) })
            if (created.task) remote.unshift(normalizeTask(created.task))
          } catch { remote.push(task) }
        }
        if (!cancelled) { setTasks(remote.filter(Boolean)); setSyncStatus('connected') }
      } catch { if (!cancelled) setSyncStatus('local') }
    }
    connectAndLoad()
    return () => { cancelled = true }
  }, [authState])

  const activeCount = tasks.filter((task) => !task.completed).length
  const completedCount = tasks.length - activeCount
  const visibleTasks = useMemo(() => {
    const filtered = tasks.filter((task) => filter === 'All' || (filter === 'Active' ? !task.completed : task.completed))
    if (sortMode === 'priority') {
      const rank = { High: 3, Medium: 2, Low: 1 }
      return [...filtered].sort((a, b) => rank[b.priority] - rank[a.priority] || new Date(b.createdAt) - new Date(a.createdAt))
    }
    return [...filtered].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
  }, [tasks, filter, sortMode])

  async function addTask(title) {
    const cleanTitle = title.trim()
    if (!cleanTitle) return
    const local = normalizeTask({ id: newId(), title: cleanTitle, priority: 'Medium', completed: false, createdAt: new Date().toISOString() })
    try {
      const result = await apiRequest('/tasks', { method: 'POST', body: JSON.stringify(taskPayload(local)) })
      setTasks((current) => [normalizeTask(result.task), ...current]); setSyncStatus('connected')
    } catch { setTasks((current) => [local, ...current]); setSyncStatus('local') }
  }

  async function updateTask(id, changes) {
    const existing = tasks.find((task) => task.id === id)
    if (!existing) return
    const updated = { ...existing, ...changes, updatedAt: new Date().toISOString() }
    try {
      if (isMongoId(id)) {
        const result = await apiRequest(`/tasks/${id}`, { method: 'PATCH', body: JSON.stringify(changes) })
        Object.assign(updated, normalizeTask(result.task))
      } else {
        const result = await apiRequest('/tasks', { method: 'POST', body: JSON.stringify(taskPayload(updated)) })
        Object.assign(updated, normalizeTask(result.task))
      }
      setSyncStatus('connected')
    } catch { setSyncStatus('local') }
    setTasks((current) => current.map((task) => task.id === id ? updated : task))
  }

  async function toggleTask(task) {
    const completed = !task.completed
    await updateTask(task.id, { completed, completedAt: completed ? new Date().toISOString() : null })
  }

  async function deleteTask(id) {
    try { if (isMongoId(id)) await apiRequest(`/tasks/${id}`, { method: 'DELETE' }); setSyncStatus('connected') }
    catch { setSyncStatus('local') }
    setTasks((current) => current.filter((task) => task.id !== id))
  }

  async function duplicateTask(task) {
    const clone = normalizeTask({ ...task, id: newId(), title: `${task.title} (copy)`, completed: false, completedAt: null, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() })
    try {
      const result = await apiRequest('/tasks', { method: 'POST', body: JSON.stringify(taskPayload(clone)) })
      setTasks((current) => [normalizeTask(result.task), ...current]); setSyncStatus('connected')
    } catch { setTasks((current) => [clone, ...current]); setSyncStatus('local') }
  }

  async function markAllDone() {
    const completedAt = new Date().toISOString()
    try {
      const result = await apiRequest('/tasks/mark-all-done', { method: 'POST' })
      if (Array.isArray(result.tasks)) setTasks(result.tasks.map(normalizeTask).filter(Boolean))
      else setTasks((current) => current.map((task) => task.completed ? task : { ...task, completed: true, completedAt }))
      setSyncStatus('connected')
    } catch { setTasks((current) => current.map((task) => task.completed ? task : { ...task, completed: true, completedAt })); setSyncStatus('local') }
  }

  async function clearCompleted() {
    try { await apiRequest('/tasks/completed', { method: 'DELETE' }); setSyncStatus('connected') }
    catch { setSyncStatus('local') }
    setTasks((current) => current.filter((task) => !task.completed))
  }

  function resetFilters() { setFilter('All'); updateSetting('sortMode', 'newest') }

  async function login(email, password) {
    const result = await apiRequest('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) })
    localStorage.setItem(AUTH_KEY, result.token)
    setUser(result.user)
    setConnectionError('')
    setAuthState('signedIn')
    setPage('tasks')
  }

  function signOut() {
    localStorage.removeItem(AUTH_KEY)
    setUser(null)
    setAuthState('signedOut')
    setPage('tasks')
  }

  function updateSetting(key, value) { setSettings((current) => ({ ...current, [key]: value })) }

  if (authState === 'checking') return <main className="login-shell"><p className="subtitle" role="status">Checking your sign-in…</p></main>
  if (authState !== 'signedIn') return <LoginPage onLogin={login} authConfigured={authConfigured} connectionError={connectionError} />
  if (page === 'settings') return <SettingsPage user={user} settings={settings} onUpdate={updateSetting} onBack={() => setPage('tasks')} onSignOut={signOut} />

  return (
    <main className="page-shell">
      <nav className="app-navigation" aria-label="Account navigation"><span>Signed in as <strong>{user?.email}</strong></span><div><button type="button" onClick={() => setPage('settings')}>Settings</button><button type="button" onClick={signOut}>Sign out</button></div></nav>
      <section className="todo-app" aria-labelledby="app-title">
        <header className="app-header">
          <div className="brand-mark" aria-hidden="true">✓</div>
          <p className="eyebrow">A little progress, every day</p>
          <h1 id="app-title">My To-Do List</h1>
          <p className="subtitle">Keep your plans simple and your next step clear.</p>
          <p className={`sync-status sync-${syncStatus}`} role="status"><span className="sync-dot" />{syncStatus === 'connected' ? 'MongoDB connected · synced' : syncStatus === 'checking' ? 'Checking database connection…' : 'Local mode · saved in this browser'}</p>
        </header>
        <QuickAdd onAdd={addTask} />
        <div className="list-toolbar">
          <TaskFilters current={filter} onChange={setFilter} counts={{ All: tasks.length, Active: activeCount, Completed: completedCount }} onReset={resetFilters} sortMode={sortMode} onToggleSort={() => updateSetting('sortMode', sortMode === 'priority' ? 'newest' : 'priority')} />
          <p className="task-count" aria-live="polite">{activeCount} {activeCount === 1 ? 'task' : 'tasks'} left</p>
        </div>
        {visibleTasks.length ? (
          <ul className="task-list" aria-label={`${filter} tasks`}>
            {visibleTasks.map((task) => <TaskItem key={task.id} task={task} onToggle={toggleTask} onDelete={deleteTask} onUpdate={updateTask} onDuplicate={duplicateTask} />)}
          </ul>
        ) : (
          <div className="empty-state">
            <span className="empty-icon" aria-hidden="true">{tasks.length ? '☀' : '✦'}</span>
            <h2>{tasks.length ? `No ${filter.toLowerCase()} tasks` : 'A fresh start'}</h2>
            <p>{tasks.length ? 'Choose another filter to see your other tasks.' : 'Add a task above and make today count.'}</p>
          </div>
        )}
        <footer className="bulk-actions">
          <button type="button" className="text-button" onClick={markAllDone} disabled={activeCount === 0}>Mark All Done</button>
          <span className="footer-divider" aria-hidden="true">·</span>
          <button type="button" className="text-button" onClick={clearCompleted} disabled={completedCount === 0}>Clear Completed</button>
        </footer>
      </section>
      <p className="page-note">Small steps make a lovely difference.</p>
    </main>
  )
}

export default App
