import type { Face, PaintFace } from './setting-face'

type Pen = CanvasRenderingContext2D
const ink = '#a3ffe4', warm = '#ffac62', idle = '#71818c'
const turn = 2 * Math.PI

/** A small screen to draw on: across and up, both from zero to one. */
function screen(pen: Pen, { width, height }: Face) {
  const left = 7, right = width - 7, top = 8, foot = height - 8
  const x = (t: number) => left + (right - left) * t, y = (v: number) => foot - (foot - top) * v
  pen.lineCap = pen.lineJoin = 'round'
  pen.shadowColor = '#68ffd66b'
  pen.shadowBlur = 4
  return {
    width: right - left,
    stroke(points: readonly (readonly [number, number])[], color = ink, line = 1.65) {
      pen.beginPath()
      for (const [t, v] of points) pen.lineTo(x(t), y(v))
      pen.strokeStyle = color
      pen.lineWidth = line
      pen.stroke()
    },
    plot(curve: (t: number) => number, fill = false) {
      pen.beginPath()
      for (let i = 0; i <= 64; i++) pen.lineTo(x(i / 64), y(curve(i / 64)))
      pen.strokeStyle = ink
      pen.lineWidth = 1.65
      pen.stroke()
      if (!fill) return
      pen.lineTo(right, foot)
      pen.lineTo(left, foot)
      const shade = pen.createLinearGradient(0, top, 0, foot)
      shade.addColorStop(0, '#72ffd536')
      shade.addColorStop(1, '#72ffd505')
      pen.fillStyle = shade
      pen.fill()
    },
    dot(t: number, v: number, r = 3) {
      pen.beginPath()
      pen.arc(x(t), y(v), r, 0, turn)
      pen.fillStyle = ink
      pen.fill()
    },
    ring(r: number) {
      pen.beginPath()
      pen.arc((left + right) / 2, (top + foot) / 2, r, 0, turn)
      pen.strokeStyle = ink
      pen.lineWidth = 1.6
      pen.stroke()
    },
  }
}
type Screen = ReturnType<typeof screen>
const sketch = (draw: (on: Screen, face: Face, pen: Pen) => void): PaintFace =>
  (pen, face) => draw(screen(pen, face), face, pen)

/** Partials above a fundamental, taller with the value. */
export const partials = sketch((on, { share }, pen) => {
  for (let i = 0; i < 15; i++) {
    const t = i / 15, tall = i ? (.045 + share * 1.25) * (.76 + .24 * Math.cos(i * 2.18)) * Math.exp(-1.2 * t) : .91
    pen.globalAlpha = 1 - .45 * t
    on.stroke([[i / 14, 0], [i / 14, Math.min(1, tall)]], ink, 2.1)
  }
})
/** Bars that shrink towards the right. `steep` turns the value into the
 * power of the fall. `repeats` puts echoes into it. */
