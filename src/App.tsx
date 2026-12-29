import { memo, useCallback, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react'
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Icon } from './components/Icon'
import { ToastProvider, useToast } from './components/Toast'
import { ZOOM_MAX, ZOOM_MIN, ZoomPane } from './components/ZoomPane'
import { highlight } from './lib/highlight'
import { t, tp, useLocale } from './lib/i18n'
import { figureUrl, loadParts, searchParts, thumbUrl, type PartFigure, type PartsCatalog } from './lib/partsData'
import { INDEX_TITLE, POPULAR_PARTS, figIntro, figPageTitle, indexAbout } from './lib/seoText'
import { useTheme } from './lib/theme'
import { usePwaStatus } from './lib/usePwaStatus'

function useCatalog() {
  const [catalog, setCatalog] = useState<PartsCatalog | null>(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false
    setFailed(false)
    loadParts()
      .then((c) => !cancelled && setCatalog(c))
      .catch(() => !cancelled && setFailed(true))
    return () => {
      cancelled = true
    }
  }, [attempt])

  return { catalog, failed, retry: () => setAttempt((a) => a + 1) }
}

const figTitle = (f: PartFigure, es: boolean) => (es && f.es) || f.title

function useDocumentTitle(title: string) {
  useEffect(() => {
    document.title = title
  }, [title])
}

/** Last index query (`?q=&g=`), so "Catálogo" returns to the same results. */
let lastIndexSearch = ''

function legacyCopy(text: string): boolean {
  const ta = document.createElement('textarea')
  ta.value = text
  ta.setAttribute('readonly', '')
  ta.style.cssText = 'position:fixed;opacity:0;pointer-events:none'
  document.body.appendChild(ta)
  ta.select()
  let ok = false
  try {
    ok = document.execCommand('copy')
  } catch {
    ok = false
  }
  ta.remove()
  return ok
}

function useCopy() {
  const toast = useToast()
  return useCallback(
    async (no: string) => {
      let ok = false
      try {
        await navigator.clipboard.writeText(no)
        ok = true
      } catch {
        ok = legacyCopy(no)
      }
      if (!ok) toast.show(t('parts.copyFail'), 'error')
      return ok
    },
    [toast],
  )
}

/** The part number as a stamped plate: the product's primary action, one tap to copy. */
function PartPlate({ no, onCopy, children }: { no: string; onCopy: (no: string) => Promise<boolean>; children?: ReactNode }) {
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), 1400)
    return () => clearTimeout(timer)
  }, [copied])

  // Confirmation lives on the plate itself, where the eye and thumb already are.
  return (
    <button
      type="button"
      className={`plate${copied ? ' is-copied' : ''}`}
      onClick={async () => setCopied(await onCopy(no))}
      aria-label={t('parts.copy', { n: no })}
    >
      <span className="plate-no">{children ?? no}</span>
      <Icon name={copied ? 'tick' : 'copy'} className="plate-icon" strokeWidth={copied ? 2.4 : 1.9} />
      <span className="sr-only" aria-live="polite">
        {copied ? t('parts.copied', { n: no }) : ''}
      </span>
    </button>
  )
}

interface HeaderProps {
  title: string
  sub?: string
  back?: string
}

function Header({ title, sub, back }: HeaderProps) {
  const [locale, setLocale] = useLocale()
  const { theme, toggle } = useTheme()
  const { canInstall, install, offline } = usePwaStatus()

  return (
    <header className="header-block">
      <div className="topbar-row">
        {back ? (
          <Link className="back-link" to={back === '/' ? { pathname: '/', search: lastIndexSearch } : back}>
            <Icon name="back" strokeWidth={2.2} />
            <span>{t('app.back')}</span>
          </Link>
        ) : (
          <div className="brand-pill">
            <img className="brand-mark" src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" width={26} height={26} />
            <span className="brand-code">DS250RLM3</span>
          </div>
        )}

        <div className="top-actions">
          {offline && (
            <span className="offline-badge" role="status">
              <Icon name="wifiOff" />
              <span>{t('app.offline')}</span>
            </span>
          )}
          {canInstall && (
            <button type="button" className="icon-action install-btn" onClick={install} aria-label={t('app.installAria')}>
              <Icon name="download" />
              <span>{t('app.install')}</span>
            </button>
          )}
          <button
            type="button"
            className="icon-action"
            onClick={() => setLocale(locale === 'es' ? 'en' : 'es')}
            aria-label={t('app.langToggle')}
            title={t('app.langToggle')}
          >
            {locale.toUpperCase()}
          </button>
          <button
            type="button"
            className="icon-action"
            onClick={toggle}
            aria-label={t('app.themeToggle')}
            title={t('app.themeToggle')}
          >
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
          </button>
        </div>
      </div>

      <div className="doc-heading">
        <h1 className="doc-title">{title}</h1>
        {sub && <div className="doc-page">{sub}</div>}
      </div>
    </header>
  )
}

