import { LIP } from '../sim/nappe'
import type { Settings } from '../sim/settings'
import { designSurface, fract, type DesignTransit } from './designer-flow'
import type { DesignerBank } from './designer-programs'
import { grid, measurements, type Probe } from './designer-survey'
import { projection, limit, type Camera, type Projection, type Surface, type Pixel } from './designer-view'

const tau = 2 * Math.PI
const seed = (index: number) => fract(Math.sin(751.3 * index + 0.185) * 43758.545)
type Painter = CanvasRenderingContext2D
type Project = Projection['project']

function sheet(ctx: Painter, surface: Surface, view: Projection, pointer?: Pixel) {
  const { width, height, scale, floorAspect, project } = view
  let probe: Probe | undefined
  const count = width < 370 ? 80 : 128
  const steps = width < 370 ? 32 : 42
  const rows = Array.from({ length: steps + 1 }, (_, j) => surface.station(j / steps))
  const paint = ctx.createLinearGradient(0, 0.07 * height, 0, 0.91 * height)
  paint.addColorStop(0, '#47a3bb')
  paint.addColorStop(0.12, '#8affea')
  paint.addColorStop(0.39, '#3ee6ee')
  paint.addColorStop(0.7, '#5482fc')
  paint.addColorStop(0.95, '#7ffff5')
  paint.addColorStop(1, '#2dadf9')
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.globalCompositeOperation = 'lighter'
  const paths = [new Path2D(), new Path2D(), new Path2D()] as const
  const glints = new Path2D(),
    drops = new Path2D(),
    rings = new Path2D(),
    crest = new Path2D()
  // Cross-sections share the projected filament points. Missing points
  // break the line at a gap so open ribbons stay visibly separate.
  const slices = Array.from({ length: Math.floor(steps / 3) }, () => ({ path: new Path2D(), last: -2 }))
  const t = surface.cycles
  const glow = Math.max(0.5, Math.min(1.5, Math.sqrt(surface.lip.unitFlow / 2.5)))
  for (let slot = surface.side ? 4 : 0; slot >= 0; slot--) {
    const size = slot === 0 ? count : Math.round(count * 0.13)
    let joined = false
    for (let i = 0; i <= size; i++) {
      const index = slot * count + i
      const trace = surface.filament(i / size - 0.5, slot)
      const random = seed(index),
        phase = seed(1333 + index)
      const path = paths[slot || random < 0.48 ? 0 : random < 0.86 ? 1 : 2]
      let wet = false,
        x = 0,
        y = 0
      let j = -1
      for (const row of rows) {
        j++
        const point = trace(row)
        const visible = point.cover > 0.07 + 0.71 * phase
        if (visible) {
          const p = project(point)
          if (!slot && j > 0 && !(j % 3)) {
            const section = slices[j / 3 - 1]
            if (section) {
              if (section.last === i - 1) section.path.lineTo(p.x, p.y)
              else section.path.moveTo(p.x, p.y)
              section.last = i
            }
          }
          // Find the nearest projected wet segment, not a screen-space
          // row. The same local station stays selectable through a twist.
          if (pointer && wet) {
            const dx = p.x - x,
              dy = p.y - y
            const u = limit(((pointer.x - x) * dx + (pointer.y - y) * dy) / (dx * dx + dy * dy || 1), 0, 1)
            const distance = (pointer.x - x - u * dx) ** 2 + (pointer.y - y - u * dy) ** 2
            if (distance < (probe?.distance ?? 18 ** 2))
              probe = { lane: i / size - 0.5, t: row.t + (u - 1) / steps, slot, distance }
          }
          if (!row.t) {
            if (joined) crest.lineTo(p.x, p.y)
            else crest.moveTo(p.x, p.y)
            joined = true
            // Headwater strands join the lip tangentially.
            const from = project({ ...point, z: point.z - 1.42, y: point.y + 0.07 })
            path.moveTo(from.x, from.y)
            path.lineTo(p.x, p.y)
          } else if (!wet) path.moveTo(p.x, p.y)
          if (wet) {
            path.lineTo(p.x, p.y)
            const wave = fract(3 * (row.t - t) + phase)
            if (wave < 0.075 && random > 0.21) {
              glints.moveTo(x, y)
              glints.lineTo(p.x, p.y)
            }
            if (row.wobble > 0.01 && random < 0.35 && wave < 0.3) {
              const x1 = p.x + width * row.wobble * (phase - 0.5) * 0.21
              drops.moveTo(x1, p.y)
              drops.lineTo(x1 + (p.x - x) * 0.27, p.y + (p.y - y) * 0.28)
            }
          }
          if (row.t === 1) {
            const foam = fract(phase + t * 0.83)
            const radius = (0.028 + foam * 0.82) * scale * (1 - row.clear * 0.77)
            rings.moveTo(p.x + radius, p.y)
            rings.ellipse(p.x, p.y, radius, radius * floorAspect, 0, 0, tau)
            const height = (1 - foam) * foam * 66 * row.speed * (1 - row.clear * 0.7)
            drops.moveTo(p.x + (phase - 0.5) * height, p.y - height)
            drops.lineTo(p.x + (phase - 0.5) * height + 0.15, p.y - height + 0.78)
          }
          x = p.x
          y = p.y
        } else if (!row.t) joined = false
        wet = visible
      }
    }
  }
  const beam = (path: Path2D, ink: string | CanvasGradient, size: number, alpha: number) => {
    ctx.strokeStyle = ink
    ctx.globalAlpha = Math.min(1, alpha)
    ctx.lineWidth = size
    ctx.stroke(path)
  }
  for (const [i, path] of paths.entries()) {
    const power = (i === 0 ? 0.47 : i === 1 ? 0.92 : 1.41) * glow
    beam(path, '#008ed3', 10, 0.019 * power)
    beam(path, paint, 3.2, 0.087 * power)
    beam(path, paint, 0.82, 0.48 * power)
  }
  for (const { path, last } of slices) if (last >= 0) beam(path, '#acfff7', 0.78, 0.43)
  beam(rings, '#229de9', 4, 0.024)
  beam(rings, '#4ef7ed', 0.74, 0.17)
  beam(crest, '#39ebff', 6, 0.12)
  beam(crest, '#adffef', 1.3, 0.91)
  beam(drops, '#a5e9ff', 0.89, 0.66)
  beam(glints, '#d7fffe', 1, 0.65)
  ctx.globalAlpha = 1
  ctx.globalCompositeOperation = 'source-over'
  return probe
}

