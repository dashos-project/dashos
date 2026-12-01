import { Calendar as CalendarIcon, Check, ChevronDown, CircleAlert, CircleCheck, Eye, EyeOff, LoaderCircle, Plus, RotateCcw, Search, SearchX } from "lucide-react"
import { Fragment, useEffect, useEffectEvent, useState, type ComponentProps, type KeyboardEvent, type PointerEvent, type ReactNode } from "react"
import { ptBR } from "react-day-picker/locale"
import { cn } from "../../lib/utils"
import { formatIsoDate, parseIsoDate, toIsoDate } from "../../utils/iso-date"
import { Calendar } from "./calendar"
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuTrigger } from "./dropdown-menu"
import { Input } from "./input"
import { Popover, PopoverContent, PopoverTrigger } from "./popover"
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip"

const controlClasses = "w-full min-w-0 rounded-[8px] border-[0.8px] border-light-gray-badge bg-light-gray-primary px-3 text-base leading-5 text-soft-black transition-[border-color,box-shadow,background-color] duration-150 outline-none placeholder:text-soft-black/50 hover:border-neutral-blue focus-visible:border-regal-blue-primary focus-visible:bg-white focus-visible:ring-3 focus-visible:ring-regal-blue-primary/15 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:border-light-gray-badge aria-invalid:border-danger-primary aria-invalid:hover:border-danger-primary aria-invalid:focus-visible:ring-danger-primary/15 min-[768px]:text-sm min-[768px]:leading-[18px]"

const singleLineClasses = "h-11 py-2 min-[768px]:h-[34px]"

interface FieldShellProps {
  id: string
  label: ReactNode
  error?: string
  className?: string
  children: ReactNode
}

function errorId(id: string) {
  return `${id}-error`
}

function labelId(id: string) {
  return `${id}-label`
}

function FieldShell({ id, label, error, className, children }: FieldShellProps) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-2", className)} data-slot="form-field">
      <label className="text-sm leading-[18px] font-semibold text-soft-black" htmlFor={id} id={labelId(id)}>{label}</label>
      {children}
      {error && (
        <p className="m-0 flex items-start gap-1.5 text-[13px] leading-[18px] text-danger-primary" id={errorId(id)}>
          <CircleAlert aria-hidden="true" className="mt-px size-3.5 flex-none" strokeWidth={2} />
          <span className="min-w-0 [overflow-wrap:anywhere]">{error}</span>
        </p>
      )}
    </div>
  )
}

function controlA11yProps(id: string, error?: string) {
  return {
    id,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error ? errorId(id) : undefined,
  } as const
}

interface FieldProps {
  id: string
  label: ReactNode
  error?: string
  className?: string
}

type TextFieldProps = FieldProps & Omit<ComponentProps<"input">, "id" | "className">

function TextField({ id, label, error, className, ...inputProps }: TextFieldProps) {
  return (
    <FieldShell className={className} error={error} id={id} label={label}>
      <Input {...inputProps} {...controlA11yProps(id, error)} className={cn(controlClasses, singleLineClasses)} />
    </FieldShell>
  )
}

const RESTORED_NOTICE_MS = 2500

type SuggestedTextFieldProps = TextFieldProps & {
  value: string
  // sugestão original obtida ao abrir o formulário; ausente na edição ou quando a API não devolveu sugestão
  suggestion?: string
  onRestoreSuggestion: (suggestion: string) => void
  restoreLabel?: string
  restoredMessage?: string
}

