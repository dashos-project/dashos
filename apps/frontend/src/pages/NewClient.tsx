import { NewClientForm } from "../components/clients/NewClientForm"

export function NewClient() {
  return (
    <div className="flex w-full min-w-0 flex-col gap-6 min-[1280px]:h-full min-[1280px]:min-h-0 min-[1280px]:gap-[clamp(1rem,4.5dvh,3rem)] [@media(min-width:1280px)_and_(max-height:999px)]:gap-4">
      <header className="min-[1280px]:flex-none">
        <h1 className="m-0 text-2xl leading-[31px] font-semibold text-stratus-blue-primary min-[768px]:max-[1279px]:text-xl min-[768px]:max-[1279px]:leading-[26px] min-[1280px]:text-[22px]" id="new-client-title">
          Novo cliente
        </h1>
      </header>

      <NewClientForm />
    </div>
  )
}
