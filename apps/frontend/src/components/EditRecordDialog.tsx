import { X } from "lucide-react"
import { useRef, type ReactNode } from "react"
import { Dialog, DialogClose, DialogContent, DialogTitle } from "./ui/dialog"
import { formPageTitleClasses } from "./ui/form-layout"

interface EditRecordDialogProps {
  open: boolean
  onClose: () => void
  title: string
  titleId: string
  returnFocusTo?: string
  children: ReactNode
}

const FIRST_CONTROL_SELECTOR = "form :is(input, textarea, select, button):not([disabled], [hidden], [type=hidden])"

export function EditRecordDialog({ open, onClose, title, titleId, returnFocusTo, children }: EditRecordDialogProps) {
  const contentRef = useRef<HTMLDivElement>(null)

  const focusFirstControl = (event: Event) => {
    const control = contentRef.current?.querySelector<HTMLElement>(FIRST_CONTROL_SELECTOR)
    if (!control) return
    event.preventDefault()
    control.focus()
  }

  const restoreFocus = (event: Event) => {
    if (!returnFocusTo) return
    event.preventDefault()
    document.getElementById(returnFocusTo)?.focus()
  }

  return (
    <Dialog onOpenChange={(next) => { if (!next) onClose() }} open={open}>
      <DialogContent
        aria-describedby={undefined}
        aria-labelledby={titleId}
        className="max-w-[1035px] gap-4 rounded-2xl bg-white p-4 shadow-[0_8px_24px_rgb(0_27_72_/_12%)] min-[768px]:gap-6 min-[768px]:rounded-[20px] min-[768px]:p-6 [@media(min-width:1280px)_and_(max-height:999px)]:gap-4 [@media(min-width:1280px)_and_(max-height:999px)]:p-5"
        onInteractOutside={(event) => event.preventDefault()}
        onCloseAutoFocus={restoreFocus}
        onOpenAutoFocus={focusFirstControl}
        ref={contentRef}
      >
        <div className="flex flex-none items-center justify-between gap-4">
          <DialogTitle className={formPageTitleClasses} id={titleId}>{title}</DialogTitle>
          <DialogClose
            aria-label="Fechar"
            className="inline-flex size-10 flex-none cursor-pointer items-center justify-center rounded-lg text-stratus-blue-primary transition-colors duration-150 hover:bg-light-gray-primary hover:text-regal-blue-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stratus-blue-primary"
          >
            <X aria-hidden="true" size={24} strokeWidth={2} />
          </DialogClose>
        </div>
        {children}
      </DialogContent>
    </Dialog>
  )
}
