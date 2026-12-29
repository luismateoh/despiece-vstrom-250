import { useEffect, useState } from 'react'

export type Locale = 'es' | 'en'

const LANG_KEY = 'despiece-lang'

const dict = {
  es: {
    'app.title': 'Despiece V\u2011Strom 250 SX',
    'app.sub': '{n} despieces · {items} partes · DS250RLM3',
    'app.back': 'Catálogo',
    'app.allGroups': 'Todos',
    'app.install': 'Instalar',
    'app.installAria': 'Instalar aplicación para usar sin conexión',
    'app.offline': 'Sin conexión',
    'app.offlineReady': 'Catálogo guardado para uso sin conexión',
    'app.themeToggle': 'Cambiar tema',
    'app.langToggle': 'Switch to English',
    'app.loadError': 'No se pudo cargar el catálogo. Revisa tu conexión e intenta de nuevo.',
    'app.retry': 'Reintentar',
    'app.footer': 'Suzuki V\u2011Strom 250 SX (DS250RLM3) · Catálogo de partes interactivo',
    'parts.search': 'Buscar partes',
    'parts.searchPh': 'Número o nombre de la parte (ej. filtro, 16510)',
    'parts.clearSearch': 'Limpiar búsqueda',
    'parts.hits_one': '1 parte',
    'parts.hits_other': '{n} partes',
    'parts.noHits': 'Ninguna parte coincide con “{q}”',
    'parts.noFigure': 'No existe la figura {f}',
    'parts.backIndex': 'Volver al catálogo',
    'parts.copied': 'Número {n} copiado',
    'parts.copy': 'Copiar número de parte {n}',
    'parts.figSub': '{n} referencias',
    'parts.diagram': 'Despiece FIG. {f}',
    'parts.zoomHint': 'Pellizca o toca dos veces para acercar',
    'parts.zoomOut': 'Alejar',
    'parts.zoomIn': 'Acercar',
    'parts.zoomReset': 'Restablecer zoom',
    'parts.tableCaption': 'Partes de la FIG. {f}',
    'parts.colRef': 'Ref.',
    'parts.colName': 'Parte',
    'parts.colQty': 'Cant.',
    'parts.prevFig': 'Figura anterior',
    'parts.nextFig': 'Figura siguiente',
    'parts.groups': 'Grupos',
    'parts.clearRef': 'Quitar la selección de la ref. {r}',
    'parts.minChars': 'Escribe al menos 2 caracteres para buscar.',
    'parts.showAll': 'Ver todo el catálogo',
    'parts.showOnDrawing': 'Ver la ref. {r} en el dibujo',
    'parts.figNav': 'Navegación entre figuras',
    'parts.refNotLocated': 'Sin ubicar en el dibujo',
    'parts.hitsOf': '{shown} de {n} partes · escribe más para afinar',
    'parts.noHitsTip': 'Prueba con el inicio del número (ej. 09116) o con otra palabra, en español o en inglés.',
    'parts.copyFail': 'No se pudo copiar. Mantén presionado el número para seleccionarlo.',
    'parts.copyHint': 'Toca un número de parte para copiarlo · toca una Ref. para verla en el dibujo',
    'parts.activeRef': 'En el dibujo',
  },
  en: {
    'app.title': 'V\u2011Strom 250 SX Parts',
    'app.sub': '{n} exploded views · {items} parts · DS250RLM3',
    'app.back': 'Catalogue',
    'app.allGroups': 'All',
    'app.install': 'Install',
    'app.installAria': 'Install app for offline use',
    'app.offline': 'Offline',
    'app.offlineReady': 'Catalogue saved for offline use',
    'app.themeToggle': 'Toggle theme',
    'app.langToggle': 'Cambiar a español',
    'app.loadError': 'Could not load the catalogue. Check your connection and try again.',
    'app.retry': 'Retry',
    'app.footer': 'Suzuki V\u2011Strom 250 SX (DS250RLM3) · Interactive parts catalogue',
    'parts.search': 'Search parts',
    'parts.searchPh': 'Part number or name (e.g. filter, 16510)',
    'parts.clearSearch': 'Clear search',
    'parts.hits_one': '1 part',
    'parts.hits_other': '{n} parts',
    'parts.noHits': 'No part matches “{q}”',
    'parts.noFigure': 'Figure {f} does not exist',
    'parts.backIndex': 'Back to catalogue',
    'parts.copied': 'Copied {n}',
    'parts.copy': 'Copy part number {n}',
    'parts.figSub': '{n} references',
    'parts.diagram': 'Exploded view FIG. {f}',
    'parts.zoomHint': 'Pinch or double-tap to zoom',
    'parts.zoomOut': 'Zoom out',
    'parts.zoomIn': 'Zoom in',
    'parts.zoomReset': 'Reset zoom',
    'parts.tableCaption': 'Parts in FIG. {f}',
    'parts.colRef': 'Ref.',
    'parts.colName': 'Part',
    'parts.colQty': 'Qty',
    'parts.prevFig': 'Previous figure',
    'parts.nextFig': 'Next figure',
    'parts.groups': 'Groups',
    'parts.clearRef': 'Clear ref. {r} selection',
    'parts.minChars': 'Type at least 2 characters to search.',
    'parts.showAll': 'Browse the whole catalogue',
    'parts.showOnDrawing': 'Show ref. {r} on the drawing',
    'parts.figNav': 'Figure navigation',
    'parts.refNotLocated': 'Not located on the drawing',
    'parts.hitsOf': '{shown} of {n} parts · keep typing to narrow it down',
    'parts.noHitsTip': 'Try the start of the number (e.g. 09116) or another word, in English or Spanish.',
    'parts.copyFail': 'Could not copy. Long-press the number to select it.',
    'parts.copyHint': 'Tap a part number to copy it · tap a Ref. to find it on the drawing',
    'parts.activeRef': 'On the drawing',
  },
} as const

export type MsgKey = keyof typeof dict.es

function readInitialLocale(): Locale {
  try {
    const saved = localStorage.getItem(LANG_KEY)
    if (saved === 'es' || saved === 'en') return saved
  } catch {
    /* ignore */
  }
  // Not navigator.language: Googlebot reports en-US and would index the Spanish pages in English.
  return 'es'
}

let currentLocale: Locale = readInitialLocale()
document.documentElement.lang = currentLocale
const listeners = new Set<() => void>()

export function getLocale(): Locale {
  return currentLocale
}

export function setLocale(next: Locale): void {
  if (next === currentLocale) return
  currentLocale = next
  document.documentElement.lang = next
  try {
    localStorage.setItem(LANG_KEY, next)
  } catch {
    /* ignore */
  }
  listeners.forEach((fn) => fn())
}

export function useLocale(): [Locale, (next: Locale) => void] {
  const [loc, setLoc] = useState<Locale>(currentLocale)
  useEffect(() => {
    const sync = () => setLoc(currentLocale)
    listeners.add(sync)
    return () => {
      listeners.delete(sync)
    }
  }, [])
  return [loc, setLocale]
}

export function t(key: MsgKey, vars?: Record<string, string | number>): string {
  let out: string = dict[currentLocale][key]
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      out = out.replace(`{${k}}`, String(v))
    }
  }
  return out
}

export function tp(base: 'parts.hits', n: number): string {
  return t(n === 1 ? `${base}_one` : `${base}_other`, { n })
}