// Campo livre que guarda a sugestão do sistema: o usuário pode editar ou apagar o valor e reaplicar a sugestão
// original por uma ação explícita. A disponibilidade do valor continua sendo verificada pela API ao salvar.
function SuggestedTextField({
  id,
  label,
  error,
  className,
  suggestion,
  onRestoreSuggestion,
  restoreLabel = "Restaurar sugestão do sistema",
  restoredMessage = "Sugestão do sistema restaurada.",
  ...inputProps
}: SuggestedTextFieldProps) {
  const [restored, setRestored] = useState(false)
  const canRestore = Boolean(suggestion) && inputProps.value !== suggestion
  const showRestored = restored && inputProps.value === suggestion

  useEffect(() => {
    if (!restored) return
    const timer = window.setTimeout(() => setRestored(false), RESTORED_NOTICE_MS)
    return () => window.clearTimeout(timer)
  }, [restored])

  const restore = () => {
    if (!suggestion) return
    onRestoreSuggestion(suggestion)
    setRestored(true)
    document.getElementById(id)?.focus()
  }

  return (
    <FieldShell className={className} error={error} id={id} label={label}>
      <div className="relative min-w-0">
        <Input {...inputProps} {...controlA11yProps(id, error)} className={cn(controlClasses, singleLineClasses, canRestore && "pr-11 min-[768px]:pr-[42px]")} />
        {canRestore && (
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                aria-controls={id}
                aria-label={`${restoreLabel} (${suggestion})`}
                className="absolute inset-y-0 right-0 inline-flex w-11 cursor-pointer items-center justify-center rounded-r-[8px] text-stratus-blue-primary transition-colors hover:text-regal-blue-primary focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-stratus-blue-primary disabled:cursor-not-allowed disabled:opacity-60 min-[768px]:w-[42px]"
                disabled={inputProps.disabled}
                onClick={restore}
                type="button"
              >
                <RotateCcw aria-hidden="true" size={16} strokeWidth={1.8} />
              </button>
            </TooltipTrigger>
            <TooltipContent sideOffset={6}>{restoreLabel}: {suggestion}</TooltipContent>
          </Tooltip>
        )}
      </div>
      <p aria-live="polite" className={showRestored ? "m-0 flex items-center gap-1.5 text-[13px] leading-[18px] text-green-check-badge" : "sr-only"}>
        {showRestored && (
          <>
            <CircleCheck aria-hidden="true" className="size-3.5 flex-none" strokeWidth={2} />
            {restoredMessage}
          </>
        )}
      </p>
    </FieldShell>
  )
}

type PasswordFieldProps = FieldProps & Omit<ComponentProps<"input">, "id" | "className" | "type">

function PasswordField({ id, label, error, className, ...inputProps }: PasswordFieldProps) {
  const [visible, setVisible] = useState(false)

  return (
    <FieldShell className={className} error={error} id={id} label={label}>
      <div className="relative min-w-0">
        <Input
          {...inputProps}
          {...controlA11yProps(id, error)}
          className={cn(controlClasses, singleLineClasses, "pr-11 [&::-ms-reveal]:hidden min-[768px]:pr-[42px]")}
          type={visible ? "text" : "password"}
        />
        <button
          aria-controls={id}
          aria-label={visible ? "Ocultar senha" : "Mostrar senha"}
          aria-pressed={visible}
          className="absolute inset-y-0 right-0 inline-flex w-11 cursor-pointer items-center justify-center rounded-r-[8px] text-stratus-blue-primary transition-colors hover:text-regal-blue-primary focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-stratus-blue-primary disabled:cursor-not-allowed min-[768px]:w-[42px]"
          disabled={inputProps.disabled}
          onClick={() => setVisible((current) => !current)}
          type="button"
        >
          {visible
            ? <EyeOff aria-hidden="true" size={18} strokeWidth={1.5} />
            : <Eye aria-hidden="true" size={18} strokeWidth={1.5} />}
        </button>
      </div>
    </FieldShell>
  )
}

type TextareaFieldProps = FieldProps & Omit<ComponentProps<"textarea">, "id" | "className"> & {
  controlClassName?: string
}

function TextareaField({ id, label, error, className, controlClassName, ...textareaProps }: TextareaFieldProps) {
  return (
    <FieldShell className={className} error={error} id={id} label={label}>
      <textarea
        {...textareaProps}
        {...controlA11yProps(id, error)}
        className={cn(controlClasses, "min-h-24 resize-none py-2", controlClassName)}
        data-slot="textarea"
      />
    </FieldShell>
  )
}

interface DateFieldProps extends FieldProps {
  name?: string
  value: string
  onValueChange: (value: string) => void
  onBlur?: () => void
  min?: string
  max?: string
  placeholder?: string
  required?: boolean
  disabled?: boolean
}

