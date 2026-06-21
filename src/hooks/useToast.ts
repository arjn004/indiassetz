import { useContext } from 'react'
import { ToastContext } from '../context/toastContext'
import type { ToastContextValue } from '../context/toastContext'

/** Access the toast API. Must be used within a <ToastProvider>. */
export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext)
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider')
  }
  return ctx
}
