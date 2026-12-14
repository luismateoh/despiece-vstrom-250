# Despiece V-Strom 250 SX

Catálogo interactivo de partes y despieces de la **Suzuki V-Strom 250 SX (DS250RLM3)** extraído de [Tramo](https://github.com/luismateoh/tramo) como aplicación web estática e instalable (PWA).

**Web en vivo:** https://luismateoh.github.io/despiece-vstrom-250/

Contexto completo para retomar el proyecto: [`docs/context.md`](docs/context.md).

## Características

- **74 despieces interactivos** organizados en 6 grupos (Motor, Transmisión, Sistema eléctrico, Chasis y carrocería, Suspensión/ruedas/frenos y Accesorios) con **1.083 referencias**.
- **Búsqueda instantánea** por número de parte (con o sin guiones) o por nombre en español o inglés.
- **Zoom táctil y de escritorio**: pellizco, doble toque, `Ctrl/⌘ + rueda`, arrastre al hacer zoom y botones `- / 100% / +`.
- **Copiar número de parte** con un toque.
- **Mobile-first + escritorio**: diagrama fijo arriba en celular y vista dividida lado a lado en pantallas anchas.
- **PWA 100% offline**: precachea el catálogo JSON, los 74 diagramas WebP y sus miniaturas (~5.2 MB en total) para consultar sin señal.
- **Bilingüe (ES / EN)** y tema oscuro / claro (Grafito / Niebla).

## Desarrollo local

```bash
npm install
npm run dev
```

## Build y despliegue

```bash
npm run build
npm run preview
```

El despliegue a GitHub Pages corre automáticamente en cada push a `main` mediante `.github/workflows/deploy.yml`.

## SEO e indexación

`npm run build` corre `scripts/seo.mjs` después de Vite y genera:

- `fig/<id>/index.html`: una página estática por figura (título, descripción, tabla de partes en HTML y datos estructurados) que abre la app en esa figura. La app enruta por hash, que los buscadores no indexan.
- `sitemap.xml`, `robots.txt`, `llms.txt` y `llms-full.txt` (todos los números de parte en texto, para asistentes de IA).

IndexNow (Bing, Yandex, Seznam, Naver) usa la clave de `public/6dc0ba7ca7f6347eb84a7e64283b4b27.txt`. Para avisar URLs nuevas o cambiadas:

```bash
curl -s -X POST https://api.indexnow.org/indexnow -H 'Content-Type: application/json' -d '{"host":"luismateoh.github.io","key":"6dc0ba7ca7f6347eb84a7e64283b4b27","keyLocation":"https://luismateoh.github.io/despiece-vstrom-250/6dc0ba7ca7f6347eb84a7e64283b4b27.txt","urlList":["https://luismateoh.github.io/despiece-vstrom-250/"]}'
```
