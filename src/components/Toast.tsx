import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { Icon } from './Icon'

type ToastKind = 'ok' | 'error'

interface ToastApi {
  show: (msg: string, kind?: ToastKind) => void
}

const ToastContext = createContext<ToastApi>({ show: () => {} })

export function useToast() {
  return useContext(ToastContext)
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState({ message: '', kind: 'ok' as ToastKind, id: 0 })
  const [visible, setVisible] = useState(false)

  const show = useCallback((message: string, kind: ToastKind = 'ok') => {
    setToast((t) => ({ message, kind, id: t.id + 1 }))
    setVisible(true)
  }, [])

  useEffect(() => {
    if (!visible) return
    const timer = setTimeout(() => setVisible(false), toast.kind === 'error' ? 3600 : 1800)
    return () => clearTimeout(timer)
  }, [visible, toast])

  return (
    <ToastContext.Provider value={{ show }}>
      {children}
      <div className={`toast toast-${toast.kind}${visible ? ' show' : ''}`} role="status" aria-live="polite">
        <Icon name={toast.kind === 'error' ? 'alert' : 'tick'} strokeWidth={2.2} />
        <span>{toast.message}</span>
      </div>
    </ToastContext.Provider>
  )
}
