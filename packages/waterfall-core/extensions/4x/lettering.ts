import { contact } from '@4xsimulator/sdk/perspective'
import {
  captionColor,
  elide,
  type Box,
  type LabelHit,
  type Context,
  type Projection,
} from '@4xsimulator/sdk/chart-ink'
import { territorialTitle } from '@4xsimulator/sdk/domains'
import type { Galaxy } from '@4xsimulator/sdk/model'

const directions = [
  [0, 1],
  [0, -1],
  [1, 0],
  [-1, 0],
  [1, 1],
  [-1, 1],
  [1, -1],
  [-1, -1],
] as const

// Try a direct caption first. An offset label must also have an unobstructed
// line back to the star, including after lower priority names are placed.
function place(
  p: Projection,
  w: number,
  bottom: number,
  occupied: Box[],
  halfWidth: number,
  halfHeight: number,
  radius: number,
  major: boolean,
) {
  const clear = (x: number, y: number, rx: number, ry: number) =>
    !occupied.some(b => Math.abs(b.x - x) < b.halfWidth + rx && Math.abs(b.y - y) < b.halfHeight + ry)
  for (const [dx, dy] of directions) {
    if (dx && dy && !major) break
    const gap = major ? (w < 560 ? 5 : 11) : dx ? 8 : 0
    const margin = radius + gap
    // Slide along the map edge while keeping the star over the text.
    const x = Math.round(
      dx ? p.x + dx * (margin + halfWidth) : Math.max(halfWidth + 6, Math.min(p.x, w - 6 - halfWidth)),
    )
    const y = Math.round(p.y + dy * (margin + halfHeight))
    if (x - halfWidth < 5 || x + halfWidth > w - 5 || y - halfHeight < 66 || y + halfHeight > bottom) continue
    if (!clear(x, y, halfWidth, halfHeight)) continue
    if (gap) {
      const mid = radius + gap / 2
      const cx = p.x + dx * mid,
        cy = p.y + dy * mid
      const rx = (Math.abs(dx) * gap) / 2 + 1,
        ry = (Math.abs(dy) * gap) / 2 + 1
      if (!clear(cx, cy, rx, ry)) continue
      occupied.push({ x: cx, y: cy, halfWidth: rx, halfHeight: ry })
    }
    occupied.push({ x, y, halfWidth, halfHeight })
    return { x, y, dx, dy, gap, halfWidth, halfHeight }
  }
}

export function captions(
  c: Context,
  g: Galaxy,
  visible: { p: Projection; i: number }[],
  w: number,
  h: number,
  deck: number,
  occupied: Box[],
  colonies: number[],
  capitals: Map<number, number>,
  ships: Map<number, Set<number>>,
  near: Set<number>,
  selected: number,
  hover: number,
  density: 'all' | 'key' | 'none',
  hits: LabelHit[],
) {
  if (density === 'none') return
  const priority = (i: number) => {
    if (i === hover) return 100
    if (i === selected) return 90
    if (capitals.get(colonies[i]!) === i) return 80
    if (ships.has(i)) return 70
    if (near.has(i)) return 60
    if (colonies[i]! >= 0) return 50
    const s = g.systems[i]!
    return s.surveyed.includes(g.player) ? 40 : g.observer ? s.planets.length : 0
  }
  const limit = Math.max(5, Math.floor((w * h) / 32000))
  const small = '700 11px system-ui'
  let count = 0
  c.save()
  c.lineJoin = 'round'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  for (const { p, i } of visible.slice().sort((a, b) => priority(b.i) - priority(a.i) || a.i - b.i)) {
    if (p.x < 6 || p.x > w - 6 || p.y < 0 || p.y > h) continue
    const active = i === selected || i === hover
    const id = colonies[i]!
    const capital = capitals.get(id) === i
    const major = active || capital
    if (!active && density === 'key' && id < 0) continue
    if (!major && count >= limit * Math.max(1, p.scale)) continue
    const s = g.systems[i]!
    const faction = g.factions[id]
    const known = contact(g, i)
    let name = known ? elide(s.name, active ? 24 : 16) : '?'
    let detail = faction
      ? capital
        ? '♛ ' + elide(faction.name, 19).toUpperCase()
        : elide(territorialTitle(g, i, id), 23)
      : active && known
        ? s.planets.length + (s.planets.length === 1 ? ' PLANET' : ' PLANETS')
        : ''
    const font =
      w < 520 && major
        ? '700 13px system-ui'
        : active
          ? '700 15px system-ui'
          : capital
            ? '700 14px system-ui'
            : '550 12.5px system-ui'
    c.font = font
    let nameWidth = c.measureText(name).width
    c.font = small
    const width = detail ? Math.max(nameWidth, c.measureText(detail).width) : nameWidth
    // The projected halo grows as the camera moves in. Start the leader
    // just outside the actual selection ring, even at maximum zoom.
    const halo = occupied.find(b => b.x === p.x && b.y === p.y)
    const radius = Math.max((halo?.halfWidth ?? 0) + 2, ships.has(i) ? 16 : 12)
    const fit = (size: number) =>
      place(
        p,
        w,
        h - deck - 6,
        occupied,
        Math.ceil(size / 2) + (w < 520 ? 3 : 6),
        detail ? 19 : w < 520 ? 9 : 11,
        radius,
        major,
      )
    let spot = fit(width)
    if (!spot && (detail || name.length > 12)) {
      detail = ''
      name = (capital && w >= 520 ? '♛ ' : '') + elide(name, 12)
      c.font = font
      nameWidth = c.measureText(name).width
      spot = fit(nameWidth)
    }
    if (!spot) continue
    hits.push({ system: i, x: spot.x, y: spot.y, halfWidth: spot.halfWidth - 2, halfHeight: spot.halfHeight })
    count++
    const { x, y, dx, dy, gap } = spot
    const accent = faction ? captionColor(faction.color) : '#86f8de'
    if (gap) {
      c.beginPath()
      c.moveTo(p.x + dx * radius, p.y + dy * radius)
      c.lineTo(p.x + dx * (radius + gap), p.y + dy * (radius + gap))
      c.lineWidth = 1
      c.strokeStyle = active ? '#86f8debc' : '#bdd4eb99'
      c.stroke()
    }
    // A feathered strip lifts the two lines over lanes and bright nebulae.
    if (major) {
      const r = (detail ? width : nameWidth) / 2 + 5
      const band = c.createLinearGradient(x - r, y, x + r, y)
      band.addColorStop(0, '#050e2000')
      band.addColorStop(0.21, '#050e20a8')
      band.addColorStop(0.79, '#050e20a8')
      band.addColorStop(1, '#050e2000')
      c.fillStyle = band
      c.fillRect(x - r, y - (detail ? 18 : 10), 2 * r, detail ? 36 : 20)
    }
    c.lineWidth = 3.5
    c.strokeStyle = '#040b1af0'
    c.font = font
    const baseline = detail ? y - 8 : y
    c.strokeText(name, x, baseline)
    c.fillStyle =
      i === hover
        ? '#ffd995'
        : active
          ? '#a6ffed'
          : capital
            ? '#fff9ef'
            : faction
              ? accent
              : near.has(i)
                ? '#d2fff8'
                : '#c5d7ee'
    c.fillText(name, x, baseline)
    if (detail) {
      c.font = small
      c.strokeText(detail, x, y + 9)
      c.fillStyle = accent
      c.fillText(detail, x, y + 9)
    }
  }
  c.restore()
}
