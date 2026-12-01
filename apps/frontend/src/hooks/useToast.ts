import { createContext, useContext, type ReactNode } from "react"

export type ToastVariant = "success" | "error" | "info"

export interface ToastOptions {
  variant: ToastVariant
  title: string
  description?: ReactNode
  duration?: number
}

export interface ToastContextValue {
  toast: (options: ToastOptions) => void
}

export const ToastContext = createContext<ToastContextValue | null>(null)

export function useToast() {
  const context = useContext(ToastContext)
  if (!context) throw new Error("useToast deve ser usado dentro de ToastProvider.")
  return context
}
