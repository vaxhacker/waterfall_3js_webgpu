import { dice, fade, shape, texture, type Ink, type Point } from '@waterfallsim/studio/ui/reference/brush'
import { tileNoise } from '@waterfallsim/studio/ui/reference/noise'
import { clamp, smooth } from '@waterfallsim/studio/ui/reference/relief'
import { rock, type Rock } from '@waterfallsim/studio/ui/encascada/rocks'
import { fallingStrip, mist, stream } from '@waterfallsim/studio/ui/encascada/water'

const rough = tileNoise(733)

/** Break a straight outline into the small steps of a real one. */
export function ragged(points: readonly Point[], amount: number, seed = 0, step = 3) {
  const out: Point[] = []
  for (let i = 1; i < points.length; i++) {
    const [x0, y0] = points[i - 1]!
    const [x1, y1] = points[i]!
    const count = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / step))
    for (let k = i === 1 ? 0 : 1; k <= count; k++) {
      const t = k / count
      const x = x0 + (x1 - x0) * t
      const y = y0 + (y1 - y0) * t
      const push = (rough((x + seed * 31) / 190, (y + seed * 17) / 190, 6, 6, 5) - 0.5) * 2 * amount
      out.push([x + push, y + push * 0.8])
    }
  }
  return out
}

/** Paint a picture on its own sheet, soften its edges and lay it down. */
export function melt(
  c: Ink,
  { x, y, width, height, left = 0, right = 0, top = 0, bottom = 0, alpha = 1, mode = 'source-over' }: {
    x: number
    y: number
    width: number
    height: number
    /** How much of each side fades away, 0–1 of the picture. */
    left?: number
    right?: number
    top?: number
    bottom?: number
    alpha?: number
    mode?: GlobalCompositeOperation
  },
  draw: (ink: Ink, width: number, height: number) => void,
) {
  const density = c.getTransform().a
  const sheet = document.createElement('canvas')
  sheet.width = Math.ceil(width * density)
  sheet.height = Math.ceil(height * density)
  const ink = sheet.getContext('2d')
  if (!ink || !sheet.width || !sheet.height) return
  ink.scale(density, density)
  ink.save()
  draw(ink, width, height)
  ink.restore()
  ink.globalCompositeOperation = 'destination-in'
  const soft = (from: Point, to: Point, near: number, far: number) => {
    const eased = (at: number, flip: boolean) => [0, 0.25, 0.5, 0.75, 1].map((t) => [flip ? 1 - at * (1 - t) : at * t, `rgb(0 0 0 / ${flip ? 1 - smooth(0, 1, t) : smooth(0, 1, t)})`] as const)
    ink.fillStyle = fade(ink, from, to, [...(near ? eased(near, false) : [[0, '#000'] as const]), ...(far ? eased(far, true) : [[1, '#000'] as const])])
    ink.fillRect(0, 0, width, height)
  }
  if (left || right) soft([0, 0], [width, 0], left, right)
  if (top || bottom) soft([0, 0], [0, height], top, bottom)
  c.save()
  c.globalAlpha = alpha
  c.globalCompositeOperation = mode
  c.drawImage(sheet, x, y, width, height)
  c.restore()
}

/** Broad uneven light, so a flat texture reads as a lit wall. */
export function dapple(c: Ink, width: number, height: number, seed: number, strength = 0.5) {
  const sheet = document.createElement('canvas')
  sheet.width = 72
  sheet.height = Math.max(8, Math.round((72 * height) / width))
  const ink = sheet.getContext('2d')
  if (!ink) return
  const image = ink.createImageData(sheet.width, sheet.height)
  for (let y = 0, i = 0; y < sheet.height; y++) {
    for (let x = 0; x < sheet.width; x++, i += 4) {
      const n = rough((x / 72 + seed * 0.13) % 1, (y / 72 + seed * 0.29) % 1, 4, 4, 4)
      const lit = n > 0.5
      image.data[i] = image.data[i + 1] = lit ? 255 : 0
      image.data[i + 2] = lit ? 220 : 16
      image.data[i + 3] = 255 * clamp(Math.abs(n - 0.5) * 2.6) * strength
    }
  }
  ink.putImageData(image, 0, 0)
  c.save()
  c.globalCompositeOperation = 'overlay'
  c.imageSmoothingQuality = 'high'
  c.drawImage(sheet, 0, 0, width, height)
  c.restore()
}

