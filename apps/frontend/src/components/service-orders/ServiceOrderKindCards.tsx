import { CircleAlert, ReceiptText, Wrench, type LucideIcon } from "lucide-react"
import { cn } from "../../lib/utils"
import type { ServiceOrderKind } from "../../types/service-order"

const kindOptions = [
  { value: "Orçamento", title: "Orçamento", description: "Análise e diagnóstico antes do início do serviço.", icon: ReceiptText },
  { value: "Serviço", title: "Serviço sem orçamento", description: "Serviço catalogado pronto para o início da manutenção.", icon: Wrench },
] as const satisfies readonly { value: ServiceOrderKind, title: string, description: string, icon: LucideIcon }[]

interface ServiceOrderKindCardsProps {
  id: string
  value: string
  error?: string
  disabled?: boolean
  onValueChange: (value: ServiceOrderKind) => void
}

export function ServiceOrderKindCards({ id, value, error, disabled, onValueChange }: ServiceOrderKindCardsProps) {
  const errorId = `${id}-error`

  return (
    <fieldset aria-describedby={error ? errorId : undefined} className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0" data-slot="form-field" disabled={disabled}>
      <legend className="mb-2 p-0 text-sm leading-[18px] font-semibold text-soft-black">Tipo de OS</legend>
      <div className="@container/kinds">
        <div className="grid gap-3 @min-[440px]/kinds:grid-cols-2 @min-[440px]/kinds:gap-5">
          {kindOptions.map((option, index) => {
            const checked = value === option.value
            const Icon = option.icon
            return (
              <label
                className={cn(
                  "flex min-w-0 cursor-pointer flex-col gap-4 rounded-2xl border-[0.8px] p-4 transition-colors duration-150 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-stratus-blue-primary has-disabled:cursor-not-allowed has-disabled:opacity-60 min-[768px]:gap-[22px]",
                  checked ? "border-stratus-blue-primary bg-stratus-blue-primary" : "border-light-gray-badge bg-light-gray-primary hover:border-neutral-blue",
                  error && !checked && "border-danger-primary",
                )}
                key={option.value}
              >
                <input
                  aria-invalid={error ? true : undefined}
                  checked={checked}
                  className="sr-only"
                  id={index === 0 ? id : undefined}
                  name="kind"
                  onChange={() => onValueChange(option.value)}
                  type="radio"
                  value={option.value}
                />
                <span className="flex items-start justify-between gap-3">
                  <span
                    aria-hidden="true"
                    className={cn(
                      "grid h-[37px] w-[38px] flex-none place-items-center rounded-[8px] text-stratus-blue-primary",
                      checked ? "bg-light-green-oil-badge" : "bg-light-gray-badge",
                    )}
                  >
                    <Icon size={20} strokeWidth={1.8} />
                  </span>
                  <span
                    aria-hidden="true"
                    className={cn(
                      "grid size-5 flex-none place-items-center rounded-full border-[1.5px]",
                      checked ? "border-white" : "border-soft-black/70",
                    )}
                  >
                    <span className={cn("size-2.5 rounded-full", checked ? "bg-white" : "border-[1.5px] border-soft-black/70")} />
                  </span>
                </span>
                <span className="flex min-w-0 flex-col gap-1.5 leading-[normal]">
                  <span className={cn("text-sm font-bold", checked ? "text-white" : "text-soft-black")}>{option.title}</span>
                  <span className={cn("text-xs", checked ? "text-light-gray-primary" : "text-soft-black/50")}>{option.description}</span>
                </span>
              </label>
            )
          })}
        </div>
      </div>
      {error && (
        <p className="m-0 flex items-start gap-1.5 text-[13px] leading-[18px] text-danger-primary" id={errorId}>
          <CircleAlert aria-hidden="true" className="mt-px size-3.5 flex-none" strokeWidth={2} />
          <span className="min-w-0 [overflow-wrap:anywhere]">{error}</span>
        </p>
      )}
    </fieldset>
  )
}