function PartsIndex({ catalog }: { catalog: PartsCatalog }) {
  const [locale] = useLocale()
  useDocumentTitle(INDEX_TITLE)
  const [params, setParams] = useSearchParams()
  const [query, setQuery] = useState(params.get('q') ?? '')
  const [activeGroup, setActiveGroup] = useState(params.get('g') ?? 'all')
  const es = locale === 'es'

  const byFig = useMemo(() => new Map(catalog.figures.map((f) => [f.fig, f])), [catalog])
  const totalItems = useMemo(() => catalog.figures.reduce((sum, f) => sum + f.items.length, 0), [catalog])
  const { hits, total } = useMemo(() => searchParts(catalog, query, 80), [catalog, query])
  const q = query.trim()
  const copy = useCopy()

  useEffect(() => {
    const next = new URLSearchParams(params)
    if (q) next.set('q', q)
    else next.delete('q')
    if (activeGroup !== 'all') next.set('g', activeGroup)
    else next.delete('g')
    setParams(next, { replace: true })
    lastIndexSearch = next.toString() ? `?${next}` : ''
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, activeGroup])

  const totalText = totalItems.toLocaleString(es ? 'es-CO' : 'en-US')
  const about = indexAbout(catalog.figures.length, totalText, es)
  const visibleGroups = activeGroup === 'all' ? catalog.groups : catalog.groups.filter((g) => g.id === activeGroup)

  return (
    <>
      <Header
        title={t('app.title')}
        sub={t('app.sub', { n: catalog.figures.length, items: totalText })}
      />
      <div className="parts-body">
        <div className="ocr-input-wrap" role="search">
          <Icon name="search" />
          <input
            type="search"
            aria-label={t('parts.search')}
            placeholder={t('parts.searchPh')}
            enterKeyHint="search"
            autoComplete="off"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && (
            <button type="button" className="clear-btn" aria-label={t('parts.clearSearch')} onClick={() => setQuery('')}>
              <Icon name="x" strokeWidth={2.2} />
            </button>
          )}
        </div>

        {q.length === 1 && <p className="no-hits-tip">{t('parts.minChars')}</p>}
        {q.length >= 2 ? (
          <section>
            <h2 className={hits.length ? 'label-caps parts-count' : 'no-hits-title'} aria-live="polite">
              {!hits.length
                ? t('parts.noHits', { q })
                : total > hits.length
                  ? t('parts.hitsOf', { shown: hits.length, n: total })
                  : tp('parts.hits', total)}
            </h2>
            {!hits.length && (
              <>
                <p className="no-hits-tip">{t('parts.noHitsTip')}</p>
                <button type="button" className="btn no-hits-btn" onClick={() => setQuery('')}>
                  {t('parts.showAll')}
                </button>
              </>
            )}
            {hits.length > 0 && (
              <ul className="part-hits">
                {hits.map(({ figure, item }, i) => (
                  <li key={`${figure.fig}-${item.ref}-${item.partNo}-${i}`} className="hit-row">
                    <PartPlate no={item.partNo} onCopy={copy}>
                      {highlight(item.partNo, q)}
                    </PartPlate>
                    <Link className="part-hit" to={`/fig/${figure.fig}/?ref=${encodeURIComponent(item.ref)}`}>
                      <span className="ph-name">{highlight((es && item.es) || item.description, q)}</span>
                      <span className="ph-fig">
                        FIG. {figure.fig} · {figTitle(figure, es)} · Ref. {item.ref}
                      </span>
                      <Icon name="chevron" className="ph-go" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ) : (
          <>
            <div className="group-chips" role="group" aria-label={t('parts.groups')}>
              <button
                type="button"
                className={`chip${activeGroup === 'all' ? ' active' : ''}`}
                aria-pressed={activeGroup === 'all'}
                onClick={() => setActiveGroup('all')}
              >
                {t('app.allGroups')}
              </button>
              {catalog.groups.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  className={`chip${activeGroup === g.id ? ' active' : ''}`}
                  aria-pressed={activeGroup === g.id}
                  onClick={() => setActiveGroup(g.id)}
                >
                  {es ? g.es : g.title}
                </button>
              ))}
            </div>

            {visibleGroups.map((g) => (
              <section key={g.id} className="parts-group">
                <h2 className="label-caps">{es ? g.es : g.title}</h2>
                <div className="fig-grid">
                  {g.figures.map((id) => {
                    const f = byFig.get(id)
                    if (!f) return null
                    return (
                      <Link key={id} className="fig-card" to={`/fig/${id}/`}>
                        <div className="fig-thumb">
                          <img
                            src={thumbUrl(f)}
                            alt=""
                            loading="lazy"
                            decoding="async"
                            width={320}
                            height={Math.round((320 * f.imageSize[1]) / f.imageSize[0])}
                          />
                        </div>
                        <div className="fig-meta">
                          <span className="fig-no">{id}</span>
                          <span className="fig-name">{figTitle(f, es)}</span>
                        </div>
                      </Link>
                    )
                  })}
                </div>
              </section>
            ))}

            <section className="about">
              <h2>{about.title}</h2>
              <p>{about.text}</p>
              <h3>{about.popular}</h3>
              <ul>
                {POPULAR_PARTS.map(([f, ref, nameEs, nameEn]) => (
                  <li key={`${f}-${ref}`}>
                    <Link className="chip" to={`/fig/${f}/?ref=${ref}`}>
                      {es ? nameEs : nameEn}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          </>
        )}
      </div>
    </>
  )
}

/** Variant refs ("3-1") are drawn as their base number ("3"). */
const baseRef = (ref: string) => ref.split('-')[0]
const refPoints = (f: PartFigure, ref: string) => f.callouts?.[ref] ?? f.callouts?.[baseRef(ref)]
/** A drawing callout maps to its own row, or to the first variant row of that number. */
const rowForCallout = (f: PartFigure, key: string) =>
  f.items.find((it) => it.ref === key)?.ref ?? f.items.find((it) => baseRef(it.ref) === key)?.ref ?? key

interface PartsTableProps {
  figure: PartFigure
  es: boolean
  focusRef: string | null
  colors: Record<string, string>
  onCopy: (no: string) => Promise<boolean>
  onShowRef: (ref: string | null) => void
  rowRef: RefObject<HTMLTableRowElement>
}

/** Memoized so pinch-zoom re-renders do not touch the (long) table. */
const PartsTable = memo(function PartsTable({ figure, es, focusRef, colors, onCopy, onShowRef, rowRef }: PartsTableProps) {
  return (
    <table className="parts-table">
      <caption className="sr-only">{t('parts.tableCaption', { f: figure.fig })}</caption>
      <thead>
        <tr>
          <th scope="col">{t('parts.colRef')}</th>
          <th scope="col">{t('parts.colName')}</th>
          <th scope="col" className="num">{t('parts.colQty')}</th>
        </tr>
      </thead>
      <tbody>
        {figure.items.map((it, i) => {
          const focused = it.ref === focusRef
          const colorCode = it.remarks.includes('COLOR:') ? it.remarks.split(':')[1] : ''
          const colorName = colorCode ? colors[colorCode] : ''
          const located = Boolean(refPoints(figure, it.ref))
          return (
            <tr key={`${it.ref}-${i}`} ref={focused ? rowRef : undefined} className={focused ? 'focused' : undefined}>
              <td className="ref">
                {located ? (
                  <button
                    type="button"
                    className="ref-btn"
                    onClick={() => onShowRef(it.ref)}
                    aria-label={t('parts.showOnDrawing', { r: it.ref })}
                    aria-pressed={focused}
                  >
                    <span>{it.ref}</span>
                  </button>
                ) : (
                  <span>{it.ref}</span>
                )}
              </td>
              <td>
                <div className={`pname${it.sub ? ' sub' : ''}`}>
                  {(es && it.es) || it.description}
                  {es && it.es && <span className="porig">{it.description}</span>}
                </div>
                <PartPlate no={it.partNo} onCopy={onCopy} />
                {it.remarks && (
                  <div className="premark">
                    {(es && it.remarksEs) || it.remarks}
                    {colorName ? ` · ${colorName}` : ''}
                  </div>
                )}
              </td>
              <td className="num">{it.qty}</td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
})

const FOCUS_ZOOM = 2.2

function PartFigureView({ catalog }: { catalog: PartsCatalog }) {
  const { fig = '' } = useParams()
  const [locale] = useLocale()
  const [params] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()
  const copy = useCopy()
  const [zoom, setZoom] = useState(1)
  const [focus, setFocus] = useState<{ x: number; y: number; key: string } | null>(null)
  const es = locale === 'es'

  const index = catalog.figures.findIndex((f) => f.fig === fig)
  const figure = catalog.figures[index]
  useDocumentTitle(figure ? figPageTitle(figure) : INDEX_TITLE)
  const focusRef = params.get('ref')
  const rowRef = useRef<HTMLTableRowElement>(null)
  const inPage = Boolean((location.state as { inPage?: boolean } | null)?.inPage)

  const prev = index > 0 ? catalog.figures[index - 1] : undefined
  const next = index >= 0 && index < catalog.figures.length - 1 ? catalog.figures[index + 1] : undefined

  // Drawing <-> table are one surface: arriving at or picking a ref zooms the drawing onto its callout.
  useEffect(() => {
    const pts = focusRef && figure ? refPoints(figure, focusRef) : undefined
    if (pts) {
      setZoom((z) => (inPage ? Math.max(z, FOCUS_ZOOM) : FOCUS_ZOOM))
      setFocus({ x: pts[0][0], y: pts[0][1], key: `${fig}:${focusRef}:${location.key}` })
    } else {
      if (!inPage) setZoom(1)
      setFocus(null)
    }
    if (focusRef && rowRef.current) {
      // scroll-margin-top keeps the row below the sticky diagram, so drawing and row stay in view together.
      rowRef.current.scrollIntoView({ block: inPage ? 'nearest' : 'start' })
    } else if (!inPage) {
      window.scrollTo({ top: 0 })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fig, focusRef, location.key])

  // Tapping the selected ref again (row or drawing) clears the selection.
  const showRef = useCallback(
    (ref: string | null) =>
      navigate(ref && ref !== focusRef ? `/fig/${fig}/?ref=${encodeURIComponent(ref)}` : `/fig/${fig}/`, {
        replace: true,
        state: { inPage: true },
      }),
    [navigate, fig, focusRef],
  )

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
      if (e.target instanceof Element && e.target.closest('input, textarea, select, .zoom-pane')) return
      if (e.key === 'ArrowLeft' && prev) navigate(`/fig/${prev.fig}/`)
      if (e.key === 'ArrowRight' && next) navigate(`/fig/${next.fig}/`)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [navigate, prev, next])

  if (!figure) {
    return (
      <>
        <Header title={t('app.title')} back="/" />
        <div className="empty-state">
          <div className="es-icon" aria-hidden="true">
            <Icon name="alert" />
          </div>
          <div className="t">{t('parts.noFigure', { f: fig })}</div>
          <Link className="btn" to="/">
            {t('parts.backIndex')}
          </Link>
        </div>
      </>
    )
  }

  const focusedItem = focusRef ? figure.items.find((it) => it.ref === focusRef) : undefined
  const callouts = Object.entries(figure.callouts ?? {})

  return (
    <>
      <Header
        title={`FIG. ${figure.fig} · ${figTitle(figure, es)}`}
        sub={es && figure.es ? `${figure.title} · ${t('parts.figSub', { n: figure.items.length })}` : t('parts.figSub', { n: figure.items.length })}
        back="/"
      />

      <div className="figure-layout">
        <div className="figure-diagram">
          <ZoomPane
            zoom={zoom}
            onZoom={setZoom}
            focus={focus}
            className="diagram-pane"
            label={`${t('parts.diagram', { f: figure.fig })} · ${figTitle(figure, es)}`}
          >
            <div className="diagram-stage">
              <img
                src={figureUrl(figure)}
                alt={`${t('parts.diagram', { f: figure.fig })} · ${figTitle(figure, es)} · Suzuki V-Strom 250 SX`}
                width={figure.imageSize[0]}
                height={figure.imageSize[1]}
                draggable={false}
              />
              {callouts.map(([ref, pts]) =>
                pts.map(([x, y], k) => (
                  <button
                    key={`${ref}-${k}`}
                    type="button"
                    className={`callout${focusRef && (ref === focusRef || ref === baseRef(focusRef)) ? ' is-active' : ''}`}
                    style={{ left: `${x * 100}%`, top: `${y * 100}%` }}
                    onClick={() => showRef(rowForCallout(figure, ref))}
                    aria-label={t('parts.showOnDrawing', { r: ref })}
                    tabIndex={-1}
                  />
                )),
              )}
            </div>
          </ZoomPane>
          <div className="diagram-tools">
            {focusedItem ? (
              <span className="ref-badge" role="status">
                <span className="ref-badge-no">{focusedItem.ref}</span>
                <span className="ref-badge-text">
                  {focus ? t('parts.activeRef', { r: focusedItem.ref }) : t('parts.refNotLocated', { r: focusedItem.ref })}
                </span>
                <button
                  type="button"
                  className="ref-clear"
                  onClick={() => showRef(null)}
                  aria-label={t('parts.clearRef', { r: focusedItem.ref })}
                >
                  <Icon name="x" strokeWidth={2.2} />
                </button>
              </span>
            ) : (
              <span className="diagram-hint">{t('parts.zoomHint')}</span>
            )}
            <div className="vc-group">
              <button
                type="button"
                className="vc-btn"
                aria-label={t('parts.zoomOut')}
                disabled={zoom <= ZOOM_MIN}
                onClick={() => setZoom((z) => Math.max(ZOOM_MIN, Math.round((z - 0.5) * 100) / 100))}
              >
                <Icon name="minus" strokeWidth={2} />
              </button>
              <button
                type="button"
                className="vc-zoom"
                aria-label={t('parts.zoomReset')}
                onClick={() => setZoom(1)}
              >
                {Math.round(zoom * 100)}%
              </button>
              <button
                type="button"
                className="vc-btn"
                aria-label={t('parts.zoomIn')}
                disabled={zoom >= ZOOM_MAX}
                onClick={() => setZoom((z) => Math.min(ZOOM_MAX, Math.round((z + 0.5) * 100) / 100))}
              >
                <Icon name="plus" strokeWidth={2} />
              </button>
            </div>
          </div>
        </div>

        <div className="figure-table">
          <p className="table-hint">{t('parts.copyHint')}</p>
          <PartsTable
            figure={figure}
            es={es}
            focusRef={focusRef}
            colors={catalog.colors}
            onCopy={copy}
            onShowRef={showRef}
            rowRef={rowRef}
          />
          <p className="fig-intro">{figIntro(figure, es)}</p>
        </div>
      </div>

      {/* Thumb-zone bar: back to results and figure stepping stay reachable from anywhere in a long table. */}
      <nav className="fig-bar" aria-label={t('parts.figNav')}>
        <Link className="fig-bar-back" to={{ pathname: '/', search: lastIndexSearch }}>
          <Icon name="back" strokeWidth={2.2} />
          <span>{t('app.back')}</span>
        </Link>
        <div className="fig-bar-steps">
          <button
            type="button"
            className="vc-btn"
            aria-label={t('parts.prevFig')}
            disabled={!prev}
            onClick={() => prev && navigate(`/fig/${prev.fig}/`)}
          >
            <Icon name="back" strokeWidth={2} />
          </button>
          <span className="fig-bar-pos">
            <b>{figure.fig}</b> {index + 1}/{catalog.figures.length}
          </span>
          <button
            type="button"
            className="vc-btn"
            aria-label={t('parts.nextFig')}
            disabled={!next}
            onClick={() => next && navigate(`/fig/${next.fig}/`)}
          >
            <Icon name="chevron" strokeWidth={2} />
          </button>
        </div>
      </nav>
    </>
  )
}

function CatalogShell() {
  useLocale()
  const { catalog, failed, retry } = useCatalog()
  const toast = useToast()

  useEffect(() => {
    const onOfflineReady = () => toast.show(t('app.offlineReady'))
    window.addEventListener('pwa-offline-ready', onOfflineReady)
    return () => window.removeEventListener('pwa-offline-ready', onOfflineReady)
  }, [toast])

  return (
    <div className="app-shell">
      <main className="screen">
        {failed ? (
          <>
            <Header title={t('app.title')} />
            <div className="empty-state">
              <div className="es-icon" aria-hidden="true">
                <Icon name="alert" />
              </div>
              <div className="s">{t('app.loadError')}</div>
              <button type="button" className="btn" onClick={retry}>
                {t('app.retry')}
              </button>
            </div>
          </>
        ) : !catalog ? (
          <>
            <Header title={t('app.title')} />
            <div className="empty-state page-loader" role="status">
              <span className="loader-bar" aria-hidden="true">
                <span />
              </span>
            </div>
          </>
        ) : (
          <Routes>
            <Route path="/" element={<PartsIndex catalog={catalog} />} />
            <Route path="/fig/:fig" element={<PartFigureView catalog={catalog} />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        )}
      </main>
      <footer className="app-footer">{t('app.footer')}</footer>
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <ToastProvider>
        <CatalogShell />
      </ToastProvider>
    </BrowserRouter>
  )
}
