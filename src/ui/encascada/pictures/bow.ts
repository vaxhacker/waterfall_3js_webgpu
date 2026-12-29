import { bowRadius, spectrum } from '@waterfallsim/studio/encyclopedia/models/bow'
import { dot, fade, line, shape, texture, type Ink, type Point } from '@waterfallsim/studio/ui/reference/brush'
import { clamp } from '@waterfallsim/studio/ui/reference/relief'
import { rock } from '@waterfallsim/studio/ui/encascada/rocks'
import { curtainSheet, deep, fallingStrip, mist, stream } from '@waterfallsim/studio/ui/encascada/water'
import { person } from '@waterfallsim/studio/ui/encascada/pictures/channel'
import { ragged } from '@waterfallsim/studio/ui/encascada/pictures/montage'
import { wood } from '@waterfallsim/studio/ui/encascada/pictures/retreat'

export const size = { width: 680, height: 400, margin: 34 } as const
const rad = Math.PI / 180
const red = spectrum[0].index
const violet = spectrum[5].index
const ink = (bounces: 1 | 2) => spectrum.map(({ color, index }) => ({ color, radius: bowRadius(index, bounces) }))

/** Side view. Angles on the plate are true. */
export const eye: Point = [168, 188]
export const sunAt = (sun: number): Point => [eye[0] - 148 * Math.cos(sun * rad), eye[1] - 148 * Math.sin(sun * rad)]
const toward = (angle: number, reach: number): Point => [eye[0] + reach * Math.cos(angle * rad), eye[1] - reach * Math.sin(angle * rad)]

function sunDisc(c: Ink, [x, y]: Point, r: number) {
  const glow = c.createRadialGradient(x, y, 0, x, y, r * 2)
  for (const [at, color] of [[0, '#fffdf0'], [0.44, '#fff3b8'], [0.52, '#fff0c070'], [1, '#fff0c000']] as const) glow.addColorStop(at, color)
  c.fillStyle = glow
  c.fillRect(x - r * 2, y - r * 2, r * 4, r * 4)
}

