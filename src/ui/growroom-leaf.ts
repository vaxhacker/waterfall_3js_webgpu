import type { Settings } from '../sim/settings'
import { hempShapes, hempUniforms } from '../gpu/hemp'
import { type Brush, circle, gradient, sequence, turn } from './growroom-glass'

export function formProfile(form: Settings['hempForm']) {
  return form === 'Classic fans'
    ? { width: 0.029, length: 0.36, height: 1.73, reach: 0.44, branches: 6, start: 0.19, flower: 0, radius: 0 }
    : hempShapes[form]
}

export function foliageInk(s: Settings) {
  const profile = formProfile(s.hempForm)
  const [width = 0, fullness = 0, resin = 0, fibre = 0, red = 1, green = 1, blue = 1, plum = 0] = hempUniforms(s)
  const broad = (width || 1) * profile.width / profile.length
  const blades = s.hempForm === 'Sativa' || s.hempForm === 'Tall stand' ? 4 : 3
  // The renderer supplies per-form and per-tint RGB multipliers. The
  // spectrum below ranges from cool shaded folds to warm backlit tips.
  const leaf = (t: number) => {
    const purple = Math.min(1, plum * 1.9)
    const r = (5 + 186 * t ** 2) * red + (35 + 118 * t) * purple
    const g = (47 + t * 178) * green * (1 - 0.37 * purple)
    const b = (30 + t * 50) * blue + (38 + 55 * t) * purple
    return `rgb(${Math.round(r)} ${Math.round(g)} ${Math.round(b)})`
  }
  return { leaf, broad, blades, profile, fullness, resin, fibre, plum }
}
export type Ink = ReturnType<typeof foliageInk>

// Prepare the two halves and veins separately so a whole stand can share a
// single set of vector paths. Base at (0,0), tip at (0,-100).
function leaflet(teeth: number, side: number, curl: number) {
  const half = new Path2D()
  const veins = new Path2D()
  const mid = (t: number) => curl * Math.sin(t * 4.3) * t
  const edge = (t: number) => side * Math.sin(Math.PI * t) ** 0.84 * (1.24 - 0.59 * t) * 10
  half.moveTo(0, 0)
  for (let i = 0; i < teeth; i++) {
    const t = (i + 0.56) / teeth
    const tip = Math.min(1, t + 0.6 / teeth)
    const next = (i + 1) / teeth
    half.lineTo(mid(t) + edge(t) * 1.1, -tip * 100)
    half.lineTo(mid(next) + edge(next) * 0.84, -next * 100)
    const base = Math.max(0, t - 0.085)
    veins.moveTo(mid(base), -base * 100)
    veins.quadraticCurveTo(mid(base) + edge(t) * 0.69, -base * 100 - 4,
      mid(t) + edge(t) * 0.99, -tip * 100 + 1)
  }
  for (let i = 16; i >= 0; i--) half.lineTo(mid(i / 16), -100 * i / 16)
  half.closePath()
  return { half, veins }
}

export function leafBrush(ink: Ink, detail = false) {
  const teeth = detail ? 21 : 9
  const curl = detail ? 3 : 1.5
  const left = leaflet(teeth, -1, curl)
  const right = leaflet(teeth, 1, curl)
  const centre = new Path2D()
  centre.moveTo(0, 0)
  for (let i = 1; i <= 16; i++) centre.lineTo(curl * Math.sin(i * 4.3 / 16) * i / 16, -100 * i / 16)
  const { leaf, broad, blades } = ink
  const light = leaf(0.79), dim = leaf(0.34), vein = leaf(1)
  const angle = (1.58 + 0.37 * broad) / blades
  if (!detail) {
    // Every fan on the bank reuses the folded blade geometry. One transform
    // and two fills per fan, independent of the number of leaflets.
    const base = new Path2D(), facets = new Path2D(), veins = new Path2D()
    for (let i = -blades; i <= blades; i++) {
      const ratio = 1 - 0.49 * Math.abs(i / blades) ** 1.6
      const pose = new DOMMatrix().rotate(i * angle * 180 / Math.PI).scale(broad * 14 * ratio ** 0.8, ratio)
      base.addPath(left.half, pose)
      facets.addPath(right.half, pose)
      veins.addPath(centre, pose)
    }
    return (c: Brush, length: number, shade = 1) => {
      c.save()
      c.scale(length / 100, length / 100)
      c.fillStyle = leaf(0.78 * shade)
      c.fill(base)
      c.fillStyle = leaf(0.36 * shade)
      c.fill(facets)
      c.strokeStyle = leaf(0.93 * shade)
      c.lineWidth = 1.35
      c.stroke(veins)
      c.restore()
    }
  }
  return (c: Brush, length: number) => {
    for (let i = -blades; i <= blades; i++) {
      const ratio = 1 - 0.49 * Math.abs(i / blades) ** 1.6
      const size = length * ratio / 100
      c.save()
      c.rotate(i * angle)
      c.scale(size * broad * 11.2 / ratio ** 0.2, size)
      c.fillStyle = gradient(c.createLinearGradient(0, 0, -7, -82), leaf(0.18), light, leaf(0.92))
      c.fill(left.half)
      c.fillStyle = gradient(c.createLinearGradient(0, 0, 7, -100), leaf(0.02), dim, light)
      c.fill(right.half)
      c.lineWidth = 0.43
      c.strokeStyle = '#13281793'
      c.stroke(left.half)
      c.stroke(right.half)
      c.lineWidth = 0.35
      c.strokeStyle = '#ebffb280'
      c.stroke(left.veins)
      c.strokeStyle = '#affeb977'
      c.stroke(right.veins)
      c.translate(0, -0.65)
      c.strokeStyle = '#102a243d'
      c.stroke(left.veins)
      c.stroke(right.veins)
      c.translate(0, 0.65)
      c.strokeStyle = vein
      c.lineWidth = 0.92
      c.stroke(centre)
      c.restore()
    }
  }
}