const wall = (c: Ink, path: Path2D, name: Rock, scale: number, x = 0, y = 0) => texture(c, path, rock(name), scale, x, y)

/** One tall white fall in a wooded gorge. */
export function tallFall(c: Ink, w: number, h: number, time = 3) {
  c.fillStyle = fade(c, [0, 0], [0, h * 0.5], [[0, '#7fb2d8'], [1, '#eaf3ee']])
  c.fillRect(0, 0, w, h)
  const lip = h * 0.17
  const x = w * 0.52
  const cliff = shape([[0, h], ...ragged([[0, lip * 0.5], [w * 0.2, lip * 0.42], [x - w * 0.07, lip], [x + w * 0.07, lip], [w * 0.8, lip * 0.3], [w, lip * 0.55]], h * 0.03, 3), [w, h]])
  wall(c, cliff, 'crag', h / 620, 0, 0)
  c.fillStyle = fade(c, [0, 0], [w, 0], [[0, '#0b1a10b0'], [0.3, '#4a55382e'], [0.6, '#fff2c426'], [1, '#060d0ab8']])
  c.fill(cliff)
  c.save()
  c.clip(cliff)
  dapple(c, w, h, 5, 0.75)
  c.restore()
  // Dark wet rock beside the water.
  const wet = c.createLinearGradient(x - w * 0.2, 0, x + w * 0.2, 0)
  for (const [at, color] of [[0, '#0000'], [0.4, '#040b0fcc'], [0.6, '#040b0fcc'], [1, '#0000']] as const) wet.addColorStop(at, color)
  c.fillStyle = wet
  c.fillRect(x - w * 0.2, lip, w * 0.4, h)
  const half = w * 0.058
  const foot = h * 0.86
  const columns = Math.max(12, Math.round(half * 2.4))
  for (let i = 0; i < columns; i++) {
    const u = i / (columns - 1) - 0.5
    const wide = (2 * half) / columns
    // Thin torn strands hang off both sides of the main sheet.
    c.globalAlpha = Math.min(1, (0.5 - Math.abs(u)) * 7 + 0.25) * (0.7 + 0.3 * rough(i / columns, 0.7, 9, 2, 2))
    const from = lip + 2 + u * u * h * 0.05
    fallingStrip(c, { x: x + u * 2 * half * 0.8, width: wide + 0.7, top: from, bottom: foot + 2, lean: u * half * 1.1, meters: 60, time: time + rough(i / columns, 0.2, 14, 2, 2) * 1.2, column: i / columns })
  }
  c.globalAlpha = 1
  for (const [side, base, seed] of [[-1, 0.52, 7], [1, 0.46, 13], [-1, 0.74, 19], [1, 0.7, 29]] as const) {
    const near = base > 0.6
    const edge = side < 0 ? 0 : w
    const reach = near ? w * 0.4 : w * 0.33
    const slope = ragged([[edge, h * (base - 0.4)], [edge - side * reach * 0.42, h * (base - 0.17)], [edge - side * reach, h]], h * 0.05, seed, 2)
    const trees = shape([...slope, [edge, h]])
    texture(c, trees, rock('wood'), h / (near ? 940 : 1500), seed * 9, seed * 5)
    c.fillStyle = fade(c, [edge, 0], [edge - side * reach, 0], near ? [[0, '#02120bd0'], [1, '#0b321a55']] : [[0, '#0a2a1c90'], [1, '#c6d99a35']])
    c.fill(trees)
  }
  const pool = shape(ragged([[w * 0.12, h * 1.01], [w * 0.3, h * 0.9], [w * 0.52, h * 0.865], [w * 0.74, h * 0.9], [w * 0.92, h * 1.01]], h * 0.008, 41))
  c.save()
  c.clip(pool)
  stream(c, [[0, h * 0.84], [w, h * 0.84], [w, h], [0, h]], time, 20, h / 420, 0)
  c.fillStyle = fade(c, [0, h * 0.86], [0, h], [[0, '#e9f6f4c0'], [0.5, '#2f7f8640'], [1, '#062a33a0']])
  c.fillRect(0, 0, w, h)
  c.restore()
  mist(c, { x, y: h * 0.9, spread: w * 0.13, rise: h * 0.2, size: h * 0.085, time, amount: 0.9, count: 34 })
  mist(c, { x: x + w * 0.03, y: h * 0.8, spread: w * 0.2, rise: h * 0.4, size: h * 0.13, time: time + 9, amount: 0.3, count: 22 })
}

