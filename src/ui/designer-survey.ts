import { jetSection, LIP, slopeSection, slopeSpeed } from '@waterfallsim/studio/scene/nappe'
import { slides } from '@waterfallsim/studio/scene/rock-slide'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import {
  home,
  projection,
  limit,
  type Camera,
  type Pixel,
  type Point,
  type Projection,
  type Surface,
} from '@waterfallsim/studio/ui/designer-view'

type Painter = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D
export type Probe = { lane: number; t: number; slot: number; distance: number }
const cyan = '#91f8ee'
const amber = '#ffcb82'
const dim = '#9cbeca'
const mono = 'ui-monospace, monospace'

function edge(ctx: Painter, a: Pixel, b: Pixel) {
  ctx.moveTo(a.x, a.y)
  ctx.lineTo(b.x, b.y)
}

/** The inspection volume is in metres, independent of the screen size.
 * One centreline follows the brink and another measures forward throw. */
function drawGrid(ctx: Painter, view: Projection) {
  const { project, scale, width, height } = view
  const at = (x: number, z: number, y = LIP) => project({ x, y, z })
  ctx.lineWidth = 0.7
  for (const major of [false, true]) {
    ctx.strokeStyle = major ? '#7dddeb47' : '#7dddeb1f'
    ctx.beginPath()
    for (let i = -12; i <= 12; i++) {
      if ((i % 2 === 0) !== major) continue
      edge(ctx, at(0.5 * i, -3), at(0.5 * i, 7))
      if (Math.abs(i) <= 10) edge(ctx, at(-6, 0.5 * i + 2), at(6, 0.5 * i + 2))
    }
    ctx.stroke()
  }
  ctx.strokeStyle = '#8bd9fe63'
  ctx.beginPath()
  edge(ctx, at(-6, 0), at(6, 0))
  edge(ctx, at(0, -3), at(0, 7))
  ctx.stroke()
  ctx.setLineDash([3, 4])
  ctx.strokeStyle = '#9ddcf34d'
  ctx.beginPath()
  for (const x of [-5, 0, 5]) edge(ctx, at(x, 0, 0), at(x, 0))
  for (const y of [0, LIP / 2]) edge(ctx, at(-5, 0, y), at(5, 0, y))
  ctx.stroke()
  ctx.setLineDash([])

  // Project the drop gauge in the same plane as the brink. Cull its
  // labels edge-on, or when they would collide with the instrument bezel.
  const top = at(-5, 0, 0),
    bottom = at(-5, 0)
  const gauge = bottom.y - top.y
  if (gauge < 76 || top.x < (width > 500 ? 108 : 97) || top.x > width - 100) return
  ctx.textAlign = 'right'
  ctx.textBaseline = 'middle'
  ctx.font = `500 11px ${mono}`
  for (let i = 0; i <= 32; i++) {
    const p = at(-5, 0, i / 5)
    const main = i % 5 === 0 || i === 32
    ctx.fillStyle = main ? '#b7e4ee' : '#67a9c994'
    ctx.fillRect(p.x - (main ? 6 : 3), p.y, main ? 8 : 4, 1)
    if (
      main &&
      p.y > 22 &&
      p.y < height - 20 &&
      (i < 30 || (i === 32 && p.x > 132)) &&
      (scale > 23 || i % 10 === 0 || i === 32)
    )
      ctx.fillText(i === 32 ? '6.4 m' : String(i / 5), p.x - 10, p.y)
  }
}

const grids = new WeakMap<Painter, {
  key: number[]
  plate?: OffscreenCanvas
}>()

/** The survey grid moves with the camera, never with the water. Cache its
 * additive light at the canvas resolution, once the camera has settled. */
