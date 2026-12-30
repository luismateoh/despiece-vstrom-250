# Contexto del proyecto

Notas para retomar el trabajo, sea quien sea (persona o agente). Lo que dice el código manda sobre este archivo.

## Qué es

Catálogo interactivo de partes de la Suzuki V-Strom 250 SX (`DS250RLM3`): 74 despieces, 6 grupos y 1.083 partes. Es una PWA estática que funciona 100% sin conexión.

- Web: https://luismateoh.github.io/despiece-vstrom-250/
- Se extrajo del visor de piezas de Tramo (2026-12-12). Desde entonces es independiente: los cambios se hacen aquí, no en Tramo.
- El producto (usuarios, trabajos, principios) está en [`PRODUCT.md`](../PRODUCT.md). El usuario principal es un dueño o mecánico con el celular en una mano, al sol y a veces sin señal.

## Stack y despliegue

- Vite + React 18 + TypeScript + `vite-plugin-pwa` (generateSW, precache de todo: ~5.2 MB, 170 entradas).
- `npm run build` = `tsc -b && vite build && node scripts/seo.mjs`.
- Cada push a `main` despliega a GitHub Pages con `.github/workflows/deploy.yml` (~1 min).
- Rutas reales (`/`, `/fig/102A/?ref=14`): GitHub Pages no reescribe rutas, así que `seo.mjs` genera un archivo por figura. Los enlaces internos llevan `/` final. No volver al enrutado por hash: Google ignora lo que va tras `#` y no descubría las figuras.

## Mapa del código

| Archivo | Qué hace |
|---|---|
| `src/App.tsx` | Todo el UI: `Header`, `PartsIndex` (buscador, chips, cuadrícula), `PartFigureView` (dibujo + tabla + barra inferior), `PartsTable` (memo), `PartPlate` (placa del número, copia con ✓), `useCopy` (portapapeles con respaldo `execCommand`) |
| `src/components/ZoomPane.tsx` | Zoom: pellizco (agrupado por frame), doble toque, Ctrl+rueda, arrastre, teclas `+ - 0`, prop `focus` para centrar un punto |
| `src/lib/partsData.ts` | Tipos, carga del JSON, `searchParts` (exactos → prefijo → nombre; devuelve `{hits, total}`), `figureUrl`/`thumbUrl` |
| `src/lib/i18n.ts` | Textos ES/EN; `t()` y `tp()` |
| `src/lib/theme.ts` | Tema: sigue al sistema hasta que el usuario elige; solo se guarda la elección explícita |
| `src/lib/usePwaStatus.ts` | Store global de instalación y offline (el evento `beforeinstallprompt` llega una sola vez) |
| `src/styles/app.css` | Tokens y estilos (ver Diseño) |
| `src/main.tsx` | Redirige los enlaces viejos `#/fig/<id>?ref=` a la ruta real |
| `scripts/seo.mjs` | Post-build SEO (ver SEO) |
| `scripts/callouts.py` | OCR de posiciones de refs (ver Datos) |

## Datos

- `public/data/catalogo-partes.parts.json`: grupos, colores y figuras. Cada figura tiene `items` (ref, partNo, description, es, qty, remarks, sub) y `callouts`.
- `public/data/partes/*.webp`: dibujos completos (1084 px de ancho).
- `public/data/thumbs/*.webp`: miniaturas de 320 px. Se regeneran con:
  `for f in public/data/partes/*.webp; do convert "$f" -resize 320x -quality 72 "public/data/thumbs/$(basename $f)"; done`
- `callouts`: `{ref: [[x, y], ...]}` normalizado 0–1. Lo genera `python3 scripts/callouts.py [FIG ...]` (tesseract + numpy/pillow/scipy):
  - Quita las líneas guía, aísla los dígitos y prueba los modos de tesseract `--psm 7/8/10`.
  - Acepta el número base de las variantes ("3" para "3-1").
  - Cobertura: 1.060/1.083 partes (98%). Las demás muestran "Sin ubicar en el dibujo".
  - Los números del PDF original son trazos vectoriales, no texto; por eso se usa OCR.
- La app busca las variantes por su número base (`refPoints`, `rowForCallout` en `App.tsx`).

## Diseño (decisiones)

- Mundo heredado de Tramo: Grafito (oscuro) / Niebla (claro), acento verde `#12A45C`, Archivo + IBM Plex Mono, radios de 2–4 px.
- **Placa del número de parte** (`.plate`): es la acción principal. Mono de 17 px, 44 px de alto y un toque para copiar, con confirmación ✓ en la misma placa. Aparece en la tabla y en los resultados de búsqueda.
- `--edge`: borde de controles con contraste ≥3:1 en ambos temas. `--border` queda solo para separadores.
- Objetivos táctiles de 44 px (`--tap`). Tipografía en `rem`, mínimo 13 px.
- **Modo oscuro:**
  - Los dibujos se invierten (`--diagram-filter: invert(0.9) hue-rotate(180deg)`).
  - `--paper: #1a1a1a`, que es exactamente el blanco invertido.
