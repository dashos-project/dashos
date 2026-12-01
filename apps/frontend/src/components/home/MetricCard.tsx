import type { MetricItem, MetricTone } from "../../types/metric"
import { cn } from "../../lib/utils"

interface MetricCardProps {
  metric: MetricItem
  selected?: boolean
  onSelect?: () => void
  // versão mais baixa no desktop, para páginas que precisam liberar altura para o conteúdo abaixo dos indicadores
  compact?: boolean
}

const iconToneClasses = {
  danger: "bg-light-danger text-danger-primary",
  oil: "bg-light-green-oil-badge text-green-oil-badge",
  amber: "bg-light-amber-badge text-amber-primary-badge",
  gray: "bg-light-gray-badge text-dark-gray-badge",
  blue: "bg-light-blue-badge text-regal-blue-primary",
  sky: "bg-botticcelli-blue text-regal-blue-primary",
  green: "bg-light-green-check-badge text-green-check-badge",
} satisfies Record<MetricTone, string>

const cardClasses = "metric-card flex min-w-0 items-start justify-between gap-3 rounded-xl border border-neutral-blue bg-white px-6 py-[10px] shadow-[0_3px_10px_rgb(0_0_0_/_5%)] [min-height:112px] min-[768px]:max-[1839px]:rounded-[10px] min-[768px]:max-[1279px]:gap-2 min-[768px]:max-[1279px]:px-4 min-[768px]:max-[1279px]:py-3 min-[768px]:max-[1279px]:[min-height:96px] max-[767px]:gap-2 max-[767px]:px-3 max-[767px]:py-4 max-[767px]:[min-height:112px] min-[1280px]:gap-3 min-[1280px]:px-4 min-[1280px]:py-2"
const desktopHeightClasses = "min-[1280px]:[min-height:100px] [@media(min-width:1280px)_and_(max-height:960px)]:[min-height:96px]"
const compactDesktopHeightClasses = "min-[1280px]:[min-height:88px] [@media(min-width:1280px)_and_(max-height:960px)]:[min-height:80px]"
const interactiveClasses = "w-full cursor-pointer text-left transition-colors duration-150 hover:bg-light-gray-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stratus-blue-primary"
// filtro ativo indicado só por fundo e cor do rótulo, sem alterar borda ou dimensões; o contorno fica restrito ao foco por teclado
const selectedClasses = "bg-light-blue-badge/60 hover:bg-light-blue-badge/60"

const labelClasses = "m-0 block text-[16px] leading-[21px] min-[768px]:max-[1279px]:text-sm max-[767px]:text-sm min-[1280px]:text-sm"
const valueClasses = "m-0 block text-[32px] font-bold leading-[42px] text-stratus-blue-primary min-[768px]:max-[1279px]:text-2xl min-[768px]:max-[1279px]:leading-8 max-[767px]:text-[28px] min-[1280px]:text-[24px] min-[1280px]:leading-8 min-[1840px]:text-[28px] min-[1840px]:leading-9"

export function MetricCard({ metric, selected = false, onSelect, compact = false }: MetricCardProps) {
  const Icon = metric.icon
  const interactive = onSelect !== undefined
  // botões só aceitam conteúdo de frase, então a versão interativa troca título e parágrafo por spans
  const Label = interactive ? "span" : "h3"
  const Value = interactive ? "span" : "p"
  const classes = cn(cardClasses, compact ? compactDesktopHeightClasses : desktopHeightClasses)

  const content = (
    <>
      <span className="flex min-w-0 flex-col gap-[14px] max-[767px]:gap-4 min-[768px]:self-stretch min-[768px]:justify-between min-[768px]:max-[1279px]:gap-2 min-[1280px]:gap-[10px] [@media(min-width:1280px)_and_(max-height:960px)]:gap-2">
        <Label className={cn(labelClasses, selected ? "text-regal-blue-primary" : "text-soft-black")}>{metric.label}</Label>
        <Value className={valueClasses}>
          {metric.value}
          {metric.valueDescription && <span className="sr-only"> ({metric.valueDescription})</span>}
        </Value>
      </span>
      <span className={cn(
        "flex size-[38px] flex-none items-center justify-center rounded-lg min-[768px]:max-[1279px]:size-8 max-[767px]:size-8 min-[1280px]:size-9",
        iconToneClasses[metric.iconTone],
      )}>
        <Icon aria-hidden="true" size={20} strokeWidth={1.8} />
      </span>
    </>
  )

  if (interactive) {
    return (
      <button aria-pressed={selected} className={cn(classes, interactiveClasses, selected && selectedClasses)} onClick={onSelect} type="button">
        {content}
      </button>
    )
  }

  return <article className={classes}>{content}</article>
}
