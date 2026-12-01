import type { ReactNode } from "react"
import { cn } from "../../lib/utils"

interface ServiceOrderDetailSectionProps {
  id: string
  title: string
  children: ReactNode
  className?: string
}

export function ServiceOrderDetailSection({ id, title, children, className }: ServiceOrderDetailSectionProps) {
  const headingId = `${id}-title`
  return (
    <section aria-labelledby={headingId} className={cn("flex min-w-0 flex-col gap-3 rounded-2xl border-[0.8px] border-gray-secondary pb-3 min-[768px]:gap-4 min-[768px]:pb-4", className)}>
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-1.5 rounded-t-2xl bg-light-gray-primary px-3 py-2.5 min-[768px]:px-4 min-[768px]:py-3">
        <h3 className="m-0 text-[15px] leading-5 font-semibold text-soft-black min-[768px]:text-base" id={headingId}>
          {title}
        </h3>
      </div>
      <div className="@container/review flex min-w-0 flex-1 flex-col gap-3 px-3 min-[768px]:gap-4 min-[768px]:px-4">{children}</div>
    </section>
  )
}
