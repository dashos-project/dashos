import { ArrowDownToLine, ArrowUpFromLine, ClipboardCheck, type LucideIcon } from "lucide-react"
import { cn } from "../../lib/utils"
import type { MovementKind } from "../../types/stock"

const kindOptions = [
  { value: "entry", title: "Entrada", description: "Adicionar item ao estoque.", icon: ArrowDownToLine },
  { value: "exit", title: "Saída", description: "Retirar item do estoque.", icon: ArrowUpFromLine },
  { value: "adjustment", title: "Ajuste de estoque", description: "Corrigir saldo do estoque.", icon: ClipboardCheck },
] as const satisfies readonly { value: MovementKind, title: string, description: string, icon: LucideIcon }[]

interface MovementKindCardsProps {
  id: string
  value: MovementKind
  disabled?: boolean
  onValueChange: (value: MovementKind) => void
}

export function MovementKindCards({ id, value, disabled, onValueChange }: MovementKindCardsProps) {
  return (
    <fieldset className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0" data-slot="form-field" disabled={disabled}>
      <legend className="mb-2 p-0 text-sm leading-[18px] font-semibold text-soft-black">Tipo de movimentação</legend>
      <div className="@container/kinds">
        <div className="grid gap-3 @min-[560px]/kinds:grid-cols-3 @min-[560px]/kinds:gap-5">
          {kindOptions.map((option, index) => {
            const checked = value === option.value
            const Icon = option.icon
            return (
              <label
                className={cn(
                  "flex min-w-0 cursor-pointer gap-3 rounded-2xl border-[0.8px] p-4 transition-colors duration-150 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-stratus-blue-primary has-disabled:cursor-not-allowed has-disabled:opacity-60 @max-[559px]/kinds:items-center @min-[560px]/kinds:flex-col @min-[560px]/kinds:gap-4 min-[768px]:@min-[560px]/kinds:gap-[22px]",
                  checked ? "border-stratus-blue-primary bg-stratus-blue-primary" : "border-light-gray-badge bg-light-gray-primary hover:border-neutral-blue",
                )}
                key={option.value}
              >
                <input
                  checked={checked}
                  className="sr-only"
                  id={index === 0 ? id : undefined}
                  name="movementKind"
                  onChange={() => onValueChange(option.value)}
                  type="radio"
                  value={option.value}
                />
                <span className="flex flex-none items-start justify-between gap-3 @max-[559px]/kinds:order-last @min-[560px]/kinds:w-full">
                  <span
                    aria-hidden="true"
                    className={cn("grid h-[37px] w-[38px] flex-none place-items-center rounded-[8px] text-stratus-blue-primary @max-[559px]/kinds:hidden", checked ? "bg-light-green-oil-badge" : "bg-light-gray-badge")}
                  >
                    <Icon size={20} strokeWidth={1.8} />
                  </span>
                  <span aria-hidden="true" className={cn("grid size-5 flex-none place-items-center rounded-full border-[1.5px]", checked ? "border-white" : "border-soft-black/70")}>
                    <span className={cn("size-2.5 rounded-full", checked ? "bg-white" : "border-[1.5px] border-soft-black/70")} />
                  </span>
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-1.5 leading-[normal]">
                  <span className={cn("text-sm font-bold", checked ? "text-white" : "text-soft-black")}>{option.title}</span>
                  <span className={cn("text-xs", checked ? "text-light-gray-primary" : "text-soft-black/50")}>{option.description}</span>
                </span>
              </label>
            )
          })}
        </div>
      </div>
    </fieldset>
  )
}