export function grid(ctx: Painter, view: Projection, camera: Camera) {
  if (typeof OffscreenCanvas === 'undefined') return drawGrid(ctx, view)
  const { width, height } = ctx.canvas
  const previous = grids.get(ctx)
  const key = [width, height, view.width, view.height, view.cx, view.cy, view.scale, camera.yaw, camera.pitch]
  if (!previous || key.some((n, index) => n !== previous.key[index])) {
    grids.set(ctx, { key })
    return drawGrid(ctx, view)
  }
  if (!previous.plate) {
    const plate = new OffscreenCanvas(width, height)
    const pen = plate.getContext('2d', { willReadFrequently: true })
    if (!pen) return drawGrid(ctx, view)
    pen.scale(width / view.width, height / view.height)
    pen.globalCompositeOperation = 'lighter'
    drawGrid(pen, view)
    previous.plate = plate
  }
  ctx.save()
  ctx.resetTransform()
  ctx.drawImage(previous.plate, 0, 0)
  ctx.restore()
}

function ruler(ctx: Painter, view: Projection) {
  const { scale, width, height, cx } = view
  const step = scale < 15 ? 5 : scale < 26 ? 2 : scale > 97 ? 0.5 : 1
  const pitch = (step * scale) / 5
  const margin = width > 480 ? 110 : 72
  ctx.font = `500 11px ${mono}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'top'
  for (let k = Math.ceil((margin - cx) / pitch); cx + k * pitch < width - margin; k++) {
    const x = Math.round(cx + k * pitch)
    const major = k % 5 === 0
    ctx.fillStyle = major ? '#a3daeb' : '#76b6c782'
    ctx.fillRect(x, 4, 1, major ? 6 : 3)
    if (major && height >= 219) ctx.fillText(k ? String((k * step) / 5) : '0 m', x, 12)
  }
  ctx.fillStyle = '#96dfef88'
  for (let j = 0; j <= 40; j++) {
    const y = Math.round(height * (0.08 + (0.84 * j) / 40))
    const length = j % 5 === 0 ? 7 : 3
    ctx.fillRect(5, y, length, 1)
    ctx.fillRect(width - length - 5, y, length, 1)
  }
}

/** Fixed orthographic views share one set of crest-to-floor samples. They
 * remain aligned with the model when orbiting the main view. The amber
 * trace measures the probed section, or the landing with no probe. */
function elevations(ctx: Painter, surface: Surface, width: number, y: number, height: number, probe?: Probe) {
  const frames = [
    { x: 18, name: 'PLAN', yaw: 0, pitch: 90 },
    { x: width - 93, name: 'SIDE', yaw: 90, pitch: 0 },
  ]
  const rows = Array.from({ length: 17 }, (_, j) => surface.station(j / 16))
  const filaments = Array.from({ length: 27 }, (_, i) => surface.filament(i / 26 - 0.5))
  const lines = filaments.map((trace) => rows.map(trace))
  const section = surface.station(probe?.t ?? 1)
  const cut = Array.from({ length: 65 }, (_, i) => surface.filament(i / 64 - 0.5, probe?.slot)(section))
  for (const frame of frames) {
    const view = projection(75, height, { ...home, yaw: frame.yaw, pitch: frame.pitch })
    ctx.save()
    ctx.translate(frame.x, y)
    ctx.font = `bold 10px ${mono}`
    ctx.fillStyle = dim
    ctx.textAlign = frame.yaw ? 'right' : 'left'
    ctx.fillText(frame.name, frame.yaw ? 75 : 0, -12)
    ctx.fillStyle = '#03121cee'
    ctx.strokeStyle = '#4f909f8c'
    ctx.lineWidth = 0.7
    ctx.beginPath()
    ctx.rect(0, 0, 75, height)
    ctx.fill()
    ctx.stroke()
    ctx.clip()
    ctx.strokeStyle = '#4f909f52'
    ctx.beginPath()
    for (let i = -3; i <= 3; i++) {
      const n = i * view.scale * 2
      ctx.moveTo(view.cx + n, 0)
      ctx.lineTo(view.cx + n, height)
      ctx.moveTo(0, view.cy + n)
      ctx.lineTo(75, view.cy + n)
    }
    ctx.stroke()
    const path = (points: typeof cut) => {
      let linked = false
      for (const point of points) {
        if (point.cover < 0.23) {
          linked = false
          continue
        }
        const p = view.project(point)
        if (linked) ctx.lineTo(p.x, p.y)
        else ctx.moveTo(p.x, p.y)
        linked = true
      }
    }
    ctx.beginPath()
    ctx.strokeStyle = '#6ce5f9ab'
    lines.forEach(path)
    ctx.stroke()
    ctx.beginPath()
    ctx.lineWidth = 1.5
    ctx.strokeStyle = amber
    path(cut)
    ctx.stroke()
    // A flat section can project to one pixel in the side view.
    const marker = surface.filament(probe?.lane ?? 0, probe?.slot)(section)
    if (marker.cover > 0.2) {
      const p = view.project(marker)
      ctx.fillStyle = amber
      ctx.beginPath()
      ctx.arc(p.x, p.y, 1.8, 0, 2 * Math.PI)
      ctx.fill()
    }
    ctx.restore()
  }
}

function compass(ctx: Painter, view: Projection, camera: Camera) {
  const { project, scale, width, height } = view
  const x = width < 420 ? 35 : 49,
    y = height - 63
  const anchor = project({ x: 0, y: 0, z: 0 })
  ctx.lineWidth = 1.25
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `bold 10px ${mono}`
  const axis = (key: string, color: string, point: Point) => {
    if (height < 172) return
    const p = project(point),
      unit = (width < 420 ? 13 : 18) / scale
    const u = (p.x - anchor.x) * unit,
      v = (p.y - anchor.y) * unit
    ctx.fillStyle = ctx.strokeStyle = color
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + u, y + v)
    ctx.stroke()
    ctx.fillText(key, x + u * 1.47, y + v * 1.47)
  }
  axis('X', '#ffb987', { x: 1, y: 0, z: 0 })
  axis('Y', '#8affdd', { x: 0, y: -1, z: 0 })
  axis('Z', '#9dbbff', { x: 0, y: 0, z: 1 })
  ctx.fillStyle = '#bde2f4'
  ctx.font = `10px ${mono}`
  const yaw = `${Math.round(camera.yaw)}°`
  const pitch = `${Math.round(camera.pitch)}°`
  const zoom = `${camera.zoom.toFixed(2)}×`
  const label =
    width < 290 ? zoom : width < 396 ? `${yaw} / ${pitch}   ${zoom}` : `AZ ${yaw}    EL ${pitch}    ${zoom}`
  ctx.fillText(label, width / 2, height - 10)
}

function cut(ctx: Painter, view: Projection, surface: Surface, probe: Probe) {
  const { project } = view
  const row = surface.station(probe.t)
  const point = surface.filament(probe.lane, probe.slot)(row)
  const p = project(point)
  const path = new Path2D()
  let joined = false
  for (let i = 0; i <= 128; i++) {
    const pos = surface.filament(i / 128 - 0.5, probe.slot)(row)
    if (pos.cover <= 0.15) {
      joined = false
      continue
    }
    const q = project(pos)
    if (joined) path.lineTo(q.x, q.y)
    else path.moveTo(q.x, q.y)
    joined = true
  }
  ctx.lineWidth = 7
  ctx.strokeStyle = '#fbb6505e'
  ctx.stroke(path)
  ctx.lineWidth = 1.8
  ctx.strokeStyle = amber
  ctx.stroke(path)
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.arc(p.x, p.y, 10, 0, Math.PI * 2)
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(p.x, p.y, 3.25, 0, Math.PI * 2)
  ctx.fillStyle = '#0a1c2c'
  ctx.fill()
  ctx.stroke()
  const { width, height } = view
  ctx.font = `bold 10px ${mono}`
  const label = `X ${point.x.toFixed(2)}  Y ${(LIP - point.y).toFixed(2)}  Z ${point.z.toFixed(2)} m`
  const size = ctx.measureText(label).width + 18
  const x = limit(p.x - size / 2, 5, width - size - 5)
  const y = p.y < height / 2 ? p.y + 27 : p.y - 48
  ctx.fillStyle = '#071623e8'
  ctx.beginPath()
  ctx.roundRect(x, y, size, 21, 4)
  ctx.fill()
  ctx.fillStyle = amber
  ctx.font = `bold 10px ${mono}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(label, x + size / 2, y + 11)
}