function DateField({ id, label, error, className, name, value, onValueChange, onBlur, min, max, placeholder = "dd/mm/aaaa", required, disabled }: DateFieldProps) {
  const [open, setOpen] = useState(false)
  const selected = parseIsoDate(value) ?? undefined
  const minDate = min ? parseIsoDate(min) ?? undefined : undefined
  const maxDate = max ? parseIsoDate(max) ?? undefined : undefined
  const disabledDays = [...(minDate ? [{ before: minDate }] : []), ...(maxDate ? [{ after: maxDate }] : [])]

  const changeOpen = (next: boolean) => {
    setOpen(next)
    if (!next) onBlur?.()
  }

  return (
    <FieldShell className={className} error={error} id={id} label={label}>
      <Popover onOpenChange={changeOpen} open={open}>
        <PopoverTrigger
          aria-describedby={error ? errorId(id) : undefined}
          aria-haspopup="dialog"
          aria-invalid={error ? true : undefined}
          aria-labelledby={`${labelId(id)} ${id}-value`}
          aria-required={required || undefined}
          className={menuTriggerClasses}
          disabled={disabled}
          id={id}
          name={name}
          type="button"
        >
          <span className={cn("min-w-0 truncate", !selected && "text-soft-black/50")} id={`${id}-value`}>
            {selected ? formatIsoDate(value) : placeholder}
          </span>
          <CalendarIcon aria-hidden="true" className="size-[18px] flex-none text-regal-blue-primary" strokeWidth={1.6} />
        </PopoverTrigger>
        <PopoverContent
          align="start"
          aria-label="Escolher data"
          className="w-auto max-w-(--radix-popover-content-available-width) overflow-x-auto p-1"
          collisionPadding={16}
        >
          <Calendar
            autoFocus
            defaultMonth={selected ?? maxDate ?? minDate}
            disabled={disabledDays.length > 0 ? disabledDays : undefined}
            endMonth={maxDate}
            startMonth={minDate}
            locale={ptBR}
            mode="single"
            onSelect={(date) => {
              if (date) onValueChange(toIsoDate(date))
              changeOpen(false)
            }}
            selected={selected}
          />
        </PopoverContent>
      </Popover>
    </FieldShell>
  )
}

const MENU_MIN_SPACE_PX = 200

const menuTriggerClasses = cn(controlClasses, singleLineClasses, "flex cursor-pointer items-center justify-between gap-2 text-left data-[state=open]:border-regal-blue-primary data-[state=open]:bg-white")
const menuItemClasses = "cursor-pointer text-sm text-soft-black"

const menuContentProps = {
  align: "start",
  side: "bottom",
  sideOffset: 6,
  avoidCollisions: false,
  collisionPadding: 16,
  className: "max-h-[min(var(--radix-dropdown-menu-content-available-height),15rem)]",
} as const

const MENU_OPEN_KEYS = new Set(["Enter", " ", "ArrowDown"])

function ensureSpaceBelow(trigger: HTMLElement) {
  if (window.innerHeight - trigger.getBoundingClientRect().bottom < MENU_MIN_SPACE_PX) {
    trigger.scrollIntoView({ block: "center" })
  }
}

function ensureSpaceBelowAfterPointerUp(event: PointerEvent<HTMLButtonElement>) {
  const trigger = event.currentTarget
  window.addEventListener("pointerup", () => ensureSpaceBelow(trigger), { once: true })
}

function ensureSpaceBelowOnKeyboardOpen(event: KeyboardEvent<HTMLButtonElement>) {
  if (MENU_OPEN_KEYS.has(event.key)) ensureSpaceBelow(event.currentTarget)
}

interface MenuTriggerProps {
  id: string
  name?: string
  error?: string
  required?: boolean
  disabled?: boolean
  placeholder: string
  children?: ReactNode
}

function MenuTrigger({ id, name, error, required, disabled, placeholder, children }: MenuTriggerProps) {
  return (
    <DropdownMenuTrigger
      aria-describedby={error ? errorId(id) : undefined}
      aria-invalid={error ? true : undefined}
      aria-labelledby={`${labelId(id)} ${id}-value`}
      aria-required={required || undefined}
      className={menuTriggerClasses}
      disabled={disabled}
      id={id}
      name={name}
      onKeyDown={ensureSpaceBelowOnKeyboardOpen}
      onPointerDown={ensureSpaceBelowAfterPointerUp}
      type="button"
    >
      <span className={cn("min-w-0 truncate", !children && "text-soft-black/50")} id={`${id}-value`}>
        {children ?? placeholder}
      </span>
      <ChevronDown aria-hidden="true" className="size-[18px] flex-none text-soft-black" strokeWidth={1.6} />
    </DropdownMenuTrigger>
  )
}

export interface SelectOption {
  value: string
  label: string
}

