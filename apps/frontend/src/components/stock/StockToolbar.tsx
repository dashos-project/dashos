import { Funnel, ListFilter, LoaderCircle, Search, X } from "lucide-react"
import { Fragment, useRef, useState, type ComponentProps } from "react"
import { cn } from "../../lib/utils"
import { Button } from "../ui/button"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu"
import { Input } from "../ui/input"

export interface ToolbarOption<Value extends string> {
  value: Value
  label: string
}

// grupo de filtro: escolha única (radio) ou múltipla (checkbox); o valor vazio de um radio representa "Todos"
export type ToolbarFilterGroup =
  | { kind: "single", id: string, label: string, options: readonly ToolbarOption<string>[], value: string, onChange: (value: string) => void }
  | { kind: "multiple", id: string, label: string, options: readonly ToolbarOption<string>[], value: readonly string[], onChange: (value: string[]) => void }

interface StockToolbarProps<Sort extends string> {
  searchId: string
  searchLabel: string
  searchPlaceholder: string
  query: string
  onQueryChange: (query: string) => void
  searching?: boolean
  filterGroups: readonly ToolbarFilterGroup[]
  activeFilterCount: number
  onClearFilters: () => void
  // sem opções a lista segue a ordem da API e o botão Ordenar não é exibido
  sortOptions?: readonly ToolbarOption<Sort>[]
  sort?: Sort
  onSortChange?: (sort: Sort) => void
}

const MENU_HEIGHT = 200
const MENU_OFFSET = 8
const VIEWPORT_MARGIN = 16

type CollisionPadding = ComponentProps<typeof DropdownMenuContent>["collisionPadding"]

const menuContentClasses = "max-w-(--radix-dropdown-menu-content-available-width) max-h-(--radix-dropdown-menu-content-available-height) overflow-y-auto"

function getSpaceBelow(element: HTMLElement) {
  return window.innerHeight - element.getBoundingClientRect().bottom - MENU_OFFSET - VIEWPORT_MARGIN
}

const toolbarButtonClasses = "h-10 cursor-pointer gap-1.5 rounded-lg bg-light-gray-primary px-4 text-base font-semibold text-regal-blue-primary hover:bg-light-gray-badge aria-expanded:bg-light-gray-badge aria-expanded:text-regal-blue-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stratus-blue-primary @max-[759px]/toolbar:flex-1"
const menuLabelClasses = "px-2 py-1.5 text-xs font-bold tracking-wide text-stratus-blue-primary uppercase"
const menuItemClasses = "cursor-pointer text-sm text-soft-black"

function toggle(list: readonly string[], item: string, checked: boolean) {
  return checked ? [...list, item] : list.filter((current) => current !== item)
}

