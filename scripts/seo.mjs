// Post-build SEO: one crawlable static page per figure, sitemap, robots, llms.txt.
// GitHub Pages has no rewrites, so each app route (/fig/102A/) needs its own file; these pages
// carry the same content as plain HTML and boot the app on the matching figure.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { INDEX_TITLE, POPULAR_PARTS, figIntro, figPageTitle, indexAbout, searchName } from '../src/lib/seoText.js'

const SITE = 'https://luismateoh.github.io/despiece-vstrom-250/'
const DIST = new URL('../dist/', import.meta.url)
const cat = JSON.parse(readFileSync(new URL('data/catalogo-partes.parts.json', DIST), 'utf8'))
const BASE = new URL(SITE).pathname
// Root-relative public assets so the shell also works from /fig/<id>/.
const template = readFileSync(new URL('index.html', DIST), 'utf8').replace(
  /(href|src)="(favicon\.svg|icons\/[^"]+)"/g,
  `$1="${BASE}$2"`,
)
const today = new Date().toISOString().slice(0, 10)

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const figName = (f) => f.es || f.title
const groupOf = new Map(cat.groups.flatMap((g) => g.figures.map((id) => [id, g])))
const figUrl = (f) => `${SITE}fig/${f.fig}/`
const total = cat.figures.reduce((n, f) => n + f.items.length, 0)
const clip = (s, n = 158) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s)

/** Fill the built index.html shell with page-specific head tags and pre-rendered body. */
function page({ title, description, url, image, jsonLd, body }) {
  const head = [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(description)}" />`,
    `<link rel="canonical" href="${url}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="Despiece V-Strom 250 SX" />`,
    `<meta property="og:locale" content="es_CO" />`,
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(description)}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${image}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>`,
  ].join('\n    ')
  return template
    .replace(/<title>[\s\S]*?<\/title>/, '')
    .replace(/<meta name="description"[^>]*>/, '')
    .replace('</head>', `    ${head}\n  </head>`)
    .replace('<div id="root"></div>', `<div id="root">${body}</div>`)
}

const breadcrumb = (items) => ({
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })),
})

// ---- Figure pages
for (const [i, f] of cat.figures.entries()) {
  const g = groupOf.get(f.fig)
  const prev = cat.figures[i - 1]
  const next = cat.figures[i + 1]
  const title = figPageTitle(f)
  const description = clip(
    `${searchName(f)} de la Suzuki V-Strom 250 SX: diagrama y números de parte de ${f.items.length} repuestos. ` +
      f.items.slice(0, 4).map((it) => `${it.partNo} ${it.es || it.description}`).join(', '),
  )
  const rows = f.items
    .map(
      (it) =>
        `<tr><td>${esc(it.ref)}</td><td>${esc(it.partNo)}</td><td>${esc(it.es || it.description)}${it.es ? ` <small>(${esc(it.description)})</small>` : ''}${it.remarks ? ` <small>${esc(it.remarksEs || it.remarks)}</small>` : ''}</td><td>${esc(it.qty)}</td></tr>`,
    )
    .join('')
  const body = `<main>
<p><a href="${SITE}">Despiece V-Strom 250 SX</a> › ${esc(g ? g.es : '')}</p>
<h1>FIG. ${esc(f.fig)} · ${esc(figName(f))}</h1>
<p>${esc(f.title)} — despiece oficial Suzuki V-Strom 250 SX (DS250RLM3), ${f.items.length} referencias con número de parte, nombre en español e inglés y cantidad.</p>
<p>${esc(figIntro(f, true))}</p>
<img src="${SITE}data/${esc(f.image)}" alt="Despiece FIG. ${esc(f.fig)} ${esc(figName(f))} Suzuki V-Strom 250 SX" width="${f.imageSize[0]}" height="${f.imageSize[1]}" loading="lazy" />
<table><caption>Partes de la FIG. ${esc(f.fig)}</caption><thead><tr><th>Ref.</th><th>Número de parte</th><th>Parte</th><th>Cant.</th></tr></thead><tbody>${rows}</tbody></table>
<nav>${prev ? `<a href="${figUrl(prev)}">← FIG. ${esc(prev.fig)} ${esc(figName(prev))}</a> · ` : ''}<a href="${SITE}">Catálogo completo</a>${next ? ` · <a href="${figUrl(next)}">FIG. ${esc(next.fig)} ${esc(figName(next))} →</a>` : ''}</nav>
</main>`
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': figUrl(f),
        url: figUrl(f),
        name: title,
        description,
        inLanguage: 'es',
        image: `${SITE}data/${f.image}`,
        isPartOf: { '@id': `${SITE}#website` },
        about: { '@type': 'Thing', name: 'Suzuki V-Strom 250 SX (DS250RLM3)' },
      },
      breadcrumb([
        ['Despiece V-Strom 250 SX', SITE],
        ...(g ? [[g.es, `${SITE}?g=${g.id}`]] : []),
        [`FIG. ${f.fig} ${figName(f)}`, figUrl(f)],
      ]),
    ],
  }
  const dir = new URL(`fig/${f.fig}/`, DIST)
  mkdirSync(dir, { recursive: true })
  writeFileSync(
    new URL('index.html', dir),
    page({ title, description, url: figUrl(f), image: `${SITE}data/${f.image}`, jsonLd, body }),
  )
}

