/* ==========================================================
   Shared constants and small helpers for TaskFlow.
   ========================================================== */

export const STORAGE_KEYS = {
  tasks: 'taskflow.tasks.v1',
  settings: 'taskflow.settings.v1',
  notified: 'taskflow.notified.v1',
}

export const PRIORITIES = ['Low', 'Medium', 'High']

export const PRIORITY_META = {
  High: {
    label: 'High',
    rank: 3,
    dot: 'bg-danger',
    pill: 'bg-danger-soft text-danger border-danger/20',
    accent: 'border-l-danger',
    chart: 'bg-danger',
  },
  Medium: {
    label: 'Medium',
    rank: 2,
    dot: 'bg-warning',
    pill: 'bg-warning-soft text-warning border-warning/20',
    accent: 'border-l-warning',
    chart: 'bg-warning',
  },
  Low: {
    label: 'Low',
    rank: 1,
    dot: 'bg-brand',
    pill: 'bg-brand-soft text-brand-strong border-brand/20',
    accent: 'border-l-brand',
    chart: 'bg-brand',
  },
}

export const DUE_SOON_WINDOW_MS = 15 * 60 * 1000
export const REMINDER_INTERVAL_MS = 30 * 1000
export const TOAST_DURATION_MS = 3000

const dateTimeFormatter = new Intl.DateTimeFormat(undefined, {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
})

const shortDateFormatter = new Intl.DateTimeFormat(undefined, {
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
})

export function createId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `task-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

export function classNames(...values) {
  return values.filter(Boolean).join(' ')
}

/* Read JSON from a storage area without letting a corrupt value break the app. */
export function readStorage(storage, key, fallback) {
  try {
    const raw = storage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw)
  } catch {
    return fallback
  }
}

/* Write JSON to a storage area, silently ignoring quota/private-mode errors. */
export function writeStorage(storage, key, value) {
  try {
    storage.setItem(key, JSON.stringify(value))
  } catch {
    /* storage is best-effort; keep the UI working */
  }
}

export function removeStorage(storage, key) {
  try {
    storage.removeItem(key)
  } catch {
    /* ignore */
  }
}

/* Convert a stored ISO string into the value a datetime-local input expects. */
/* Convert a datetime-local input value into an ISO string. */
export function fromDateTimeLocal(value) {
  if (!value) return ''
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(value)
  if (!match) return ''
  const [, y, mo, d, h, mi, s = '0'] = match
  const date = new Date(Number(y), Number(mo) - 1, Number(d), Number(h), Number(mi), Number(s))
  if (date.getFullYear() !== Number(y) || date.getMonth() !== Number(mo) - 1 || date.getDate() !== Number(d) || date.getHours() !== Number(h) || date.getMinutes() !== Number(mi)) return ''
  return date.toISOString()
}

export function parseLocalDate(value) {
  if (!value) return { empty: true, valid: true, date: null }
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return { empty: false, valid: false, date: null }
  const [, y, mo, d] = match
  const date = new Date(Number(y), Number(mo) - 1, Number(d))
  const valid = date.getFullYear() === Number(y) && date.getMonth() === Number(mo) - 1 && date.getDate() === Number(d)
  return { empty: false, valid, date: valid ? date : null }
}

export function toDateTimeLocal(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const pad = n => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function formatDateTime(isoString) {
  if (!isoString) return 'No due date'
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return 'No due date'
  return dateTimeFormatter.format(date)
}

export function formatShortDate(isoString) {
  if (!isoString) return ''
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return ''
  return shortDateFormatter.format(date)
}

export function formatDuration(milliseconds) {
  const totalMinutes = Math.max(1, Math.round(Math.abs(milliseconds) / 60000))
  const days = Math.floor(totalMinutes / 1440)
  const hours = Math.floor((totalMinutes % 1440) / 60)
  const minutes = totalMinutes % 60

  if (days > 0) return `${days}d ${hours}h`
  if (hours > 0) return `${hours}h ${minutes}m`
  return `${minutes}m`
}

/* Describe a due date relative to now, including overdue and due-soon tones. */
export function getDueInfo(isoString, now = Date.now()) {
  if (!isoString) {
    return { label: 'No due date', tone: 'muted', isOverdue: false, isDueSoon: false, diff: null }
  }

  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) {
    return { label: 'No due date', tone: 'muted', isOverdue: false, isDueSoon: false, diff: null }
  }

  const diff = date.getTime() - now
  const isOverdue = diff < 0
  const isDueSoon = !isOverdue && diff <= DUE_SOON_WINDOW_MS

  let label
  if (isOverdue) {
    label = `Overdue by ${formatDuration(diff)}`
  } else if (isDueSoon) {
    label = diff < 60 * 1000 ? 'Due now' : `Due in ${formatDuration(diff)}`
  } else {
    label = formatShortDate(isoString)
  }

  return {
    label,
    tone: isOverdue ? 'danger' : isDueSoon ? 'warning' : 'default',
    isOverdue,
    isDueSoon,
    diff,
  }
}

/* Validate and normalize an untrusted task record from localStorage. */
export function normalizeTask(raw) {
  if (!raw || typeof raw !== 'object') return null

  const title = typeof raw.title === 'string' ? raw.title.trim() : ''
  if (!title) return null

  const priority = PRIORITIES.includes(raw.priority) ? raw.priority : 'Medium'

  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : createId(),
    title,
    description: typeof raw.description === 'string' ? raw.description : '',
    dueAt: typeof raw.dueAt === 'string' ? raw.dueAt : '',
    priority,
    completed: Boolean(raw.completed),
    createdAt:
      typeof raw.createdAt === 'string' && raw.createdAt
        ? raw.createdAt
        : new Date().toISOString(),
    completedAt: typeof raw.completedAt === 'string' ? raw.completedAt : null,
  }
}

/* Pending tasks are ordered by deadline first, then by priority. */
export function sortPendingTasks(tasks) {
  return [...tasks].sort((a, b) => {
    const aTime = a.dueAt ? new Date(a.dueAt).getTime() : Number.POSITIVE_INFINITY
    const bTime = b.dueAt ? new Date(b.dueAt).getTime() : Number.POSITIVE_INFINITY
    if (aTime !== bTime) return aTime - bTime
    return PRIORITY_META[b.priority].rank - PRIORITY_META[a.priority].rank
  })
}

/* Completed tasks are ordered by most recently completed. */
export function sortCompletedTasks(tasks) {
  return [...tasks].sort((a, b) => {
    const aTime = a.completedAt ? new Date(a.completedAt).getTime() : 0
    const bTime = b.completedAt ? new Date(b.completedAt).getTime() : 0
    return bTime - aTime
  })
}
