import { useCallback, useEffect, useRef, useState } from "react"
import { isCompleteCep, lookupCep, type CepLookupResult, type ViaCepAddress } from "../services/viacep-api"
import { digitsOnly } from "../utils/br-formats"

const LOOKUP_DELAY_MS = 400

export type AddressAutofillField = keyof ViaCepAddress
type AddressValues = Record<AddressAutofillField, string>

const autofillFields = ["street", "complement", "district", "city", "state"] as const satisfies readonly AddressAutofillField[]

export type CepLookupStatus =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "found" }
  | { kind: "not-found" }
  | { kind: "invalid" }
  | { kind: "error" }

interface CepAutofillOptions {
  values: AddressValues
  setValue: (field: AddressAutofillField, value: string) => void
}

export function useCepAutofill({ values, setValue }: CepAutofillOptions) {
  const [status, setStatus] = useState<CepLookupStatus>({ kind: "idle" })
  const valuesRef = useRef(values)
  const autofilled = useRef<Partial<AddressValues>>({})
  const currentCep = useRef("")
  const results = useRef(new Map<string, CepLookupResult>())
  const timer = useRef<number | undefined>(undefined)
  const controller = useRef<AbortController | null>(null)

  useEffect(() => {
    valuesRef.current = values
  })

  const cancelPending = useCallback(() => {
    window.clearTimeout(timer.current)
    timer.current = undefined
    controller.current?.abort()
    controller.current = null
  }, [])

  useEffect(() => cancelPending, [cancelPending])

  // Um campo só recebe o valor do CEP se estiver vazio ou ainda contiver o que o preenchimento anterior escreveu.
  const fill = useCallback((address: ViaCepAddress) => {
    for (const field of autofillFields) {
      const current = valuesRef.current[field]
      const untouched = current.trim() === "" || current === autofilled.current[field]
      if (!untouched) continue

      const next = address[field]
      if (current !== next) setValue(field, next)
      autofilled.current[field] = next
    }

    setStatus({ kind: "found" })
  }, [setValue])

  const settle = useCallback((result: CepLookupResult) => {
    if (result.kind === "found") fill(result.address)
    else setStatus({ kind: result.kind })
  }, [fill])

  const runLookup = useCallback((cep: string) => {
    cancelPending()
    const cached = results.current.get(cep)
    if (cached) {
      settle(cached)
      return
    }

    const request = new AbortController()
    controller.current = request
    setStatus({ kind: "loading" })

    timer.current = window.setTimeout(async () => {
      try {
        const result = await lookupCep(cep, request.signal)
        if (request.signal.aborted) return
        results.current.set(cep, result)
        settle(result)
      } catch {
        if (!request.signal.aborted) setStatus({ kind: "error" })
      } finally {
        if (controller.current === request) controller.current = null
      }
    }, LOOKUP_DELAY_MS)
  }, [cancelPending, settle])

  const handleCepChange = useCallback((value: string) => {
    const cep = digitsOnly(value).slice(0, 8)
    if (cep === currentCep.current) return
    currentCep.current = cep

    if (isCompleteCep(cep)) {
      runLookup(cep)
      return
    }
    // CEP incompleto já é sinalizado pela validação do formulário.
    cancelPending()
    setStatus({ kind: "idle" })
  }, [cancelPending, runLookup])

  const retry = useCallback(() => {
    if (isCompleteCep(currentCep.current)) runLookup(currentCep.current)
  }, [runLookup])

  return { status, handleCepChange, retry }
}

export type CepAutofill = ReturnType<typeof useCepAutofill>

