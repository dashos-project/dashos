import { RotateCw, TriangleAlert, type LucideIcon } from "lucide-react"
import type { CSSProperties, ReactNode } from "react"
import { cn } from "../lib/utils"
import type { ApiError } from "../services/http/errors/api-errors"
import { Button } from "./ui/button"

const frameClasses = "grid min-h-[280px] place-content-center justify-items-center gap-3 p-6 text-center min-[1280px]:min-h-0 min-[1280px]:flex-1"
const actionClasses = "mt-1 h-9 cursor-pointer gap-1.5 rounded-lg bg-light-gray-primary px-4 font-semibold text-regal-blue-primary hover:bg-light-gray-badge"

interface ListStatusMessageProps {
  icon: LucideIcon
  title: string
  description: string
  action?: ReactNode
  tone?: "neutral" | "danger"
  role?: "status" | "alert"
  style?: CSSProperties
}

function ListStatusMessage({ icon: Icon, title, description, action, tone = "neutral", role = "status", style }: ListStatusMessageProps) {
  return (
    <div className={frameClasses} role={role} style={style}>
      <span className={cn("grid size-12 place-items-center rounded-xl", tone === "danger" ? "bg-light-danger text-danger-primary" : "bg-light-gray-primary text-regal-blue-primary")}>
        <Icon aria-hidden="true" size={24} />
      </span>
      <p className="m-0 text-base font-semibold text-soft-black">{title}</p>
      <p className="m-0 max-w-[46ch] text-sm text-dark-gray-badge">{description}</p>
      {action}
    </div>
  )
}

interface ListEmptyStateProps {
  icon: LucideIcon
  title: string
  description: string
  actionLabel?: string
  onAction?: () => void
  style?: CSSProperties
}

export function ListEmptyState({ actionLabel, onAction, ...props }: ListEmptyStateProps) {
  return (
    <ListStatusMessage
      {...props}
      action={actionLabel && onAction && (
        <Button className={actionClasses} onClick={onAction} variant="ghost">{actionLabel}</Button>
      )}
    />
  )
}

interface ListErrorStateProps {
  error: ApiError
  onRetry: () => void
  style?: CSSProperties
}

export function ListErrorState({ error, onRetry, style }: ListErrorStateProps) {
  return (
    <ListStatusMessage
      action={(
        <Button className={actionClasses} onClick={onRetry} variant="ghost">
          <RotateCw aria-hidden="true" className="size-4" />
          Tentar novamente
        </Button>
      )}
      description={error.message}
      icon={TriangleAlert}
      role="alert"
      style={style}
      title={error.title}
      tone="danger"
    />
  )
}

const skeletonWidths = ["w-[72%]", "w-[54%]", "w-[64%]", "w-[46%]"]

interface ListLoadingStateProps {
  label: string
  rowCount: number
  rowHeight: number
  style?: CSSProperties
}

export function ListLoadingState({ label, rowCount, rowHeight, style }: ListLoadingStateProps) {
  return (
    <div className="flex min-h-[280px] min-w-0 flex-col min-[1280px]:min-h-0 min-[1280px]:flex-1" role="status" style={style}>
      <span className="sr-only">{label}</span>
      <div aria-hidden="true" className="flex flex-col">
        {Array.from({ length: rowCount }, (_, row) => (
          <div className="flex items-center gap-4 px-4 odd:bg-grey-1" key={row} style={{ height: rowHeight }}>
            {skeletonWidths.map((width, column) => (
              <span className={cn("flex min-w-0 flex-1", column > 1 && "max-[599px]:hidden")} key={column}>
                <span className={cn("h-3 animate-pulse rounded-full bg-light-gray-badge motion-reduce:animate-none", width)} />
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