export function paintBowSide(c: Ink, sun: number, spray: number, time: number) {
  const { width, height } = size
  const warm = clamp(1 - sun / 26)
  c.fillStyle = fade(c, [0, 0], [0, 230], [[0, '#1b4f92'], [0.7, '#86bbdc'], [1, warm > 0.4 ? '#ffdcaa' : '#dcecee']])
  c.fillRect(0, 0, width, height)
  wood(c, 0, width, 192, 20, 10, 5, '#a9cbd8a8')
  // The gorge runs on behind, so there is rock below the horizon, not sky.
  const behind = shape([[0, 191], [width, 191], [width, 346], [0, 346]])
  texture(c, behind, rock('crag'), 0.26, 40, 191)
  c.fillStyle = fade(c, [0, 191], [0, 346], [[0, '#c3dbe2e0'], [0.4, '#9fc2ccc4'], [1, '#6fa3b0b0']])
  c.fill(behind)
  // The gorge: rim on the left with someone on it, the fall on the right.
  const lip = 194
  const far = shape([...ragged([[width, lip - 14], [590, lip - 10], [556, lip], [546, 300], [552, height + 6]], 5, 9), [width, height + 6]])
  const pool = shape([[180, 344], [width, 344], [width, height], [180, height]])
  c.fillStyle = deep(c, 344, height + 30)
  c.fill(pool)
  stream(c, [[180, 344], [width, 344], [width, 356], [180, 356]], time, 14, 0.5, 1)
  texture(c, far, rock('crag'), 0.42, 0, 0)
  c.fillStyle = fade(c, [545, 0], [width, 0], [[0, '#0b1a243d'], [1, '#0b1a2499']])
  c.fill(far)
  stream(c, [[552, lip - 5], [width, lip - 13], [width, lip - 5], [556, lip + 3]], time, 30, 0.5, 1)
  curtainSheet(c, { front: (t) => [552 - 26 * Math.sqrt(t), lip - 4 + t * (352 - lip)], across: [15, 2], meters: 60, time, strips: 60 })
  mist(c, { x: 484, y: 360, spread: 92, rise: 350 * spray, size: 48, time, amount: 0.56, count: 90, drift: -44 })
  mist(c, { x: 520, y: 356, spread: 44, rise: 46, size: 26, time, amount: 1, count: 26 })

  // Sunlight comes in level rays. The axis runs from the sun through the
  // eye to the point opposite it.
  c.save()
  c.lineCap = 'round'
  const slope = Math.tan(sun * rad)
  for (let i = -2; i < 5; i++) {
    const y = eye[1] - 148 * slope + i * 80
    c.strokeStyle = '#fff8d84d'
    c.lineWidth = 1
    c.stroke(line([[20, y], [width, y + (width - 20) * slope]]))
  }
  // Color comes back only from where drops hang. Elsewhere the cone is a
  // faint guide.
  const cone = (into: Ink) => {
    const beam = (from: number, to: number, color: string) => {
      const wedge = new Path2D()
      wedge.moveTo(...eye)
      wedge.arc(eye[0], eye[1], 470, -to * rad, -from * rad)
      wedge.closePath()
      into.fillStyle = color
      into.fill(wedge)
    }
    for (const bounces of [1, 2] as const) {
      const bands = ink(bounces).sort((a, b) => a.radius - b.radius)
      bands.forEach(({ color, radius }, i) => {
        const next = bands[i + 1]?.radius ?? radius + (bounces === 1 ? 0.35 : 0.6)
        into.globalAlpha = bounces === 1 ? 1 : 0.5
        beam(radius - sun, next - sun, color)
        beam(-next - sun, -radius - sun, color)
      })
    }
    into.globalAlpha = 1
  }
  const lit = document.createElement('canvas')
  const density = c.getTransform().a
  lit.width = width * density
  lit.height = height * density
  const l = lit.getContext('2d')
  if (l) {
    l.scale(density, density)
    cone(l)
    c.globalAlpha = 0.16
    c.drawImage(lit, 0, 0, width, height)
    l.globalCompositeOperation = 'destination-in'
    const cloudTop = 352 - spray * 330
    l.fillStyle = fade(l, [0, cloudTop - 16], [0, cloudTop + 40], [[0, '#0000'], [1, '#000']])
    l.fillRect(0, 0, width, height)
    l.fillStyle = fade(l, [300, 0], [570, 0], [[0, '#0000'], [0.35, '#000'], [0.85, '#000'], [1, '#0000']])
    l.fillRect(0, 0, width, height)
    c.globalAlpha = 0.8
    c.drawImage(lit, 0, 0, width, height)
  }
  c.globalAlpha = 1
  c.setLineDash([7, 5])
  c.lineWidth = 1.6
  c.strokeStyle = '#ffffff'
  c.stroke(line([sunAt(sun), eye, toward(-sun, 330)]))
  c.setLineDash([3, 4])
  c.strokeStyle = '#ffffffb0'
  c.stroke(line([eye, [width, eye[1]]]))
  c.setLineDash([])
  // Two angles worth reading off: sun height, and the cone's half angle.
  const swing = (from: number, to: number, r: number) => {
    const arc = new Path2D()
    arc.arc(eye[0], eye[1], r, -to * rad, -from * rad)
    c.strokeStyle = '#000c'
    c.lineWidth = 3.4
    c.stroke(arc)
    c.strokeStyle = '#ffe14a'
    c.lineWidth = 1.6
    c.stroke(arc)
  }
  swing(-sun, bowRadius(red, 1) - sun, 118)
  if (sun > 2) swing(-sun, 0, 74)
  c.restore()
  label(c, toward(bowRadius(red, 1) / 2 - sun, 140), `${bowRadius(red, 1).toFixed(0)}°`)
  if (sun > 7) label(c, toward(-sun / 2, 92), `${sun.toFixed(0)}°`)

  const near = shape([[0, eye[1] + 20], ...ragged([[0, eye[1] + 20], [120, eye[1] + 18], [184, eye[1] + 19], [196, 250], [188, 320], [204, height + 6]], 5, 3), [0, height + 6]])
  texture(c, near, rock('crag'), 0.46, 0, 0)
  c.fillStyle = fade(c, [0, 0], [204, 0], [[0, '#0b1a2499'], [1, '#fff0c43d']])
  c.fill(near)
  const lawn = shape([[0, eye[1] + 14], [176, eye[1] + 13], [185, eye[1] + 21], [0, eye[1] + 26]])
  texture(c, lawn, rock('turf'), 0.3)
  person(c, eye[0], eye[1] + 16, 19)
  sunDisc(c, sunAt(sun), 13)
}

