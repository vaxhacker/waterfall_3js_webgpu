import type { Galaxy, System } from '@4xsimulator/sdk/model'

type Ink = string | CanvasGradient
type Pen = CanvasRenderingContext2D

function line(c: Pen, points: number[], ink: Ink, width = 1) {
  c.beginPath()
  c.moveTo(points[0]!, points[1]!)
  for (let i = 2; i < points.length; i += 2) c.lineTo(points[i]!, points[i + 1]!)
  if (width === 0) {
    c.closePath()
    c.fillStyle = ink
    c.fill()
  } else {
    c.strokeStyle = ink
    c.lineWidth = width
    c.stroke()
  }
}

function finish(c: Pen, x: number, y: number, dx: number, dy: number, ...colors: string[]) {
  const g = c.createLinearGradient(x, y, x + dx, y + dy)
  colors.forEach((color, i) => {
    g.addColorStop(i / (colors.length - 1), color)
  })
  return g
}

function lamp(c: Pen, path: number[], color: string, width: number) {
  line(c, path, color + '14', width * 6)
  line(c, path, color + '45', width * 2.4)
  line(c, path, color, width)
}

// Port and starboard share this cross section. The outer face is dark, the inner
// bevel picks up the sky, and a narrow gasket separates it from the glass.
function canopy(c: Pen, w: number, h: number, bay: number, depth: number) {
  const u = Math.min(60, w * 0.034, h * 0.058)
  const mid = w / 2 + 1
  const deck = h - depth
  const brow = u * 0.45
  const knee = deck - 1.6 * u
  const bend = deck + depth * 0.31
  const aperture = [
    mid,
    brow,
    4.8 * u,
    brow,
    4.24 * u,
    0.65 * u,
    0.97 * u,
    2.9 * u,
    0.43 * u,
    h * 0.48,
    0.7 * u,
    knee,
    1.58 * u,
    deck,
    bay - 0.27 * u,
    deck,
    bay + 0.52 * u,
    bend,
    mid,
    bend,
  ]
  const shell = finish(c, 0, 0, 0, h, '#0f1924', '#273545', '#080d16', '#162331', '#03080f')
  line(c, [...aperture, mid, h, -1, h, -1, -1, mid, -1], shell, 0)
  const rim = finish(c, 0, 0, 0, h, '#273449', '#86b1c4', '#213342', '#36596d', '#93bac6', '#152534')
  line(c, aperture, '#04080e', 0.27 * u)
  line(c, aperture, rim, 0.14 * u)
  line(c, aperture, '#09101c', 0.092 * u)
  line(c, aperture, '#76b2be88', 1)

  const pillar = finish(c, 0, 0, u, 0, '#060b13', '#304152', '#121927', '#526575', '#0c1421')
  line(c, [0, 2.04 * u, 0.72 * u, 3.12 * u, 0.2 * u, h * 0.48, 0.47 * u, knee, 0, knee + 0.5 * u], pillar, 0)
  const hood = finish(c, 0, 0, 1.2 * u, 1.75 * u, '#0a111b', '#344458', '#121a27', '#40596a', '#0c131d')
  line(c, [0, 0, 4.5 * u, 0, 4.05 * u, 0.48 * u, 1.15 * u, 2.48 * u, 0, 2.17 * u], hood, 0)
  line(c, [0, 1.98 * u, 1.1 * u, 2.27 * u, 2.04 * u, 1.62 * u], '#6f8b9c', 1)
  line(c, [1.85 * u, 1.14 * u, 2.09 * u, 1.6 * u], '#020812', 3)
  lamp(c, [2.27 * u, 1.45 * u, 3.4 * u, 0.68 * u], '#99efff', Math.max(1, u * 0.043))
  lamp(c, [0.51 * u, 3.3 * u, 0.4 * u, 3.95 * u], '#91ffe2', Math.max(1, u * 0.05))

  // Recessed vents on the compression strut and an illuminated latch.
  const brace = finish(c, 0, knee, 1.5 * u, 0, '#0c1520', '#353f4d', '#182333', '#597384')
  line(
    c,
    [
      0,
      knee - 0.43 * u,
      0.46 * u,
      knee - 0.25 * u,
      1.36 * u,
      deck,
      0.8 * u,
      deck + 0.2 * u,
      0,
      deck + 0.2 * u,
    ],
    brace,
    0,
  )
  for (let i = 0; i < 6; i++) {
    const step = i * 0.17 * u
    line(c, [step * 0.44, knee + step, 0.4 * u + step * 0.44, knee + step - 0.13 * u], '#070c14', 0.085 * u)
  }
  lamp(c, [0.64 * u, deck - 0.52 * u, 0.82 * u, deck - 0.19 * u], '#ffb465', Math.max(1, u * 0.06))

  // The far lip of the console sits behind the two angled instrument housings.
  const slope = finish(c, 0, deck, 0, depth, '#456070', '#0e1c29', '#192838', '#080d14', '#04070e')
  const ridge = [
    0,
    deck + 0.09 * u,
    bay - 0.29 * u,
    deck + 0.09 * u,
    bay + 0.51 * u,
    bend + 0.1 * u,
    mid,
    bend + 0.1 * u,
  ]
  line(c, [...ridge, mid, h, 0, h], slope, 0)
  line(c, ridge, '#839aab', 1)
  line(c, [bay + 0.55 * u, bend + 0.23 * u, mid, bend + 0.23 * u], '#030910', 0.19 * u)
  lamp(c, [bay + 0.68 * u, bend + 0.22 * u, bay + 1.75 * u, bend + 0.22 * u], '#67e6de', 1.4)
  for (let i = 0; i < 5; i++) {
    const x = bay + 0.22 * u + i * u * 0.15
    line(c, [x, bend + 0.37 * u, x + 0.22 * u, bend + 0.63 * u], '#6f879950', u * 0.072)
  }
}

