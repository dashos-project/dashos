import { ChevronLeft, ChevronRight } from "lucide-react"
import { useLayoutEffect, useRef, useState } from "react"
import { cn } from "../lib/utils"
import { Button } from "./ui/button"

interface TablePaginationProps {
  label: string
  page: number
  pageCount: number
  onPageChange?: (page: number) => void
  dense?: boolean
  className?: string
}

type PageItem = number | "start-gap" | "end-gap"

// abaixo dessa largura a paginação mostra só a página atual entre a primeira e a última e esconde o texto dos botões
const COMPACT_WIDTH = 480

function range(start: number, end: number) {
  return Array.from({ length: end - start + 1 }, (_, index) => start + index)
}

// Primeira e última página sempre visíveis, a atual com `siblings` vizinhas de cada lado e reticências nos intervalos
// omitidos. A quantidade de itens é constante quando há reticências, para os botões não mudarem de lugar ao navegar.
function getPaginationItems(page: number, pageCount: number, siblings: number): PageItem[] {
  const slots = siblings * 2 + 5
  if (pageCount <= slots) return range(1, pageCount)

  const start = Math.max(Math.min(page - siblings, pageCount - siblings * 2 - 2), 3)
  const end = Math.min(Math.max(page + siblings, siblings * 2 + 3), pageCount - 2)

  return [
    1,
    start > 3 ? "start-gap" : 2,
    ...range(start, end),
    end < pageCount - 2 ? "end-gap" : pageCount - 1,
    pageCount,
  ]
}

function useIsCompact() {
  const ref = useRef<HTMLElement>(null)
  const [compact, setCompact] = useState(false)

  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return
    const update = () => setCompact(element.clientWidth < COMPACT_WIDTH)
    update()
    const observer = new ResizeObserver(update)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return [ref, compact] as const
}

const focusClasses = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stratus-blue-primary"

export function TablePagination({ label, page, pageCount, onPageChange, dense = false, className }: TablePaginationProps) {
  const [navRef, compact] = useIsCompact()
  const items = getPaginationItems(page, pageCount, compact ? 0 : 1)
  const denseTablet = (classes: string) => (dense ? classes : undefined)

  const stepButtonClasses = cn(
    "gap-1 rounded-lg text-sm text-gray-primary enabled:cursor-pointer enabled:text-stratus-blue-primary disabled:opacity-100",
    focusClasses,
    compact ? "size-10 px-0" : "h-9 px-3",
    denseTablet("min-[768px]:max-[1839px]:h-[34px] min-[768px]:max-[1839px]:gap-0.5 min-[768px]:max-[1839px]:px-2 min-[768px]:max-[1839px]:text-xs"),
  )
  const pageClasses = cn(
    "inline-flex h-10 min-w-9 items-center justify-center rounded-lg px-1 text-sm font-medium tabular-nums min-[768px]:h-9",
    denseTablet("min-[768px]:max-[1839px]:h-8 min-[768px]:max-[1839px]:min-w-8 min-[768px]:max-[1839px]:rounded-md min-[768px]:max-[1839px]:text-xs min-[1840px]:rounded-md"),
  )
  const iconClasses = cn(dense && "min-[768px]:max-[1839px]:size-3")

  return (
    <nav aria-label={label} className={cn("flex min-w-0 justify-center", className)} ref={navRef}>
      <ul className={cn("m-0 flex list-none items-center gap-0.5 p-0 min-[480px]:gap-1", dense && "min-[768px]:max-[1839px]:gap-0")}>
        <li>
          <Button
            aria-label="Página anterior"
            className={stepButtonClasses}
            disabled={page <= 1}
            onClick={() => onPageChange?.(page - 1)}
            variant="ghost"
          >
            <ChevronLeft aria-hidden="true" className={iconClasses} size={14} />
            {!compact && <span>Anterior</span>}
          </Button>
        </li>

        {items.map((item) => {
          if (typeof item !== "number") {
            return (
              <li aria-hidden="true" className={cn(pageClasses, "min-w-6 px-0 text-gray-primary select-none")} key={item}>
                …
              </li>
            )
          }
          if (item === page) {
            return (
              <li key={item}>
                <span aria-current="page" className={cn(pageClasses, "border border-stratus-blue-primary font-semibold text-stratus-blue-primary")}>
                  <span className="sr-only">Página </span>{item}
                </span>
              </li>
            )
          }
          return (
            <li key={item}>
              <Button
                aria-label={`Página ${item}`}
                className={cn(pageClasses, "cursor-pointer text-gray-primary hover:text-stratus-blue-primary", focusClasses)}
                onClick={() => onPageChange?.(item)}
                variant="ghost"
              >
                {item}
              </Button>
            </li>
          )
        })}

        <li>
          <Button
            aria-label="Próxima página"
            className={stepButtonClasses}
            disabled={page >= pageCount}
            onClick={() => onPageChange?.(page + 1)}
            variant="ghost"
          >
            {!compact && <span>Próximo</span>}
            <ChevronRight aria-hidden="true" className={iconClasses} size={14} />
          </Button>
        </li>
      </ul>
    </nav>
  )
}
