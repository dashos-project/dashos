import { ChevronDown, type LucideIcon } from "lucide-react"
import { cn } from "../../lib/utils"
import { ComingSoonButton } from "../ComingSoonButton"
import { Tooltip, TooltipContent, TooltipTrigger } from "../ui/tooltip"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu"
import { detailCardClasses } from "./ServiceOrderDetailHeader"

export type ActionTone = "navy" | "regal" | "indigo" | "amber" | "greenSecondary" | "oil" | "pink" | "gray" | "outline" | "indigoOutline" | "pinkOutline" | "danger"

export interface ServiceOrderMenuAction {
  id: string
  label: string
  icon: LucideIcon
  tone: ActionTone
  // ações que avançam o fluxo são as principais; as demais ficam no menu de opções abaixo do desktop
  kind: "flow" | "secondary" | "cancel"
  comingSoon?: boolean
  // ação exibida, mas indisponível no estado atual da OS; o motivo aparece na dica e no nome acessível
  disabledReason?: string
  onSelect: () => void
}

const filledClasses = "text-white shadow-[0_2px_5px_rgba(0,0,0,0.1)]"

const toneClasses = {
  navy: cn(filledClasses, "bg-stratus-blue-primary hover:bg-regal-blue-primary"),
  regal: cn(filledClasses, "bg-regal-blue-primary hover:bg-stratus-blue-primary"),
  indigo: cn(filledClasses, "bg-indigo-badge hover:bg-indigo-badge/90"),
  amber: cn(filledClasses, "bg-amber-primary-badge hover:bg-amber-primary-badge/90"),
  greenSecondary: cn(filledClasses, "bg-green-secondary hover:bg-green-secondary/90"),
  oil: cn(filledClasses, "bg-green-oil-badge hover:bg-green-oil-badge/90"),
  pink: cn(filledClasses, "bg-pink-badge-primary hover:bg-pink-badge-primary/90"),
  gray: cn(filledClasses, "bg-gray-primary hover:bg-dark-gray-badge"),
  outline: "border-[0.8px] border-regal-blue-primary bg-white text-regal-blue-primary hover:bg-light-gray-primary",
  indigoOutline: "border border-indigo-badge bg-white text-indigo-badge hover:bg-light-violet-badge",
  pinkOutline: "border-[0.8px] border-pink-badge-primary bg-white text-pink-badge-primary hover:bg-pink-badge-primary/5",
  danger: cn(filledClasses, "bg-danger-primary hover:bg-danger-primary/90"),
} satisfies Record<ActionTone, string>

const buttonClasses = "inline-flex h-9 min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3 text-sm leading-[18px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stratus-blue-primary disabled:cursor-not-allowed disabled:opacity-60"

function ActionButton({ action, disabled, className }: { action: ServiceOrderMenuAction, disabled: boolean, className?: string }) {
  const Icon = action.icon
  const content = (
    <>
      <Icon aria-hidden="true" className="flex-none" size={14} />
      <span className="min-w-0 truncate">{action.label}</span>
    </>
  )

  if (action.comingSoon) {
    return <ComingSoonButton className={cn(buttonClasses, toneClasses[action.tone], "cursor-not-allowed opacity-70", className)} label={action.label}>{content}</ComingSoonButton>
  }
  if (action.disabledReason) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            aria-disabled="true"
            aria-label={`${action.label} (${action.disabledReason})`}
            className={cn(buttonClasses, toneClasses[action.tone], "cursor-not-allowed opacity-60 hover:bg-white", className)}
            type="button"
          >
            {content}
          </button>
        </TooltipTrigger>
        <TooltipContent sideOffset={6}>{action.disabledReason}</TooltipContent>
      </Tooltip>
    )
  }
  return (
    <button className={cn(buttonClasses, toneClasses[action.tone], className)} disabled={disabled} onClick={action.onSelect} type="button">
      {content}
    </button>
  )
}

interface ServiceOrderActionsProps {
  actions: ServiceOrderMenuAction[]
  disabled: boolean
  className?: string
}