export function measurements(
  ctx: Painter,
  s: Settings,
  view: Projection,
  camera: Camera,
  surface: Surface,
  probe?: Probe,
) {
  const { width, height } = view
  const compact = width < 500 || height < 240
  const edge = ctx.createLinearGradient(0, 0, width, 0)
  edge.addColorStop(0, '#020b18ce')
  edge.addColorStop(0.18, 'transparent')
  edge.addColorStop(0.82, 'transparent')
  edge.addColorStop(1, '#020b18ce')
  ctx.fillStyle = edge
  // The middle 64% of the bezel gradient is transparent.
  ctx.fillRect(0, 0, width * 0.18, height)
  ctx.fillRect(width * 0.82, 0, width * 0.18, height)
  ruler(ctx, view)
  compass(ctx, view, camera)
  const t = probe?.t ?? 1
  const q = surface.feed(t)
  const sample = probe ? surface.filament(probe.lane, probe.slot)(surface.station(t)) : undefined
  const section = jetSection(s, t, q)
  // Water on a rock slope has no core or air of a free fall, and ends where the rock does.
  const rock = slides(s) ? slopeSection(s)(probe?.lane ?? 0, t) : undefined
  // Every strand arrives at its own speed. Without a pointer it is that of all the water.
  const speed = !rock ? section.speed : probe ? rock.speed : slopeSpeed(s)
  const reached = sample?.z ?? rock?.out ?? surface.landing.distance
  const size = width < 285 ? 10 : compact ? 11 : 13
  const line = compact || height < 304 ? 35 : 39
  const reading = (right: boolean, index: number, label: string, value: string, local = false) => {
    const inset = width < 285 ? 12 : 18
    const x = right ? width - inset : inset,
      y = 16 + line * index
    if (!compact) {
      ctx.fillStyle = '#7ef8ed29'
      ctx.fillRect(x, y + 29, right ? -72 : 72, 0.7)
    }
    ctx.textAlign = right ? 'right' : 'left'
    ctx.textBaseline = 'top'
    ctx.fillStyle = dim
    ctx.font = `bold 10px ${mono}`
    ctx.fillText(label, x, y)
    ctx.fillStyle = probe && local ? amber : cyan
    ctx.font = `600 ${size}px ${mono}`
    ctx.fillText(value, x, y + 12)
  }
  reading(false, 0, 'LIP', `${surface.lip.width.toFixed(2)} m`)
  reading(true, 0, 'FLOW', `${q.toFixed(1)} m³/s`, true)
  if (width > 410 || height > 165) {
    reading(false, 1, 'THROW', `${reached.toFixed(2)} m`, true)
    reading(true, 1, 'SPEED', `${(q ? speed * Math.abs(s.fallDirection) : 0).toFixed(1)} m/s`, true)
  }
  if ((width >= 400 && height >= 194) || (width >= 350 && height >= 260)) {
    reading(
      false,
      2,
      'FLIGHT',
      s.fallDirection ? `${(surface.flight / Math.abs(s.fallDirection)).toFixed(2)} s` : '—',
    )
    reading(true, 2, 'CORE', rock ? '—' : `${Math.round(section.depth * 1000)} mm`, true)
  }
  if (!compact) {
    // The projection measures down from the original lip, even on a low slide.
    const height = rock ? s.slideDrop : LIP
    const drop = sample ? Math.max(0, height - (LIP - sample.y)) : height
    reading(false, 3, 'DROP', `${drop.toFixed(2)} m`, true)
    reading(true, 3, 'AIR', rock ? '—' : `${(section.voidFraction * 100).toFixed(1)}%`, true)
  }
  const y = line * 4 + 30
  if (!compact && height > y + 137) elevations(ctx, surface, width, y, Math.min(63, height - y - 99), probe)
  if (probe) cut(ctx, view, surface, probe)
}