export const fading = (steep: (share: number) => number, repeats = false, count = 17) => sketch((on, { share }, pen) => {
  for (let i = 0; i < count; i++) {
    const t = i / count, echo = repeats ? .32 + .68 * (.5 + .5 * Math.cos(5 * turn * t)) ** 2 : 1
    const tall = (.04 + .94 * echo * (1 - t) ** steep(share)) / 2
    pen.globalAlpha = 1 - .45 * t
    on.stroke([[i / (count - 1), .5 - tall], [i / (count - 1), .5 + tall]], ink, 2)
  }
})
/** A value that takes its time to rise or to fall. */
export const swell = (rising: boolean) => sketch((on, { share }) => {
  const slow = .09 + .82 * Math.sqrt(share)
  const curve = (t: number) => .08 + .84 * (rising ? 1 - Math.exp(-3 * t / slow) : Math.exp(-3 * t / slow))
  on.plot(curve, true)
  on.dot(slow * .46, curve(slow * .46))
})
export const slide = sketch((on, { share }) => {
  const slow = .04 + .87 * Math.sqrt(share)
  const curve = (t: number) => .1 + .8 * (.5 - .5 * Math.cos(Math.min(1, Math.max(0, (t - .5) / slow + .5)) * Math.PI))
  on.plot(curve)
  on.dot(.5 + slow / 2, .9)
})
/** A row of places with some of them taken. */
export const places = (count: number, taken: (place: number, face: Face) => boolean, color = ink) => sketch((on, face) => {
  for (let i = 0; i < count; i++) {
    const lit = taken(i, face), tall = lit ? .31 + .07 * Math.cos(i * 1.7) : .085, t = (i + .5) / count
    on.stroke([[t, .5 - tall], [t, .5 + tall]], lit ? color : idle, Math.max(2, (on.width / count - 2.3) * .62))
  }
})
export const beats = sketch((on, { share }) => {
  const count = 5 + Math.round(share * 7)
  for (let i = 0; i < count; i++) {
    const tall = i % 4 ? .19 : .37, t = i / (count - 1)
    on.stroke([[t, .5 - tall], [t, .5 + tall]], i % 4 ? '#749f9b' : ink, 2)
  }
})
/** Two gates, open for a share of their time. `rest` marks the gap. */
export const gates = (rest: boolean) => sketch((on, { share }) => {
  for (const from of [0, .5]) {
    const width = .46, end = from + width * (.08 + .92 * (rest ? 1 - share : Math.min(1, share)))
    on.stroke([[from, .14], [from + .013, .8], [end, .8], [end, .14]], ink, 1.5)
    on.stroke([[end, .14], [from + width, .14]], rest ? warm : '#77928e', 1.8)
  }
})
export const rings = sketch((on, { share }, pen) => {
  on.dot(.5, .5, 2)
  for (let i = 1; i < 4; i++) {
    pen.globalAlpha = 1 - i * .18
    on.ring(2 + i * (2.2 + share * 4.1))
  }
})
/** A slow wave. The value sets its height or its speed. */
export const wave = (moves: 'height' | 'speed') => sketch((on, { share }) => {
  const cycles = moves === 'speed' ? .8 + 3.7 * Math.sqrt(share) : 3
  const tall = moves === 'speed' ? .38 : .03 + .39 * share
  on.plot(t => .5 + tall * Math.sin(t * turn * cycles))
})
/** Repeats that come closer together as the value falls. */
export const repeats = sketch((on, { share }) => {
  const count = Math.round(10 - 7 * Math.sqrt(share))
  for (let i = 0; i < count; i++) {
    const tall = .38 * .8 ** i, t = i / (count - 1)
    on.stroke([[t, .5 - tall], [t, .5 + tall]], ink, 2.6)
  }
})
/** A short fader with a metal cap. */
export const fader: PaintFace = (pen, { width, height, share }) => {
  const y = height / 2, left = 8, right = width - 8, x = left + (right - left) * share
  const line = (from: number, to: number, color: string, wide: number, at = y) => {
    pen.beginPath()
    pen.moveTo(from, at)
    pen.lineTo(to, at)
    pen.strokeStyle = color
    pen.lineWidth = wide
    pen.stroke()
  }
  pen.lineCap = 'round'
  line(left, right, '#53616e', 7, y + 1)
  line(left, right, '#101920', 7)
  if (share > 0) line(left, x, ink, 2)
  pen.fillStyle = '#a6b6bc'
  for (let i = 0; i <= 10; i++) pen.fillRect(left + (right - left) * i / 10 - .5, y - (i % 5 ? 17 : 20), 1, i % 5 ? 3 : 6)
  pen.shadowColor = '#000'
  pen.shadowBlur = 5
  pen.shadowOffsetY = 2
  const cap = pen.createLinearGradient(0, y - 11, 0, y + 11)
  for (const [i, color] of ['#b4c3c7', '#45525f', '#27323e', '#53616c'].entries()) cap.addColorStop(i / 3, color)
  pen.fillStyle = cap
  pen.fillRect(x - 5, y - 11, 10, 22)
  pen.shadowColor = 'transparent'
  pen.fillStyle = ink
  pen.fillRect(x - .8, y - 8, 1.6, 16)
}
