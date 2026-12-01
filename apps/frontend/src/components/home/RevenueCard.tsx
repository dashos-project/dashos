import { cn } from "../../lib/utils"

interface RevenueCardProps {
  label: string
  value: string
  // leitura para leitores de tela quando o valor exibido é um marcador (ex.: indisponível)
  valueDescription?: string
  total?: boolean
}

export function RevenueCard({ label, value, valueDescription, total = false }: RevenueCardProps) {
  return (
    <article className="flex min-w-0 flex-col justify-center gap-4 rounded-xl border border-gray-secondary bg-white px-8 py-[42px] shadow-[0_3px_10px_rgb(0_0_0_/_5%)] [min-height:116px] min-[768px]:max-[1839px]:rounded-[10px] min-[768px]:max-[1279px]:gap-2 min-[768px]:max-[1279px]:px-4 min-[768px]:max-[1279px]:py-3 min-[768px]:max-[1279px]:[min-height:80px] max-[767px]:gap-3 max-[767px]:px-4 max-[767px]:py-[18px] max-[767px]:[min-height:102px] min-[1840px]:gap-2.5 min-[1840px]:px-[18px] min-[1840px]:py-3 min-[1840px]:[min-height:92px] min-[1280px]:max-[1839px]:gap-2 min-[1280px]:max-[1839px]:px-[18px] min-[1280px]:max-[1839px]:py-2.5 min-[1280px]:max-[1839px]:[min-height:78px] [@media(min-width:1840px)_and_(max-height:960px)]:gap-2 [@media(min-width:1840px)_and_(max-height:960px)]:py-2.5 [@media(min-width:1840px)_and_(max-height:960px)]:[min-height:84px] [@media(min-width:1280px)_and_(max-width:1839px)_and_(max-height:960px)]:gap-2 [@media(min-width:1280px)_and_(max-width:1839px)_and_(max-height:960px)]:py-2 [@media(min-width:1280px)_and_(max-width:1839px)_and_(max-height:960px)]:[min-height:72px]">
      <h3 className="m-0 text-base font-normal leading-[21px] text-stratus-blue-primary min-[768px]:max-[1279px]:text-sm min-[768px]:max-[1279px]:leading-[18px] min-[1280px]:text-[15px]">{label}</h3>
      <p className={cn("m-0 text-[28px] leading-9 text-soft-black [overflow-wrap:anywhere] min-[768px]:max-[1279px]:text-xl min-[768px]:max-[1279px]:leading-[26px] max-[767px]:text-2xl min-[1280px]:text-[22px] min-[1280px]:leading-7 min-[1840px]:text-[26px] min-[1840px]:leading-[34px]", total ? "font-semibold" : "font-normal")}>
        {value}
        {valueDescription && <span className="sr-only"> ({valueDescription})</span>}
      </p>
    </article>
  )
}
