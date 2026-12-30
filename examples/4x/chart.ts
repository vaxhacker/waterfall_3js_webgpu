import { contact, commands } from '@4xsimulator/sdk/perspective'
import { capital as seatOf, territorialTitle } from '@4xsimulator/sdk/domains'
import { deposit, luxuries, scanned } from '@4xsimulator/sdk/voyages'
import { shipCount, commander, miningStatus, travelMonths } from '@4xsimulator/sdk/fleet'
import { liveable } from '@4xsimulator/sdk/works'
import { neighbours, owner, type Galaxy, type System } from '@4xsimulator/sdk/model'

type Context = CanvasRenderingContext2D
type Point = { x: number; y: number }
export type ShipMark = Point & { id: number }
type Projection = Point & { scale: number; plane?: Point }
type Box = Point & { halfWidth: number; halfHeight: number }
const tau = Math.PI * 2
const light = {
  Amber: '#ff9636',
  Pulsar: '#70fbfc',
  Binary: '#fff594',
  Gold: '#ffbb51',
  Red: '#ff704d',
  Blue: '#4bbaff',
  White: '#c1bcff',
}

// Cut the influence of each settlement at the halfway line to the next
// star. The radius cap keeps frontier systems from owning the entire sky.
function territory(c: Context, p: Projection, points: Projection[], radius: number, color: string) {
  let cell: Point[] = Array.from({ length: 12 }, (_, k) => ({
    x: radius * Math.cos((k * tau) / 12),
    y: radius * Math.sin((k * tau) / 12),
  }))
  for (const q of points) {
    if (q === p || q.scale <= 0) continue
    const dx = q.x - p.x,
      dy = q.y - p.y
    const half = (dx * dx + dy * dy) / 2
    if (half >= 2 * radius * radius || !half) continue
    const inside: Point[] = []
    let a = cell[cell.length - 1]!
    let da = dx * a.x + dy * a.y - half
    for (const b of cell) {
      const db = dx * b.x + dy * b.y - half
      if (da > 0 !== db > 0) {
        const t = da / (da - db)
        inside.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t })
      }
      if (db <= 0) inside.push(b)
      a = b
      da = db
    }
    cell = inside
  }
  c.beginPath()
  for (const v of cell) c.lineTo(v.x + p.x, v.y + p.y)
  c.closePath()
  const haze = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, radius)
  haze.addColorStop(0, color + '42')
  haze.addColorStop(0.78, color + '10')
  haze.addColorStop(1, color + '29')
  c.fillStyle = haze
  c.fill()
  c.strokeStyle = color + '77'
  c.lineWidth = 1
  c.stroke()
}

function line(c: Context, a: Point, b: Point, color: string, width: number) {
  c.beginPath()
  c.moveTo(a.x, a.y)
  c.lineTo(b.x, b.y)
  c.strokeStyle = color
  c.lineWidth = width
  c.stroke()
}

function lanes(
  c: Context,
  g: Galaxy,
  points: Projection[],
  focus: number,
  time: number,
  selectedShip: number,
) {
  const near = new Set<number>()
  c.beginPath()
  for (const [a, b] of g.links) {
    const u = points[a]!,
      v = points[b]!
    if (u.scale <= 0 || v.scale <= 0) continue
    if (a === focus || b === focus) near.add(a === focus ? b : a)
    c.moveTo(u.x, u.y)
    c.lineTo(v.x, v.y)
  }
  c.lineWidth = 3
  c.strokeStyle = '#08172877'
  c.stroke()
  c.lineWidth = 1
  c.strokeStyle = '#90cfef75'
  c.stroke()
  for (const i of near) {
    line(c, points[focus]!, points[i]!, '#4bfada32', 5)
    line(c, points[focus]!, points[i]!, '#9cfde6db', 1.3)
  }
  // Animate the dashes in the direction of travel, never the fleet's
  // actual location. The simulation advances ships only on a turn.
  c.setLineDash([6, 6])
  c.lineDashOffset = -(time * 8) % 12
  const drawn = new Set<number>()
  for (const f of g.fleets) {
    if (!commands(g, f.owner) || (f.id !== selectedShip && f.owner !== g.player && f.at !== focus)) continue
    let from = f.at
    for (const to of f.path) {
      const a = points[from]!,
        b = points[to]!
      const key = from * points.length + to
      if (a.scale > 0 && b.scale > 0 && !drawn.has(key)) {
        drawn.add(key)
        line(c, a, b, g.factions[f.owner]!.color, 2.6)
      }
      from = to
    }
  }
  c.setLineDash([])
  c.lineDashOffset = 0
  return near
}

