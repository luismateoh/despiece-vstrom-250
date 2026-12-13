import { fold } from './text'

export interface PartItem {
  ref: string
  partNo: string
  description: string
  es?: string
  qty: string
  remarks: string
  remarksEs?: string
  /** Comes inside the assembly listed right above it. */
  sub?: boolean
}

export interface PartFigure {
  fig: string
  title: string
  es?: string
  address: string
  pages: number[]
  image: string
  imageSize: [number, number]
  items: PartItem[]
  /** Callout positions on the drawing per ref, normalized 0-1 (OCR, scripts/callouts.py). Missing refs were not found. */
  callouts?: Record<string, [number, number][]>
}

export interface PartGroup {
  id: string
  title: string
  es: string
  figures: string[]
}

export interface PartsCatalog {
  colors: Record<string, string>
  groups: PartGroup[]
  figures: PartFigure[]
}

export interface PartHit {
  figure: PartFigure
  item: PartItem
}

const DATA_BASE = `${import.meta.env.BASE_URL}data/`

let catalogPromise: Promise<PartsCatalog> | null = null

export function loadParts(): Promise<PartsCatalog> {
  if (!catalogPromise) {
    catalogPromise = fetch(`${DATA_BASE}catalogo-partes.parts.json`).then((r) => {
      if (!r.ok) throw new Error(`catalogo-partes.parts.json: ${r.status}`)
      return r.json() as Promise<PartsCatalog>
    })
    catalogPromise.catch(() => {
      catalogPromise = null
    })
  }
  return catalogPromise
}

export const figureUrl = (fig: PartFigure): string => `${DATA_BASE}${fig.image}`
export const thumbUrl = (fig: PartFigure): string => `${DATA_BASE}${fig.image.replace(/^partes\//, 'thumbs/')}`

const compact = (s: string) => s.replace(/[\s-]/g, '').toUpperCase()

/**
 * Parts whose number, English description, Spanish name or figure title match `query`.
 * Part numbers match with or without dashes (`09262-28060` or `0926228060`).
 */
export interface SearchResult {
  hits: PartHit[]
  total: number
}

/** Exact part numbers first, then prefixes, then name prefixes, then the rest (catalogue order). */
export function searchParts(catalog: PartsCatalog, query: string, limit = 80): SearchResult {
  const q = query.trim()
  if (q.length < 2) return { hits: [], total: 0 }
  const needle = fold(q)
  const code = compact(q)
  const byCode = /^[0-9A-Z]{4,}$/.test(code) && /\d/.test(code)
  const ranked: { hit: PartHit; rank: number }[] = []
  for (const figure of catalog.figures) {
    for (const item of figure.items) {
      const no = compact(item.partNo)
      const names = [fold(item.description), fold(item.es ?? '')]
      const codeHit = no.includes(code)
      if (!(byCode ? codeHit : codeHit || names.some((n) => n.includes(needle)))) continue
      const rank = no === code ? 0 : no.startsWith(code) ? 1 : names.some((n) => n.startsWith(needle)) ? 2 : 3
      ranked.push({ hit: { figure, item }, rank })
    }
  }
  ranked.sort((a, b) => a.rank - b.rank)
  return { hits: ranked.slice(0, limit).map((r) => r.hit), total: ranked.length }
}
