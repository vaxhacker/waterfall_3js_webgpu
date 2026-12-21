import { jetSection, LIP } from '../sim/nappe'
import type { Settings } from '../sim/settings'
import { limit, type Camera, type Pixel, type Point, type Projection, type Surface } from './designer-view'

type Painter = CanvasRenderingContext2D
export type Probe = { lane: number; t: number; slot: number; distance: number }
const cyan = '#8cedff'
const amber = '#ffcb82'
const dim = '#83abba'
const mono = 'ui-monospace, monospace'

function edge(ctx: Painter, a: Pixel, b: Pixel) {
  ctx.moveTo(a.x, a.y)
  ctx.lineTo(b.x, b.y)
}

/** The inspection volume is in metres, independent of the screen size.
 * One centreline follows the brink and another measures forward throw. */
export function grid(ctx: Painter, view: Projection) {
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
  ctx.font = `10px ${mono}`
  for (let i = 0; i <= 32; i++) {
    const p = at(-5, 0, i / 5)
    const main = i % 5 === 0 || i === 32
    ctx.fillStyle = main ? '#8ec7d8' : '#67a9c994'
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

function ruler(ctx: Painter, view: Projection) {
  const { scale, width, height, cx } = view
  const step = scale < 15 ? 5 : scale < 26 ? 2 : scale > 97 ? 0.5 : 1
  const pitch = (step * scale) / 5
  const margin = width > 480 ? 110 : 72
  ctx.font = `10px ${mono}`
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

function compass(ctx: Painter, view: Projection, camera: Camera) {
  const { project, scale, width, height } = view
  const x = width < 420 ? 35 : 49,
    y = height - 36
  const anchor = project({ x: 0, y: 0, z: 0 })
  ctx.lineWidth = 1.25
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `bold 10px ${mono}`
  const axis = (key: string, color: string, point: Point) => {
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
  ctx.fillText(
    `${Math.round(camera.yaw)}°  /  ${Math.round(camera.pitch)}°     ${camera.zoom.toFixed(2)}×`,
    width / 2,
    height - 10,
  )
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
  ctx.fillRect(0, 0, width, height)
  ruler(ctx, view)
  compass(ctx, view, camera)
  const t = probe?.t ?? 1
  const q = surface.feed(t)
  const sample = probe ? surface.filament(probe.lane, probe.slot)(surface.station(t)) : undefined
  const section = jetSection(s, t, q)
  const size = compact ? 11 : 13
  const line = compact ? 35 : 44
  const reading = (right: boolean, index: number, label: string, value: string, local = false) => {
    const x = right ? width - 18 : 18,
      y = 16 + line * index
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
    reading(false, 1, 'THROW', `${(sample?.z ?? surface.landing.distance).toFixed(2)} m`, true)
    reading(true, 1, 'SPEED', `${(q ? section.speed * Math.abs(s.fallDirection) : 0).toFixed(1)} m/s`, true)
  }
  if (width >= 400 && height >= 194) {
    reading(
      false,
      2,
      'FLIGHT',
      s.fallDirection ? `${(surface.flight / Math.abs(s.fallDirection)).toFixed(2)} s` : '—',
    )
    reading(true, 2, 'CORE', `${Math.round(section.depth * 1000)} mm`, true)
  }
  if (!compact) {
    reading(false, 3, 'DROP', `${(sample?.y ?? LIP).toFixed(2)} m`, true)
    reading(true, 3, 'AIR', `${(section.voidFraction * 100).toFixed(1)}%`, true)
  }
  if (probe) cut(ctx, view, surface, probe)
}