// Four reusable diffraction patterns. Keep their halos separate from the
// opaque white cores so stars stay discernible over a bright nebula.
const stars = new Map<System['star'], HTMLCanvasElement>()
function star(type: System['star']) {
  const cached = stars.get(type)
  if (cached) return cached
  const image = document.createElement('canvas')
  image.width = image.height = 192
  const c = image.getContext('2d')!
  c.translate(96, 96)
  const tint = light[type]
  const bloom = c.createRadialGradient(0, 0, 0, 0, 0, 80)
  bloom.addColorStop(0, '#ffffff')
  bloom.addColorStop(0.1, '#fff9e8')
  bloom.addColorStop(0.14, tint)
  bloom.addColorStop(0.23, tint + '89')
  bloom.addColorStop(0.46, tint + '36')
  bloom.addColorStop(1, tint + '00')
  c.fillStyle = bloom
  c.fillRect(-80, -80, 160, 160)
  for (const [w, h, alpha] of [
    [95, 5, 0.7],
    [36, 2, 0.34],
    [55, 2, 0.55],
    [36, 2, 0.34],
  ] as const) {
    c.fillStyle = '#ffffff'
    c.globalAlpha = alpha
    c.beginPath()
    c.moveTo(-w, 0)
    c.lineTo(0, -h)
    c.lineTo(w, 0)
    c.lineTo(0, h)
    c.fill()
    c.rotate(Math.PI / 4)
  }
  stars.set(type, image)
  return image
}

function reticle(c: Context, p: Point, radius: number, hover: boolean, time: number) {
  c.strokeStyle = hover ? '#fff5bc' : '#86f8de'
  c.lineWidth = 1.8
  const r = radius + Math.sin(time * 2) * 1.1
  for (let i = 0; i < 4; i++) {
    const a = (i * tau) / 4
    c.beginPath()
    c.arc(p.x, p.y, r, a + 0.4, a + 1.17)
    c.stroke()
  }
  c.beginPath()
  c.arc(p.x, p.y, r + 3, 0, tau)
  c.lineWidth = 0.65
  c.strokeStyle = hover ? '#fff5bc9f' : '#86f8de9f'
  c.stroke()
}

function ship(c: Context, x: number, y: number, color: string, angle: number) {
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  c.beginPath()
  c.moveTo(8, 0)
  c.lineTo(-6, -5.5)
  c.lineTo(-3, 0)
  c.lineTo(-6, 5.5)
  c.closePath()
  c.strokeStyle = '#051023'
  c.lineWidth = 3
  c.stroke()
  c.fillStyle = color
  c.fill()
  c.strokeStyle = '#ecffffc7'
  c.lineWidth = 1
  c.stroke()
  c.restore()
}

// Custom flag colours can be nearly black. Preserve the hue on the map
// but lift the ink on a dark background so the name remains legible.
function captionColor(color: string) {
  const value = Number.parseInt(color.slice(1), 16)
  const r = value >> 16,
    g = (value >> 8) & 255,
    b = value & 255
  const lift = Math.max(0, 160 - (0.21 * r + 0.72 * g + 0.07 * b))
  return 'rgb(' + (r + lift) + ' ' + (g + lift) + ' ' + (b + lift) + ')'
}