export function StockToolbar<Sort extends string>({
  searchId,
  searchLabel,
  searchPlaceholder,
  query,
  onQueryChange,
  searching = false,
  filterGroups,
  activeFilterCount,
  onClearFilters,
  sortOptions = [],
  sort,
  onSortChange,
}: StockToolbarProps<Sort>) {
  const currentSortLabel = sortOptions.find((option) => option.value === sort)?.label
  const toolbarRef = useRef<HTMLElement>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const filterTriggerRef = useRef<HTMLButtonElement>(null)
  const sortTriggerRef = useRef<HTMLButtonElement>(null)
  const [collisionPadding, setCollisionPadding] = useState<CollisionPadding>(VIEWPORT_MARGIN)

  const prepareMenuBelow = (trigger: HTMLButtonElement | null, open: boolean) => {
    const toolbar = toolbarRef.current
    if (!open || !trigger || !toolbar) return
    if (getSpaceBelow(trigger) < MENU_HEIGHT) toolbar.scrollIntoView({ block: "start" })
    const { left, right } = toolbar.getBoundingClientRect()
    setCollisionPadding({ top: VIEWPORT_MARGIN, bottom: VIEWPORT_MARGIN, left, right: window.innerWidth - right })
  }
  const menuContentProps = { side: "bottom", align: "end", sideOffset: MENU_OFFSET, collisionPadding } as const
  const isSortOption = (value: string): value is Sort => sortOptions.some((option) => option.value === value)

  const clearQuery = () => {
    onQueryChange("")
    searchInputRef.current?.focus()
  }

  return (
    <search className="@container/toolbar block scroll-mt-24 rounded-xl bg-white p-4 shadow-[0_3px_20px_rgb(0_0_0_/_5%)] md:p-6 min-[1280px]:flex-none [@media(min-width:1280px)_and_(max-height:999px)]:p-4" ref={toolbarRef}>
      <div className="flex flex-col gap-4 @min-[760px]/toolbar:flex-row @min-[760px]/toolbar:items-center @min-[760px]/toolbar:justify-between @min-[760px]/toolbar:gap-6">
        <div className="relative w-full @min-[760px]/toolbar:max-w-[460px]">
          <label className="sr-only" htmlFor={searchId}>{searchLabel}</label>
          {searching
            ? <LoaderCircle aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 animate-spin text-soft-black/50 motion-reduce:animate-none" size={14} />
            : <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-soft-black/50" size={14} />}
          <Input
            className="h-9 rounded-lg border-light-gray-badge bg-light-gray-primary pr-9 pl-8 text-sm [&::-webkit-search-cancel-button]:appearance-none text-soft-black placeholder:text-soft-black/50 focus-visible:border-regal-blue-primary focus-visible:ring-regal-blue-primary/20 md:text-sm"
            id={searchId}
            maxLength={150}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder={searchPlaceholder}
            ref={searchInputRef}
            type="search"
            value={query}
          />
          {query && (
            <button
              aria-label="Limpar busca"
              className="absolute top-1/2 right-2 inline-flex size-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-soft-black hover:bg-light-gray-badge focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-stratus-blue-primary"
              onClick={clearQuery}
              type="button"
            >
              <X aria-hidden="true" size={14} strokeWidth={1.5} />
            </button>
          )}
        </div>

        <div className="flex gap-3 @min-[760px]/toolbar:flex-none @min-[760px]/toolbar:gap-6">
          <DropdownMenu onOpenChange={(open) => prepareMenuBelow(filterTriggerRef.current, open)}>
            <DropdownMenuTrigger asChild>
              <Button
                aria-label={activeFilterCount > 0 ? `Filtrar, ${activeFilterCount} ${activeFilterCount === 1 ? "filtro ativo" : "filtros ativos"}` : "Filtrar"}
                className={cn(toolbarButtonClasses, "@min-[760px]/toolbar:min-w-[109px]")}
                ref={filterTriggerRef}
                variant="ghost"
              >
                <Funnel aria-hidden="true" className="size-[18px]" />
                Filtrar
                {activeFilterCount > 0 && (
                  <span aria-hidden="true" className="inline-flex min-w-5 items-center justify-center rounded-full bg-regal-blue-primary px-1.5 text-xs leading-5 text-white">{activeFilterCount}</span>
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent {...menuContentProps} className={cn(menuContentClasses, "w-64")}>
              {filterGroups.map((group, index) => (
                <Fragment key={group.id}>
                  {index > 0 && <DropdownMenuSeparator />}
                  {group.kind === "single" ? (
                    <DropdownMenuGroup>
                      <DropdownMenuLabel className={menuLabelClasses}>{group.label}</DropdownMenuLabel>
                      <DropdownMenuRadioGroup onValueChange={group.onChange} value={group.value}>
                        {group.options.map((option) => (
                          <DropdownMenuRadioItem className={menuItemClasses} key={option.value} onSelect={(event) => event.preventDefault()} value={option.value}>
                            {option.label}
                          </DropdownMenuRadioItem>
                        ))}
                      </DropdownMenuRadioGroup>
                    </DropdownMenuGroup>
                  ) : (
                    <DropdownMenuGroup>
                      <DropdownMenuLabel className={menuLabelClasses}>{group.label}</DropdownMenuLabel>
                      {group.options.map((option) => (
                        <DropdownMenuCheckboxItem
                          checked={group.value.includes(option.value)}
                          className={menuItemClasses}
                          key={option.value}
                          onCheckedChange={(checked) => group.onChange(toggle(group.value, option.value, checked))}
                          onSelect={(event) => event.preventDefault()}
                        >
                          {option.label}
                        </DropdownMenuCheckboxItem>
                      ))}
                    </DropdownMenuGroup>
                  )}
                </Fragment>
              ))}
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="cursor-pointer justify-center text-sm font-semibold text-regal-blue-primary"
                disabled={activeFilterCount === 0}
                onSelect={onClearFilters}
              >
                Limpar filtros
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {sortOptions.length > 0 && (
          <DropdownMenu onOpenChange={(open) => prepareMenuBelow(sortTriggerRef.current, open)}>
            <DropdownMenuTrigger asChild>
              <Button
                aria-label={`Ordenar, atual: ${currentSortLabel}`}
                className={cn(toolbarButtonClasses, "gap-2 @min-[760px]/toolbar:min-w-[109px]")}
                ref={sortTriggerRef}
                variant="ghost"
              >
                <ListFilter aria-hidden="true" className="size-[18px]" />
                Ordenar
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent {...menuContentProps} className={cn(menuContentClasses, "w-60")}>
              <DropdownMenuLabel className={menuLabelClasses}>Ordenar por</DropdownMenuLabel>
              <DropdownMenuRadioGroup onValueChange={(value) => isSortOption(value) && onSortChange?.(value)} value={sort}>
                {sortOptions.map((option) => (
                  <DropdownMenuRadioItem className={menuItemClasses} key={option.value} value={option.value}>
                    {option.label}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
          )}
        </div>
      </div>
    </search>
  )
}
