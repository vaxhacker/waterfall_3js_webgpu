import { css, mix, type Ink } from '@waterfallsim/studio/ui/growroom-ink'
import { sequence, turn, type Brush } from '@waterfallsim/studio/ui/growroom-leaf'

/** Draw a plant that stands on the origin. A unit is the eye's height at its depth. */
type Place = (c: Brush, unit: number) => void
export type ShrubLook = Record<'shrubs' | 'grass' | 'foreground', Place>

const tone = (shade: Ink, lit: Ink) => (t: number) => css([mix(shade[0], lit[0], t), mix(shade[1], lit[1], t), mix(shade[2], lit[2], t)])
const box = tone([0.006, 0.035, 0.02], [0.2, 0.4, 0.1])
const frond = tone([0.008, 0.045, 0.018], [0.2, 0.46, 0.07])
const silver = tone([0.04, 0.1, 0.05], [0.6, 0.7, 0.42])

function picture(size: number, draw: (c: OffscreenCanvasRenderingContext2D, rand: () => number) => void) {
  const image = new OffscreenCanvas(size, size), c = image.getContext('2d')
  if (c) {
    c.scale(size, size)
    c.lineCap = 'round'
    draw(c, sequence(5))
  }
  return image
}

// Leaves on a dome: dark in the hollows, bright where the crown meets the light.
function bush(c: OffscreenCanvasRenderingContext2D, rand: () => number) {
  for (let i = 0; i < 300; i++) {
    const t = i / 300, angle = rand() * turn, r = Math.sqrt(rand())
    const x = 0.5 + Math.cos(angle) * r * 0.42, y = 0.66 + Math.sin(angle) * r * 0.3 - t * 0.05
    c.fillStyle = box(Math.min(1, Math.max(0, t * 0.6 + (0.66 - y) * 1.5 + (0.5 - x) * 0.4) * (0.6 + rand() * 0.7)))
    const long = 0.03 + rand() * 0.02, tilt = angle + rand() - 0.5, dx = Math.cos(tilt) * long, dy = Math.sin(tilt) * long * 0.7
    c.beginPath()
    c.moveTo(x - dx, y - dy)
    c.quadraticCurveTo(x - dy * 0.75, y + dx * 0.55, x + dx, y + dy)
    c.quadraticCurveTo(x + dy * 0.75, y - dx * 0.55, x - dx, y - dy)
    c.fill()
  }
}

// Fronds arch out of one crown. The ones facing the viewer come last.
function fern(c: OffscreenCanvasRenderingContext2D, rand: () => number) {
  const fronds = Array.from({ length: 13 }, (_, i) => i * 2.4 + rand() * 0.5).sort((a, b) => Math.sin(a) - Math.sin(b))
  for (const angle of fronds) {
    const reach = Math.cos(angle) * 0.44, near = Math.sin(angle), high = 0.5 + rand() * 0.14 - near * 0.1
    const at = (t: number) => [0.5 + reach * t, 0.95 + near * 0.05 * t - high * Math.sin(t * 2.3) * (1 - 0.18 * t)] as const
    const light = 0.34 + 0.2 * near - 0.22 * Math.cos(angle) + rand() * 0.12
    for (let t = 0.12; t < 1; t += 0.034) {
      const [x, y] = at(t), [a, b] = at(t + 0.02), along = Math.atan2(b - y, a - x), long = 0.1 * Math.sin(Math.PI * t ** 0.62) + 0.006
      for (const side of [-1, 1]) {
        const lean = along + side * 0.95, ex = x + Math.cos(lean) * long, ey = y + Math.sin(lean) * long * 0.8 + long * 0.12
        c.strokeStyle = frond(Math.min(1, Math.max(0, light + t * 0.42 - side * 0.1)))
        c.lineWidth = 0.0105 * (1.1 - t * 0.55)
        c.beginPath()
        c.moveTo(x, y)
        c.quadraticCurveTo((x + ex) / 2, (y + ey) / 2 - 0.008, ex, ey)
        c.stroke()
      }
    }
  }
}

function reeds(c: OffscreenCanvasRenderingContext2D, rand: () => number) {
  for (let i = 0; i < 44; i++) {
    const lean = rand() * 2 - 1, top = 0.2 + rand() * 0.34 + Math.abs(lean) * 0.22, tip = 0.5 + lean * 0.42
    c.strokeStyle = silver(rand() * 0.6 + i / 110)
    c.lineWidth = 0.004 + rand() * 0.005
    c.beginPath()
    c.moveTo(0.5 + lean * 0.06, 0.97)
    c.bezierCurveTo(0.5 + lean * 0.1, 0.6, 0.5 + lean * 0.2, top, tip, top + Math.abs(lean) * 0.16)
    c.stroke()
    if (i % 6) continue
    // A few feathery plumes rise above the blades.
    const x = 0.5 + lean * 0.22, y = 0.08 + rand() * 0.14
    c.strokeStyle = silver(0.75)
    c.lineWidth = 0.004
    c.beginPath()
    c.moveTo(0.5 + lean * 0.05, 0.95)
    c.quadraticCurveTo(0.5 + lean * 0.1, 0.5, x, y)
    for (let k = 0; k < 12; k++) for (const side of [-1, 1]) {
      const py = y + 0.02 + k * 0.012, px = x - lean * 0.006 * k
      c.moveTo(px, py)
      c.lineTo(px + side * 0.005 * (3 + k * 0.4) + lean * 0.01, py - 0.014)
    }
    c.stroke()
  }
}

/** The other bank plants. Three pictures, placed at every distance. */
export function* shrubLook(pixels: number): Generator<void, ShrubLook> {
  const size = Math.ceil(pixels)
  const place = (image: OffscreenCanvas, wide: number): Place => (c, unit) =>
    c.drawImage(image, -unit * wide / 2, -unit * wide * 0.95, unit * wide, unit * wide)
  const shrubs = place(picture(size, bush), 0.66)
  yield
  const grass = place(picture(size, reeds), 0.74)
  yield
  return { shrubs, grass, foreground: place(picture(size, fern), 0.62) }
}
