import { LoaderCircle } from "lucide-react"
import type { ReactNode } from "react"
import { cn } from "../lib/utils"
import { Dialog, DialogContent, DialogTitle } from "./ui/dialog"
import { primaryActionClasses, secondaryActionClasses } from "./ui/form-actions"

interface ConfirmDialogProps {
  open: boolean
  title: string
  description: ReactNode
  confirmLabel: string
  cancelLabel?: string
  pendingLabel: string
  pending: boolean
  tone?: "default" | "danger"
  onConfirm: () => void
  onCancel: () => void
}

const dangerActionClasses = "bg-danger-primary hover:bg-danger-primary/90 aria-disabled:hover:bg-danger-primary"

export function ConfirmDialog({ open, title, description, confirmLabel, cancelLabel = "Cancelar", pendingLabel, pending, tone = "default", onConfirm, onCancel }: ConfirmDialogProps) {
  return (
    <Dialog onOpenChange={(next) => { if (!next && !pending) onCancel() }} open={open}>
      <DialogContent
        aria-describedby="confirm-dialog-description"
        className="max-w-[480px] gap-6 rounded-2xl bg-white p-5 shadow-[0_8px_24px_rgb(0_27_72_/_12%)] min-[768px]:rounded-[20px] min-[768px]:p-6"
        onEscapeKeyDown={(event) => { if (pending) event.preventDefault() }}
        onInteractOutside={(event) => event.preventDefault()}
        role="alertdialog"
      >
        <div className="flex min-w-0 flex-col gap-3">
          <DialogTitle className="m-0 text-xl leading-[26px] font-semibold text-stratus-blue-primary">{title}</DialogTitle>
          <div className="m-0 text-sm leading-5 text-soft-black [overflow-wrap:anywhere]" id="confirm-dialog-description">{description}</div>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-3">
          <button className={secondaryActionClasses} disabled={pending} onClick={onCancel} type="button">{cancelLabel}</button>
          <button
            aria-disabled={pending || undefined}
            className={cn(primaryActionClasses, tone === "danger" && dangerActionClasses)}
            onClick={() => { if (!pending) onConfirm() }}
            type="button"
          >
            {pending ? (
              <>
                <LoaderCircle aria-hidden="true" className="animate-spin motion-reduce:animate-none" size={18} />
                {pendingLabel}
              </>
            ) : confirmLabel}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
