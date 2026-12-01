import { useState, type MouseEvent, type ReactNode } from "react"
import { cn } from "../lib/utils"
import { Tooltip, TooltipContent, TooltipTrigger } from "./ui/tooltip"

interface ComingSoonButtonProps {
  label: string
  children: ReactNode
  className?: string
}

export function ComingSoonButton({ label, children, className }: ComingSoonButtonProps) {
  const [open, setOpen] = useState(false)

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault()
    setOpen(true)
  }

  return (
    <Tooltip onOpenChange={setOpen} open={open}>
      <TooltipTrigger asChild>
        <button
          aria-disabled="true"
          aria-label={`${label} (em breve)`}
          className={cn(
            "inline-flex cursor-not-allowed items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stratus-blue-primary",
            className,
          )}
          onClick={handleClick}
          type="button"
        >
          {children}
        </button>
      </TooltipTrigger>
      <TooltipContent sideOffset={6}>
        Em breve
      </TooltipContent>
    </Tooltip>
  )
}
