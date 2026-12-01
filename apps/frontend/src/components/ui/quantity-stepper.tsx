import { CircleMinus, CirclePlus } from "lucide-react"
import { cn } from "../../lib/utils"

interface QuantityStepperProps {
  value: number
  onChange: (value: number) => void
  // nome do item, usado nos nomes acessíveis dos botões
  itemName: string
  min?: number
  max?: number
  disabled?: boolean
  className?: string
}

const stepButtonClasses = "inline-flex size-8 cursor-pointer items-center justify-center rounded-full text-dark-gray-badge transition-colors hover:text-stratus-blue-primary focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-stratus-blue-primary disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:text-dark-gray-badge min-[768px]:size-6"

export function QuantityStepper({ value, onChange, itemName, min = 1, max, disabled = false, className }: QuantityStepperProps) {
  const canIncrease = max === undefined || value < max
  const canDecrease = value > min

  return (
    <div
      aria-label={`Quantidade de ${itemName}`}
      className={cn("inline-flex flex-none items-center gap-0.5 rounded-md border-[0.8px] border-light-gray-badge bg-white px-0.5", className)}
      role="group"
    >
      <button
        aria-label={`Diminuir quantidade de ${itemName}`}
        className={stepButtonClasses}
        disabled={disabled || !canDecrease}
        onClick={() => onChange(value - 1)}
        title="Diminuir quantidade"
        type="button"
      >
        <CircleMinus aria-hidden="true" size={14} strokeWidth={1.8} />
      </button>
      <output aria-live="polite" className="min-w-[2ch] text-center text-sm leading-5 font-semibold text-soft-black tabular-nums">
        {value}
      </output>
      <button
        aria-label={`Aumentar quantidade de ${itemName}`}
        className={stepButtonClasses}
        disabled={disabled || !canIncrease}
        onClick={() => onChange(value + 1)}
        title="Aumentar quantidade"
        type="button"
      >
        <CirclePlus aria-hidden="true" size={14} strokeWidth={1.8} />
      </button>
    </div>
  )
}
