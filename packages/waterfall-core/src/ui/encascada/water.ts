import type { Ink, Point } from '@waterfallsim/studio/ui/reference/brush'
import { fade, shape } from '@waterfallsim/studio/ui/reference/brush'
import { tileNoise } from '@waterfallsim/studio/ui/reference/noise'
import { clamp, smooth } from '@waterfallsim/studio/ui/reference/relief'

const gravity = 9.81

function picture(width: number, height: number, pixel: (u: number, v: number, rgba: number[]) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const c = canvas.getContext('2d')
  if (!c) return canvas
  const image = c.createImageData(width, height)
  const rgba = [0, 0, 0, 0]
  for (let y = 0, i = 0; y < height; y++) {
    for (let x = 0; x < width; x++, i += 4) {
      pixel(x / width, y / height, rgba)
      for (let k = 0; k < 4; k++) image.data[i + k] = rgba[k]!
    }
  }
  c.putImageData(image, 0, 0)
  return canvas
}
function once<T>(make: () => T) {
  let kept: T | undefined
  return () => (kept ??= make())
}

/** White strands over blue-green, twice as tall as the pattern repeats. */
const strands = once(() => {
  const noise = tileNoise(307)
  const tile = picture(160, 256, (u, v, out) => {
    const fine = noise(u, v, 40, 3, 3)
    const broad = noise(u, v, 9, 2, 3)
    const white = smooth(0.38, 0.72, fine * 0.62 + broad * 0.42)
    out[0] = 96 + 158 * white
    out[1] = 168 + 87 * white
    out[2] = 190 + 65 * white
    out[3] = 255 * clamp(0.68 + white * 0.5)
  })
  const tall = document.createElement('canvas')
  tall.width = 160
  tall.height = 512
  const c = tall.getContext('2d')
  c?.drawImage(tile, 0, 0)
  c?.drawImage(tile, 0, 256)
  return tall
})

/** Long low ripples for a river seen at a slant. */
const ripples = once(() => {
  const noise = tileNoise(509)
  return picture(256, 128, (u, v, out) => {
    const wave = noise(u, v, 5, 14, 4)
    const glint = smooth(0.56, 0.78, noise(u, v, 12, 40, 3))
    const shade = wave - 0.5
    out[0] = 58 + shade * 74 + glint * 150
    out[1] = 128 + shade * 88 + glint * 110
    out[2] = 150 + shade * 86 + glint * 92
    out[3] = 255
  })
})

/** Soft clumps of spray. Each has its own ragged edge. */
const puffs = once(() => [601, 607, 613, 617].map((seed) => {
  const noise = tileNoise(seed)
  return picture(96, 96, (u, v, out) => {
    const r = Math.hypot(u - 0.5, v - 0.5) * 2
    const body = clamp(1 - r) ** 1.35
    const lump = noise(u, v, 5, 5, 4)
    const density = clamp(body * (0.45 + lump * 1.1) - 0.06)
    const lit = 232 + 23 * (1 - v)
    out[0] = lit
    out[1] = lit + 1
    out[2] = 255
    out[3] = 255 * density
  })
}))

/** A sheet of falling water, seen from its downstream side. Each strip shows
 * the water that left the lip the right number of seconds ago, so strands
 * stretch and speed up on the way down as they do in free fall. */
export function curtainSheet(
  c: Ink,
  { front, across, meters, time, alpha = 1, copies = 1, strips = 84 }: {
    /** The near edge at 0–1 of the way down. */
    front: (t: number) => Point
    /** From the near edge to the far edge. */
    across: Point
    meters: number
    time: number
    alpha?: number
    copies?: number
    strips?: number
  },
) {
  const tile = strands()
  const rate = 74
  const edge: Point[] = []
  for (let i = 0; i <= 14; i++) edge.push(front(i / 14))
  const far = edge.map(([x, y]) => [x + across[0], y + across[1]] as const).reverse()
  const sheet = shape([...edge, ...far])
  c.save()
  // Falling water is too full of air to see through. Without this body the
  // rock and the notch behind show as hard edges in the sheet.
  c.globalAlpha = alpha * 0.86
  c.fillStyle = '#79bccb'
  c.fill(sheet)
  for (let i = 0; i < strips; i++) {
    const t = i / strips
    const next = (i + 1) / strips
    const [x0, y0] = front(t)
    const [x1, y1] = front(next)
    const fallen = Math.sqrt((2 * t * meters) / gravity)
    const later = Math.sqrt((2 * next * meters) / gravity)
    // The pattern is laid out by seconds since the lip, so it joins from one
    // strip to the next and slides down as time runs.
    const from = ((((fallen - time) * rate) % 256) + 256) % 256
    const tall = Math.max(0.5, Math.min(120, (later - fallen) * rate))
    c.save()
    c.globalAlpha = alpha * (0.86 + 0.14 * t)
    c.transform(across[0] / copies, across[1] / copies, x1 - x0, y1 - y0 + 0.7, x0, y0)
    for (let k = 0; k < copies; k++) c.drawImage(tile, 0, from, 160, tall, k, 0, 1.004, 1)
    c.restore()
  }
  // Clear and green where it bends, white and torn lower down.
  const top = front(0)[1] + across[1]
  const foot = front(1)[1]
  c.fillStyle = fade(c, [0, top], [0, foot], [
    [0, '#1d7f86a6'], [0.2, '#3fa3a74d'], [0.5, '#ffffff14'], [1, '#ffffff8c'],
  ])
  c.fill(sheet)
  c.restore()
}

