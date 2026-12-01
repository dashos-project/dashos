import { useEffect, useRef, useState } from "react"

const VIEWPORT_FIT_QUERY = "(min-width: 1280px)"
const DEFAULT_ROW_HEIGHT = 62
const MIN_ROW_HEIGHT = 56
const MAX_ROW_HEIGHT = 68
export const MIN_FITTED_ROWS = 3
const MAX_ROWS = 12

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max)
}

function fitRows(bodyHeight: number) {
  const rows = clamp(Math.ceil(bodyHeight / MAX_ROW_HEIGHT), MIN_FITTED_ROWS, MAX_ROWS)
  return { rows, rowHeight: clamp(Math.floor(bodyHeight / rows), MIN_ROW_HEIGHT, MAX_ROW_HEIGHT) }
}

// Mesmo comportamento das tabelas de Gestão: a partir de 1280px a tabela ocupa a altura disponível e informa à página
// quantas linhas cabem (tamanho da página); abaixo disso a página usa o tamanho padrão e a tabela tem altura fixa por linha.
// As alturas do cabeçalho e da paginação vêm das variáveis CSS `headVar` e `paginationVar` do card.
// `fitQuery` permite restringir o ajuste quando a página não dá altura definida ao card em parte dessas larguras.
export function useFittedRows(
  onCapacityChange: (capacity: number | null) => void,
  headVar: string,
  paginationVar: string,
  fitQuery = VIEWPORT_FIT_QUERY,
) {
  const cardRef = useRef<HTMLDivElement>(null)
  const [fitsViewport, setFitsViewport] = useState(() => window.matchMedia(fitQuery).matches)
  const [fittedRowHeight, setFittedRowHeight] = useState(DEFAULT_ROW_HEIGHT)

  useEffect(() => {
    const query = window.matchMedia(fitQuery)
    const handleChange = (event: MediaQueryListEvent) => {
      setFitsViewport(event.matches)
      if (!event.matches) onCapacityChange(null)
    }
    query.addEventListener("change", handleChange)
    return () => query.removeEventListener("change", handleChange)
  }, [fitQuery, onCapacityChange])

  useEffect(() => {
    const card = cardRef.current
    if (!fitsViewport || !card) return

    const observer = new ResizeObserver(() => {
      const styles = getComputedStyle(card)
      const headHeight = parseFloat(styles.getPropertyValue(headVar))
      const paginationHeight = parseFloat(styles.getPropertyValue(paginationVar))
      const { rows, rowHeight } = fitRows(card.clientHeight - headHeight - paginationHeight)
      setFittedRowHeight(rowHeight)
      onCapacityChange(rows)
    })
    observer.observe(card)
    return () => observer.disconnect()
  }, [fitsViewport, headVar, onCapacityChange, paginationVar])

  return {
    cardRef,
    fitsViewport,
    rowHeight: fitsViewport ? fittedRowHeight : DEFAULT_ROW_HEIGHT,
    minCardHeight: `calc(var(${headVar}) + var(${paginationVar}) + ${MIN_FITTED_ROWS * MIN_ROW_HEIGHT + 2}px)`,
  }
}
