import { owner, type Galaxy, type System } from '@4xsimulator/sdk/model'

type Context = CanvasRenderingContext2D
type Point = { x: number; y: number }
type Projection = Point & { scale: number }
type Box = Point & { halfWidth: number; halfHeight: number }
const tau = Math.PI * 2
const light = { Gold: '#ffbb51', Red: '#ff704d', Blue: '#4bbaff', White: '#c1bcff' }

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

function lanes(c: Context, g: Galaxy, points: Projection[], focus: number, time: number) {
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
    if (f.owner !== g.player && f.at !== focus) continue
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
) {
  c.save()
  c.lineJoin = 'round'
  c.setLineDash([])
  const focus = hover >= 0 ? hover : selected
  const pitch = Math.sqrt((w * h * 0.54) / points.length)
  const visible = points
    .map((p, i) => ({ p, i }))
    .filter(({ p }) => p.scale > 0 && p.x > -70 && p.x < w + 70 && p.y > -70 && p.y < h + 70)
  const colonies = g.systems.map(owner)
  const capitals = new Map<number, number>()
  const populations = new Map<number, number>()
  const deck = w >= 780 && h >= 530 ? Math.min(121, h * 0.175) : Math.min(78, h * 0.14)
  for (const { p, i } of visible) {
    const id = colonies[i]!
    if (id < 0) continue
    territory(c, p, points, Math.min(120, Math.max(18, 0.62 * pitch * p.scale)), g.factions[id]!.color)
    // Display each polity's name once, beside its largest visible colony.
    const population = g.systems[i]!.planets.reduce(
      (sum, world) => sum + (world.owner === id ? world.population : 0),
      0,
    )
    if (p.x >= 0 && p.x < w && p.y >= 65 && p.y < h - deck && population > (populations.get(id) ?? -1)) {
      capitals.set(id, i)
      populations.set(id, population)
    }
  }
  const near = lanes(c, g, points, focus, time)
  const ships = new Map<number, Set<number>>()
  const occupied: Box[] = []
  for (const { p, i } of visible) {
    const s = g.systems[i]!
    const active = i === selected || i === hover
    const size = Math.min(9, Math.max(2.6, Math.min(pitch * 0.048, 4.9) * Math.sqrt(p.scale)))
    const r = size * (0.76 + 0.042 * s.planets.length) * (active ? 1.3 : 1)
    const flare = 8.6 * r
    c.drawImage(star(s.star), p.x - flare, p.y - flare, 2 * flare, 2 * flare)
    const residents = [...new Set(s.planets.map(world => world.owner).filter(id => id >= 0))]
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
    if (s.surveyed.includes(g.player)) {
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
  // Stacks share a pennant for each faction. Priority goes to the player's
  // fleet and the first hop of its current order.
  const playerSystems = new Set(g.fleets.filter(f => f.owner === g.player).map(f => f.at))
  for (const f of g.fleets) {
    const p = points[f.at]!
    if (p.scale <= 0 || p.x < 0 || p.x > w || p.y < 0 || p.y > h) continue
    const stack = ships.get(f.at) ?? new Set<number>()
    if (stack.has(f.owner)) continue
    const index =
      f.owner === g.player ? 0 : stack.size + Number(playerSystems.has(f.at) && !stack.has(g.player))
    stack.add(f.owner)
    ships.set(f.at, stack)
    if (index > 2) continue
    const dest = points[f.path[0] ?? -1]
    const angle = dest && dest.scale > 0 ? Math.atan2(dest.y - p.y, dest.x - p.x) : -0.8
    const x = p.x + (index === 2 ? -1 : 1) * (f.at === selected || f.at === hover ? 19 : 13)
    const y = p.y + (index === 1 ? 1 : -1) * (f.at === selected || f.at === hover ? 19 : 13)
    ship(c, x, y, g.factions[f.owner]!.color, angle)
    occupied.push({ x, y, halfWidth: 8, halfHeight: 8 })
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
                  : g.systems[i]!.planets.length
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
        ? elide(faction.name, 19).toUpperCase()
        : active
          ? s.planets.length + (s.planets.length === 1 ? ' PLANET' : ' PLANETS')
          : ''
    const name = elide(s.name, active ? 24 : 15)
    const font = active ? 'bold 14px system-ui' : capital ? 'bold 13px system-ui' : '550 12px system-ui'
    c.font = 'bold 10px system-ui'
    const second = detail ? c.measureText(detail).width : 0
    c.font = font
    const halfWidth = Math.max(c.measureText(name).width, second) / 2 + 5
    const halfHeight = detail ? 17 : 9
    const margin = active ? 28 : ships.has(i) ? 22 : id >= 0 ? 16 : 11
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
  c.restore()
}