export function ServiceOrderActionsPanel({ actions, disabled, className }: ServiceOrderActionsProps) {
  const main = actions.filter((action) => action.kind !== "cancel")
  const cancel = actions.find((action) => action.kind === "cancel")

  return (
    <nav aria-labelledby="service-order-actions-title" className={cn(detailCardClasses, "flex min-h-0 flex-col gap-4 overflow-y-auto p-4", className)}>
      <h2 className="m-0 text-center text-base leading-6 font-semibold text-soft-black" id="service-order-actions-title">Menu de ações</h2>
      <div className="flex flex-1 flex-col justify-between gap-2.5">
        <div className="flex flex-col gap-2.5">
          {main.map((action) => <ActionButton action={action} disabled={disabled} key={action.id} />)}
        </div>
        {cancel && <ActionButton action={cancel} disabled={disabled} />}
      </div>
    </nav>
  )
}

// No mobile só a primeira ação do fluxo fica à vista (as alternativas vão para o menu); no tablet cabem todas.
export function ServiceOrderFlowActions({ actions, disabled, className }: ServiceOrderActionsProps) {
  const flow = actions.filter((action) => action.kind === "flow")
  if (flow.length === 0) return null

  return (
    <div aria-label="Próximas etapas" className={cn("flex flex-wrap gap-2", className)} role="group">
      {flow.map((action, index) => (
        <ActionButton action={action} className={cn("flex-1 basis-[180px]", index > 0 && "max-[767px]:hidden")} disabled={disabled} key={action.id} />
      ))}
    </div>
  )
}

function MenuItem({ action, className }: { action: ServiceOrderMenuAction, className?: string }) {
  const Icon = action.icon
  return (
    <DropdownMenuItem
      className={cn("min-h-11 cursor-pointer gap-2.5 px-2.5 text-sm font-medium text-soft-black", className)}
      disabled={action.comingSoon || action.disabledReason !== undefined}
      onSelect={action.onSelect}
      variant={action.kind === "cancel" ? "destructive" : "default"}
    >
      <Icon aria-hidden="true" size={16} />
      <span className="flex min-w-0 flex-1 flex-col">
        {action.label}
        {action.disabledReason && <span className="text-xs text-dark-gray-badge">{action.disabledReason}</span>}
      </span>
      {action.comingSoon && <span className="text-xs text-dark-gray-badge">Em breve</span>}
    </DropdownMenuItem>
  )
}

// Abaixo do desktop, onde não há o painel lateral. As etapas do fluxo que já estão à vista como botões no cabeçalho
// (a primeira no mobile, todas a partir do tablet) não se repetem no menu.
export function ServiceOrderMoreActions({ actions, disabled, className }: ServiceOrderActionsProps) {
  const extraFlow = actions.filter((action) => action.kind === "flow").slice(1)
  const secondary = actions.filter((action) => action.kind === "secondary")
  const cancel = actions.filter((action) => action.kind === "cancel")
  if (extraFlow.length + secondary.length + cancel.length === 0) return null

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          className={cn(buttonClasses, toneClasses.navy, "group gap-2 pr-2.5 pl-4", className)}
          disabled={disabled}
          type="button"
        >
          Ações
          <ChevronDown aria-hidden="true" className="flex-none transition-transform duration-200 group-data-[state=open]:rotate-180 motion-reduce:transition-none" size={18} />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" aria-label="Ações da OS" className="w-64 min-w-64 p-1.5">
        <DropdownMenuLabel className="px-2.5 pt-1.5 pb-2 text-sm font-semibold text-soft-black">Ações da OS</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {extraFlow.length > 0 && (
          <DropdownMenuGroup className="min-[768px]:hidden">
            <DropdownMenuLabel className="px-2.5">Próximas etapas</DropdownMenuLabel>
            {extraFlow.map((action) => <MenuItem action={action} key={action.id} />)}
            <DropdownMenuSeparator />
          </DropdownMenuGroup>
        )}
        {secondary.length > 0 && (
          <DropdownMenuGroup>
            <DropdownMenuLabel className="px-2.5">Opções da OS</DropdownMenuLabel>
            {secondary.map((action) => <MenuItem action={action} key={action.id} />)}
          </DropdownMenuGroup>
        )}
        {cancel.length > 0 && (
          <>
            {secondary.length > 0 && <DropdownMenuSeparator />}
            {cancel.map((action) => <MenuItem action={action} key={action.id} />)}
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
