import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react"
import { cn } from "../lib/utils"
import { Tooltip, TooltipContent, TooltipTrigger } from "./ui/tooltip"

interface TruncatedTextProps {
  text: string
  children?: ReactNode
  lines?: 1 | 2
  className?: string
}

const lineClasses = {
  1: "truncate",
  2: "line-clamp-2 [overflow-wrap:break-word]",
} satisfies Record<NonNullable<TruncatedTextProps["lines"]>, string>

function isTextTruncated(element: HTMLElement) {
  return element.scrollWidth > element.clientWidth + 1 || element.scrollHeight > element.clientHeight + 1
}

export function TruncatedText({ text, children, lines = 1, className }: TruncatedTextProps) {
  const textRef = useRef<HTMLSpanElement>(null)
  const [truncated, setTruncated] = useState(false)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const element = textRef.current
    if (!element) return

    let active = true
    const measure = () => {
      if (active) setTruncated(isTextTruncated(element))
    }
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    void document.fonts.ready.then(measure)
    return () => {
      active = false
      observer.disconnect()
    }
  }, [text])

  const handleOpenChange = (next: boolean) => {
    const element = textRef.current
    setOpen(next && element !== null && isTextTruncated(element))
  }

  const handleClick = (event: MouseEvent<HTMLSpanElement>) => {
    if (!truncated) return
    event.preventDefault()
    setOpen(true)
  }

  return (
    <Tooltip onOpenChange={handleOpenChange} open={open}>
      <TooltipTrigger asChild>
        <span
          className={cn(
            "block min-w-0 rounded-[2px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stratus-blue-primary",
            lineClasses[lines],
            className,
          )}
          data-truncated={truncated || undefined}
          onClick={handleClick}
          ref={textRef}
          tabIndex={truncated ? 0 : undefined}
        >
          {children ?? text}
        </span>
      </TooltipTrigger>
      <TooltipContent
        className="max-w-[min(320px,calc(100vw-32px))] rounded-lg px-3 py-2 text-[13px] leading-[18px] font-normal [overflow-wrap:anywhere]"
        collisionPadding={16}
        side="top"
        sideOffset={6}
      >
        {text}
      </TooltipContent>
    </Tooltip>
  )
}
