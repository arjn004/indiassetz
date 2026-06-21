import { useCallback, useMemo, useRef, useState } from 'react'
import { ToastContext } from './toastContext'
import type { Toast, ToastType } from './toastContext'
import { createId } from '../utils/format'
import { ToastContainer } from '../components/Toast/ToastContainer'

/** How long a toast stays on screen before auto-dismissing (ms). */
const TOAST_DURATION = 4000

interface ToastProviderProps {
  children: React.ReactNode
}

export function ToastProvider({ children }: ToastProviderProps) {
  const [toasts, setToasts] = useState<Toast[]>([])
  // Track pending auto-dismiss timers so we can clean them up on manual dismiss.
  const timers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map())

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
    const timer = timers.current.get(id)
    if (timer) {
      clearTimeout(timer)
      timers.current.delete(id)
    }
  }, [])

  const notify = useCallback(
    (type: ToastType, message: string) => {
      const id = createId()
      setToasts((prev) => [...prev, { id, type, message }])
      const timer = setTimeout(() => dismiss(id), TOAST_DURATION)
      timers.current.set(id, timer)
      return id
    },
    [dismiss],
  )

  const value = useMemo(
    () => ({
      notify,
      dismiss,
      success: (message: string) => notify('success', message),
      error: (message: string) => notify('error', message),
      info: (message: string) => notify('info', message),
    }),
    [notify, dismiss],
  )

  return (
    <ToastContext.Provider value={value}>
      {children}
      <ToastContainer toasts={toasts} onDismiss={dismiss} />
    </ToastContext.Provider>
  )
}
