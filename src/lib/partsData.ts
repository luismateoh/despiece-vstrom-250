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

const compact = (s: string) => s.replace(/[\s-]/g, '').toUpperCase()

/**
 * Parts whose number, English description, Spanish name or figure title match `query`.
 * Part numbers match with or without dashes (`09262-28060` or `0926228060`).
 */
export function searchParts(catalog: PartsCatalog, query: string, limit = 80): PartHit[] {
  const q = query.trim()
  if (q.length < 2) return []
  const needle = fold(q)
  const code = compact(q)
  const byCode = /^[0-9A-Z]{4,}$/.test(code) && /\d/.test(code)
  const hits: PartHit[] = []
  for (const figure of catalog.figures) {
    for (const item of figure.items) {
      const match = byCode
        ? compact(item.partNo).includes(code)
        : fold(item.description).includes(needle) ||
          fold(item.es ?? '').includes(needle) ||
          compact(item.partNo).includes(code)
      if (match) hits.push({ figure, item })
      if (hits.length >= limit) return hits
    }
  }
  return hits
}
