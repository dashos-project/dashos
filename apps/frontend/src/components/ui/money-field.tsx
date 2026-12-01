import type { ChangeEvent, ComponentProps } from "react"
import { formatCurrency } from "../../utils/format-currency"
import { SuggestedTextField, TextField } from "./form-field"

const MAX_DIGITS = 12

type MoneyFieldProps = Omit<ComponentProps<typeof TextField>, "value" | "onChange" | "type" | "inputMode"> & {
  valueCents: number | null
  onValueChange: (cents: number | null) => void
  // valor que o usuário pode reaplicar por uma ação explícita (ex.: saldo a pagar)
  restore?: { cents: number, label: string, restoredMessage: string }
}

// Máscara monetária em centavos: cada dígito digitado entra pela direita (1, 12, 123 → R$ 0,01, R$ 0,12, R$ 1,23).
export function MoneyField({ valueCents, onValueChange, placeholder = "R$ 0,00", restore, ...props }: MoneyFieldProps) {
  const fieldProps = {
    ...props,
    autoComplete: "off",
    inputMode: "numeric" as const,
    onChange: (event: ChangeEvent<HTMLInputElement>) => {
      const digits = event.target.value.replace(/\D/g, "").replace(/^0+/, "").slice(0, MAX_DIGITS)
      onValueChange(digits ? Number(digits) : null)
    },
    placeholder,
    value: valueCents === null ? "" : formatCurrency(valueCents / 100),
  }

  if (!restore) return <TextField {...fieldProps} />
  return (
    <SuggestedTextField
      {...fieldProps}
      onRestoreSuggestion={() => onValueChange(restore.cents)}
      restoreLabel={restore.label}
      restoredMessage={restore.restoredMessage}
      suggestion={formatCurrency(restore.cents / 100)}
    />
  )
}
