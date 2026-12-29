// Search-facing copy shared by the app and the static pages (scripts/seo.mjs), so Google
// reads the same words before and after the app boots. Plain JS because Node imports it too.
export const INDEX_TITLE = 'Repuestos Suzuki V-Strom 250 SX: despiece y manual de partes'

/** What people search for when the official figure name hides it. */
const SEARCH_NAMES = {
  '103A': 'Culata y bujía',
  '170A': 'Bomba y filtro de aceite',
  '201A': 'Embrague y discos',
  '206A': 'Transmisión, cadena y piñón',
  '310A': 'Batería',
  '464A': 'Espejos retrovisores',
  '466A': 'Guayas de embrague y acelerador',
  '467A': 'Palancas de freno y embrague',
  '481A': 'Carenaje y parabrisas',
  '521A': 'Suspensión delantera y retenedores',
  '530A': 'Rueda delantera, llanta y disco de freno',
  '535A': 'Pastillas de freno y caliper delantero',
  '550A': 'Rueda trasera, llanta, disco y corona',
  '555A': 'Pastillas de freno y caliper trasero',
  '970E': 'Defensa delantera',
}

/** Common spares: [figure, ref, es, en]. */
export const POPULAR_PARTS = [
  ['535A', '17', 'Pastillas de freno delanteras', 'Front brake pads'],
  ['555A', '4', 'Pastillas de freno traseras', 'Rear brake pads'],
  ['530A', '9', 'Disco de freno delantero', 'Front brake disc'],
  ['155A', '6', 'Filtro de aire', 'Air filter'],
  ['170A', '12', 'Filtro de aceite', 'Oil filter'],
  ['103A', '13', 'Bujía', 'Spark plug'],
  ['206A', '33', 'Cadena', 'Drive chain'],
  ['206A', '30', 'Piñón de salida', 'Front sprocket'],
  ['550A', '20', 'Corona', 'Rear sprocket'],
  ['466A', '2', 'Guaya del embrague', 'Clutch cable'],
  ['467A', '10', 'Palanca de embrague', 'Clutch lever'],
  ['310A', '1', 'Batería', 'Battery'],
  ['333A', '1', 'Farola', 'Headlamp'],
  ['334A', '1', 'Direccionales', 'Turn signals'],
  ['464A', '1', 'Espejos', 'Mirrors'],
  ['481A', '27', 'Parabrisas', 'Windscreen'],
]

export const searchName = (f) => SEARCH_NAMES[f.fig] || f.es || f.title

export const figPageTitle = (f) => `${searchName(f)} V-Strom 250 SX: repuestos y despiece (FIG. ${f.fig})`

const HARDWARE = /^(tornillo|tuerca|arandela|abrazadera|pasador|anillo|tapón|espaciador|resorte|bolt|nut|washer|clamp|pin|screw|ring|plug|spacer|spring|clip|circlip)\b/i

/** Distinct named parts of a figure, without nuts and bolts or size notes. */
function mainParts(f, es, max = 8) {
  const names = f.items
    .map((it) => ((es && it.es) || it.description).replace(/\s*\(.*$/, ''))
    .filter((n) => !HARDWARE.test(n))
    .map((n) => (es ? n.charAt(0).toLowerCase() + n.slice(1) : n.toLowerCase()))
  return [...new Set(names)].slice(0, max).join(', ')
}

export function figIntro(f, es) {
  const parts = mainParts(f, es)
  return es
    ? `${searchName(f)} de la moto Suzuki V-Strom 250 SX: diagrama de despiece y números de parte para pedir el repuesto.${parts ? ` Incluye ${parts}.` : ''}`
    : `Suzuki V-Strom 250 SX ${f.title.toLowerCase()}: parts diagram and OEM part numbers.${parts ? ` Includes ${parts}.` : ''}`
}

export const indexAbout = (figures, parts, es) =>
  es
    ? {
        title: 'Repuestos y partes de la Suzuki V-Strom 250 SX',
        text: `Manual de partes de la moto Suzuki V-Strom 250 SX (Vstrom 250 SX, código DS250RLM3) con ${figures} diagramas de despiece y ${parts} referencias. Busca un repuesto por nombre o por número de parte, ubícalo en el diagrama y copia la referencia para pedirlo en el concesionario o en el almacén de repuestos.`,
        popular: 'Repuestos comunes',
      }
    : {
        title: 'Suzuki V-Strom 250 SX spare parts',
        text: `Parts catalogue for the Suzuki V-Strom 250 SX motorcycle (DS250RLM3): ${figures} exploded-view diagrams and ${parts} OEM references. Search by name or part number, find the part on the diagram and copy the number to order it.`,
        popular: 'Common spare parts',
      }