// `onCreate` síncrono (ex.: abrir um modal de cadastro) apenas fecha a lista;
// uma Promise exibe carregamento, sucesso e erro dentro da própria lista.
export interface SelectCreateConfig {
  noun: string
  onCreate: (query: string) => void | Promise<void>
}

interface SelectFieldProps extends FieldProps {
  name?: string
  placeholder: string
  options: readonly SelectOption[]
  value: string
  onValueChange: (value: string) => void
  onBlur?: () => void
  required?: boolean
  disabled?: boolean
  loading?: boolean
  searchPlaceholder?: string
  create?: SelectCreateConfig
  action?: ReactNode
}

type CreateStatus =
  | { kind: "idle" }
  | { kind: "pending", query: string }
  | { kind: "success", query: string }
  | { kind: "error", query: string, message: string }

type SelectItem = { kind: "create" } | { kind: "option", option: SelectOption }

const CREATE_SUCCESS_CLOSE_DELAY_MS = 1200

function normalizeSearch(text: string) {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase("pt-BR").trim()
}

function capitalize(text: string) {
  return text.charAt(0).toLocaleUpperCase("pt-BR") + text.slice(1)
}

const selectItemClasses = "flex min-h-9 cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-sm leading-[18px] text-soft-black data-[active=true]:bg-light-gray-primary aria-disabled:cursor-progress"

