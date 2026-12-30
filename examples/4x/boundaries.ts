import { contact, commands } from '@4xsimulator/sdk/perspective'
import { corridor } from '@4xsimulator/sdk/caravans'
import { owner, type Galaxy } from '@4xsimulator/sdk/model'
import type { MapCamera, Point } from '@4xsimulator/sdk/navigation'

type Context = CanvasRenderingContext2D
type Projection = Point & { scale: number }
// The neighbour across the edge arriving at this vertex, or -1 at the chart rim.
type Vertex = Point & { neighbour: number }

function district(p: Point, sites: Point[]) {
  let polygon: Vertex[] = [
    { x: 0, y: 0, neighbour: -1 },
    { x: 1, y: 0, neighbour: -1 },
    { x: 1, y: 1, neighbour: -1 },
    { x: 0, y: 1, neighbour: -1 },
  ]
  // Keep the half-plane on our side of each perpendicular bisector.
  for (const [j, q] of sites.entries()) {
    const dx = q.x - p.x,
      dy = q.y - p.y
    if (!dx && !dy) continue
    const mid = ((p.x + q.x) * dx + (p.y + q.y) * dy) / 2
    const clipped: Vertex[] = []
    let a = polygon[polygon.length - 1]!
    let da = a.x * dx + a.y * dy - mid
    for (const b of polygon) {
      const db = b.x * dx + b.y * dy - mid
      if (da > 0 !== db > 0) {
        const t = da / (da - db)
        clipped.push({
          x: a.x + t * (b.x - a.x),
          y: a.y + t * (b.y - a.y),
          neighbour: da > 0 ? j : b.neighbour,
        })
      }
      if (db <= 0) clipped.push(b)
      a = b
      da = db
    }
    polygon = clipped
    if (!polygon.length) break
  }
  return polygon
}

// Draft edits and turns can replace the entire galaxy. Only moving the sites
// changes the tessellation. Project it afresh for zoom, tilt and canvas resize.
const charts = new WeakMap<MapCamera, { sites: Point[]; cells: Vertex[][] }>()
function districts(map: MapCamera, g: Galaxy) {
  const chart = charts.get(map)
  if (
    chart &&
    chart.sites.length === g.systems.length &&
    chart.sites.every((p, i) => p.x === g.systems[i]!.x && p.y === g.systems[i]!.y)
  )
    return chart.cells
  const sites = g.systems.map(({ x, y }) => ({ x, y }))
  const cells = sites.map(p => district(p, sites))
  charts.set(map, { sites, cells })
  return cells
}

export function drawBorders(
  c: Context,
  g: Galaxy,
  map: MapCamera,
  preview: ReadonlySet<number>,
  brush: number,
) {
  const cells = districts(map, g)
  const claims = g.systems.map((s, i) =>
    preview.has(i) ? (brush === -2 ? owner(s) : brush) : contact(g, i) ? (s.claim ?? owner(s)) : -1,
  )
  c.save()
  c.lineJoin = 'round'
  c.lineCap = 'round'
  c.setLineDash([])
  for (const [i, cell] of cells.entries()) {
    const draft = preview.has(i)
    const id = claims[i]!
    const neutral = id < 0
    if (cell.length < 3 || (neutral && !draft && (g.systems[i]!.claim !== -1 || !contact(g, i)))) continue
    const points = cell.map(({ x, y }) => map.project({ x, y, z: 0 }))
    if (points.some(p => p.scale <= 0)) continue
    const color = g.factions[id]?.color ?? '#b8cce0'
    c.save()
    c.beginPath()
    for (const p of points) c.lineTo(p.x, p.y)
    c.closePath()
    c.fillStyle = color + (draft ? '59' : neutral ? '0d' : '26')
    c.fill()
    c.clip()
    // Stroke just the inside of each national frontier, so adjoining realms
    // retain both colours and a continuous realm has no internal divisions.
    c.beginPath()
    let a = points[points.length - 1]!
    for (const [j, b] of points.entries()) {
      const other = cell[j]!.neighbour
      if (draft || neutral || claims[other] !== id) {
        c.moveTo(a.x, a.y)
        c.lineTo(b.x, b.y)
      }
      a = b
    }
    c.lineWidth = draft ? 10 : 7
    c.strokeStyle = color + (neutral ? '24' : '48')
    c.stroke()
    if (draft || neutral) c.setLineDash(draft ? [6, 3] : [2, 5])
    c.lineWidth = draft ? 4 : 2.8
    c.strokeStyle = draft ? '#fff1b2' : color + (neutral ? 'a0' : 'de')
    c.stroke()
    if (!draft && !neutral) {
      c.lineWidth = 1.1
      c.strokeStyle = '#fff4cb92'
      c.stroke()
    }
    c.restore()
  }
  c.restore()
}

// A uniform fraction along a 3D lane does not in general occupy that
// fraction of its screen length. Both cameras return inverse depth as scale.
function along(a: Projection, b: Projection, fraction: number): Projection {
  const scale = 1 / ((1 - fraction) / a.scale + fraction / b.scale)
  const t = (fraction * scale) / b.scale
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, scale }
}

