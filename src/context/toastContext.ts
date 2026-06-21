import { createContext } from 'react'

export type ToastType = 'success' | 'error' | 'info'

export interface Toast {
  id: string
  type: ToastType
  message: string
}

export interface ToastContextValue {
  /** Push a new toast and return its id (so it can be dismissed manually). */
  notify: (type: ToastType, message: string) => string
  success: (message: string) => string
  error: (message: string) => string
  info: (message: string) => string
  dismiss: (id: string) => void
}

export const ToastContext = createContext<ToastContextValue | null>(null)