function screen(c: Pen, x: number, y: number, w: number, h: number) {
  c.save()
  c.translate(x, y)
  c.beginPath()
  c.roundRect(0, 0, w, h, Math.min(7, h * 0.1))
  c.lineWidth = 9
  c.strokeStyle = finish(c, 0, -4, 0, h + 8, '#627687', '#26333f', '#070c16', '#2b4051')
  c.stroke()
  c.lineWidth = 5
  c.strokeStyle = '#040811'
  c.stroke()
  c.fillStyle = finish(c, 0, 0, w * 0.25, h, '#163548', '#091a28', '#081722', '#10283a')
  c.fill()
  c.clip()
  c.fillStyle = '#88cfff08'
  for (let row = 0; row < h; row += 4) c.fillRect(0, row, w, 1)
  c.lineWidth = 1
  c.strokeStyle = '#7dbdd16e'
  c.stroke()
  c.textBaseline = 'middle'
  c.textAlign = 'left'
}

function title(c: Pen, text: string, x: number, y: number, width: number, size: number) {
  c.font = '600 ' + size + 'px system-ui,sans-serif'
  if (c.measureText(text).width > width) {
    const glyphs = Array.from(text)
    let lo = 0,
      hi = glyphs.length
    while (lo + 1 < hi) {
      const n = (lo + hi) >> 1
      if (c.measureText(glyphs.slice(0, n).join('') + '…').width > width) hi = n
      else lo = n
    }
    text = glyphs.slice(0, lo).join('') + '…'
  }
  c.fillStyle = '#ecf9ff'
  c.fillText(text, x, y, width)
}

function reading(value: number): string {
  if (value < 0) return '−' + reading(-value)
  if (value >= 1e9) return '1B'
  if (value >= 1e6) return Math.floor(value / 1e6) + 'M'
  if (value >= 1e4) return Math.floor(value / 1e3) + 'K'
  return String(value)
}

function stores(c: Pen, w: number, h: number, faction: Galaxy['factions'][number]) {
  const size = w >= 200 ? 16 : 14
  const ink = faction.color
  const y = h * 0.25
  line(c, [10, y - 7, 23, y - 7, 23, y + 7, 16.5, y + 3, 10, y + 7], ink, 0)
  title(c, faction.name, 31, y, w - 39, size)
  line(c, [9, h * 0.46, w - 9, h * 0.46], '#79d5f64a')
  c.textAlign = 'center'
  const columns = [
    ['CREDITS', faction.credits, '#ffda90'],
    ['ORE', faction.ore, '#93e8ff'],
    ['SCIENCE', faction.science, '#b1f5d6'],
  ] as const
  columns.forEach(([label, value, color], i) => {
    const x = ((i + 0.5) * w) / 3
    c.font = '600 10px ui-monospace, monospace'
    c.fillStyle = '#a4c0ce'
    c.fillText(label, x, h * 0.61, w / 3 - 3)
    c.fillStyle = value < 0 ? '#ff816d' : color
    c.font = 'bold ' + size + 'px ui-monospace, monospace'
    c.fillText(reading(value), x, h * 0.83, w / 3 - 3)
  })
}

