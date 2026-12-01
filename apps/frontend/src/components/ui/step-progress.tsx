import { cn } from "../../lib/utils"

interface StepProgressProps {
  steps: readonly string[]
  current: number
  label: string
  className?: string
}

const statusText = {
  complete: "concluída",
  current: "atual",
  upcoming: "pendente",
} as const

export function StepProgress({ steps, current, label, className }: StepProgressProps) {
  return (
    <ol
      aria-label={`${label}: etapa ${current + 1} de ${steps.length}`}
      className={cn("m-0 flex list-none gap-3 p-0 min-[480px]:gap-6", className)}
    >
      {steps.map((step, index) => {
        const status = index < current ? "complete" : index === current ? "current" : "upcoming"

        return (
          <li aria-current={status === "current" ? "step" : undefined} className="flex min-w-0 flex-auto flex-col gap-3 min-[480px]:flex-1 min-[768px]:gap-4" key={step}>
            <span className="text-sm leading-[normal] font-semibold text-soft-black hyphens-auto [overflow-wrap:anywhere] min-[480px]:text-base">
              {step}
              <span className="sr-only">, etapa {statusText[status]}</span>
            </span>
            <span
              aria-hidden="true"
              className={cn(
                "h-[5px] rounded-[2px] bg-gray-secondary transition-colors duration-200 motion-reduce:transition-none",
                status !== "upcoming" && "bg-stratus-blue-primary",
              )}
            />
          </li>
        )
      })}
    </ol>
  )
}