function label(c: Ink, [x, y]: Point, text: string) {
  c.font = '700 13px Arial, Helvetica, sans-serif'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.lineWidth = 3.5
  c.lineJoin = 'round'
  c.strokeStyle = '#000c'
  c.strokeText(text, x, y)
  c.fillStyle = '#fff'
  c.fillText(text, x, y)
  c.textBaseline = 'alphabetic'
}

/** Your own view, 4.6 pixels to a degree, looking away from the sun. */
export const perDegree = 4.6
export const horizon = 176
export const opposite = (sun: number): Point => [size.width * 0.44, horizon + sun * perDegree]

export function paintBowView(c: Ink, sun: number, spray: number, time: number) {
  const { width, height } = size
  const warm = clamp(1 - sun / 26)
  c.fillStyle = fade(c, [0, 0], [0, horizon], [[0, '#215a9c'], [0.6, '#8dbfdd'], [1, warm > 0.4 ? '#ffd9a4' : '#e2eff0']])
  c.fillRect(0, 0, width, height)
  wood(c, 0, width, horizon + 2, 18, 30, 5, '#a9cbd8a0')
  const lip = horizon + 13
  // Across the gorge: a long wall with one wide fall in it.
  stream(c, [[150, horizon + 2], [500, horizon + 2], [470, lip + 2], [186, lip + 2]], time, 0, 0.4, 0)
  const wall = shape([...ragged([[0, horizon - 4], [120, horizon + 4], [176, lip], [474, lip], [540, horizon + 2], [width, horizon - 8]], 4, 5, 2), [width, height], [0, height]])
  texture(c, wall, rock('crag'), 0.5, 0, 0)
  c.fillStyle = fade(c, [0, horizon], [0, height], [[0, warm > 0.4 ? '#ffcf8a40' : '#fff6d826'], [0.6, '#0b1a2440'], [1, '#04121ab0']])
  c.fill(wall)
  for (let i = 0; i < 148; i++) {
    const u = i / 148
    fallingStrip(c, { x: 178 + u * 296, width: 2.7, top: lip + Math.sin(u * 19) * 1.2, bottom: 366, lean: (u - 0.5) * 26, meters: 55, time, column: u * 3 })
  }
  c.fillStyle = fade(c, [178, 0], [474, 0], [[0, '#06303b80'], [0.4, '#0000'], [0.7, '#0000'], [1, '#06303b80']])
  c.fillRect(160, lip, 330, 200)
  stream(c, [[0, 352], [width, 352], [width, height], [0, height]], time, 10, 0.8, 0)
  const cloudTop = 352 - spray * 330
  mist(c, { x: 326, y: 372, spread: 190, rise: 340 * spray, size: 60, time, amount: 0.52, count: 84 })
  mist(c, { x: 326, y: 366, spread: 150, rise: 40, size: 34, time, amount: 1, count: 40 })

  // The whole circle is there to be lit. It shows only where drops hang.
  const [x, y] = opposite(sun)
  const sheet = document.createElement('canvas')
  const density = c.getTransform().a
  sheet.width = width * density
  sheet.height = height * density
  const s = sheet.getContext('2d')
  if (s) {
    s.scale(density, density)
    const inner = bowRadius(violet, 1) * perDegree
    const outer = bowRadius(red, 1) * perDegree
    const gap = bowRadius(red, 2) * perDegree
    const end = bowRadius(violet, 2) * perDegree
    const ring = s.createRadialGradient(x, y, 0, x, y, end + 6)
    const stop = (radius: number, color: string) => ring.addColorStop(clamp(radius / (end + 6)), color)
    stop(inner * 0.55, '#ffffff14')
    stop(inner - 5, '#ffffff30')
    for (const { color, radius } of ink(1).reverse()) stop(radius * perDegree, color + 'b0')
    stop(outer + 3, '#ff4a3200')
    stop(outer + 6, '#02101c4d')
    stop(gap - 5, '#02101c4d')
    for (const { color, radius } of ink(2)) stop(radius * perDegree, color + '4d')
    stop(end + 5, '#a45cff00')
    s.fillStyle = ring
    s.beginPath()
    s.arc(x, y, end + 6, 0, 2 * Math.PI)
    s.fill()
    s.globalCompositeOperation = 'destination-in'
    s.fillStyle = fade(s, [0, cloudTop - 26], [0, cloudTop + 46], [[0, '#0000'], [1, '#000']])
    s.fillRect(0, 0, width, height)
    s.fillStyle = fade(s, [40, 0], [612, 0], [[0, '#0000'], [0.24, '#000'], [0.78, '#000'], [1, '#0000']])
    s.fillRect(0, 0, width, height)
    c.drawImage(sheet, 0, 0, width, height)
  }
  c.save()
  c.setLineDash([4, 5])
  c.lineWidth = 1
  c.strokeStyle = '#ffffffa8'
  for (const bounces of [1, 2] as const) {
    c.beginPath()
    c.arc(x, y, bowRadius(red, bounces) * perDegree, 0, 2 * Math.PI)
    c.stroke()
  }
  c.setLineDash([])
  c.strokeStyle = '#ffffff70'
  c.stroke(line([[0, horizon], [width, horizon]]))
  // The shadow of your own head marks the center.
  if (y < height - 4) {
    c.fillStyle = '#06141cb0'
    dot(c, x, y, 6)
    c.fillStyle = '#ffffff'
    dot(c, x, y, 2)
  }
  c.restore()
}

