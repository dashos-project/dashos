import type { ReactNode } from "react"
import { cn } from "../lib/utils"
import { CopyButton } from "./CopyButton"
import { MissingValue } from "./MissingValue"
import { TruncatedText } from "./TruncatedText"

interface RecordCodeProps {
  code: string | null
  // exibido quando o registro não tem código
  fallback?: ReactNode
  className?: string
}

// Código de registro nas tabelas (equipamentos, estoque, vendas): mesmo destaque tipográfico e ação de copiar.
export function RecordCode({ code, fallback = <MissingValue />, className }: RecordCodeProps) {
  if (!code) return fallback
  return (
    <span className={cn("flex min-w-0 items-center gap-1", className)}>
      <TruncatedText className="font-medium text-stratus-blue-primary tabular-nums" text={code} />
      <CopyButton label="Copiar código" value={code} />
    </span>
  )
}