function cluster(c: Brush, ink: Ink) {
  const { leaf, fullness, resin, fibre, profile, plum } = ink
  if (!fullness) return
  const random = sequence(7381)
  const high = profile.flower * 380 * (0.35 + 0.65 * fullness)
  const thick = profile.radius * 338 * Math.sqrt(fullness)
  c.save()
  c.beginPath()
  c.moveTo(-8, 89)
  c.quadraticCurveTo(48, 86, 55, 70)
  c.strokeStyle = leaf(0.43)
  c.lineWidth = 3.6
  c.stroke()
  c.strokeStyle = '#ffe8c6b8'
  c.lineWidth = 0.75 * fibre
  if (fibre) c.stroke()
  c.translate(55, 71)
  c.rotate(0.25)
  for (let i = 0; i < 57; i++) {
    const t = 1 - i / 57
    const side = i % 2 ? -1 : 1
    const breadth = thick * (1 - 0.76 * t ** 1.72)
    const x = breadth * side * random() * 0.78
    const y = -t * high + random() * 3
    const scale = (0.62 + random() * 0.43) * Math.sqrt(fullness)
    c.save()
    c.translate(x, y)
    c.rotate(side * (0.24 + random() * 0.63))
    c.scale(scale, scale)
    c.fillStyle = gradient(c.createLinearGradient(-7, 0, 4, -18), leaf(0), leaf(0.5), plum > 0.2 ? '#f6a8d4' : '#d7ee93')
    c.beginPath()
    c.moveTo(0, 4)
    c.bezierCurveTo(-14, -8, -2, -12, 0, -21)
    c.bezierCurveTo(2, -13, 13, -5, 0, 4)
    c.fill()
    if (fibre && i % 3) {
      c.strokeStyle = '#ffab56'
      c.lineWidth = fibre * 0.77
      c.beginPath()
      c.moveTo(2, -4)
      c.bezierCurveTo(-4, -14, 4, -12, side * 7, -25)
      c.stroke()
    }
    for (let j = 0; j < 4; j++) circle(c, (random() - 0.5) * 10, -random() * 14, random() * resin, '#fffdebbe')
    c.restore()
  }
  c.restore()
}

/** A magnified shape sample. The bank next to it observes the vegetation
 * switch and population, while the sample can still be inspected at zero. */
export function specimen(c: Brush, s: Settings) {
  const ink = foliageInk(s)
  c.save()
  c.translate(120, 120)
  const rim = gradient(c.createLinearGradient(-73, -112, 67, 124),
    '#594227', '#ffeab4', '#9e6d33', '#f9ca80', '#71562d')
  circle(c, 0, 2, 118, '#061617c4')
  circle(c, 0, 0, 117, rim)
  circle(c, 0, 0, 114, '#182f27')
  circle(c, 0, 0, 108, rim)
  circle(c, 0, 0, 106.7, gradient(c.createRadialGradient(-45, -50, 0, 0, 0, 145),
    '#34645c', '#0f3d36', '#071a20', '#071014'))
  c.strokeStyle = '#edcd7ca6'
  for (let i = 0; i < 96; i++) {
    c.rotate(turn / 96)
    c.lineWidth = i % 8 ? 0.64 : 1.2
    c.beginPath()
    c.moveTo(0, 109)
    c.lineTo(0, i % 8 ? 111 : 114)
    c.stroke()
  }
  c.beginPath()
  c.arc(0, 0, 106.5, 0, turn)
  c.clip()
  for (let i = -7; i <= 7; i++) {
    c.fillStyle = i ? '#d4f89415' : '#c5ed8b32'
    c.fillRect(i * 15, -107, 0.6, 214)
    c.fillRect(-107, i * 15, 214, 0.6)
  }
  c.save()
  c.translate(-8, 39)
  c.rotate(-0.095)
  c.strokeStyle = ink.leaf(0.32)
  c.lineWidth = 6.5
  c.beginPath()
  c.moveTo(0, 0)
  c.bezierCurveTo(-1, 23, -7, 42, -1, 79)
  c.stroke()
  c.strokeStyle = '#d6e386'
  c.lineWidth = 0.9 + ink.fibre
  c.stroke()
  leafBrush(ink, true)(c, 133)
  // Small water beads trace the blade surface in the magnifier.
  const dew = sequence(7741)
  for (let i = 0; i < 22; i++) {
    const blade = Math.round((dew() - 0.5) * (ink.blades * 2 - 2))
    const distance = 31 + dew() * 51
    const radius = 0.55 + 2.3 * dew() ** 3
    c.save()
    c.rotate(blade * (1.58 + 0.37 * ink.broad) / ink.blades)
    const dx = (dew() - 0.26) * ink.broad * 24
    circle(c, dx + 0.5, -distance + 0.5, radius, '#0d3226aa')
    circle(c, dx, -distance, radius, gradient(c.createLinearGradient(dx, -distance - radius, dx, -distance + radius),
      '#ecffbda6', '#1d472947', '#dbf9d8de'))
    circle(c, dx - radius * 0.44, -distance - radius * 0.42, radius * 0.33, '#fffff1')
    c.restore()
  }
  c.restore()
  cluster(c, ink)
  c.restore()
}
