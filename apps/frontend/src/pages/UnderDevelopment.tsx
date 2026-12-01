import { Construction } from "lucide-react"

interface UnderDevelopmentProps {
  section: string
}

export function UnderDevelopment({ section }: UnderDevelopmentProps) {
  return (
    <section aria-labelledby="development-title" className="grid min-h-[calc(100dvh-146px)] content-center justify-items-center gap-6 max-[767px]:min-h-[calc(100dvh-122px)]">
      <h1 className="m-0 text-2xl leading-[normal] font-semibold text-stratus-blue-primary" id="development-title">{section}</h1>
      <div className="grid w-[min(420px,100%)] justify-items-center gap-4 rounded-2xl border border-gray-secondary bg-white px-6 py-10 text-center shadow-[0_3px_10px_rgb(0_0_0_/_5%)]">
        <span className="grid size-14 place-items-center rounded-[14px] bg-light-blue-badge text-regal-blue-primary">
          <Construction aria-hidden="true" size={28} />
        </span>
        <p className="m-0 text-lg leading-[normal] font-medium text-soft-black">Tela em desenvolvimento</p>
      </div>
    </section>
  )
}