/** The gold wire cone remains adjustable with the valve closed. Actual
 * particles use the feed at emission time and disappear at the floor. */
function jet(ctx: Painter, s: Settings, surface: Surface, project: Project, edit: boolean) {
  if (!s.jetSpray && !edit) return
  const { release, duration, trace } = surface.cone()
  if (edit) {
    ctx.lineWidth = 1
    ctx.strokeStyle = '#ffc580c7'
    ctx.setLineDash([4, 3])
    ctx.beginPath()
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j <= 24; j++) {
        const point = trace((i * tau) / 4, 1, (duration * j) / 24)
        if (point.y > LIP) break
        const p = project(point)
        if (!j) ctx.moveTo(p.x, p.y)
        else ctx.lineTo(p.x, p.y)
      }
    }
    ctx.stroke()
    ctx.setLineDash([])
  }
  const level = s.jetSpray * (1 - s.freeze / 100)
  if (!level) return
  ctx.lineWidth = 1.25
  ctx.strokeStyle = '#ffd997df'
  ctx.beginPath()
  for (let i = 0; i < level * 6; i++) {
    const age = fract(surface.seconds / duration + seed(i)) * duration
    if (surface.feed(release, age) < 0.05) continue
    const angle = i * 2.4,
      aperture = seed(i + 307)
    const point = trace(angle, aperture, age)
    if (point.y >= LIP) continue
    const a = project(point),
      b = project(trace(angle, aperture, age + 0.012))
    ctx.moveTo(a.x, a.y)
    ctx.lineTo(b.x, b.y)
  }
  ctx.stroke()
}

export function drawDesigner(
  ctx: Painter,
  s: Settings,
  bank: DesignerBank,
  width: number,
  height: number,
  camera: Camera,
  time: number,
  transit?: DesignTransit,
  pointer?: Pixel,
) {
  const surface = designSurface(s, time, transit)
  const view = projection(width, height, camera)
  ctx.clearRect(0, 0, width, height)
  ctx.save()
  grid(ctx, view)
  const probe = sheet(ctx, surface, view, pointer)
  jet(ctx, s, surface, view.project, bank === 'Spray')
  measurements(ctx, s, view, camera, surface, probe)
  ctx.restore()
  return probe
}