function elide(text: string, limit: number) {
  return text.length > limit
    ? Array.from(text)
        .slice(0, limit - 1)
        .join('') + '…'
    : text
}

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
  const deck = w >= 780 && h >= 530 ? Math.min(121, h * 0.175) : Math.min(78, h * 0.14)
  for (const { p, i } of visible) {
    const id = colonies[i]!
    if (id < 0) continue
    territory(c, p, points, Math.min(120, Math.max(18, 0.62 * pitch * p.scale)), g.factions[id]!.color)
    if (seats[id] === i) capitals.set(id, i)
  }
  const near = lanes(c, g, points, focus, time, selectedShip)
  visible.sort((a, b) => a.p.scale - b.p.scale)
  if (guides)
    for (const { p, i } of visible) {
      const q = p.plane
      if (!q || Math.hypot(q.x - p.x, q.y - p.y) < 6) continue
      const tint = g.systems[i]!.z > 0 ? '#acf0ff' : '#ffcd91'
      line(c, p, q, tint + (i === focus ? 'e6' : '62'), 1)
      c.beginPath()
      c.ellipse(q.x, q.y, 3.4, 1.3, 0, 0, tau)
      c.strokeStyle = tint + '85'
      c.stroke()
    }
  const ships = new Map<number, Set<number>>()
  const occupied: Box[] = []
  for (const { p, i } of visible) {
    const s = g.systems[i]!
    const active = i === selected || i === hover
    const size = Math.min(9, Math.max(2.6, Math.min(pitch * 0.048, 4.9) * Math.sqrt(p.scale)))
    const r = size * (known[i] ? 0.76 + 0.042 * s.planets.length : 0.62) * (active ? 1.3 : 1)
    const flare = 8.6 * r
    if (!known[i]) c.globalAlpha = active ? 0.9 : 0.48
    if (glow) c.drawImage(star(s.star), p.x - flare, p.y - flare, 2 * flare, 2 * flare)
    else {
      c.beginPath()
      c.arc(p.x, p.y, r, 0, tau)
      c.fillStyle = light[s.star]
      c.fill()
    }
    c.globalAlpha = 1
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
  const marks: ShipMark[] = []
  const groups = new Map<number, Galaxy['fleets']>()
  for (const f of g.fleets) {
    if (!known[f.at]) continue
    const group = groups.get(f.at) ?? []
    if (f.id === selectedShip) group.unshift(f)
    else group.push(f)
    groups.set(f.at, group)
  }
  for (const [at, group] of groups) {
    const p = points[at]!
    if (p.scale <= 0 || p.x < 0 || p.x > w || p.y < 0 || p.y > h) continue
    ships.set(at, new Set(group.map(f => f.owner)))
    const slots = [
      [18, -17],
      [-18, -17],
      [19, 14],
      [-19, 14],
    ] as const
    for (const [index, f] of group.entries()) {
      const slot = slots[index]
      if (!slot) break
      const x = p.x + slot[0],
        y = p.y + slot[1]
      const dest = commands(g, f.owner) ? points[f.path[0] ?? -1] : undefined
      const angle = dest && dest.scale > 0 ? Math.atan2(dest.y - p.y, dest.x - p.x) : -0.8
      const color = g.factions[f.owner]!.color
      if (f.science || f.mining) {
        c.beginPath()
        if (f.mining) {
          for (let i = 0; i < 6; i++) c.lineTo(x + 7 * Math.cos(i * tau / 6), y + 7 * Math.sin(i * tau / 6))
        } else {
          c.moveTo(x, y - 8)
          c.lineTo(x + 6, y)
          c.lineTo(x, y + 8)
          c.lineTo(x - 6, y)
        }
        c.closePath()
        c.fillStyle = '#051126'
        c.fill()
        c.lineWidth = 2
        c.strokeStyle = captionColor(color)
        c.stroke()
        c.beginPath()
        if (f.mining) c.rect(x - 3, y - 1.5, 6, 3)
        else c.arc(x, y, 2, 0, tau)
        c.fillStyle = f.mining ? '#ffda85' : '#fff'
        c.fill()
      } else ship(c, x, y, color, angle)
      if (f.id === selectedShip || f.id === hoverShip) reticle(c, { x, y }, 10, f.id === hoverShip, time)
      marks.push({ id: f.id, x, y })
      if (index === slots.length - 1 && group.length > slots.length) {
        c.font = 'bold 10px system-ui'
        c.fillStyle = '#fff'
        c.textAlign = 'right'
        c.fillText('+' + (group.length - slots.length), x - 10, y + 2)
      }
      occupied.push({ x, y, halfWidth: 10, halfHeight: 10 })
    }
  }
  // Place important names first and never let an ordinary caption cover a
  // second star. On a crowded chart, zooming reveals the suppressed labels.
  const priority = (i: number) =>
    i === hover
      ? 100
      : i === selected
        ? 90
        : capitals.get(colonies[i]!) === i
          ? 80
          : ships.has(i)
            ? 70
            : near.has(i)
              ? 60
              : colonies[i]! >= 0
                ? 50
                : g.systems[i]!.surveyed.includes(g.player)
                  ? 40
                  : known[i]
                    ? g.systems[i]!.planets.length
                    : 0
  const limit = Math.max(5, Math.floor((w * h) / 29000))
  let count = 0
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  for (const { p, i } of visible.sort((a, b) => priority(b.i) - priority(a.i))) {
    const active = i === selected || i === hover
    const id = colonies[i]!
    const capital = capitals.get(id) === i
    if (!active && !capital && count >= limit * Math.max(1, p.scale)) continue
    const faction = g.factions[id]
    const s = g.systems[i]!
    const detail =
      capital && faction
        ? '♛ ' + elide(faction.name, 19).toUpperCase()
        : faction
          ? elide(territorialTitle(g, i, id), 23)
          : !active
            ? ''
            : !known[i]
              ? 'UNSURVEYED'
              : s.planets.length + (s.planets.length === 1 ? ' PLANET' : ' PLANETS')
    const name = known[i] ? elide(s.name, active ? 24 : 15) : '?'
    const font = active ? 'bold 14px system-ui' : capital ? 'bold 13px system-ui' : '550 12px system-ui'
    c.font = 'bold 10px system-ui'
    const second = detail ? c.measureText(detail).width : 0
    c.font = font
    const halfWidth = Math.max(c.measureText(name).width, second) / 2 + 5
    const halfHeight = detail ? 17 : 9
    const margin = active ? 28 : ships.has(i) ? 29 : id >= 0 ? 22 : 11
    const candidates: Point[] = []
    for (const [dx, dy] of [
      [0, 1],
      [0, -1],
      [1, 0],
      [-1, 0],
    ] as const) {
      const x = Math.round(p.x + dx * (margin + halfWidth))
      const y = Math.round(p.y + dy * (margin + halfHeight))
      if (
        x > halfWidth + w * 0.035 &&
        x < w * 0.965 - halfWidth &&
        y > 65 + halfHeight &&
        y < h - deck - 7 - halfHeight
      )
        candidates.push({ x, y })
    }
    const free = candidates.find(
      ({ x, y }) =>
        !occupied.some(
          box =>
            Math.abs(box.x - x) < box.halfWidth + halfWidth &&
            Math.abs(box.y - y) < box.halfHeight + halfHeight,
        ),
    )
    const position = free ?? (active ? candidates[0] : undefined)
    if (!position) continue
    const { x, y } = position
    occupied.push({ x, y, halfWidth, halfHeight })
    count++
    const ty = detail ? y - 6 : y
    c.lineWidth = 3.5
    c.strokeStyle = '#050c1cdb'
    c.strokeText(name, x, ty)
    c.fillStyle = active ? '#ffffff' : capital ? '#f1fbff' : near.has(i) ? '#bbfff3' : '#c1d4e8'
    c.fillText(name, x, ty)
    if (detail) {
      c.font = 'bold 10px system-ui'
      c.strokeText(detail, x, y + 9)
      c.fillStyle = capital && faction ? captionColor(faction.color) : '#a3f9ea'
      c.fillText(detail, x, y + 9)
    }
  }
  const shipHover = marks.find(m => m.id === hoverShip)
  if (shipHover) quickView(c, g, shipHover, w, h, deck, -1, hoverShip)
  else if (hover >= 0 && points[hover]) quickView(c, g, points[hover]!, w, h, deck, hover, -1)
  c.restore()
  return marks
}