/** One drop, cut through its middle. */
export const drop = { x: 356, y: 200, r: 142 } as const
export interface DropView {
  offset: number
  index: number
  color: string
  bounces: 1 | 2
}
/** The path of one ray. Two-bounce light that reaches a viewer below went in
 * through the lower half, so that path is turned over. */
export function ray({ offset, index, bounces }: Omit<DropView, 'color'>): { points: Point[]; end: Point } {
  const { x, y, r } = drop
  const flip = bounces === 1 ? 1 : -1
  const i = Math.asin(offset)
  const inside = Math.asin(offset / index)
  const points: Point[] = [[-20, y - flip * offset * r]]
  let angle = Math.PI - i
  for (let k = 0; k <= bounces + 1; k++) {
    points.push([x + r * Math.cos(angle), y - flip * r * Math.sin(angle)])
    angle -= Math.PI - 2 * inside
  }
  const turn = -(2 * (i - inside) + bounces * (Math.PI - 2 * inside))
  const [lx, ly] = points.at(-1)!
  const end: Point = [lx + 620 * Math.cos(turn), ly - flip * 620 * Math.sin(turn)]
  return { points, end }
}
export function paintDrop(c: Ink, view: DropView) {
  const { width, height } = size
  const { x, y, r } = drop
  c.fillStyle = fade(c, [0, 0], [width, height], [[0, '#1f3f74'], [0.55, '#123055'], [1, '#07162c']])
  c.fillRect(0, 0, width, height)
  // Neighboring rays, to show how they crowd together on the way out.
  const path = (offset: number, strength: string, wide: number) => {
    const { points, end } = ray({ ...view, offset })
    c.lineWidth = wide
    c.strokeStyle = '#fff6cc' + strength
    c.stroke(line(points.slice(0, 2)))
    c.strokeStyle = view.color + strength
    c.stroke(line([...points.slice(1), end]))
  }
  const ball = new Path2D()
  ball.arc(x, y, r, 0, 2 * Math.PI)
  const glass = c.createRadialGradient(x - r * 0.3, y - r * 0.34, r * 0.1, x, y, r)
  for (const [at, color] of [[0, '#a9e6f28c'], [0.6, '#3b93b38c'], [0.92, '#0f4a6aa6'], [1, '#c9f4ffd0']] as const) glass.addColorStop(at, color)
  c.fillStyle = glass
  c.fill(ball)
  c.lineCap = 'round'
  for (let k = 1; k < 25; k++) path(k / 25, '3d', 1)
  c.save()
  c.shadowColor = view.color
  c.shadowBlur = 5
  path(view.offset, 'ff', 3.4)
  c.restore()
  c.strokeStyle = '#ffffffb8'
  c.lineWidth = 1.6
  c.stroke(ball)
  const shine = c.createRadialGradient(x - r * 0.42, y - r * 0.56, 0, x - r * 0.42, y - r * 0.56, r * 0.34)
  shine.addColorStop(0, '#ffffffc0')
  shine.addColorStop(1, '#fff0')
  c.fillStyle = shine
  c.fillRect(x - r, y - r, r, r)
  c.setLineDash([5, 5])
  c.strokeStyle = '#ffffff8c'
  c.lineWidth = 1
  c.stroke(line([[0, y], [width, y]]))
  c.setLineDash([])
}
