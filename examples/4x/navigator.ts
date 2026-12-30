import { contact } from '@4xsimulator/sdk/perspective'
import { css, html } from 'lit'
import type { Bridge } from '@4xsimulator/sdk/bridge'
import { owner, type Desk, type Galaxy } from '@4xsimulator/sdk/model'
import type { MapCamera, Point } from '@4xsimulator/sdk/navigation'

export const overviewStyles = css`
  #overview {
    display: block;
    width: 100%;
    height: 100%;
    border-radius: inherit;
    background: radial-gradient(ellipse at 48% 44%, #152b42, #060e20);
    box-shadow: inset 0 0 0 1px #a7d3ed40;
    cursor: crosshair;
    touch-action: none;
    pointer-events: auto;
  }
  #overview:active { cursor: grabbing }
  #overview:focus-visible { outline: 2px solid #86f8de; outline-offset: -2px }
`

const inset = 8
const tau = 2 * Math.PI

// Keep north fixed here. Only the camera footprint turns with the main chart.
export function overview(d: Desk, b: Bridge) {
  const move = (e: PointerEvent) => {
    const canvas = e.currentTarget as HTMLCanvasElement
    if (!e.isPrimary || b.flight) return
    if (e.type === 'pointerdown') {
      if (e.button !== 0) return
      canvas.focus({ preventScroll: true })
      canvas.setPointerCapture(e.pointerId)
    } else if (!canvas.hasPointerCapture(e.pointerId)) return
    const rect = canvas.getBoundingClientRect()
    const unit = (p: number, length: number) =>
      Math.max(0, Math.min(1, (p - inset) / Math.max(1, length - 2 * inset)))
    b.map.center({ x: unit(e.clientX - rect.left, rect.width), y: unit(e.clientY - rect.top, rect.height) })
    b.invalidate()
  }
  const key = (e: KeyboardEvent) => {
    if (e.altKey || e.ctrlKey || e.metaKey || b.flight) return
    const dx = Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft')
    const dy = Number(e.key === 'ArrowDown') - Number(e.key === 'ArrowUp')
    if (dx || dy) {
      const step = 0.06 / b.map.zoom
      b.map.center({ x: b.map.x + dx * step, y: b.map.y + dy * step })
      b.invalidate()
    } else if (e.key === 'Home') b.home()
    else if (e.key === 'Enter') b.focus(d.game.systems[d.system]!)
    else return
    e.preventDefault()
  }
  const help =
    'Galaxy overview. Click or drag to center. Arrow keys pan, Enter centers the selected star, Home resets the view.'
  return html`<canvas id="overview" tabindex="0" role="application" title=${help} aria-label=${help}
    @pointerdown=${move} @pointermove=${move} @keydown=${key}></canvas>`
}

// Timeline edits replace the galaxy. Skip this static layer during animation
// when neither the camera, selection nor the underlying chart has changed.
const last = new WeakMap<HTMLCanvasElement, { galaxy: Galaxy; view: string }>()

export function paintOverview(
  canvas: HTMLCanvasElement,
  g: Galaxy,
  selected: number,
  map: MapCamera,
  w: number,
  h: number,
) {
  const width = canvas.clientWidth,
    height = canvas.clientHeight
  if (width <= 2 * inset || height <= 2 * inset) return
  const ratio = Math.min(2, window.devicePixelRatio || 1)
  const view = [width, height, ratio, w, h, selected, map.x, map.y, map.angle, map.tilt, map.zoom].join('/')
  const previous = last.get(canvas)
  if (previous?.galaxy === g && previous.view === view) return
  const c = canvas.getContext('2d')
  if (!c) return
  last.set(canvas, { galaxy: g, view })
  const cols = Math.round(width * ratio),
    rows = Math.round(height * ratio)
  if (canvas.width !== cols) canvas.width = cols
  if (canvas.height !== rows) canvas.height = rows
  c.setTransform(cols / width, 0, 0, rows / height, 0, 0)
  c.clearRect(0, 0, width, height)

  const x = (p: Point) => inset + p.x * (width - 2 * inset)
  const y = (p: Point) => inset + p.y * (height - 2 * inset)
  c.beginPath()
  for (const [i, j] of g.links) {
    const a = g.systems[i]!,
      b = g.systems[j]!
    c.moveTo(x(a), y(a))
    c.lineTo(x(b), y(b))
  }
  c.strokeStyle = '#86b2d469'
  c.lineWidth = 0.8
  c.stroke()

  const dense = g.systems.length > 100
  for (const [i, s] of g.systems.entries()) {
    const faction = contact(g, i) ? g.factions[owner(s)] : undefined
    c.beginPath()
    c.arc(x(s), y(s), faction ? (dense ? 2 : 2.7) : dense ? 1 : 1.4, 0, tau)
    c.fillStyle = faction?.color ?? '#b7cade'
    c.fill()
    if (faction) {
      c.strokeStyle = '#fffcecbd'
      c.stroke()
    }
  }

  // The four screen corners form a trapezoid on the galaxy plane at a tilt.
  // Let the canvas clip it without squashing the edges against the map.
  c.beginPath()
  for (const p of [
    { x: 0, y: 0 },
    { x: w, y: 0 },
    { x: w, y: h },
    { x: 0, y: h },
  ]) {
    const q = map.unproject(p)
    c.lineTo(x(q), y(q))
  }
  c.closePath()
  c.lineWidth = 1.3
  c.strokeStyle = '#ffd995'
  c.stroke()
  c.rect(0, 0, width, height)
  c.fillStyle = '#03091a80'
  c.fill('evenodd')

  // Indicate camera heading even when the whole galaxy is visible.
  const up = map.unproject({ x: w / 2, y: 0 })
  c.save()
  c.translate(x(map), y(map))
  c.rotate(Math.atan2(y(up) - y(map), x(up) - x(map)))
  c.beginPath()
  c.moveTo(5, -3)
  c.lineTo(8, 0)
  c.lineTo(5, 3)
  c.strokeStyle = '#061121'
  c.lineWidth = 3.5
  c.stroke()
  c.strokeStyle = '#ffd995'
  c.lineWidth = 1.6
  c.stroke()
  c.restore()

  const star = g.systems[selected]
  if (star) {
    c.beginPath()
    c.arc(x(star), y(star), 5, 0, tau)
    c.strokeStyle = '#021322'
    c.lineWidth = 3.5
    c.stroke()
    c.strokeStyle = '#86f8de'
    c.lineWidth = 1.7
    c.stroke()
  }
}