/** Non-interactive overlay, offset from the hit target so the map stays clickable. */
function quickView(
  c: Context,
  g: Galaxy,
  point: Point,
  w: number,
  h: number,
  deck: number,
  i: number,
  id: number,
) {
  const f = g.fleets.find(v => v.id === id)
  const at = f?.at ?? i
  const s = g.systems[at]
  if (!s || w < 220 || h < 240) return
  const visible = contact(g, at)
  const nation = visible ? g.factions[f?.owner ?? owner(s)] : undefined
  const accent = nation ? captionColor(nation.color) : light[s.star]
  const width = Math.min(w - 20, 244),
    height = !visible ? 79 : f ? 108 : 164
  const x = Math.max(10, Math.min(w - width - 10, point.x + (point.x + width + 38 > w ? -width - 30 : 30)))
  const sideRoom = point.x + width + 38 <= w || point.x > width + 40
  const preferred = sideRoom
    ? point.y - height * 0.5
    : point.y > height + 120
      ? point.y - height - 34
      : point.y + 34
  const y = Math.max(70, Math.min(h - height - Math.min(deck, 82), preferred))
  c.save()
  c.translate(Math.round(x), Math.round(y))
  c.fillStyle = '#061428fa'
  c.strokeStyle = '#5e8095'
  c.lineWidth = 1
  c.beginPath()
  c.roundRect(0.5, 0.5, width - 1, height - 1, 10)
  c.fill()
  c.stroke()
  c.textAlign = 'left'
  c.textBaseline = 'middle'
  const row = (text: string, top: number, ink = '#c6d7e7', font = '12px system-ui') => {
    c.fillStyle = ink
    c.font = font
    c.fillText(text, 14, top, width - 28)
  }
  if (!visible) {
    row('Uncharted star', 20, '#effaff', 'bold 15px system-ui')
    row('Unsurveyed · ' + neighbours(g, at).length + ' lanes', 40, accent)
    row('Send a fleet to chart this star.', 59)
    c.restore()
    return
  }
  row(elide(f?.name ?? s.name, 24), 20, '#effaff', 'bold 15px system-ui')
  row(
    elide(
      nation && !f ? territorialTitle(g, at, owner(s)) + ' · ' + nation.name : (nation?.name ?? 'Unclaimed'),
      30,
    ),
    40,
    accent,
    '600 12px system-ui',
  )
  if (f) {
    if (!commands(g, f.owner)) {
      row(f.mining ? 'Mining ship' : f.science ? 'Science ship' : shipCount(f) + ' ships', 65)
      row('Sighted at ' + s.name, 86)
      c.restore()
      return
    }
    const captain = commander(g, f)
    const to = g.systems[f.path.at(-1) ?? -1]
    row(
      (f.mining ? 'Mining ship' : f.science ? 'Science ship' : shipCount(f) + '-ship stack') +
        ' · ' +
        (f.mining ? miningStatus(g, f) : (captain?.name ?? (f.science ? 'Needs scientist' : 'No general'))),
      65,
    )
    const eta = travelMonths(g.factions[f.owner]!, f.path.length, f.passage)
    row(
      f.science && !captain
        ? s.name + ' · Survey paused'
        : to
          ? s.name + ' → ' + (contact(g, f.path.at(-1)!) ? to.name : '?') + ' · ' + eta + ' mo'
          : s.name + (f.explore ? ' · Surveying' : ' · Holding'),
      86,
    )
  } else {
    const mapped = scanned(s, g.player)
    const known = g.observer || s.surveyed.includes(g.player)
    const population = s.planets.reduce((n, p) => n + p.population, 0)
    const n = s.planets.length
    row(
      (mapped ? 'Mapped' : known ? 'Charted' : 'Unsurveyed') +
        ' · ' +
        neighbours(g, i).length +
        ' lanes · Height ' +
        Math.round(100 * s.z),
      62,
    )
    row(
      n +
        (n === 1 ? ' world' : ' worlds') +
        ' · ' +
        s.planets.filter(p => liveable(p, g.factions[g.player])).length +
        ' habitable · ' +
        population +
        ' pop.',
      82,
    )
    const palette = {
      Forest: '#6bca6a',
      Tundra: '#a1c6d0',
      Crystal: '#c086fe',
      Toxic: '#c5dc67',
      Garden: '#8ed095',
      Ocean: '#61b8ff',
      Desert: '#eead6a',
      Ice: '#cbecff',
      Volcanic: '#ed7151',
      Barren: '#978ca0',
      'Gas giant': '#cf9a80',
    }
    s.planets.forEach((p, j) => {
      const r = 2.6 + 0.46 * p.size,
        x = 19 + j * 23
      c.beginPath()
      c.arc(x, 104, r, 0, tau)
      c.fillStyle = palette[p.climate]
      c.fill()
      if (p.owner >= 0) {
        c.beginPath()
        c.arc(x, 104, r + 2, 0, tau)
        c.strokeStyle = g.factions[p.owner]!.color
        c.stroke()
      }
    })
    const formations = g.fleets.filter(v => v.at === i).length
    row(
      formations +
        (formations === 1 ? ' formation · ' : ' formations · ') +
        (s.works?.length ?? 0) +
        ' system facilities',
      127,
      '#94afc9',
      '11px system-ui',
    )
    row(
      mapped || g.observer
        ? 'Asteroid belt · ' + luxuries[deposit(s, -3)!.type]
        : 'Send a scientist to map deposits.',
      146,
      '#a3f9ea',
    )
  }
  c.restore()
}