/** A wide curved brink in low sun, with a bow standing in its spray. */
export function broadFall(c: Ink, w: number, h: number, time = 3) {
  c.fillStyle = fade(c, [0, 0], [0, h * 0.4], [[0, '#4a83bd'], [0.65, '#bcd9e6'], [1, '#fdf0d2']])
  c.fillRect(0, 0, w, h)
  const horizon = h * 0.22
  const shore = shape([[0, h], ...ragged([[0, horizon * 0.72], [w * 0.4, horizon * 0.86], [w * 0.7, horizon * 0.8], [w, horizon * 0.6]], h * 0.03, 3, 2), [w, h]])
  texture(c, shore, rock('wood'), h / 900, 0, 0)
  c.fillStyle = fade(c, [0, horizon * 0.6], [0, horizon * 1.1], [[0, '#b9d2c98c'], [1, '#2c4a2e66']])
  c.fill(shore)
  const brink = (u: number) => h * (0.36 - 0.115 * Math.sin(Math.PI * clamp(u * 1.06 - 0.03)) ** 0.7 + 0.02 * (rough(u, 0.4, 7, 2, 3) - 0.5))
  const foot = (u: number) => h * (0.98 - 0.36 * Math.sin(Math.PI * clamp(u)) ** 0.75)
  const river: Point[] = [[0, horizon], [w, horizon]]
  for (let i = 40; i >= 0; i--) river.push([(w * i) / 40, brink(i / 40) + 2])
  const water = stream(c, river, time, 24, h / 520, 0.4)
  c.fillStyle = fade(c, [0, horizon], [0, h * 0.4], [[0, '#f8efd4b8'], [0.45, '#5fa9ad40'], [1, '#12666a80']])
  c.fill(water)
  const count = Math.round(w / 2)
  for (let i = 0; i < count; i++) {
    const u = i / count
    const top = brink(u)
    fallingStrip(c, { x: u * w, width: w / count + 0.8, top, bottom: foot(u), lean: (u - 0.5) * -h * 0.05, meters: 40, time, column: u * 4 })
  }
  // Shade follows the curve: the far wall is bright and the wings turn away.
  const sheet = shape([
    ...Array.from({ length: 41 }, (_, i) => [(w * i) / 40, brink(i / 40)] as const),
    ...Array.from({ length: 41 }, (_, i) => [w - (w * i) / 40, foot(1 - i / 40)] as const),
  ])
  c.fillStyle = fade(c, [0, 0], [w, 0], [[0, '#04323fa8'], [0.24, '#0d606640'], [0.5, '#fff6dc30'], [0.8, '#0d5a663c'], [1, '#032833b0']])
  c.fill(sheet)
  c.fillStyle = fade(c, [0, h * 0.24], [0, h * 0.52], [[0, '#1f8f8ca0'], [1, '#1f8f8c00']])
  c.fill(sheet)
  for (const [side, seed] of [[-1, 5], [1, 11]] as const) {
    const edge = side < 0 ? 0 : w
    const cliff = shape([[edge, h * 0.34], ...ragged([[edge, h * 0.34], [edge - side * w * 0.05, h * 0.4], [edge - side * w * 0.1, h * 0.72], [edge - side * w * 0.17, h]], h * 0.025, seed, 2), [edge, h]])
    wall(c, cliff, 'cap', h / 700, 0, 0)
    c.fillStyle = '#0a1a1c8c'
    c.fill(cliff)
  }
  const deepPool: Point[] = [[0, h]]
  for (let i = 0; i <= 40; i++) deepPool.push([(w * i) / 40, foot(i / 40) - 1])
  deepPool.push([w, h])
  const pool = stream(c, deepPool, time, 16, h / 480, 0.3)
  c.fillStyle = fade(c, [0, h * 0.62], [0, h], [[0, '#e8f7f4d0'], [0.4, '#2b8b8d50'], [1, '#04363fa8']])
  c.fill(pool)
  mist(c, { x: w * 0.5, y: h * 0.74, spread: w * 0.26, rise: h * 0.34, size: h * 0.13, time, amount: 0.85, count: 60 })
  mist(c, { x: w * 0.55, y: h * 0.6, spread: w * 0.2, rise: h * 0.5, size: h * 0.17, time: time + 5, amount: 0.34, count: 30, drift: h * 0.12 })
  bow(c, w * 0.4, h * 1.02, h * 0.62, h * 0.062, 0.3)
}

