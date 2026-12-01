import { Funnel, ListFilter, Search, X } from "lucide-react"
import { useRef, useState, type ComponentProps } from "react"
import type { EquipmentFilters, EquipmentSort } from "../../hooks/useEquipmentList"
import { cn } from "../../lib/utils"
import type { EquipmentType } from "../../types/equipment"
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

interface EquipmentToolbarProps {
  query: string
  onQueryChange: (query: string) => void
  filters: EquipmentFilters
  onFiltersChange: (filters: EquipmentFilters) => void
  onClearFilters: () => void
  activeFilterCount: number
  brandOptions: string[]
  typeOptions?: string[]
  sort: EquipmentSort
  onSortChange: (sort: EquipmentSort) => void
}

const defaultTypeOptions = ["Celular", "Notebook", "Tablet", "Smartwatch"] satisfies EquipmentType[]

const sortOptions = [
  { value: "code-asc", label: "Código (crescente)" },
  { value: "code-desc", label: "Código (decrescente)" },
  { value: "name-asc", label: "Nome (A–Z)" },
  { value: "name-desc", label: "Nome (Z–A)" },
  { value: "client-asc", label: "Cliente (A–Z)" },
] satisfies { value: EquipmentSort, label: string }[]

function isSortOption(value: string): value is EquipmentSort {
  return sortOptions.some((option) => option.value === value)
}

function toggle<T>(list: T[], item: T, checked: boolean) {
  return checked ? [...list, item] : list.filter((current) => current !== item)
}

const MENU_HEIGHT = 240
const MENU_OFFSET = 8
const VIEWPORT_MARGIN = 16

type CollisionPadding = ComponentProps<typeof DropdownMenuContent>["collisionPadding"]

const menuContentClasses = "max-h-(--radix-dropdown-menu-content-available-height) max-w-(--radix-dropdown-menu-content-available-width) overflow-y-auto"

function getSpaceBelow(element: HTMLElement) {
  return window.innerHeight - element.getBoundingClientRect().bottom - MENU_OFFSET - VIEWPORT_MARGIN
}

const toolbarButtonClasses = "h-10 cursor-pointer gap-1.5 rounded-lg bg-light-gray-primary px-4 text-base font-semibold text-regal-blue-primary hover:bg-light-gray-badge aria-expanded:bg-light-gray-badge aria-expanded:text-regal-blue-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stratus-blue-primary @max-[759px]/toolbar:flex-1"
const menuLabelClasses = "px-2 py-1.5 text-xs font-bold tracking-wide text-stratus-blue-primary uppercase"
const menuItemClasses = "cursor-pointer text-sm text-soft-black"

export function EquipmentToolbar({
  query,
  onQueryChange,
  filters,
  onFiltersChange,
  onClearFilters,
  activeFilterCount,
  brandOptions,
  typeOptions = defaultTypeOptions,
  sort,
  onSortChange,
}: EquipmentToolbarProps) {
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

  const clearQuery = () => {
    onQueryChange("")
    searchInputRef.current?.focus()
  }

  return (
    <search className="@container/toolbar block scroll-mt-24 rounded-xl bg-white p-4 shadow-[0_3px_20px_rgb(0_0_0_/_5%)] md:p-6 min-[1280px]:flex-none [@media(min-width:1280px)_and_(max-height:999px)]:p-4" ref={toolbarRef}>
      <div className="flex flex-col gap-4 @min-[760px]/toolbar:flex-row @min-[760px]/toolbar:items-center @min-[760px]/toolbar:justify-between @min-[760px]/toolbar:gap-6">
        <div className="relative w-full @min-[760px]/toolbar:max-w-[460px]">
          <label className="sr-only" htmlFor="equipment-search">Buscar equipamentos por código, nome, tipo, N° de série, IMEI, cliente, marca, modelo ou cor</label>
          <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-soft-black/50" size={14} />
          <Input
            className="h-9 rounded-lg border-light-gray-badge bg-light-gray-primary pr-9 pl-8 text-sm [&::-webkit-search-cancel-button]:appearance-none text-soft-black placeholder:text-soft-black/50 focus-visible:border-regal-blue-primary focus-visible:ring-regal-blue-primary/20 md:text-sm"
            id="equipment-search"
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Buscar por equipamentos"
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
            <DropdownMenuContent {...menuContentProps} className={cn(menuContentClasses, "w-60")}>
              <DropdownMenuGroup>
                <DropdownMenuLabel className={menuLabelClasses}>Tipo de equipamento</DropdownMenuLabel>
                {typeOptions.map((type) => (
                  <DropdownMenuCheckboxItem
                    checked={filters.types.includes(type)}
                    className={menuItemClasses}
                    key={type}
                    onCheckedChange={(checked) => onFiltersChange({ ...filters, types: toggle(filters.types, type, checked) })}
                    onSelect={(event) => event.preventDefault()}
                  >
                    {type}
                  </DropdownMenuCheckboxItem>
                ))}
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                <DropdownMenuLabel className={menuLabelClasses}>Marca</DropdownMenuLabel>
                {brandOptions.map((brand) => (
                  <DropdownMenuCheckboxItem
                    checked={filters.brands.includes(brand)}
                    className={menuItemClasses}
                    key={brand}
                    onCheckedChange={(checked) => onFiltersChange({ ...filters, brands: toggle(filters.brands, brand, checked) })}
                    onSelect={(event) => event.preventDefault()}
                  >
                    {brand}
                  </DropdownMenuCheckboxItem>
                ))}
              </DropdownMenuGroup>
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
              <DropdownMenuRadioGroup onValueChange={(value) => isSortOption(value) && onSortChange(value)} value={sort}>
                {sortOptions.map((option) => (
                  <DropdownMenuRadioItem className={menuItemClasses} key={option.value} value={option.value}>
                    {option.label}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </search>
  )
}
