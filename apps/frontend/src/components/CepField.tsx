import { CircleAlert, LoaderCircle } from "lucide-react"
import type { ComponentProps, ReactNode } from "react"
import type { CepAutofill, CepLookupStatus } from "../hooks/useCepAutofill"
import { cn } from "../lib/utils"
import { TextField } from "./ui/form-field"

// O sucesso não exibe texto: o próprio preenchimento dos campos é o retorno visual.
const FOUND_ANNOUNCEMENT = "Endereço preenchido pelo CEP."

function statusMessage(status: CepLookupStatus) {
  switch (status.kind) {
    case "idle":
    case "found":
      return ""
    case "loading":
      return "Consultando CEP…"
    case "not-found":
      return "CEP não encontrado"
    case "invalid":
      return "CEP inválido. Confira os números digitados."
    case "error":
      return "Não foi possível consultar o CEP. Preencha o endereço manualmente."
  }
}

const toneClasses: Record<CepLookupStatus["kind"], string> = {
  idle: "",
  loading: "text-dark-gray-badge",
  found: "",
  "not-found": "text-amber-primary-badge",
  invalid: "text-danger-primary",
  error: "text-danger-primary",
}

const actionClasses = "cursor-pointer rounded-sm font-semibold text-stratus-blue-primary underline underline-offset-2 hover:text-regal-blue-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stratus-blue-primary disabled:cursor-not-allowed disabled:opacity-60"

type CepFieldProps = ComponentProps<typeof TextField> & {
  lookup: CepAutofill
}

export function CepField({ lookup, className, onChange, ...fieldProps }: CepFieldProps) {
  const { status } = lookup
  const message = statusMessage(status)

  const icon = status.kind === "loading"
    ? <LoaderCircle aria-hidden="true" className="mt-px size-3.5 flex-none animate-spin motion-reduce:animate-none" strokeWidth={2} />
    : <CircleAlert aria-hidden="true" className="mt-px size-3.5 flex-none" strokeWidth={2} />

  const action: ReactNode = status.kind === "error"
    ? <button className={actionClasses} onClick={lookup.retry} type="button">Tentar novamente</button>
    : null

  return (
    <div className={cn("flex min-w-0 flex-col gap-2", className)}>
      <TextField
        {...fieldProps}
        aria-busy={status.kind === "loading" || undefined}
        onChange={(event) => {
          onChange?.(event)
          lookup.handleCepChange(event.target.value)
        }}
      />
      {/* Região sempre montada: leitores de tela só anunciam mudanças em regiões que já existiam. */}
      <p aria-live="polite" className="sr-only">{status.kind === "found" ? FOUND_ANNOUNCEMENT : message}</p>
      {message && (
        <div className={cn("flex items-start gap-1.5 text-[13px] leading-[18px]", toneClasses[status.kind])}>
          {icon}
          <p className="m-0 min-w-0 [overflow-wrap:anywhere]">
            <span aria-hidden="true">{message}</span>
            {action && <> {action}</>}
          </p>
        </div>
      )}
    </div>
  )
}
