import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react'

export const ZOOM_MIN = 1
export const ZOOM_MAX = 5

const clamp = (z: number) => Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Math.round(z * 100) / 100))

interface ZoomPaneProps {
  zoom: number
  onZoom: (zoom: number) => void
  className?: string
  label?: string
  /** Normalized point (0-1) to bring to the center; a new `key` re-centers. */
  focus?: { x: number; y: number; key: string } | null
  children: ReactNode
}

/**
 * Scrollable pane whose content is `zoom` times the pane width.
 * Mobile: native momentum scroll + two-finger pinch + double-tap.
 * Desktop: Ctrl/⌘ + wheel (trackpad pinch), double-click, drag-to-pan when zoomed, and +/−/0 keys when focused.
 */
export function ZoomPane({ zoom, onZoom, className = '', label, focus, children }: ZoomPaneProps) {
  const pane = useRef<HTMLDivElement>(null)
  const anchor = useRef<{ x: number; y: number; from: number } | null>(null)
  const zoomRef = useRef(zoom)
  zoomRef.current = zoom
  const onZoomRef = useRef(onZoom)
  onZoomRef.current = onZoom

  const zoomAt = useRef((next: number, x: number, y: number) => {
    const z = clamp(next)
    if (z === zoomRef.current) return
    anchor.current = { x, y, from: zoomRef.current }
    onZoomRef.current(z)
  }).current

  useLayoutEffect(() => {
    const el = pane.current
    const a = anchor.current
    if (!el || !a) return
    anchor.current = null
    const k = zoom / a.from
    el.scrollLeft = (el.scrollLeft + a.x) * k - a.x
    el.scrollTop = (el.scrollTop + a.y) * k - a.y
  }, [zoom])

  // Center the focus point once the zoomed content has laid out.
  useLayoutEffect(() => {
    const el = pane.current
    if (!el || !focus) return
    const content = el.firstElementChild as HTMLElement
    el.scrollLeft = focus.x * content.offsetWidth - el.clientWidth / 2
    el.scrollTop = focus.y * content.offsetHeight - el.clientHeight / 2
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus?.key])

  useEffect(() => {
    const el = pane.current
    if (!el) return
    let pinch: { dist: number; zoom: number } | null = null
    let lastTap: { t: number; x: number; y: number } | null = null
    let frame = 0
    let pending: { z: number; x: number; y: number } | null = null
    // Coalesce pinch updates to one zoom commit per animation frame.
    const zoomSoon = (z: number, x: number, y: number) => {
      pending = { z, x, y }
      if (!frame)
        frame = requestAnimationFrame(() => {
          frame = 0
          if (pending) zoomAt(pending.z, pending.x, pending.y)
          pending = null
        })
    }
    let drag: { x: number; y: number; sl: number; st: number } | null = null

    const local = (clientX: number, clientY: number) => {
      const r = el.getBoundingClientRect()
      return { x: clientX - r.left, y: clientY - r.top }
    }
    const spread = (t: TouchList) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY)

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        pinch = { dist: spread(e.touches), zoom: zoomRef.current }
      } else if (e.touches.length === 1) {
        const now = Date.now()
        const { clientX: x, clientY: y } = e.touches[0]
        if (lastTap && now - lastTap.t < 300 && Math.hypot(x - lastTap.x, y - lastTap.y) < 30) {
          e.preventDefault()
          const p = local(x, y)
          zoomAt(zoomRef.current > 1.4 ? 1 : 2.5, p.x, p.y)
          lastTap = null
        } else {
          lastTap = { t: now, x, y }
        }
      }
    }
    const onTouchMove = (e: TouchEvent) => {
      if (!pinch || e.touches.length !== 2) return
      e.preventDefault()
      const mid = local((e.touches[0].clientX + e.touches[1].clientX) / 2, (e.touches[0].clientY + e.touches[1].clientY) / 2)
      zoomSoon(pinch.zoom * (spread(e.touches) / pinch.dist), mid.x, mid.y)
    }
    const onTouchEnd = (e: TouchEvent) => {
      if (e.touches.length < 2) pinch = null
    }
    const onTouchCancel = () => {
      pinch = null
      lastTap = null
    }
    const onKeyDown = (e: KeyboardEvent) => {
      const c = { x: el.clientWidth / 2, y: el.clientHeight / 2 }
      if (e.key === '+' || e.key === '=') zoomAt(zoomRef.current + 0.5, c.x, c.y)
      else if (e.key === '-') zoomAt(zoomRef.current - 0.5, c.x, c.y)
      else if (e.key === '0') zoomAt(1, c.x, c.y)
      else return
      e.preventDefault()
    }
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return
      e.preventDefault()
      const p = local(e.clientX, e.clientY)
      zoomAt(zoomRef.current * Math.exp(-e.deltaY / 200), p.x, p.y)
    }
    const onDblClick = (e: MouseEvent) => {
      const p = local(e.clientX, e.clientY)
      zoomAt(zoomRef.current > 1.4 ? 1 : 2.5, p.x, p.y)
    }
    const onMouseDown = (e: MouseEvent) => {
      if (e.button !== 0 || zoomRef.current <= 1) return
      drag = { x: e.clientX, y: e.clientY, sl: el.scrollLeft, st: el.scrollTop }
      el.classList.add('is-dragging')
    }
    const onMouseMove = (e: MouseEvent) => {
      if (!drag) return
      el.scrollLeft = drag.sl - (e.clientX - drag.x)
      el.scrollTop = drag.st - (e.clientY - drag.y)
    }
    const onMouseUp = () => {
      if (!drag) return
      drag = null
      el.classList.remove('is-dragging')
    }

    el.addEventListener('touchstart', onTouchStart, { passive: false })
    el.addEventListener('touchmove', onTouchMove, { passive: false })
    el.addEventListener('touchend', onTouchEnd)
    el.addEventListener('touchcancel', onTouchCancel)
    el.addEventListener('keydown', onKeyDown)
    window.addEventListener('blur', onMouseUp)
    el.addEventListener('wheel', onWheel, { passive: false })
    el.addEventListener('dblclick', onDblClick)
    el.addEventListener('mousedown', onMouseDown)
    window.addEventListener('mousemove', onMouseMove)
    window.addEventListener('mouseup', onMouseUp)
    return () => {
      el.removeEventListener('touchstart', onTouchStart)
      el.removeEventListener('touchmove', onTouchMove)
      el.removeEventListener('touchend', onTouchEnd)
      el.removeEventListener('touchcancel', onTouchCancel)
      el.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('blur', onMouseUp)
      cancelAnimationFrame(frame)
      el.removeEventListener('wheel', onWheel)
      el.removeEventListener('dblclick', onDblClick)
      el.removeEventListener('mousedown', onMouseDown)
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('mouseup', onMouseUp)
    }
  }, [zoomAt])

  return (
    <div
      ref={pane}
      className={`zoom-pane ${zoom > 1 ? 'can-drag ' : ''}${className}`}
      role="region"
      aria-label={label}
      tabIndex={0}
    >
      <div className="zoom-content" style={{ width: `${zoom * 100}%` }}>{children}</div>
    </div>
  )
}
