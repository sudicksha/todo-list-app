import { useCallback, useEffect, useRef, useState } from 'react'
import { TOAST_DURATION_MS } from '../utils'

/*
 * Toast queue with an auto-dismiss timer and a graceful exit animation.
 * Each toast is marked as "leaving" first so CSS can slide it out.
 */
export function useToasts() {
  const [toasts, setToasts] = useState([])
  const timers = useRef(new Map())
  const counter = useRef(0)

  const clearTimer = useCallback((key) => {
    const timer = timers.current.get(key)
    if (timer) {
      window.clearTimeout(timer)
      timers.current.delete(key)
    }
  }, [])

  const remove = useCallback(
    (id) => {
      clearTimer(`exit:${id}`)
      const timer = window.setTimeout(() => {
        setToasts((current) => current.filter((toast) => toast.id !== id))
        timers.current.delete(`exit:${id}`)
      }, 280)
      timers.current.set(`exit:${id}`, timer)
    },
    [clearTimer],
  )

  const dismiss = useCallback(
    (id) => {
      clearTimer(`auto:${id}`)
      setToasts((current) =>
        current.map((toast) => (toast.id === id ? { ...toast, leaving: true } : toast)),
      )
      remove(id)
    },
    [clearTimer, remove],
  )

  const push = useCallback(
    (toast) => {
      const id = `toast-${(counter.current += 1)}`
      const nextToast = {
        variant: 'success',
        duration: TOAST_DURATION_MS,
        ...toast,
        id,
        leaving: false,
      }

      setToasts((current) => [...current.slice(-3), nextToast])

      const timer = window.setTimeout(() => dismiss(id), nextToast.duration)
      timers.current.set(`auto:${id}`, timer)

      return id
    },
    [dismiss],
  )

  useEffect(() => {
    const activeTimers = timers.current
    return () => {
      activeTimers.forEach((timer) => window.clearTimeout(timer))
      activeTimers.clear()
    }
  }, [])

  return { toasts, push, dismiss }
}