function SelectField({
  id,
  label,
  error,
  className,
  name,
  placeholder,
  options,
  value,
  onValueChange,
  onBlur,
  required,
  disabled,
  loading = false,
  searchPlaceholder = "Buscar",
  create,
  action,
}: SelectFieldProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [activeIndex, setActiveIndex] = useState(0)
  const [createStatus, setCreateStatus] = useState<CreateStatus>({ kind: "idle" })

  const selected = options.find((option) => option.value === value)
  const listboxId = `${id}-listbox`
  const optionIdPrefix = `${id}-option-`

  const normalizedQuery = normalizeSearch(query)
  const typedName = query.trim().replace(/\s+/g, " ")
  const matches = normalizedQuery ? options.filter((option) => normalizeSearch(option.label).includes(normalizedQuery)) : options
  const canCreate = create !== undefined && typedName !== "" && !options.some((option) => normalizeSearch(option.label) === normalizedQuery)
  const items: SelectItem[] = [
    ...(canCreate ? [{ kind: "create" } as const] : []),
    ...matches.map((option) => ({ kind: "option", option }) as const),
  ]
  const creating = createStatus.kind === "pending"
  const currentIndex = Math.min(activeIndex, Math.max(items.length - 1, 0))

  const closeAfterCreate = useEffectEvent(() => {
    setOpen(false)
    setCreateStatus({ kind: "idle" })
    onBlur?.()
  })

  useEffect(() => {
    if (createStatus.kind !== "success") return
    const timer = window.setTimeout(closeAfterCreate, CREATE_SUCCESS_CLOSE_DELAY_MS)
    return () => window.clearTimeout(timer)
  }, [createStatus])

  useEffect(() => {
    if (open) document.getElementById(`${optionIdPrefix}${currentIndex}`)?.scrollIntoView({ block: "nearest" })
  }, [currentIndex, open, optionIdPrefix])

  const changeOpen = (next: boolean) => {
    setCreateStatus({ kind: "idle" })
    if (next) {
      setQuery("")
      setActiveIndex(Math.max(0, options.findIndex((option) => option.value === value)))
    } else {
      onBlur?.()
    }
    setOpen(next)
  }

  const choose = (option: SelectOption) => {
    onValueChange(option.value)
    changeOpen(false)
  }

  const runCreate = async () => {
    if (!create || creating || !typedName) return
    const result = create.onCreate(typedName)
    if (!(result instanceof Promise)) {
      changeOpen(false)
      return
    }

    setCreateStatus({ kind: "pending", query: typedName })
    try {
      await result
      setCreateStatus({ kind: "success", query: typedName })
    } catch (createError) {
      const message = createError instanceof Error && createError.message ? createError.message : `Não foi possível criar ${create.noun}.`
      setCreateStatus({ kind: "error", query: typedName, message })
    }
  }

  const activate = (item: SelectItem | undefined) => {
    if (!item || creating) return
    if (item.kind === "create") void runCreate()
    else choose(item.option)
  }

  const handleSearchKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault()
      const step = event.key === "ArrowDown" ? 1 : -1
      setActiveIndex(Math.min(Math.max(currentIndex + step, 0), Math.max(items.length - 1, 0)))
    } else if (event.key === "Enter") {
      event.preventDefault()
      activate(items[currentIndex])
    }
  }

  const handleTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    ensureSpaceBelowOnKeyboardOpen(event)
    if (event.key === "ArrowDown" && !open) {
      event.preventDefault()
      changeOpen(true)
    }
  }

  const showEmptyState = !loading && matches.length === 0
  const nounLabel = create ? capitalize(create.noun) : ""

  return (
    <FieldShell className={className} error={error} id={id} label={label}>
      {/* modal: dentro de Dialog/Drawer o bloqueio de rolagem do diálogo descartava a roda do mouse na lista,
          que é renderizada em portal fora dele; como popover modal, a lista recebe o próprio escopo de rolagem */}
      <Popover modal onOpenChange={changeOpen} open={open}>
        <div className="flex min-w-0 items-center gap-2">
          <PopoverTrigger asChild>
            <button
              aria-controls={open ? listboxId : undefined}
              aria-describedby={error ? errorId(id) : undefined}
              aria-expanded={open}
              aria-haspopup="listbox"
              aria-invalid={error ? true : undefined}
              aria-labelledby={`${labelId(id)} ${id}-value`}
              aria-required={required || undefined}
              className={menuTriggerClasses}
              disabled={disabled}
              id={id}
              name={name}
              onKeyDown={handleTriggerKeyDown}
              onPointerDown={ensureSpaceBelowAfterPointerUp}
              type="button"
            >
              <span className={cn("min-w-0 truncate", !selected && "text-soft-black/50")} id={`${id}-value`}>
                {selected?.label ?? placeholder}
              </span>
              <ChevronDown aria-hidden="true" className="size-[18px] flex-none text-soft-black" strokeWidth={1.6} />
            </button>
          </PopoverTrigger>
          {action}
        </div>

        {/* Abre abaixo do campo e passa para cima quando falta espaço na viewport; a altura acompanha o espaço livre
            do lado escolhido e só a lista de opções rola, mantendo a busca visível. */}
        <PopoverContent
          align="start"
          className="flex max-h-(--radix-popover-content-available-height) w-(--radix-popover-trigger-width) min-w-[min(280px,calc(100vw-32px))] max-w-[calc(100vw-32px)] flex-col overflow-hidden rounded-[10px] p-0"
          collisionPadding={16}
          side="bottom"
          sideOffset={6}
        >
          <div className="flex flex-none items-center gap-2 border-b border-light-gray-badge px-3">
            <Search aria-hidden="true" className="flex-none text-soft-black/60" size={16} />
            <input
              aria-activedescendant={items.length > 0 && !loading ? `${optionIdPrefix}${currentIndex}` : undefined}
              aria-autocomplete="list"
              aria-controls={listboxId}
              aria-expanded="true"
              aria-label={searchPlaceholder}
              autoComplete="off"
              className="h-11 min-w-0 flex-1 bg-transparent text-base text-soft-black outline-none placeholder:text-soft-black/50 disabled:cursor-progress min-[768px]:text-sm"
              disabled={creating}
              onChange={(event) => {
                setQuery(event.target.value)
                setActiveIndex(0)
                if (createStatus.kind === "error") setCreateStatus({ kind: "idle" })
              }}
              onKeyDown={handleSearchKeyDown}
              placeholder={searchPlaceholder}
              role="combobox"
              spellCheck={false}
              type="text"
              value={query}
            />
          </div>

          <p aria-live="polite" className="sr-only">
            {createStatus.kind === "pending" && `Criando ${create?.noun} ${createStatus.query}…`}
          </p>

          {createStatus.kind === "success" ? (
            <div className="flex items-center gap-2.5 px-4 py-5 text-sm leading-[18px] text-green-check-badge" role="status">
              <CircleCheck aria-hidden="true" className="flex-none" size={18} />
              <span className="min-w-0 [overflow-wrap:anywhere]">
                {nounLabel} <strong className="font-semibold">{createStatus.query}</strong> criado e selecionado.
              </span>
            </div>
          ) : (
            <>
              <ul aria-labelledby={labelId(id)} className="m-0 max-h-60 min-h-0 flex-1 list-none overflow-y-auto overscroll-contain p-1 empty:hidden" id={listboxId} role="listbox">
                {!loading && items.map((item, index) => {
                  const itemProps = {
                    "aria-disabled": creating || undefined,
                    "data-active": index === currentIndex,
                    id: `${optionIdPrefix}${index}`,
                    onClick: () => activate(item),
                    onMouseDown: (event: { preventDefault: () => void }) => event.preventDefault(),
                    onMouseMove: () => setActiveIndex(index),
                    role: "option",
                  } as const

                  if (item.kind === "create") {
                    return (
                      <li {...itemProps} aria-selected={false} className={cn(selectItemClasses, "font-medium text-stratus-blue-primary")} key="create">
                        {creating
                          ? <LoaderCircle aria-hidden="true" className="flex-none animate-spin motion-reduce:animate-none" size={16} />
                          : <Plus aria-hidden="true" className="flex-none" size={16} />}
                        <span className="min-w-0 [overflow-wrap:anywhere]">
                          {creating ? "Criando" : "Criar"} {create?.noun} <strong className="font-semibold">{typedName}</strong>{creating && "…"}
                        </span>
                      </li>
                    )
                  }

                  const isSelected = item.option.value === value
                  return (
                    <li
                      {...itemProps}
                      aria-selected={isSelected}
                      className={cn(selectItemClasses, "justify-between", isSelected && "font-semibold text-stratus-blue-primary")}
                      key={item.option.value}
                    >
                      <span className="min-w-0 [overflow-wrap:anywhere]">{item.option.label}</span>
                      {isSelected && <Check aria-hidden="true" className="flex-none" size={16} />}
                    </li>
                  )
                })}
              </ul>

              {createStatus.kind === "error" && (
                <p className="m-1 mt-0 flex items-start gap-2 rounded-md bg-light-danger px-3 py-2 text-[13px] leading-[18px] text-danger-primary" role="alert">
                  <CircleAlert aria-hidden="true" className="mt-px size-3.5 flex-none" strokeWidth={2} />
                  <span className="min-w-0 [overflow-wrap:anywhere]">{createStatus.message}</span>
                </p>
              )}

              {loading && (
                <div className="flex items-center justify-center gap-2 px-4 py-6 text-sm text-dark-gray-badge" role="status">
                  <LoaderCircle aria-hidden="true" className="animate-spin motion-reduce:animate-none" size={16} />
                  Carregando opções…
                </div>
              )}

              {showEmptyState && (
                <div className="flex flex-col items-center gap-2 px-4 pt-4 pb-6 text-center" role="status">
                  <span className="mb-1 grid size-11 place-items-center rounded-lg bg-botticcelli-blue text-stratus-blue-primary">
                    <SearchX aria-hidden="true" size={20} strokeWidth={1.6} />
                  </span>
                  <p className="m-0 text-sm leading-[18px] font-semibold text-soft-black">
                    {options.length === 0 && !normalizedQuery ? "Nenhuma opção disponível" : "Busca não encontrada"}
                  </p>
                  <p className="m-0 max-w-[280px] text-xs leading-4 text-dark-gray-badge">
                    {create ? `Tente outro nome ou use a opção acima para cadastrar um novo ${create.noun}.` : "Tente outro termo de busca."}
                  </p>
                </div>
              )}
            </>
          )}
        </PopoverContent>
      </Popover>
    </FieldShell>
  )
}

