import { CircleCheck, CircleX, Info, X } from "lucide-react"
import { useCallback, useEffect, useMemo, useRef, useState, type AnimationEvent, type FocusEvent, type KeyboardEvent, type ReactNode } from "react"
import { ToastContext, type ToastOptions } from "../../hooks/useToast"
import { cn } from "../../lib/utils"

const DEFAULT_DURATION_MS = 4000
const EXIT_FALLBACK_MS = 400
const MAX_VISIBLE_TOASTS = 3

interface ToastRecord extends ToastOptions {
  id: number
}

const variantStyles = {
  success: { icon: CircleCheck, panel: "bg-light-green-check-badge", accent: "text-green-check-badge" },
  error: { icon: CircleX, panel: "bg-light-danger", accent: "text-danger-primary" },
  info: { icon: Info, panel: "bg-light-blue-badge", accent: "text-stratus-blue-primary" },
} as const

interface ToastItemProps {
  toast: ToastRecord
  onRemove: (id: number) => void
}

function ToastItem({ toast, onRemove }: ToastItemProps) {
  const [exiting, setExiting] = useState(false)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const remainingMs = useRef(toast.duration ?? DEFAULT_DURATION_MS)
  const paused = hovered || focused
  const { icon: Icon, panel, accent } = variantStyles[toast.variant]

  useEffect(() => {
    if (paused || exiting) return

    const startedAt = Date.now()
    const timer = window.setTimeout(() => setExiting(true), remainingMs.current)
    return () => {
      window.clearTimeout(timer)
      remainingMs.current = Math.max(0, remainingMs.current - (Date.now() - startedAt))
    }
  }, [paused, exiting])

  useEffect(() => {
    if (!exiting) return
    const fallback = window.setTimeout(() => onRemove(toast.id), EXIT_FALLBACK_MS)
    return () => window.clearTimeout(fallback)
  }, [exiting, onRemove, toast.id])

  const handleAnimationEnd = (event: AnimationEvent<HTMLLIElement>) => {
    if (exiting && event.target === event.currentTarget) onRemove(toast.id)
  }

  const handleBlur = (event: FocusEvent<HTMLLIElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLLIElement>) => {
    if (event.key === "Escape") setExiting(true)
  }

  return (
    <li
      className={cn(
        "pointer-events-auto flex gap-2.5 rounded-[8px] border-[0.8px] border-light-gray-badge bg-white shadow-[0_3px_20px_rgb(0_0_0_/_8%)] motion-reduce:[--toast-shift:0px]",
        exiting ? "animate-toast-out" : "animate-toast-in",
      )}
      onAnimationEnd={handleAnimationEnd}
      onBlur={handleBlur}
      onFocus={() => setFocused(true)}
      onKeyDown={handleKeyDown}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <span aria-hidden="true" className={cn("flex w-10 flex-none items-center justify-center rounded-l-[7px] min-[480px]:w-12", panel)}>
        <Icon className={accent} size={20} strokeWidth={1.8} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1 py-3 min-[480px]:px-2">
        <p className={cn("m-0 text-[15px] leading-5 font-semibold", accent)}>{toast.title}</p>
        {toast.description && (
          <div className="m-0 text-sm leading-5 text-soft-black [overflow-wrap:anywhere]">{toast.description}</div>
        )}
      </div>
      <button
        aria-label="Fechar notificação"
        className="mt-2 mr-2 inline-flex size-8 flex-none cursor-pointer items-center justify-center self-start rounded-md text-soft-black/70 transition-colors hover:bg-light-gray-primary hover:text-soft-black focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-stratus-blue-primary"
        onClick={() => setExiting(true)}
        type="button"
      >
        <X aria-hidden="true" size={16} />
      </button>
    </li>
  )
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastRecord[]>([])
  const nextId = useRef(0)

  const remove = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }, [])

  const toast = useCallback((options: ToastOptions) => {
    nextId.current += 1
    const id = nextId.current
    setToasts((current) => [...current, { ...options, id }].slice(-MAX_VISIBLE_TOASTS))
  }, [])

  const value = useMemo(() => ({ toast }), [toast])
  const listClasses = "m-0 flex list-none flex-col gap-2 p-0"

  return (
    <ToastContext value={value}>
      {children}
      <section
        aria-label="Notificações do sistema"
        className="pointer-events-none fixed top-[max(1rem,env(safe-area-inset-top))] right-[max(1rem,env(safe-area-inset-right))] z-[70] flex w-[min(440px,calc(100vw-2rem))] flex-col min-[768px]:top-6 min-[768px]:right-6"
      >
        <ol aria-live="assertive" className={cn(listClasses, "has-[li]:mb-2")}>
          {toasts.filter((item) => item.variant === "error").map((item) => (
            <ToastItem key={item.id} onRemove={remove} toast={item} />
          ))}
        </ol>
        <ol aria-live="polite" className={listClasses}>
          {toasts.filter((item) => item.variant !== "error").map((item) => (
            <ToastItem key={item.id} onRemove={remove} toast={item} />
          ))}
        </ol>
      </section>
    </ToastContext>
  )
}