- **Dibujo ↔ tabla como una sola superficie:**
  - Abrir `?ref=` acerca el dibujo al 220% y marca la ref con un anillo.
  - Tocar una ref en la tabla o un número en el dibujo selecciona; tocarla otra vez, o la ×, deselecciona.
- Barra inferior fija (Catálogo, ‹ ›, posición). "Catálogo" vuelve con la última búsqueda (`lastIndexSearch`).
- Prohibido por las guías de diseño usadas: franjas de color a un costado de una caja, texto con degradado, etiquetas pequeñas sobre los títulos.
- No hay `DESIGN.md`. Si hace falta, se genera con `/impeccable document`.

## SEO e indexación (2026-12-14)

- `scripts/seo.mjs` genera:
  - `dist/fig/<id>/index.html`, una página por figura con título, descripción, canonical, Open Graph, JSON-LD y la tabla en HTML (legible sin JS); al abrirla carga la app en esa figura.
  - La portada con la lista de figuras pre-renderizada.
  - `sitemap.xml` (75 URLs), `robots.txt`, `llms.txt` y `llms-full.txt` (todas las partes en texto).
- Palabras de búsqueda (2026-12-28): `src/lib/seoText.js` tiene los títulos, la intro de cada figura y los «repuestos comunes»; lo usan la app y `seo.mjs` para que Google lea lo mismo con y sin JS. Los sinónimos (p. ej. 310A «N.º de referencia» → «Batería») van ahí, no en el JSON del catálogo.
- El idioma inicial siempre es español: Googlebot reporta `en-US` y con detección automática indexaría en inglés.
- **Google Search Console**:
  - Propiedad de prefijo de URL verificada con la cuenta de Luis mediante `public/google4cc25443c4f842c8.html`. **No borrar ese archivo.**
  - Sitemap enviado e indexación de la portada solicitada.
  - El 14/12 el sitemap mostraba "No se ha podido leer" aunque el archivo es válido (falla típica de propiedades nuevas). Reenviado el 28/12 con el mismo error; el archivo responde 200 y es válido.
  - El 28/12 solo la portada estaba indexada. Las figuras eran desconocidas para Google por el enrutado por hash, ya corregido; se pidió indexar de nuevo la portada.
- **Sitemap en GSC (2026-12-30):** «No se ha podido obtener» es una falla conocida en sitios github.io ([hilo](https://github.com/orgs/community/discussions/199426)), no del archivo ni de la configuración de Pages. También se publica `sitemap.txt`. Pedir la indexación a mano sí funciona (102A quedó indexada en menos de 2 días).
- **IndexNow** (Bing, Yandex, Seznam, Naver): clave en `public/6dc0ba7ca7f6347eb84a7e64283b4b27.txt`, 75 URLs enviadas (202). El comando está en el README.
- `robots.txt` y `llms.txt` solo cuentan oficialmente en la raíz del dominio, que hoy da 404 (todo permitido). Un dominio propio mejoraría el SEO.
- `seo.mjs` corre después de que Workbox calcula el precache, así que la revisión de `index.html` en el service worker no refleja los cambios de SEO. Solo importa si cambia el texto de la portada sin cambiar nada más.

## Estado de calidad

Se evaluó con la skill `/impeccable` (los informes están en `.impeccable/`, que no se versiona):

- Crítica 1: 26/40. Auditoría técnica: 15/20. Se arreglaron todos los hallazgos.
- Crítica 2: 25/40, con un revisor más estricto. Se arreglaron sus P1 y P2: ref en el dibujo, confirmación en la placa, barra inferior, pistas de búsqueda y tabla compacta.

## Pendientes / ideas

- [ ] Revisar la cobertura en Search Console (Páginas, Sitemaps); si el sitemap sigue en error, volver a enviarlo.
- [ ] Opcional: Bing Webmaster Tools (importar desde GSC) y un dominio propio.
- [ ] Probar la instalación PWA y el uso sin conexión en el Pixel.
- [ ] Ideas que salieron de la crítica 2 y no se hicieron:
  - recientes o favoritos;
  - saltar directo a una figura;
  - explicar `└` (subpieza), cantidad y notas de color;
  - tarjetas de la portada con alturas desiguales en escritorio;
  - el error de carga dice "revisa tu conexión" aunque la app funciona sin conexión;
  - el logo se ve poco en modo oscuro.
- [ ] El 2% de refs sin ubicar: corregir a mano en `callouts` si hace falta.