/** The primary bow: red outside, violet inside, and a paler sky within it. */
export function bow(c: Ink, x: number, y: number, radius: number, thick: number, alpha: number) {
  const ring = c.createRadialGradient(x, y, radius - thick, x, y, radius)
  const colors = ['#fff0', '#8a5cff', '#3a7bff', '#27c46a', '#ffe14a', '#ff8a2a', '#ff3b2a', '#ff3b2a00']
  for (const [i, color] of colors.entries()) ring.addColorStop(i / (colors.length - 1), color)
  c.save()
  c.globalCompositeOperation = 'screen'
  c.globalAlpha = alpha
  c.fillStyle = ring
  c.beginPath()
  c.arc(x, y, radius, Math.PI, 2 * Math.PI)
  c.arc(x, y, radius - thick, 2 * Math.PI, Math.PI, true)
  c.fill()
  c.restore()
}

/** A wall of cooled basalt, each column a prism with its own lit side. */
export function columnWall(c: Ink, w: number, h: number, seed = 5) {
  c.fillStyle = '#0c1116'
  c.fillRect(0, 0, w, h)
  const random = dice(seed * 911)
  const stone = rock('basalt')
  for (let row = 0; row < 3; row++) {
    const wide = h * (0.085 + row * 0.026)
    const shift = random() * wide
    for (let x = -shift - wide; x < w + wide; x += wide * 0.96) {
      const top = h * (0.05 + row * 0.24) + (random() - 0.5) * h * (0.16 + row * 0.12) + smooth(0, w, x) * h * 0.1
      const a = wide * (0.26 + random() * 0.12)
      const b = wide * (0.7 + random() * 0.1)
      const lift = wide * 0.2
      const faces = [[0, a, 0.2, 0], [a, b, 0, 0], [b, wide, 0, 0.2]] as const
      faces.forEach(([from, to, l, r], k) => {
        const face = shape([[x + from, top + l * wide], [x + to, top + r * wide], [x + to, h], [x + from, h]])
        texture(c, face, stone, h / 620, x * 3 + k * 40, top * 2)
        c.fillStyle = [`#ffe2b04d`, '#1a243030', '#02060cb0'][k]!
        c.fill(face)
        c.strokeStyle = '#05080c99'
        c.lineWidth = 0.7
        c.stroke(face)
      })
      for (let y = top + wide * (0.8 + random()); y < h; y += wide * (0.9 + random() * 1.4)) {
        c.strokeStyle = '#0207108c'
        c.beginPath()
        c.moveTo(x, y + wide * 0.16)
        c.lineTo(x + a, y)
        c.lineTo(x + b, y)
        c.lineTo(x + wide, y + wide * 0.16)
        c.stroke()
      }
      const cap = shape([[x, top + 0.2 * wide], [x + a, top], [x + b, top], [x + wide, top + 0.2 * wide], [x + b, top - lift * 0.1 + 0.02 * wide], [x + a, top - lift * 0.1]])
      c.fillStyle = '#cfd6d2'
      c.fill(cap)
    }
    c.fillStyle = fade(c, [0, 0], [0, h], [[0, '#0000'], [1, row < 2 ? '#02060e8c' : '#02060e30']])
    c.fillRect(0, 0, w, h)
  }
  dapple(c, w, h, seed, 0.5)
}

/** Flat beds of rock in raking light. */
export function beds(c: Ink, w: number, h: number) {
  const layers: readonly (readonly [Rock, number])[] = [['cap', 0.26], ['shale', 0.2], ['red', 0.22], ['sand', 0.18], ['shale', 0.14]]
  let y = 0
  for (const [name, part] of layers) {
    const band = shape([...ragged([[0, y * h], [w, y * h]], y ? h * 0.012 : 0, 3 + y * 9, 4), [w, (y + part) * h + 3], [0, (y + part) * h + 3]])
    wall(c, band, name, h / 330, 0, y * h)
    c.fillStyle = fade(c, [0, y * h], [0, (y + part) * h], [[0, '#fff3cc3a'], [0.2, '#0000'], [1, '#00050f8c']])
    c.fill(band)
    y += part
  }
  dapple(c, w, h, 9, 0.6)
}
