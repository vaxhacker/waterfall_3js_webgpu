import { captionColor, type Context, type Point, type Projection } from '@4xsimulator/sdk/chart-ink'
import type { Galaxy } from '@4xsimulator/sdk/model'

// Each vertex remembers the system across the incoming edge. The outer rim
// faces empty sky. Splitting an existing edge preserves its neighbour.
type Vertex = Point & { across: number }
const rim = Array.from({ length: 40 }, (_, i) => {
  const angle = (i * Math.PI) / 20
  return { x: Math.cos(angle), y: Math.sin(angle) }
})

function territory(i: number, points: Projection[], radius: number) {
  const p = points[i]!
  let cell: Vertex[] = rim.map(v => ({ x: v.x * radius, y: v.y * radius, across: -1 }))
  for (let j = 0; j < points.length; j++) {
    const q = points[j]!
    if (i === j || q.scale <= 0) continue
    const dx = q.x - p.x,
      dy = q.y - p.y
    const half = (dx * dx + dy * dy) / 2
    if (half >= 2 * radius * radius) continue
    // Two stars can coincide when the chart tilts. Keep the one drawn on top.
    if (half < 1e-8) {
      if (q.scale > p.scale || (q.scale === p.scale && j > i)) return []
      continue
    }
    // Clip to the near side of every bisector, including unclaimed stars.
    const inside: Vertex[] = []
    let a = cell[cell.length - 1]!
    let da = dx * a.x + dy * a.y - half
    for (const b of cell) {
      const db = dx * b.x + dy * b.y - half
      if (da > 0 !== db > 0) {
        const t = da / (da - db)
        inside.push({
          x: a.x + (b.x - a.x) * t,
          y: a.y + (b.y - a.y) * t,
          across: da > 0 ? j : b.across,
        })
      }
      if (db <= 0) inside.push(b)
      a = b
      da = db
    }
    cell = inside
  }
  return cell
}

export function territories(
  c: Context,
  g: Galaxy,
  points: Projection[],
  colonies: number[],
  pitch: number,
  w: number,
  h: number,
) {
  // Use one radius so both sides of a shared edge meet at the same distance.
  // Cap the contribution of stars passing close to the flight camera.
  let scale = 0,
    count = 0
  for (const p of points) {
    if (p.scale <= 0) continue
    scale += Math.min(4, p.scale)
    count++
  }
  if (!count) return
  const radius = Math.min(160, Math.max(18, (0.77 * pitch * scale) / count))
  const realms = new Map<number, { area: Path2D; outline: Path2D }>()
  c.save()
  for (let i = 0; i < points.length; i++) {
    const id = colonies[i]!
    const p = points[i]!
    if (id < 0 || p.scale <= 0 || p.x < -radius || p.y < -radius || p.x > w + radius || p.y > h + radius)
      continue
    const cell = territory(i, points, radius)
    const last = cell.at(-1)
    if (!last) continue
    let realm = realms.get(id)
    if (!realm) {
      realm = { area: new Path2D(), outline: new Path2D() }
      realms.set(id, realm)
    }
    const field = new Path2D()
    field.moveTo(p.x + last.x, p.y + last.y)
    realm.outline.moveTo(p.x + last.x, p.y + last.y)
    for (const v of cell) {
      const x = p.x + v.x,
        y = p.y + v.y
      field.lineTo(x, y)
      if (colonies[v.across] === id) realm.outline.moveTo(x, y)
      else realm.outline.lineTo(x, y)
    }
    field.closePath()
    realm.area.addPath(field)
    const color = g.factions[id]!.color
    const halo = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, radius)
    halo.addColorStop(0, color + '49')
    halo.addColorStop(0.5, color + '16')
    halo.addColorStop(1, color + '00')
    c.fillStyle = halo
    c.fill(field)
  }
  // Keep each luminous stroke on its own side of the frontier so both
  // banners stay visible where two empires meet.
  c.lineJoin = c.lineCap = 'round'
  for (const [id, { area, outline }] of realms) {
    const color = g.factions[id]!.color
    c.save()
    c.fillStyle = color + '14'
    c.fill(area)
    c.clip(area)
    c.lineWidth = Math.min(22, radius * 0.36)
    c.strokeStyle = color + '12'
    c.stroke(outline)
    c.lineWidth = 6
    c.strokeStyle = color + '2b'
    c.stroke(outline)
    c.lineWidth = 2.2
    c.strokeStyle = captionColor(color)
    c.globalAlpha *= 0.67
    c.stroke(outline)
    c.restore()
  }
  c.restore()
}
