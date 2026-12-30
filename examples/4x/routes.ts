import { contact } from '@4xsimulator/sdk/perspective'
import {
  captionColor,
  type Box,
  type Context,
  type Point,
  type Projection,
  type ShipMark,
} from '@4xsimulator/sdk/chart-ink'
import type { Fleet, Galaxy } from '@4xsimulator/sdk/model'
import { reticle } from '@4xsimulator/sdk/stellar'

function stroke(c: Context, color: string, width: number) {
  c.strokeStyle = color
  c.lineWidth = width
  c.stroke()
}

// Leave a small opening around the star so several lanes meet cleanly.
function link(c: Context, a: Point, b: Point) {
  const dx = b.x - a.x,
    dy = b.y - a.y
  const gap = Math.min(0.25, 9 / Math.hypot(dx, dy))
  c.moveTo(a.x + dx * gap, a.y + dy * gap)
  c.lineTo(b.x - dx * gap, b.y - dy * gap)
}

// Chevrons show direction even with animation off. Dashes flow, but ship
// positions change only when the simulation resolves a jump.
function order(c: Context, a: Point, b: Point, tint: string, active: boolean, both: boolean, time: number) {
  const dx = b.x - a.x,
    dy = b.y - a.y
  const span = Math.hypot(dx, dy)
  if (span < 2) return
  const gap = Math.min(12, span / 5)
  c.save()
  c.translate(a.x, a.y)
  c.rotate(Math.atan2(dy, dx))
  if (both) c.translate(0, 3)
  c.beginPath()
  c.moveTo(gap, 0)
  c.lineTo(span - gap, 0)
  stroke(c, '#030a1cdb', active ? 6 : 4.5)
  c.setLineDash([7, 5])
  c.lineDashOffset = -(time * 12) % 12
  stroke(c, tint, active ? 3 : 2)
  c.setLineDash([])
  if (span >= 42) {
    c.translate(span * 0.6, 0)
    c.beginPath()
    c.moveTo(-3, -4)
    c.lineTo(2, 0)
    c.lineTo(-3, 4)
    stroke(c, '#041124', 4.5)
    stroke(c, active ? '#fff1c5' : tint, 2)
  }
  c.restore()
}

export function lanes(
  c: Context,
  g: Galaxy,
  points: Projection[],
  focus: number,
  time: number,
  selectedShip: number,
  showLinks = true,
  showOrders = true,
) {
  const near = new Set<number>()
  c.save()
  c.lineCap = 'round'
  c.beginPath()
  for (const [a, b] of g.links) {
    const u = points[a]!,
      v = points[b]!
    if (u.scale <= 0 || v.scale <= 0) continue
    if (a === focus || b === focus) near.add(a === focus ? b : a)
    else if (showLinks) link(c, u, v)
  }
  if (showLinks) {
    stroke(c, '#04102588', 3.2)
    stroke(c, '#a5d6fa80', 1.15)
  }
  if (near.size) {
    c.beginPath()
    for (const i of near) link(c, points[focus]!, points[i]!)
    stroke(c, '#031926a6', 6)
    stroke(c, '#4df7dc45', 4)
    stroke(c, '#a9ffefed', 1.5)
  }

  if (!showOrders) {
    c.restore()
    return near
  }
  // A directed leg is shared by all fleets making the same jump. Give
  // selected orders precedence and split oncoming traffic into two tracks.
  const legs = new Map<number, Fleet>()
  const n = points.length
  for (const f of g.fleets) {
    if (!contact(g, f.at)) continue
    if (f.id !== selectedShip && f.owner !== g.player && f.at !== focus) continue
    let from = f.at
    for (const to of f.path) {
      const key = from * n + to
      if (f.id === selectedShip) legs.delete(key)
      if (!legs.has(key) && points[from]!.scale > 0 && points[to]!.scale > 0) legs.set(key, f)
      from = to
    }
  }
  for (const [key, f] of legs) {
    const from = Math.floor(key / n),
      to = key % n
    const tint = captionColor(g.factions[f.owner]!.color)
    order(c, points[from]!, points[to]!, tint, f.id === selectedShip, legs.has(to * n + from), time)
  }
  c.restore()
  return near
}

const probe = [
  [0, -8],
  [6, 0],
  [0, 8],
  [-6, 0],
] as const
const miner = [
  [-6, -7],
  [-2, -7],
  [-2, -3],
  [2, -3],
  [2, -7],
  [6, -7],
  [6, 3],
  [3, 7],
  [-3, 7],
  [-6, 3],
] as const
const fighter = [
  [9, 0],
  [-7, -6],
  [-5, -1],
  [-5, 1],
  [-7, 6],
] as const

