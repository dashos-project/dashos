import { Check, ChevronDown, Clock3, X } from "lucide-react"
import { Collapsible } from "radix-ui"
import { useState } from "react"
import { cn } from "../../lib/utils"
import type { ServiceOrderDetail } from "../../types/service-order"
import { detailCardClasses } from "./ServiceOrderDetailHeader"
import { currentTimelineStep, serviceOrderTimeline, type TimelineStep, type TimelineStepState } from "./service-order-timeline"

const dotClasses = {
  complete: "border-stratus-blue-primary bg-stratus-blue-primary text-white",
  current: "border-2 border-stratus-blue-primary bg-white text-stratus-blue-primary",
  upcoming: "border-gray-primary bg-white text-gray-primary",
  canceled: "border-danger-primary bg-danger-primary text-white",
  rejected: "border-2 border-amber-primary-badge bg-light-amber-badge text-amber-primary-badge",
} satisfies Record<TimelineStepState, string>

const labelClasses = {
  complete: "font-medium text-soft-black",
  current: "font-semibold text-stratus-blue-primary",
  upcoming: "text-gray-primary",
  canceled: "font-semibold text-danger-primary",
  rejected: "font-semibold text-amber-primary-badge",
} satisfies Record<TimelineStepState, string>

const segmentClasses = {
  complete: "bg-stratus-blue-primary",
  current: "bg-stratus-blue-primary/45",
  upcoming: "bg-gray-secondary",
  canceled: "bg-danger-primary",
  rejected: "bg-amber-primary-badge",
} satisfies Record<TimelineStepState, string>

const statusText = {
  complete: "Concluída",
  current: "Etapa atual",
  upcoming: "Pendente",
  canceled: "Interrompida pelo cancelamento",
  rejected: "Orçamento recusado",
} satisfies Record<TimelineStepState, string>

function StepIcon({ state, className }: { state: TimelineStepState, className?: string }) {
  switch (state) {
    case "complete":
      return <Check aria-hidden="true" className={className} strokeWidth={2.4} />
    case "current":
      return <span aria-hidden="true" className="size-2 rounded-full bg-stratus-blue-primary" />
    case "canceled":
    case "rejected":
      return <X aria-hidden="true" className={className} strokeWidth={2.4} />
    case "upcoming":
      return <Clock3 aria-hidden="true" className={className} strokeWidth={1.6} />
  }
}

function StepDot({ state, className }: { state: TimelineStepState, className?: string }) {
  return (
    <span className={cn("grid size-(--dot) flex-none place-items-center rounded-full border-[1.5px]", dotClasses[state], className)}>
      <StepIcon className="size-4" state={state} />
    </span>
  )
}

const connectorDone = (step: TimelineStep, next: TimelineStep | undefined) =>
  next !== undefined && step.state === "complete" && (next.state === "complete" || next.state === "current")

function HorizontalTimeline({ steps }: { steps: TimelineStep[] }) {
  return (
    <ol className="m-0 grid list-none auto-cols-fr grid-flow-col p-0 [--dot:32px] min-[1280px]:[--dot:34px]">
      {steps.map((step, index) => {
        const next = steps[index + 1]
        return (
          <li
            aria-current={step.state === "current" ? "step" : undefined}
            className="relative flex min-w-0 flex-col items-center gap-1.5 px-1 text-center"
            key={step.key}
          >
            {next && (
              <span
                aria-hidden="true"
                className={cn(
                  "absolute top-[calc(var(--dot)/2-1px)] left-[calc(50%+var(--dot)/2+4px)] h-0.5 w-[calc(100%-var(--dot)-8px)] rounded-full bg-gray-secondary",
                  connectorDone(step, next) && "bg-stratus-blue-primary",
                )}
              />
            )}
            <StepDot state={step.state} />
            <span className={cn("text-[13px] leading-4 [overflow-wrap:anywhere]", labelClasses[step.state])}>
              {step.label}
              <span className="sr-only">, {statusText[step.state].toLocaleLowerCase("pt-BR")}</span>
            </span>
          </li>
        )
      })}
    </ol>
  )
}

// No mobile a etapa atual fica sempre visível; o fluxo completo é expandido sob demanda, na vertical.
function CollapsibleTimeline({ steps, order }: { steps: TimelineStep[], order: ServiceOrderDetail }) {
  const [open, setOpen] = useState(false)
  const current = currentTimelineStep(steps)
  const position = steps.indexOf(current) + 1
  const finished = order.stage === "finalizado"
  const summary = finished ? "Fluxo concluído" : `Etapa ${position} de ${steps.length}`

  return (
    <Collapsible.Root onOpenChange={setOpen} open={open}>
      <Collapsible.Trigger className="flex w-full min-w-0 cursor-pointer items-center gap-3 rounded-xl p-1 text-left [--dot:36px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stratus-blue-primary">
        <StepDot state={current.state} />
        <span className="flex min-w-0 flex-1 flex-col gap-1.5">
          <span className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
            <span className={cn("text-[15px] leading-5", labelClasses[current.state])}>
              <span className="sr-only">Andamento da OS: </span>{current.label}
            </span>
            <span className="text-xs leading-4 text-dark-gray-badge">{summary}</span>
          </span>
          <span aria-hidden="true" className="flex gap-1">
            {steps.map((step) => <span className={cn("h-1 flex-1 rounded-full", segmentClasses[step.state])} key={step.key} />)}
          </span>
        </span>
        <span className="grid size-9 flex-none place-items-center rounded-lg text-stratus-blue-primary">
          <ChevronDown aria-hidden="true" className={cn("transition-transform motion-reduce:transition-none", open && "rotate-180")} size={20} />
          <span className="sr-only">{open ? "Recolher etapas" : "Ver todas as etapas"}</span>
        </span>
      </Collapsible.Trigger>

      <Collapsible.Content>
        <ol className="m-0 mt-3 flex list-none flex-col border-t-[0.8px] border-light-gray-badge p-0 pt-3 [--dot:28px]">
          {steps.map((step, index) => {
            const next = steps[index + 1]
            return (
              <li aria-current={step.state === "current" ? "step" : undefined} className="relative flex min-w-0 gap-3 pb-4 last:pb-0" key={step.key}>
                {next && (
                  <span
                    aria-hidden="true"
                    className={cn(
                      "absolute top-[calc(var(--dot)+4px)] bottom-1 left-[calc(var(--dot)/2-1px)] w-0.5 rounded-full bg-gray-secondary",
                      connectorDone(step, next) && "bg-stratus-blue-primary",
                    )}
                  />
                )}
                <StepDot state={step.state} />
                <span className="flex min-w-0 flex-col justify-center gap-0.5 pt-1">
                  <span className={cn("text-sm leading-5", labelClasses[step.state])}>{step.label}</span>
                  <span className="text-xs leading-4 text-dark-gray-badge">{statusText[step.state]}</span>
                </span>
              </li>
            )
          })}
        </ol>
      </Collapsible.Content>
    </Collapsible.Root>
  )
}

export function ServiceOrderTimeline({ order, className }: { order: ServiceOrderDetail, className?: string }) {
  const steps = serviceOrderTimeline(order)

  return (
    <section aria-label="Andamento da OS" className={cn(detailCardClasses, "px-3 py-3 min-[768px]:px-5", className)}>
      <div className="min-[768px]:hidden">
        <CollapsibleTimeline order={order} steps={steps} />
      </div>
      <div className="hidden min-[768px]:block">
        <HorizontalTimeline steps={steps} />
      </div>
    </section>
  )
}
