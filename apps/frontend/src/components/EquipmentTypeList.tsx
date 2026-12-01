import { Fragment, useState, type FocusEvent } from "react"
import { cn } from "../lib/utils"
import type { EquipmentType } from "../types/equipment"
import { summarizeEquipmentTypes } from "../utils/equipment-types"
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover"

interface EquipmentTypeListProps {
  types: readonly EquipmentType[]
  className?: string
}

function TypeSequence({ types }: { types: readonly EquipmentType[] }) {
  return types.map((type, index) => (
    <Fragment key={type}>
      {index > 0 && (
        <>
          <span aria-hidden="true" className="text-gray-primary"> · </span>
          <span className="sr-only">, </span>
        </>
      )}
      {type}
    </Fragment>
  ))
}

function HiddenTypesButton({ types, hiddenCount }: { types: readonly EquipmentType[], hiddenCount: number }) {
  const [open, setOpen] = useState(false)

  const openOnKeyboardFocus = (event: FocusEvent<HTMLButtonElement>) => {
    if (event.currentTarget.matches(":focus-visible")) setOpen(true)
  }

  return (
    <Popover onOpenChange={setOpen} open={open}>
      <PopoverTrigger asChild>
        <button
          aria-label={`Ver mais ${hiddenCount} tipos de equipamento`}
          className="cursor-pointer rounded-sm font-semibold text-regal-blue-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stratus-blue-primary"
          onFocus={openOnKeyboardFocus}
          type="button"
        >
          +{hiddenCount}
        </button>
      </PopoverTrigger>
      <PopoverContent
        aria-label="Tipos de equipamento"
        className="w-auto max-w-[min(320px,calc(100vw-32px))] px-3 py-2"
        collisionPadding={16}
        onCloseAutoFocus={(event) => event.preventDefault()}
        onOpenAutoFocus={(event) => event.preventDefault()}
        side="top"
        sideOffset={6}
      >
        <p className="m-0 text-[13px] leading-[18px]">
          <TypeSequence types={types} />
        </p>
      </PopoverContent>
    </Popover>
  )
}

export function EquipmentTypeList({ types, className }: EquipmentTypeListProps) {
  const summary = summarizeEquipmentTypes(types)

  if (summary.kind === "empty") {
    return <span className={cn("text-dark-gray-badge italic", className)}>Não informado</span>
  }

  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap text-muted-foreground", className)}>
      {summary.kind === "all" ? "Todos" : (
        <>
          <span><TypeSequence types={summary.visible} /></span>
          {summary.hiddenCount > 0 && <HiddenTypesButton hiddenCount={summary.hiddenCount} types={summary.types} />}
        </>
      )}
    </span>
  )
}