/** One narrow strip of a curtain seen straight on. Strips side by side can
 * follow any brink. */
export function fallingStrip(
  c: Ink,
  { x, width, top, bottom, lean = 0, meters, time, column }: {
    x: number
    width: number
    top: number
    bottom: number
    /** How far the foot stands to the side of the lip. */
    lean?: number
    meters: number
    time: number
    /** Which strand of the pattern, 0–1 and repeating. */
    column: number
  },
) {
  const tile = strands()
  const rate = 74
  const parts = 12
  // Join the parts on whole pixels. An overlap would show as a bright seam
  // across a thin sheet, and a gap as a dark one.
  const { d, f } = c.getTransform()
  const snap = (at: number) => (Math.round(at * d + f) - f) / d
  const from = (((column % 1) + 1) % 1) * 158
  for (let i = 0; i < parts; i++) {
    const t = i / parts
    const next = (i + 1) / parts
    const fallen = Math.sqrt((2 * t * meters) / gravity)
    const later = Math.sqrt((2 * next * meters) / gravity)
    const at = ((((fallen - time) * rate) % 256) + 256) % 256
    const tall = Math.max(0.5, Math.min(250, (later - fallen) * rate))
    const y = snap(top + (bottom - top) * t)
    const down = snap(top + (bottom - top) * next) - y
    if (down > 0) c.drawImage(tile, from, at, 2, tall, x + lean * t * t, y, width, down)
  }
}

/** River surface seen at a slant. It streams toward the left. */
export function stream(c: Ink, points: readonly Point[], time: number, speed: number, scale = 0.7, skew = -1.4) {
  const path = shape(points)
  const pattern = c.createPattern(ripples(), 'repeat')
  if (!pattern) return path
  pattern.setTransform(new DOMMatrix([scale, 0, skew * scale, scale * 0.5, -time * speed, 0]))
  c.fillStyle = pattern
  c.fill(path)
  return path
}

/** Spray that is born at a point, spreads, rises and thins. The clock is the
 * only state, so a paused picture is always the same picture. */
export function mist(
  c: Ink,
  { x, y, spread, rise, size, time, amount = 1, count = 26, drift = 0 }: {
    x: number
    y: number
    spread: number
    rise: number
    size: number
    time: number
    amount?: number
    count?: number
    drift?: number
  },
) {
  const sprites = puffs()
  c.save()
  for (let i = 0; i < count; i++) {
    const a = ((i * 0.61803) % 1 + 1) % 1
    const b = ((i * 0.75487) % 1 + 1) % 1
    const life = (time * (0.1 + 0.09 * b) + a) % 1
    const px = x + (b - 0.5) * 2 * spread * (0.35 + life * 0.8) + drift * life
    const py = y - rise * life ** 0.8 * (0.35 + a * 0.75)
    const r = size * (0.5 + life * 1.15) * (0.7 + b * 0.5)
    c.globalAlpha = amount * Math.sin(Math.PI * life) ** 0.8 * (0.24 + a * 0.3)
    c.drawImage(sprites[i & 3]!, px - r, py - r, 2 * r, 2 * r)
  }
  c.restore()
}

/** Water you can see into: lit at the surface, green, then nearly black. */
export function deep(c: Ink, top: number, bottom: number) {
  return fade(c, [0, top], [0, bottom], [
    [0, '#8fd6d2e0'], [0.05, '#4aaeb4e6'], [0.3, '#1f7f8fec'], [0.7, '#0f4a60f2'], [1, '#082436fa'],
  ])
}
