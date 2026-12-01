import { Check, Copy } from "lucide-react"
import { useEffect, useRef, useState, type MouseEvent } from "react"
import { cn } from "../lib/utils"
import { Tooltip, TooltipContent, TooltipTrigger } from "./ui/tooltip"

interface CopyButtonProps {
  value: string
  label: string
  className?: string
}

type CopyStatus = "idle" | "copied" | "error"

const FEEDBACK_DURATION = 2000

export function CopyButton({ value, label, className }: CopyButtonProps) {
  const [status, setStatus] = useState<CopyStatus>("idle")
  const [open, setOpen] = useState(false)
  const resetTimeoutRef = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(resetTimeoutRef.current), [])

  const handleClick = async (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault()
    window.clearTimeout(resetTimeoutRef.current)
    try {
      await navigator.clipboard.writeText(value)
      setStatus("copied")
    } catch {
      setStatus("error")
    }
    setOpen(true)
    resetTimeoutRef.current = window.setTimeout(() => {
      setStatus("idle")
      setOpen(false)
    }, FEEDBACK_DURATION)
  }

  const tooltipText = {
    idle: label,
    copied: "Copiado!",
    error: "Não foi possível copiar",
  }[status]

  return (
    <>
      <Tooltip onOpenChange={setOpen} open={open}>
        <TooltipTrigger asChild>
          <button
            aria-label={`${label} ${value}`}
            className={cn(
              "inline-flex size-8 flex-none cursor-pointer items-center justify-center rounded-lg text-regal-blue-primary transition-colors hover:bg-light-gray-badge focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stratus-blue-primary",
              status === "copied" && "text-green-check-badge",
              className,
            )}
            onClick={handleClick}
            type="button"
          >
            {status === "copied"
              ? <Check aria-hidden="true" size={16} strokeWidth={2} />
              : <Copy aria-hidden="true" size={16} strokeWidth={1.75} />}
          </button>
        </TooltipTrigger>
        <TooltipContent sideOffset={6}>
          {tooltipText}
        </TooltipContent>
      </Tooltip>
      <span aria-live="polite" className="sr-only">
        {status === "copied" && `${value} copiado para a área de transferência`}
        {status === "error" && `Não foi possível copiar ${value}`}
      </span>
    </>
  )
}
