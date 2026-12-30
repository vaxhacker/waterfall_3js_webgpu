import { contact } from '@4xsimulator/sdk/perspective'
import { capital as seatOf } from '@4xsimulator/sdk/domains'
import { scanned } from '@4xsimulator/sdk/voyages'
import { owner, type Galaxy } from '@4xsimulator/sdk/model'
import {
  captionColor,
  light,
  type Box,
  type LabelHit,
  type Context,
  type Projection,
  type ShipMark,
} from '@4xsimulator/sdk/chart-ink'
import { star, reticle } from '@4xsimulator/sdk/stellar'
import { captions } from '@4xsimulator/sdk/lettering'
import { territories } from '@4xsimulator/sdk/borders'
import { flotillas, lanes } from '@4xsimulator/sdk/routes'
import { quickView } from '@4xsimulator/sdk/peek'

export type { ShipMark } from '@4xsimulator/sdk/chart-ink'
const tau = Math.PI * 2

export interface Layers {
  borders: boolean
  links: boolean
  fleets: boolean
  labels: 'all' | 'key' | 'none'
}
export const defaultLayers: Layers = { borders: true, links: true, fleets: true, labels: 'all' }

export function chart(
  c: Context,
  w: number,
  h: number,
  g: Galaxy,
  points: Projection[],
  selected: number,
  hover: number,
  time: number,
  guides = true,
  glow = true,
  selectedShip = -1,
  hoverShip = -1,
  layers: Layers = defaultLayers,
  reserved: Box[] = [],
  labels: Context | null = c,
  hits: LabelHit[] = [],
): ShipMark[] {
  c.save()
  c.lineJoin = 'round'
  c.setLineDash([])
  const focus = hover >= 0 ? hover : selected
  const pitch = Math.sqrt((w * h * 0.54) / points.length)
  const visible = points
    .map((p, i) => ({ p, i }))
    .filter(({ p }) => p.scale > 0 && p.x > -70 && p.x < w + 70 && p.y > -70 && p.y < h + 70)
  const known = g.systems.map((_, i) => contact(g, i))
  const colonies = g.systems.map((s, i) => (known[i] ? owner(s) : -1))
  const capitals = new Map<number, number>()
  const seats = g.factions.map((_, id) => seatOf(g, id)?.[0])
  const deck = w <= 760 && h >= 600 ? 112 : h > 510 ? 75 : 52
  for (const [id, i] of seats.entries()) if (i !== undefined && known[i]) capitals.set(id, i)
  if (layers.borders) territories(c, g, points, colonies, pitch, w, h)
  const near = lanes(c, g, points, focus, time, selectedShip, layers.links, layers.fleets)
  visible.sort((a, b) => a.p.scale - b.p.scale)
  if (guides)
    for (const { p, i } of visible) {
      const q = p.plane
      if (!q || Math.hypot(q.x - p.x, q.y - p.y) < 6) continue
      const tint = g.systems[i]!.z > 0 ? '#acf0ff' : '#ffcd91'
      c.beginPath()
      c.moveTo(p.x, p.y)
      c.lineTo(q.x, q.y)
      c.strokeStyle = tint + (i === focus ? 'e6' : '62')
      c.lineWidth = 1
      c.stroke()
      c.beginPath()
      c.ellipse(q.x, q.y, 3.4, 1.3, 0, 0, tau)
      c.strokeStyle = tint + '85'
      c.stroke()
    }
  const occupied: Box[] = [...reserved]
  for (const { p, i } of visible) {
    const s = g.systems[i]!
    const active = i === selected || i === hover
    const size = Math.min(9, Math.max(2.6, Math.min(pitch * 0.048, 4.9) * Math.sqrt(p.scale)))
    const r = size * (0.76 + 0.042 * s.planets.length) * (active ? 1.3 : 1)
    const flare = 8.6 * r
    if (glow) c.drawImage(star(s.star), p.x - flare, p.y - flare, 2 * flare, 2 * flare)
    else {
      c.beginPath()
      c.arc(p.x, p.y, r, 0, tau)
      c.fillStyle = light[s.star]
      c.fill()
    }
    const residents = !known[i] ? [] : [...new Set(s.planets.map(world => world.owner).filter(id => id >= 0))]
    const ring = r + 5
    if (residents.length) {
      const arc = tau / residents.length
      residents.forEach((id, k) => {
        c.beginPath()
        c.arc(p.x, p.y, ring, k * arc + 0.05, (k + 1) * arc - 0.05)
        c.strokeStyle = '#060d21ca'
        c.lineWidth = 4
        c.stroke()
        c.strokeStyle = g.factions[id]!.color
        c.lineWidth = 2.3
        c.stroke()
      })
    }
    if (residents.length) {
      const v = g.factions[residents[0]!]!
      const x = p.x - ring - 12,
        y = p.y
      c.save()
      c.translate(x, y)
      c.beginPath()
      c.moveTo(-8, -8)
      c.lineTo(0, -10)
      c.lineTo(8, -8)
      c.lineTo(8, 2)
      c.quadraticCurveTo(8, 7, 0, 11)
      c.quadraticCurveTo(-8, 7, -8, 2)
      c.closePath()
      c.fillStyle = '#0c192b'
      c.fill()
      c.strokeStyle = v.color
      c.lineWidth = 1.6
      c.stroke()
      c.fillStyle = captionColor(v.color)
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.font = 'bold 12px system-ui'
      c.fillText(Array.from(v.emblem)[0] ?? '✦', 0, 0, 14)
      c.restore()
      occupied.push({ x, y, halfWidth: 10, halfHeight: 12 })
    }
    if (scanned(s, g.player)) {
      c.beginPath()
      c.arc(p.x, p.y, ring + 3, -2, -1.14)
      c.strokeStyle = '#bafff0'
      c.lineWidth = 2
      c.stroke()
    }
    if (active) reticle(c, p, ring + 7, i === hover, time)
    const margin = active ? ring + 10 : ring
    occupied.push({ x: p.x, y: p.y, halfWidth: margin, halfHeight: margin })
  }
  const { marks, ships } = layers.fleets
    ? flotillas(c, g, points, w, h, occupied, selectedShip, hoverShip, time)
    : { marks: [] as ShipMark[], ships: new Map<number, Set<number>>() }
  if (labels) {
    hits.length = 0
    captions(
      labels,
      g,
      visible,
      w,
      h,
      deck,
      occupied,
      colonies,
      capitals,
      ships,
      near,
      selected,
      hover,
      layers.labels,
      hits,
    )
    const shipHover = marks.find(m => m.id === hoverShip)
    if (shipHover) quickView(labels, g, shipHover, w, h, deck, -1, hoverShip)
    else if (hover >= 0 && points[hover]) quickView(labels, g, points[hover]!, w, h, deck, hover, -1)
  }
  c.restore()
  return marks
}
