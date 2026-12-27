/**
 * The picture of AUDIOWARMER: a hot spring seen from above. Its rings of colour
 * widen with the heat that the sound really takes, and two lit needles turn
 * over the water: the left one shows the level, the right one how far the
 * sound is pressed down.
 */

/** Colours of a real spring from the deep middle to the rim, and how far each reaches. */
const rings = [
  [0, '#063f5c'], [.2, '#0a6f8d'], [.38, '#1fa7b0'], [.5, '#7cc9a0'], [.6, '#f0d264'], [.74, '#ee9a38'], [.88, '#c95a24'], [1, '#8c3b20'],
] as const

/** The threads of the warm mats around the water, from the rim inwards: angle, where they begin and end, and which ink. */
const threads = Array.from({ length: 150 }, (_, i) => {
  const hash = (n: number) => { const x = Math.sin(n * 57.3 + 1.7) * 7919.1; return x - Math.floor(x) }
  return [(i + .8 * hash(i)) / 150 * 2 * Math.PI, .95 + .05 * hash(i + 300), .7 + .2 * hash(i + 600) ** .7, i % 3 === 0] as const
})

export interface SpringView {
  /** Level into the heat, -60 to 12 dB. */
  level: number
  /** What is held back, in dB. */
  squeeze: number
  /** Harmonics, 0 to 1. */
  heat: number
  /** Turns the drive to the reach of the colours, 0 to 1. */
  drive: number
  lit: boolean
}

/** Angles of the two needles, measured from the bottom of the pool. */
const sweep = (part: number) => (.14 + .8 * Math.min(1, Math.max(0, part))) * Math.PI
export const levelAngle = (db: number) => sweep((db + 48) / 60)
export const squeezeAngle = (db: number) => sweep(db / 24)

export function drawSpring(c: CanvasRenderingContext2D, w: number, h: number, view: SpringView) {
  c.clearRect(0, 0, w, h)
  const x = w / 2, y = h / 2, radius = Math.min(w, h) / 2 - 31
  const reach = .72 + .2 * view.drive + .08 * view.heat

  // The rim is never quite round. The same few waves every time.
  function shore(size: number, wave: number) {
    c.beginPath()
    for (let i = 0; i <= 96; i++) {
      const a = i / 96 * 2 * Math.PI
      const r = size * (1 + wave * (.5 * Math.sin(3 * a + 1) + .3 * Math.sin(5 * a + 4) + .2 * Math.sin(8 * a)))
      c.lineTo(x + r * Math.cos(a), y + r * Math.sin(a))
    }
    c.closePath()
  }
  shore(radius, .012)
  c.fillStyle = '#d9c7a6'
  c.fill()
  c.save()
  c.clip()
  for (let i = rings.length - 1; i >= 0; i--) {
    const [at, color] = rings[i]!
    // More heat pushes the warm colours in over the blue.
    const size = radius * Math.min(1, at + (i + 1 < rings.length ? rings[i + 1]![0] - at : 0)) * (1 - (1 - reach) * .4 * (1 - at)) * (1 - .16 * (view.drive + view.heat) * (1 - at))
    shore(size, .03 * (1 - at) + .012)
    c.fillStyle = color
    c.globalAlpha = .9
    c.fill()
  }
  // More harmonics draw the threads further in.
  c.lineWidth = 1.4
  c.lineCap = 'round'
  for (const [ink, light] of [['#6e2714', false], ['#f5bd62', true]] as const) {
    c.beginPath()
    for (const [a, from, to, bright] of threads) {
      if (bright !== light) continue
      const inner = radius * (to - .12 * view.heat - (light ? .1 : 0)), outer = radius * (light ? from - .12 : from)
      c.moveTo(x + outer * Math.cos(a), y + outer * Math.sin(a))
      c.lineTo(x + inner * Math.cos(a + .03), y + inner * Math.sin(a + .03))
    }
    c.strokeStyle = ink
    c.globalAlpha = light ? .4 : .34
    c.stroke()
  }
  c.lineCap = 'butt'
  c.globalAlpha = 1
  const depth = c.createRadialGradient(x - radius * .12, y - radius * .16, radius * .04, x, y, radius)
  depth.addColorStop(0, '#ffffff30')
  depth.addColorStop(.3, '#ffffff08')
  depth.addColorStop(1, '#3a120a30')
  c.fillStyle = depth
  c.fillRect(0, 0, w, h)
  c.restore()

  // Two scales on the stone around the pool
  c.fillStyle = c.strokeStyle = '#4a3524'
  c.lineWidth = 1.5
  c.font = '600 12px "Gill Sans", "Gill Sans MT", "Trebuchet MS", "Noto Sans", sans-serif'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  function mark(angle: number, side: -1 | 1, name: string) {
    const dx = side * Math.sin(angle), dy = Math.cos(angle)
    c.beginPath()
    c.moveTo(x + dx * (radius + 3), y + dy * (radius + 3))
    c.lineTo(x + dx * (radius + 7), y + dy * (radius + 7))
    c.stroke()
    if (name) c.fillText(name, x + dx * (radius + 16), y + dy * (radius + 16))
  }
  for (const db of [-40, -30, -20, -10, 0, 10]) mark(levelAngle(db), -1, db > 0 ? '+' + db : String(db).replace('-', '−'))
  for (const db of [0, 3, 6, 12, 18, 24]) mark(squeezeAngle(db), 1, String(db))

  function needle(angle: number, side: -1 | 1, color: string) {
    const dx = side * Math.sin(angle), dy = Math.cos(angle)
    c.save()
    c.lineCap = 'round'
    c.shadowColor = '#2a0d05aa'
    c.shadowBlur = 5
    c.shadowOffsetY = 3
    c.strokeStyle = color
    c.lineWidth = 4
    c.beginPath()
    c.moveTo(x + dx * radius * .3, y + dy * radius * .3)
    c.lineTo(x + dx * radius * .96, y + dy * radius * .96)
    c.stroke()
    c.restore()
  }
  c.globalAlpha = view.lit ? 1 : .55
  needle(levelAngle(view.level), -1, '#fff6df')
  needle(squeezeAngle(view.squeeze), 1, '#ffb52e')
  c.globalAlpha = 1
}
