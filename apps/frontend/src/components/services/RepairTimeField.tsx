import { CircleAlert } from "lucide-react"
import { cn } from "../../lib/utils"
import { REPAIR_TIME_UNITS, type RepairTimeUnit } from "./service-form-schema"

const unitLabels = {
  hours: { option: "Horas", singular: "hora", plural: "horas" },
  days: { option: "Dias", singular: "dia", plural: "dias" },
} satisfies Record<RepairTimeUnit, { option: string, singular: string, plural: string }>

interface RepairTimeFieldProps {
  id: string
  name: string
  value: string
  unit: RepairTimeUnit
  error?: string
  onValueChange: (value: string) => void
  onUnitChange: (unit: RepairTimeUnit) => void
  onBlur: () => void
}

// Prazo de conserto informado em horas ou em dias; a conversão para horas acontece só no envio à API.
export function RepairTimeField({ id, name, value, unit, error, onValueChange, onUnitChange, onBlur }: RepairTimeFieldProps) {
  const unitHintId = `${id}-unit`
  const errorId = `${id}-error`
  const labels = unitLabels[unit]

  return (
    <div className="flex min-w-0 flex-col gap-2" data-slot="form-field">
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <label className="text-sm leading-[18px] font-semibold text-soft-black" htmlFor={id}>Prazo de conserto</label>
        <div aria-label="Unidade do prazo de conserto" className="inline-grid h-8 grid-flow-col auto-cols-fr rounded-md border-[0.8px] border-light-gray-badge bg-light-gray-primary p-0.5 min-[768px]:h-7" role="radiogroup">
          {REPAIR_TIME_UNITS.map((option) => (
            <label
              className="flex min-w-[52px] cursor-pointer items-center justify-center rounded-[5px] px-2.5 text-xs leading-4 font-semibold text-dark-gray-badge transition-colors duration-150 hover:text-soft-black has-checked:bg-light-navy-blue-badge has-checked:text-navy-blue-badge has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-stratus-blue-primary has-disabled:cursor-not-allowed has-disabled:opacity-60"
              key={option}
            >
              <input
                checked={unit === option}
                className="sr-only"
                name={`${name}-unit`}
                onChange={() => onUnitChange(option)}
                type="radio"
                value={option}
              />
              {unitLabels[option].option}
            </label>
          ))}
        </div>
      </div>
      <div className="relative min-w-0">
        <input
          aria-describedby={cn(unitHintId, error && errorId)}
          aria-invalid={error ? true : undefined}
          autoComplete="off"
          className="h-11 w-full min-w-0 rounded-[8px] border-[0.8px] border-light-gray-badge bg-light-gray-primary py-2 pr-16 pl-3 text-base leading-5 text-soft-black tabular-nums transition-[border-color,box-shadow,background-color] duration-150 outline-none placeholder:text-soft-black/50 hover:border-neutral-blue focus-visible:border-regal-blue-primary focus-visible:bg-white focus-visible:ring-3 focus-visible:ring-regal-blue-primary/15 disabled:cursor-not-allowed disabled:opacity-60 aria-invalid:border-danger-primary min-[768px]:h-[34px] min-[768px]:text-sm min-[768px]:leading-[18px]"
          id={id}
          inputMode="numeric"
          name={name}
          onBlur={onBlur}
          onChange={(event) => onValueChange(event.target.value)}
          placeholder="1"
          required
          value={value}
        />
        {/* A unidade acompanha o número digitado: com algarismos tabulares, cada caractere ocupa 1ch na mesma fonte. */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 flex items-center text-base text-dark-gray-badge min-[768px]:text-sm"
          style={{ left: `calc(0.75rem + ${Math.max(value.length, 1)}ch + 0.375rem)` }}
        >
          {value === "1" ? labels.singular : labels.plural}
        </span>
        <span className="sr-only" id={unitHintId}>Valor em {labels.plural}</span>
      </div>
      {error && (
        <p className="m-0 flex items-start gap-1.5 text-[13px] leading-[18px] text-danger-primary" id={errorId}>
          <CircleAlert aria-hidden="true" className="mt-px size-3.5 flex-none" strokeWidth={2} />
          <span className="min-w-0 [overflow-wrap:anywhere]">{error}</span>
        </p>
      )}
    </div>
  )
}
