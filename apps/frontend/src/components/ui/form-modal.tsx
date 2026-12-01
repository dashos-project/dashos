import { X } from "lucide-react"
import { Dialog as DialogPrimitive } from "radix-ui"
import type { ComponentProps, ReactNode } from "react"
import { cn } from "../../lib/utils"
import { formScrollbarClasses } from "./form-layout"

const FormModal = DialogPrimitive.Root

interface FormModalContentProps extends Omit<ComponentProps<typeof DialogPrimitive.Content>, "title"> {
  title: ReactNode
  description: ReactNode
  footer?: ReactNode
  closeDisabled?: boolean
}

// Modal de formulário com cabeçalho fixo, corpo com rolagem interna e rodapé fixo: em telas baixas só o corpo rola,
// mantendo o título e as ações sempre visíveis. O contêiner usa `overflow-clip` (e não `hidden`) porque um elemento
// com `overflow: hidden` ainda pode ser rolado por script: o `scrollIntoView` dos campos de seleção deslocava o modal
// inteiro, escondendo o cabeçalho e abrindo um vão abaixo do rodapé.
function FormModalContent({ title, description, footer, closeDisabled = false, className, children, ...props }: FormModalContentProps) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-soft-black/40 data-open:animate-in data-open:fade-in-0 motion-reduce:animate-none" />
      <DialogPrimitive.Content
        className={cn(
          "fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-1rem)] w-[calc(100%-1rem)] max-w-[1035px] -translate-x-1/2 -translate-y-1/2 flex-col overflow-clip rounded-2xl bg-white shadow-[0_8px_24px_rgb(0_27_72_/_12%)] outline-hidden data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 motion-reduce:animate-none min-[768px]:max-h-[calc(100dvh-3rem)] min-[768px]:w-[calc(100%-3rem)] min-[768px]:rounded-[20px]",
          className,
        )}
        onEscapeKeyDown={(event) => { if (closeDisabled) event.preventDefault() }}
        onInteractOutside={(event) => event.preventDefault()}
        {...props}
      >
        <header className="flex flex-none items-center justify-between gap-4 bg-stratus-blue-primary px-4 py-4 min-[768px]:p-5">
          <DialogPrimitive.Title className="m-0 min-w-0 text-xl leading-[normal] font-bold text-light-gray-primary [overflow-wrap:anywhere] min-[768px]:text-[22px]">{title}</DialogPrimitive.Title>
          <DialogPrimitive.Close
            aria-label="Fechar"
            className="inline-flex size-10 flex-none cursor-pointer items-center justify-center rounded-[10px] text-light-gray-primary transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-60"
            disabled={closeDisabled}
          >
            <X aria-hidden="true" size={24} />
          </DialogPrimitive.Close>
        </header>
        <DialogPrimitive.Description className="sr-only">{description}</DialogPrimitive.Description>
        <div className={cn("flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto overscroll-contain px-4 py-5 min-[768px]:px-6 min-[768px]:py-8", formScrollbarClasses)}>
          {children}
        </div>
        {footer && (
          <footer className="flex flex-none flex-wrap items-center justify-between gap-3 border-t-[0.8px] border-light-gray-badge px-4 py-4 min-[768px]:px-6 min-[768px]:py-5">
            {footer}
          </footer>
        )}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  )
}

export { FormModal, FormModalContent }