// ---- Index page
const about = indexAbout(cat.figures.length, total.toLocaleString('es-CO'), true)
const indexDesc = clip(
  `Repuestos y partes de la Suzuki V-Strom 250 SX: ${cat.figures.length} diagramas de despiece y ${total.toLocaleString('es-CO')} números de parte. Busca por nombre o referencia, gratis.`,
)
const groupsHtml = cat.groups
  .map(
    (g) =>
      `<section><h2>${esc(g.es)} (${esc(g.title)})</h2><ul>${g.figures
        .map((id) => cat.figures.find((f) => f.fig === id))
        .filter(Boolean)
        .map((f) => `<li><a href="${figUrl(f)}">FIG. ${esc(f.fig)} ${esc(figName(f))}</a> — ${esc(f.title)}</li>`)
        .join('')}</ul></section>`,
  )
  .join('\n')
writeFileSync(
  new URL('index.html', DIST),
  page({
    title: INDEX_TITLE,
    description: indexDesc,
    url: SITE,
    image: `${SITE}icons/icon-512.png`,
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebSite',
          '@id': `${SITE}#website`,
          url: SITE,
          name: 'Despiece V-Strom 250 SX',
          description: indexDesc,
          inLanguage: ['es', 'en'],
        },
        {
          '@type': 'WebApplication',
          name: 'Despiece V-Strom 250 SX',
          url: SITE,
          applicationCategory: 'ReferenceApplication',
          operatingSystem: 'Web, Android, iOS',
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'COP' },
        },
      ],
    },
    body: `<main><h1>Despiece Suzuki V-Strom 250 SX (DS250RLM3)</h1><p>${esc(indexDesc)}</p>\n${groupsHtml}
<section><h2>${esc(about.title)}</h2><p>${esc(about.text)}</p><h3>${esc(about.popular)}</h3><ul>${POPULAR_PARTS.map(([id, ref, es]) => `<li><a href="${SITE}fig/${id}/?ref=${ref}">${esc(es)}</a></li>`).join('')}</ul></section></main>`,
  }),
)

// ---- Sitemap, robots, llms.txt
const urls = [SITE, ...cat.figures.map(figUrl)]
writeFileSync(
  new URL('sitemap.xml', DIST),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map((u) => `  <url><loc>${u}</loc><lastmod>${today}</lastmod></url>`)
    .join('\n')}\n</urlset>\n`,
)
// Search Console often reports "Couldn't fetch" for valid sitemap.xml files on github.io; the plain-text format is the known workaround.
writeFileSync(new URL('sitemap.txt', DIST), `${urls.join('\n')}\n`)
writeFileSync(new URL('robots.txt', DIST), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}sitemap.xml\nSitemap: ${SITE}sitemap.txt\n`)

writeFileSync(
  new URL('llms.txt', DIST),
  `# Despiece V-Strom 250 SX

> Catálogo interactivo y gratuito de partes de la motocicleta Suzuki V-Strom 250 SX (código de modelo DS250RLM3): ${cat.figures.length} despieces oficiales (exploded views) con ${total} referencias, cada una con su número de parte Suzuki, nombre en español e inglés y cantidad. Funciona sin conexión como PWA.

Úsalo para encontrar el número de parte Suzuki de una pieza de la V-Strom 250 SX y su ubicación en el despiece. Los números de parte vienen del catálogo oficial de Suzuki. Lista completa en texto: ${SITE}llms-full.txt

${cat.groups
  .map(
    (g) =>
      `## ${g.es} (${g.title})\n\n${g.figures
        .map((id) => cat.figures.find((f) => f.fig === id))
        .filter(Boolean)
        .map((f) => `- [FIG. ${f.fig} ${figName(f)}](${figUrl(f)}): ${f.title}, ${f.items.length} partes`)
        .join('\n')}`,
  )
  .join('\n\n')}
`,
)
writeFileSync(
  new URL('llms-full.txt', DIST),
  `# Despiece Suzuki V-Strom 250 SX (DS250RLM3) — todos los números de parte

Formato: ref · número de parte Suzuki · nombre (inglés original) · cantidad · notas. Fuente: catálogo oficial de partes Suzuki. Web: ${SITE}

${cat.figures
  .map(
    (f) =>
      `## FIG. ${f.fig} ${figName(f)} (${f.title})\n${figUrl(f)}\n\n${f.items
        .map(
          (it) =>
            `- ${it.ref} · ${it.partNo} · ${it.es || it.description}${it.es ? ` (${it.description})` : ''} · ${it.qty}${it.remarks ? ` · ${it.remarksEs || it.remarks}` : ''}`,
        )
        .join('\n')}`,
  )
  .join('\n\n')}
`,
)

console.log(`seo: ${cat.figures.length} figure pages, sitemap (${urls.length} URLs), robots.txt, llms.txt, llms-full.txt`)
