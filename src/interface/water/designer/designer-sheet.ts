import { fract } from '../../../simulation/water/designer/designer-flow'
import type { filaments, SheetContext } from './designer-filaments'
import type { Probe } from './designer-survey'
import { limit, type Projection, type Surface, type Pixel } from './designer-view'

const seed = (index: number) => fract(Math.sin(751.3 * index + 0.185) * 43758.545)

/** Send the worker projected points and the station samples for their
 * highlights. The simulation tab owns the scene and hit testing. */
export function projectSheet(surface: Surface, view: Projection, pointer?: Pixel) {
  const { width, height, scale, floorAspect, project } = view
  let probe: Probe | undefined
  const count = width < 370 ? 80 : 128
  const steps = width < 370 ? 32 : 42
  const rows = Array.from({ length: steps + 1 }, (_, j) => surface.station(j / steps))
  const glow = Math.max(0.5, Math.min(1.5, Math.sqrt(surface.lip.unitFlow / 2.5)))
  const side = surface.side ? 4 : 0
  const smaller = Math.round(count * 0.13)
  const strands = count + 1 + side * (smaller + 1)
  // Each strand carries two seeds, the headwater tangent and one point
  // per station. A NaN x coordinate marks dry water and breaks a path.
  const points = new Float64Array(strands * (4 + 2 * rows.length))
  let offset = 0
  for (let slot = side; slot >= 0; slot--) {
    const size = slot === 0 ? count : smaller
    for (let i = 0; i <= size; i++) {
      const index = slot * count + i
      const trace = surface.filament(i / size - 0.5, slot)
      const phase = seed(1333 + index)
      points[offset++] = seed(index)
      points[offset++] = phase
      const tangent = offset
      offset += 2
      let wet = false,
        x = 0,
        y = 0
      for (const row of rows) {
        const point = trace(row)
        if (point.cover <= 0.07 + 0.71 * phase) {
          points[offset] = NaN
          offset += 2
          wet = false
          continue
        }
        const p = project(point)
        if (!row.t) {
          const from = project({ ...point, z: point.z - 1.42, y: point.y + 0.07 })
          points[tangent] = from.x
          points[tangent + 1] = from.y
        }
        // The nearest projected wet segment stays selectable through a twist.
        if (pointer && wet) {
          const dx = p.x - x,
            dy = p.y - y
          const u = limit(((pointer.x - x) * dx + (pointer.y - y) * dy) / (dx * dx + dy * dy || 1), 0, 1)
          const distance = (pointer.x - x - u * dx) ** 2 + (pointer.y - y - u * dy) ** 2
          if (distance < (probe?.distance ?? 18 ** 2))
            probe = { lane: i / size - 0.5, t: row.t + (u - 1) / steps, slot, distance }
        }
        points[offset++] = x = p.x
        points[offset++] = y = p.y
        wet = true
      }
    }
  }
  const sheet = { width, height, scale, floorAspect, count, steps, rows, glow, side, smaller, points, t: surface.cycles }
  return { sheet, probe }
}

export type ProjectedSheet = ReturnType<typeof projectSheet>['sheet']

// As with createFilaments, this function must work in an isolated worker.
export function paintSheet(ctx: SheetContext, sheet: ProjectedSheet, layer: typeof filaments) {
  const { width, height, scale, floorAspect, count, steps, rows, glow, side, smaller, points, t } = sheet
  const tau = 2 * Math.PI
  const fract = (n: number) => n - Math.floor(n)
  ctx.clearRect(0, 0, width, height)
  const glints = new Path2D(),
    drops = new Path2D(),
    rings = new Path2D(),
    crest = new Path2D()
  // Cross-sections share the projected filament points. Missing points
  // break the line at a gap so open ribbons stay visibly separate.
  const slices = Array.from({ length: Math.floor(steps / 3) }, () => ({ path: new Path2D(), last: -2 }))
  const wires = layer(ctx, width, height, glow)
  let offset = 0
  for (let slot = side; slot >= 0; slot--) {
    const size = slot === 0 ? count : smaller
    let joined = false
    for (let i = 0; i <= size; i++) {
      const random = points[offset++] ?? 0,
        phase = points[offset++] ?? 0,
        fromX = points[offset++] ?? 0,
        fromY = points[offset++] ?? 0
      const path = wires.group(slot || random < 0.48 ? 0 : random < 0.86 ? 1 : 2)
      let wet = false,
        x = 0,
        y = 0
      let j = -1
      for (const row of rows) {
        j++
        const px = points[offset++] ?? NaN, py = points[offset++] ?? 0
        const visible = !Number.isNaN(px)
        if (visible) {
          if (!slot && j > 0 && !(j % 3)) {
            const section = slices[j / 3 - 1]
            if (section) {
              if (section.last === i - 1) section.path.lineTo(px, py)
              else section.path.moveTo(px, py)
              section.last = i
            }
          }
          if (!row.t) {
            if (joined) crest.lineTo(px, py)
            else crest.moveTo(px, py)
            joined = true
            path.moveTo(fromX, fromY)
            path.lineTo(px, py)
          } else if (!wet) path.moveTo(px, py)
          if (wet) {
            path.lineTo(px, py)
            const wave = fract(3 * (row.t - t) + phase)
            if (wave < 0.075 && random > 0.21) {
              glints.moveTo(x, y)
              glints.lineTo(px, py)
            }
            if (row.wobble > 0.01 && random < 0.35 && wave < 0.3) {
              const x1 = px + width * row.wobble * (phase - 0.5) * 0.21
              drops.moveTo(x1, py)
              drops.lineTo(x1 + (px - x) * 0.27, py + (py - y) * 0.28)
            }
          }
          if (row.t === 1) {
            const foam = fract(phase + t * 0.83)
            const radius = (0.028 + foam * 0.82) * scale * (1 - row.clear * 0.77)
            rings.moveTo(px + radius, py)
            rings.ellipse(px, py, radius, radius * floorAspect, 0, 0, tau)
            const height = (1 - foam) * foam * 66 * row.speed * (1 - row.clear * 0.7)
            drops.moveTo(px + (phase - 0.5) * height, py - height)
            drops.lineTo(px + (phase - 0.5) * height + 0.15, py - height + 0.78)
          }
          x = px
          y = py
        } else if (!row.t) joined = false
        else if (wet) path.end()
        wet = visible
      }
      if (wet) path.end()
    }
  }
  const beam = (path: Path2D, ink: string, size: number, alpha: number) => {
    ctx.strokeStyle = ink
    ctx.globalAlpha = Math.min(1, alpha)
    ctx.lineWidth = size
    ctx.stroke(path)
  }
  // putImageData replaces pixels, so lay the filaments down first.
  // Survey lines and highlights then add to them at full resolution.
  wires.paint(ctx)
  ctx.globalCompositeOperation = 'lighter'
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  for (const { path, last } of slices) if (last >= 0) beam(path, '#acfff7', 0.78, 0.43)
  beam(rings, '#229de9', 4, 0.024)
  beam(rings, '#4ef7ed', 0.74, 0.17)
  beam(crest, '#39ebff', 6, 0.12)
  beam(crest, '#adffef', 1.3, 0.91)
  beam(drops, '#a5e9ff', 0.89, 0.66)
  beam(glints, '#d7fffe', 1, 0.65)
  ctx.globalAlpha = 1
  ctx.globalCompositeOperation = 'source-over'
}