function tradeLanes(c: Context, g: Galaxy, points: Projection[]) {
  for (const [i, f] of g.factions.entries()) {
    const line = f.caravan
    if (f.extinct || !line || (!commands(g, i) && line.partner !== g.player)) continue
    const { path, risk, issue, months } = corridor(g, i, line.partner)
    if (issue) continue
    const progress = ((path.length - 1) * line.progress) / months
    for (let k = 1; k < path.length; k++) {
      const from = path[k - 1]!,
        to = path[k]!
      const a = points[from]!,
        b = points[to]!
      if (a.scale <= 0 || b.scale <= 0) continue
      // Risk belongs to a system. Colour the half of the lane it patrols.
      const mid = along(a, b, 0.5)
      for (const [at, p] of [
        [from, a],
        [to, b],
      ] as const) {
        // The trading overlay sits above the star and its ownership rings.
        const distance = Math.hypot(p.x - mid.x, p.y - mid.y)
        if (distance < 4) continue
        const gap = Math.min(0.5, 14 / distance)
        const exposed = risk.includes(at)
        c.beginPath()
        c.moveTo(mid.x, mid.y)
        c.lineTo(p.x + (mid.x - p.x) * gap, p.y + (mid.y - p.y) * gap)
        c.setLineDash([])
        c.strokeStyle = '#061428b0'
        c.lineWidth = 5.5
        c.stroke()
        if (exposed) c.setLineDash([4, 5])
        c.strokeStyle = exposed ? '#ff9365' : '#6efad9'
        c.lineWidth = 2.6
        c.stroke()
      }
      c.setLineDash([])
      if (progress > k - 1 && progress < k) {
        const p = along(a, b, progress - (k - 1))
        if (Math.min(Math.hypot(p.x - a.x, p.y - a.y), Math.hypot(p.x - b.x, p.y - b.y)) < 12) continue
        c.save()
        c.translate(p.x, p.y)
        c.rotate(Math.PI / 4)
        c.fillStyle = '#ffe39a'
        c.strokeStyle = '#291626'
        c.lineWidth = 1.5
        c.fillRect(-4, -4, 8, 8)
        c.strokeRect(-4, -4, 8, 8)
        c.restore()
      }
    }
  }
}

// A gilded envelope, silk rudder and suspended lantern gondola. Keep the
// gondola below the hull when the packet turns to sail west.
function packet(c: Context, p: Projection, heading: number, color: string) {
  c.save()
  c.translate(p.x, p.y)
  c.rotate(heading)
  const size = Math.max(0.8, Math.min(1.45, Math.sqrt(p.scale)))
  c.scale(size, Math.cos(heading) < 0 ? -size : size)
  const ink = '#0d1026'
  c.beginPath()
  c.moveTo(-9, 0)
  c.lineTo(-16, -7)
  c.lineTo(-15, -1)
  c.lineTo(-17, 4)
  c.lineTo(-9, 2)
  c.closePath()
  c.fillStyle = color
  c.lineWidth = 2.5
  c.strokeStyle = ink
  c.stroke()
  c.fill()
  c.lineWidth = 0.8
  c.strokeStyle = '#ffdfa1'
  c.stroke()

  c.beginPath()
  c.moveTo(-7, 2)
  c.lineTo(-4, 8)
  c.lineTo(4, 8)
  c.lineTo(7, 2)
  c.strokeStyle = '#f8d897'
  c.stroke()
  c.beginPath()
  c.moveTo(-6, 7)
  c.lineTo(6, 7)
  c.lineTo(3, 11)
  c.lineTo(-3, 11)
  c.closePath()
  c.lineWidth = 2
  c.strokeStyle = ink
  c.stroke()
  c.fillStyle = '#ffbf67'
  c.fill()
  c.fillStyle = '#fff8cf'
  c.fillRect(-2, 7.5, 4, 1.5)

  const silk = c.createLinearGradient(0, -7, 0, 6)
  silk.addColorStop(0, '#fff6c9')
  silk.addColorStop(0.45, color)
  silk.addColorStop(1, '#231937')
  c.beginPath()
  c.ellipse(0, -1, 13, 6, 0, 0, Math.PI * 2)
  c.strokeStyle = ink
  c.lineWidth = 3.6
  c.stroke()
  c.fillStyle = silk
  c.fill()
  c.lineWidth = 1
  c.strokeStyle = '#ffe6a8'
  c.stroke()
  c.beginPath()
  for (const x of [-5, 5]) {
    c.moveTo(x, -6.4)
    c.quadraticCurveTo(x * 1.65, -1, x, 4.4)
  }
  c.moveTo(-12, -1)
  c.quadraticCurveTo(0, 2.5, 12, -1)
  c.stroke()
  c.fillStyle = '#fffbe0'
  c.fillRect(12, -2.5, 3, 3)
  c.restore()
}

export function drawRoutes(c: Context, g: Galaxy, points: Projection[], trade: boolean) {
  c.save()
  c.lineCap = 'round'
  c.lineJoin = 'round'
  c.setLineDash([])
  if (trade) tradeLanes(c, g, points)
  const moorings = new Map<number, number>()
  for (const f of g.factions) {
    const ship = f.airship
    if (!ship || f.extinct || (!g.observer && f !== g.factions[g.player] && ship.host !== g.player)) continue
    const a = points[ship.at]!
    if (a.scale <= 0) continue
    const b = points[ship.path[0] ?? -1]
    if (b && ship.elapsed) {
      if (b.scale <= 0) continue
      const p = along(a, b, ship.elapsed / ship.months)
      packet(c, p, Math.atan2(b.y - a.y, b.x - a.x), f.color)
    } else {
      // At a port, tether packets above their star, clear of the fleet icons.
      const slot = moorings.get(ship.at) ?? 0
      moorings.set(ship.at, slot + 1)
      const p = { x: a.x, y: a.y - 31 - slot * 22, scale: Math.min(a.scale, 1) }
      c.beginPath()
      c.moveTo(a.x, a.y - 10)
      c.lineTo(p.x, p.y + 8)
      c.strokeStyle = '#ffe0ada3'
      c.lineWidth = 1.2
      c.stroke()
      packet(c, p, b && b.x < a.x ? Math.PI : 0, f.color)
    }
  }
  c.restore()
}