function vessel(c: Context, x: number, y: number, f: Fleet, tint: string, angle: number) {
  c.save()
  c.translate(x, y)
  if (!f.science && !f.mining) c.rotate(angle)
  c.beginPath()
  for (const [u, v] of f.mining ? miner : f.science ? probe : fighter) c.lineTo(u, v)
  c.closePath()
  stroke(c, '#020919', 4)
  c.fillStyle = tint
  c.fill()
  stroke(c, '#e9fcffdb', 1)
  c.fillStyle = '#09172d'
  if (f.mining) {
    c.fillRect(-6, 0, 12, 2)
    c.fillRect(-2, 3, 4, 2)
  } else if (f.science) {
    c.beginPath()
    c.arc(0, 0, 3.4, 0, Math.PI * 2)
    c.fill()
    c.fillStyle = '#f1ffff'
    c.fillRect(-1.5, -1.5, 3, 3)
  } else {
    c.beginPath()
    c.moveTo(-6, -2.5)
    c.lineTo(5, 0)
    c.lineTo(-6, 2.5)
    c.fill()
  }
  c.restore()
}

const slots = [
  [18, -17],
  [-18, -21],
  [19, 17],
  [-19, 21],
  [27, 0],
  [0, -28],
  [0, 28],
  [-28, 0],
] as const

// Use a consistent order around each star. In dense clusters, keep the
// least crowded spot rather than suppressing a selectable ship.
function berth(p: Point, w: number, h: number, occupied: Box[]) {
  let best = Infinity,
    spot = p
  // At a corner, only one quadrant may fit. Fold the other three
  // diagonal slots inward to keep all four markers individually pickable.
  const corner = Math.min(p.x, w - p.x) < 31 && Math.min(p.y, h - p.y) < 31
  for (const [dx, dy] of slots) {
    let x = p.x + dx,
      y = p.y + dy
    if (corner && dx && dy) {
      if (x < 10 || x > w - 10) x = p.x - Math.sign(dx) * 40
      if (y < 10 || y > h - 10) y = p.y - Math.sign(dy) * 41
    }
    if (x < 10 || y < 10 || x > w - 10 || y > h - 10) continue
    let score = 0
    for (const b of occupied) {
      if (b.x === p.x && b.y === p.y) continue
      const u = Math.abs(b.x - x),
        v = Math.abs(b.y - y)
      const room = Math.max(u - b.halfWidth, v - b.halfHeight)
      if (room < 10) score += 10 - room
      if (u < 8 && v < 8) score += 100
    }
    if (!score) return { x, y }
    if (score < best) {
      best = score
      spot = { x, y }
    }
  }
  return spot
}

export function flotillas(
  c: Context,
  g: Galaxy,
  points: Projection[],
  w: number,
  h: number,
  occupied: Box[],
  selectedShip: number,
  hoverShip: number,
  time: number,
) {
  const marks: ShipMark[] = []
  const ships = new Map<number, Set<number>>()
  const groups = new Map<number, Fleet[]>()
  for (const f of g.fleets) {
    if (!contact(g, f.at)) continue
    const group = groups.get(f.at)
    if (group) group.push(f)
    else groups.set(f.at, [f])
  }
  c.save()
  for (const [at, group] of groups) {
    const p = points[at]!
    if (p.scale <= 0 || p.x < 0 || p.x > w || p.y < 0 || p.y > h) continue
    ships.set(at, new Set(group.map(f => f.owner)))
    // Keep the second click on the same marker. Only promote a selected
    // ship if it would otherwise be part of the overflow count.
    const selected = group.findIndex(f => f.id === selectedShip)
    if (selected >= 4) group[3] = group[selected]!
    for (const [index, f] of group.entries()) {
      if (index >= 4) break
      const { x, y } = berth(p, w, h, occupied)
      const dest = points[f.path[0] ?? -1]
      const angle = dest && dest.scale > 0 ? Math.atan2(dest.y - p.y, dest.x - p.x) : -0.8
      vessel(c, x, y, f, captionColor(g.factions[f.owner]!.color), angle)
      if (f.id === selectedShip || f.id === hoverShip) reticle(c, { x, y }, 10, f.id === hoverShip, time)
      marks.push({ id: f.id, x, y })
      occupied.push({ x, y, halfWidth: 10, halfHeight: 10 })
      if (index === 3 && group.length > 4) {
        const extra = '+' + (group.length - 4)
        c.font = 'bold 11px system-ui'
        c.textAlign = 'center'
        c.textBaseline = 'middle'
        const halfWidth = c.measureText(extra).width / 2 + 2
        const left = (x < p.x && x > 11 + 2 * halfWidth) || x + 11 + 2 * halfWidth > w
        const tx = x + (left ? -1 : 1) * (11 + halfWidth)
        c.strokeStyle = '#020919'
        c.lineWidth = 3
        c.strokeText(extra, tx, y)
        c.fillStyle = '#fff'
        c.fillText(extra, tx, y)
        occupied.push({ x: tx, y, halfWidth, halfHeight: 8 })
      }
    }
  }
  c.restore()
  return { marks, ships }
}