// Catalogue emblem at the epoch. Each ring represents one planet, in orbital order.
function scope(c: Pen, system: System, size: number) {
  const star = { Gold: '#ffce7e', Blue: '#85cdff', Red: '#ff9379', White: '#ecf3ff' }[system.star]
  c.save()
  c.translate(size * 0.5, size * 0.5)
  c.rotate(-0.45)
  const glow = c.createRadialGradient(0, 0, 0, 0, 0, size * 0.39)
  glow.addColorStop(0, star)
  glow.addColorStop(0.15, star + '66')
  glow.addColorStop(1, star + '00')
  c.fillStyle = glow
  c.fillRect(-size * 0.4, -size * 0.4, size * 0.8, size * 0.8)
  const step = (size * 0.32) / system.planets.length
  const planets = system.planets.toSorted((a, b) => a.orbit - b.orbit)
  for (const [i, planet] of planets.entries()) {
    const radius = size * 0.08 + step * (i + 1)
    c.beginPath()
    c.ellipse(0, 0, radius, 0.68 * radius, 0, 0, 2 * Math.PI)
    c.strokeStyle = '#8aceed77'
    c.lineWidth = 0.8
    c.stroke()
    c.fillStyle = planet.owner < 0 ? '#c8eeff' : '#6ff4d2'
    c.beginPath()
    c.arc(Math.cos(planet.phase) * radius, Math.sin(planet.phase) * radius * 0.68, 1.65, 0, Math.PI * 2)
    c.fill()
  }
  c.restore()
}

function target(c: Pen, w: number, h: number, system: System, player: number) {
  const surveyed = system.surveyed.includes(player)
  const side = Math.min(w * 0.35, h)
  c.save()
  c.translate(0, (h - side) / 2)
  scope(c, system, side)
  c.restore()
  const x = side + 3
  const room = w - x - 7
  c.fillStyle = surveyed ? '#80f2d0' : '#ffc686'
  c.font = 'bold 11px ui-monospace,monospace'
  c.fillText(surveyed ? 'SURVEYED' : 'UNSURVEYED', x, h * 0.23, room)
  title(c, system.name, x, h * 0.49, room, w >= 200 ? 18 : 15)
  const count = system.planets.length
  c.fillStyle = '#afcbd8'
  c.font = '12px system-ui,sans-serif'
  c.fillText(system.star + ' · ' + count + (count === 1 ? ' planet' : ' planets'), x, h * 0.76, room)
}

/** A fixed first-person foreground in CSS pixels. The open centre belongs to
 * Studio's launcher and dock. These instruments are readouts only. */
export function cockpit(c: Pen, w: number, h: number, g: Galaxy, selected: number) {
  if (w < 1 || h < 1) return
  const wide = w >= 780 && h >= 530
  const depth = wide ? Math.min(121, h * 0.175) : Math.min(78, h * 0.14)
  const bay = Math.min(w * 0.217, 352)
  const system = g.systems[selected]
  const faction = g.factions[g.player]
  c.save()
  c.lineJoin = 'bevel'
  c.setLineDash([])
  c.shadowBlur = 0
  c.shadowColor = 'transparent'
  c.globalAlpha = 1
  c.globalCompositeOperation = 'source-over'
  for (const side of [1, -1]) {
    c.save()
    if (side < 0) {
      c.translate(w, 0)
      c.scale(-1, 1)
    }
    canopy(c, w, h, bay, depth)
    c.restore()
  }
  if (wide && system && faction) {
    const height = Math.round(depth - 24)
    const width = Math.round(bay - 22)
    screen(c, 12, h - height - 10, width, height)
    stores(c, width, height, faction)
    c.restore()
    screen(c, w - width - 12, h - height - 10, width, height)
    target(c, width, height, system, g.player)
    c.restore()
  }
  c.restore()
}