interface MultiSelectFieldProps<Value extends string> extends FieldProps {
  name?: string
  placeholder: string
  allLabel?: string
  options: readonly { value: Value, label: string }[]
  value: readonly Value[]
  onChange: (value: Value[]) => void
  onBlur?: () => void
  required?: boolean
}

function MultiSelectField<Value extends string>({ id, label, error, className, name, placeholder, allLabel, options, value, onChange, onBlur, required }: MultiSelectFieldProps<Value>) {
  const selectedValues = new Set(value)
  const selected = options.filter((option) => selectedValues.has(option.value))
  const allSelected = options.length > 0 && selected.length === options.length

  const toggle = (option: Value, checked: boolean) => {
    const next = new Set(value)
    if (checked) next.add(option)
    else next.delete(option)
    onChange(options.filter((item) => next.has(item.value)).map((item) => item.value))
  }

  return (
    <FieldShell className={className} error={error} id={id} label={label}>
      <DropdownMenu onOpenChange={(open) => { if (!open) onBlur?.() }}>
        <MenuTrigger error={error} id={id} name={name} placeholder={placeholder} required={required}>
          {allSelected && allLabel ? allLabel : selected.length === 0 ? undefined : selected.map((option, index) => (
            <Fragment key={option.value}>
              {index > 0 && (
                <>
                  <span aria-hidden="true"> · </span>
                  <span className="sr-only">, </span>
                </>
              )}
              {option.label}
            </Fragment>
          ))}
        </MenuTrigger>
        <DropdownMenuContent {...menuContentProps}>
          {options.map((option) => (
            <DropdownMenuCheckboxItem
              checked={selectedValues.has(option.value)}
              className={menuItemClasses}
              key={option.value}
              onCheckedChange={(checked) => toggle(option.value, checked)}
            >
              {option.label}
            </DropdownMenuCheckboxItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </FieldShell>
  )
}

const segmentToneClasses = {
  success: "has-checked:bg-light-green-check-badge has-checked:text-green-check-badge",
  neutral: "has-checked:bg-light-gray-badge has-checked:text-dark-gray-badge",
} as const

interface SegmentedFieldProps<Value extends string> extends FieldProps {
  name: string
  options: readonly { value: Value, label: string, tone: keyof typeof segmentToneClasses }[]
  value: string
  onValueChange: (value: Value) => void
  disabled?: boolean
  hint?: ReactNode
}

function SegmentedField<Value extends string>({ id, label, error, className, name, options, value, onValueChange, disabled, hint }: SegmentedFieldProps<Value>) {
  const hintId = `${id}-hint`
  const describedBy = [error && errorId(id), hint && hintId].filter(Boolean).join(" ") || undefined

  return (
    <fieldset aria-describedby={describedBy} className={cn("m-0 min-w-0 border-0 p-0", className)} data-slot="form-field" disabled={disabled}>
      <legend className="mb-2 p-0 text-sm leading-[18px] font-semibold text-soft-black">{label}</legend>
      <div className={cn(
        "grid h-11 grid-flow-col auto-cols-fr rounded-[8px] border-[0.8px] border-light-gray-badge bg-light-gray-primary min-[768px]:h-[34px]",
        error && "border-danger-primary",
      )}>
        {options.map((option, index) => (
          <label
            className={cn(
              "relative flex min-w-0 cursor-pointer items-center justify-center rounded-[7px] px-3 text-sm leading-[18px] font-semibold text-dark-gray-badge transition-colors duration-150 hover:text-soft-black has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-stratus-blue-primary has-disabled:cursor-not-allowed has-disabled:opacity-60",
              segmentToneClasses[option.tone],
            )}
            key={option.value}
          >
            <input
              checked={value === option.value}
              className="sr-only"
              id={index === 0 ? id : undefined}
              name={name}
              onChange={() => onValueChange(option.value)}
              type="radio"
              value={option.value}
            />
            <span className="truncate">{option.label}</span>
          </label>
        ))}
      </div>
      {hint && <p className="m-0 mt-2 text-[13px] leading-[18px] text-dark-gray-badge" id={hintId}>{hint}</p>}
      {error && (
        <p className="m-0 mt-2 flex items-start gap-1.5 text-[13px] leading-[18px] text-danger-primary" id={errorId(id)}>
          <CircleAlert aria-hidden="true" className="mt-px size-3.5 flex-none" strokeWidth={2} />
          <span className="min-w-0 [overflow-wrap:anywhere]">{error}</span>
        </p>
      )}
    </fieldset>
  )
}

interface FormSectionProps {
  id: string
  title: string
  titleAction?: ReactNode
  className?: string
  children: ReactNode
}

function FormSection({ id, title, titleAction, className, children }: FormSectionProps) {
  const headingId = `${id}-title`
  const heading = (
    <h2 className="m-0 rounded-sm text-lg leading-[normal] font-semibold text-stratus-blue-primary outline-none min-[768px]:text-xl" id={headingId} tabIndex={-1}>
      {title}
    </h2>
  )

  return (
    <section aria-labelledby={headingId} className={cn("flex min-w-0 flex-col gap-4", className)} id={id}>
      {titleAction ? (
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-2">
          {heading}
          {titleAction}
        </div>
      ) : heading}
      {children}
    </section>
  )
}

export { DateField, FieldShell, FormSection, MultiSelectField, PasswordField, SegmentedField, SelectField, SuggestedTextField, TextareaField, TextField }
