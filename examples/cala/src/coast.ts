import {
  brush,
  clamp,
  noise,
  wash,
  type Brush,
  type Point,
  type Surface,
} from '@waterfallsim/studio/ui/plate-brush'

export type Ink = string | CanvasGradient
export const rect = (c: Surface, x: number, y: number, w: number, h: number, ink: Ink) => {
  c.fillStyle = ink
  c.fillRect(x, y, w, h)
}
export function path(c: Surface, d: string, fill: Ink | null, stroke?: Ink, thickness = 1) {
  const p = new Path2D(d)
  if (fill) {
    c.fillStyle = fill
    c.fill(p)
  }
  if (stroke) {
    c.strokeStyle = stroke
    c.lineWidth = thickness
    c.stroke(p)
  }
}
export function local(c: Surface, x: number, y: number, k: number, draw: () => void) {
  c.save()
  c.translate(x, y)
  c.scale(k, k)
  draw()
  c.restore()
}
import type { Light } from '@calastudio/sdk/flow'
export { lights, type Light } from '@calastudio/sdk/flow'

function coastRange(p: Brush, x: number, y: number, w: number, h: number, n: number, ink: Ink) {
  const points: Point[] = [[x, y + 18]]
  for (let i = 0; i <= 300; i++) {
    const u = i / 300
    const crest = Math.sin(u * Math.PI) ** 0.8
    const rise = heightAt(u, n) * h
    points.push([x + w * u, y - crest * rise])
  }
  points.push([x + w, y + 18])
  p.shape(points, ink)
}
function heightAt(t: number, n: number) {
  return 0.61 + 0.33 * wash(t * 6.3, n) + 0.5 * noise(t * 2.5, n) + 0.13 * noise(t * 27, n)
}
function boat(p: Brush, x: number, y: number, k: number, dark = false) {
  const { c, line, shape, segment, lin, dot, rand } = p
  local(c, x, y, k, () => {
    const paper = dark ? '#f4c591' : '#fffbe9'
    shape(
      [
        [-48, 0],
        [40, 0],
        [28, 9],
        [-33, 10],
      ],
      dark ? '#643646' : '#174e73',
    )
    segment(-46, 0, 37, 0, '#f9e8b9', 2)
    segment(-5, -114, -5, 0, '#1e415d', 2)
    line(
      [
        [-43, -3],
        [-5, -110],
        [36, -3],
      ],
      '#294e65',
      0.8,
    )
    path(c, 'M-8 -109 Q-28 -57 -43 -6 L-8 -9Z', lin(-44, -50, 0, -50, paper, '#fdfaf3', '#e9e6ce'))
    path(c, 'M-2 -96 L36 -8 Q22 -14 -2 -12Z', dark ? '#da6238' : '#fff3d9')
    shape(
      [
        [-5, -114],
        [14, -110],
        [-5, -106],
      ],
      '#d7472b',
    )
    for (let i = 0; i < 65; i++) {
      const depth = rand(10, 73)
      dot(rand(-23, 16) * (1 - depth / 78), depth, rand(2, 15), '#fff6cc40', rand(0.5, 1.9))
    }
  })
}
function village(p: Brush, x: number, y: number, k: number) {
  const { c, shape, choose, rand, segment, rnd, dot } = p
  local(c, x, y, k, () => {
    for (let i = 0; i < 84; i++) {
      const a = rand(-165, 140),
        b = rand(-36, 10) - Math.max(0, 1 - Math.abs(a + 46) / 107) * 48
      const h = rand(6, 18),
        w = rand(9, 20)
      if (rnd() < 0.24) {
        dot(a, b + 3, rand(2, 5), choose(['#506e66', '#43665d', '#52866d']), rand(12, 24), rand(-0.06, 0.08))
        continue
      }
      const t = choose(['#fff1c7', '#fffbec', '#f9d1ad', '#ffe2bf'])
      rect(c, a, b, w, h, t)
      rect(c, a + w * 0.74, b, w * 0.27, h, '#b18d7d')
      rect(c, a, b, w, 2.6, choose(['#cc6547', '#b05542', '#f8e8c4']))
      segment(a + w * 0.43, b + h * 0.3, a + w * 0.43, b + h * 0.8, '#4b798a', 1.5)
      if (i === 38 && b < -18) {
        rect(c, a, b - 30, 10, 30, t)
        shape(
          [
            [a - 2, b - 30],
            [a + 5, b - 49],
            [a + 12, b - 30],
          ],
          '#ae6b4c',
        )
        rect(c, a + 4, b - 26, 3, 6, '#4a6779')
      }
    }
    for (let i = 0; i < 100; i++) {
      const a = rand(-205, 212)
      dot(a, 12 + rand(-8, 7), rand(6, 22), choose(['#347e77', '#407775', '#5b8381', '#6c9689']), rand(3, 11))
    }
  })
}

/** The coast is drawn through the opening, so it also works in the taller phone framing. */
export function seascape(c: Surface, left: number, top: number, w: number, h: number, light: Light) {
  const p = brush(c, 905)
  const { lin, soft, dot, rand, segment, choose, rnd } = p
  const golden = light === 'Apricot',
    night = light === 'Twilight'
  const y = top + h * 0.58
  rect(
    c,
    left,
    top,
    w,
    h,
    lin(
      0,
      top,
      0,
      y,
      ...(night
        ? ['#151d52', '#69588e', '#ef8d79']
        : golden
          ? ['#5995bc', '#f7b47c', '#ffe7ad']
          : ['#2b81b8', '#8ed6df', '#fff3c9']),
    ),
  )
  const sun = left + w * 0.37
  soft(sun, y - h * 0.16, h * 0.33, h * 0.35, night ? '#ffd6b337' : golden ? '#ffe688ef' : '#fff7b590')
  dot(sun, y - h * 0.16, h * 0.057, night ? '#fff8e5' : '#fff9d6')
  if (night)
    for (let i = 0; i < 110; i++)
      dot(rand(left, left + w), rand(top, y - h * 0.18), rand(0.4, 1.5), '#fffbe489')
  for (let i = 0; i < 160; i++) {
    const x = rand(left, left + w),
      v = rand(top + h * 0.14, y - 24)
    const mist = wash(x / 114, v / 59)
    if (mist > 0.12) dot(x, v, rand(15, 126), night ? '#ffa9981c' : '#fffde83a', rand(1.4, 6))
  }
  for (let i = 0; i < 8; i++) {
    const x = rand(left + w * 0.12, left + w * 0.74),
      v = rand(top + h * 0.17, y - h * 0.21),
      k = rand(0.4, 1.25)
    local(c, x, v, k, () => {
      c.rotate(rand(-0.28, 0.28))
      path(c, 'M-13 0Q-5 0 0 5Q5 -1 14 -3Q6 0 0 7Q-4 2 -13 0', '#314c5e')
    })
  }
  coastRange(
    p,
    left - w * 0.25,
    y,
    w * 1.45,
    h * 0.14,
    17,
    lin(0, y - h * 0.19, 0, y, night ? '#574774' : '#82b3c3', night ? '#ac7992' : '#bdd6cb'),
  )
  coastRange(p, left - w * 0.06, y, w * 0.7, h * 0.2, 44, night ? '#353965' : '#6599ad')
  coastRange(p, left + w * 0.42, y, w * 0.89, h * 0.24, 36, night ? '#373b65' : '#457f90')
  village(p, left + w * 0.88, y - h * 0.011, w / 820)
  const sea = lin(
    0,
    y,
    0,
    top + h,
    ...(night
      ? ['#725788', '#214073', '#233363']
      : golden
        ? ['#6c8d9a', '#328fa0', '#73b3a6']
        : ['#176da3', '#118db2', '#27b9bf', '#65ced0']),
  )
  rect(c, left, y, w, h * 0.42, sea)
  segment(left, y, left + w, y, night ? '#f3c4a5' : '#fffee1', 1.5)
  for (let i = 0; i < 2600; i++) {
    const u = rnd(),
      v = rand(0, 1)
    const x = left + u * w,
      b = y + v * h * 0.42
    const q = clamp(1 - Math.abs(x - sun) / (w * (0.06 + v * 0.18)))
    const sparkle = rnd() < q * 0.85
    const ink = sparkle
      ? choose(['#fff8cc92', '#ffefd689', '#fff8dbef'])
      : choose(['#ffffff34', '#1b638f55', '#e1f8ea50', '#00638642'])
    dot(x, b, rand(1.5, 13 + v * 10), ink, rand(0.25, 0.94 + v), rand(-0.04, 0.04))
  }
  soft(sun, y + h * 0.12, w * 0.24, h * 0.21, night ? '#ff7a643b' : '#ffdd8536')
  boat(p, left + w * 0.28, y + h * 0.115, w * 0.00072, golden)
  boat(p, left + w * 0.63, y + h * 0.18, w * 0.00129, true)
  boat(p, left + w * 0.75, y + h * 0.06, w * 0.00036)
}

/** A dry wash used sparingly on plaster and cut stone. */
export function plaster(p: Brush, x: number, y: number, w: number, h: number, amount = 1) {
  const { dot, rand, rnd, choose } = p
  for (let i = 0; i < Math.floor(w * h * 0.0023 * amount); i++) {
    const u = x + rnd() * w,
      v = y + rnd() * h
    const r = rand(0.4, 9)
    const tone = wash(u / 100, v / 94)
    dot(
      u,
      v,
      r,
      tone > 0.1 ? choose(['#fff8d518', '#fff4cd22']) : '#6139230c',
      r * rand(0.15, 1.1),
      rand(-1.4, 1.4),
    )
  }
}

export function paper(c: Surface, amount = 1) {
  const n = 250
  const tile = document.createElement('canvas')
  tile.width = tile.height = n
  const tc = tile.getContext('2d')!
  const { rnd } = brush(tc, 1208)
  const pixels = tc.createImageData(n, n)
  for (let i = 0; i < n * n; i++) {
    const x = i % n,
      y = Math.floor(i / n)
    const v = 16 * (rnd() - 0.5) + 7 * (rnd() - 0.5) + 5 * noise(x / 2, y / 2) + 5 * noise(x / 6, y / 5)
    pixels.data[4 * i] = pixels.data[4 * i + 1] = pixels.data[4 * i + 2] = v > 0 ? 255 : 0
    pixels.data[4 * i + 3] = Math.abs(v) * amount
  }
  tc.putImageData(pixels, 0, 0)
  const pattern = c.createPattern(tile, 'repeat')
  if (!pattern) return
  c.save()
  c.resetTransform()
  c.fillStyle = pattern
  c.fillRect(0, 0, c.canvas.width, c.canvas.height)
  c.restore()
}

export function coping(p: Brush, x: number, y: number, w: number, h: number, tile = 143) {
  const { c, lin, segment, rand } = p
  rect(
    c,
    x,
    y,
    w,
    h,
    lin(0, y, 0, y + h, '#ffc99b', '#ffdfac', [0.43, '#ffeecc'], [0.46, '#c98865'], '#a56041'),
  )
  for (let a = x - tile * 0.3; a < x + w; a += tile) {
    const t = rand(-11, 14),
      s = rand(-4, 3)
    p.line(
      [
        [a, y],
        [a + t, y + h * 0.45],
        [a + t + s, y + h],
      ],
      '#8d5a4389',
      1.4,
    )
    segment(a + 1, y, a + t + 2, y + h * 0.43, '#fff6cd', 1)
  }
  segment(x, y + h * 0.45, x + w, y + h * 0.45, '#fff6df', 2.6)
  segment(x, y + h * 0.49, x + w, y + h * 0.49, '#7d523b80', 1.5)
  plaster(p, x, y, w, h, 2)
}

/** Read from a copy of only the reflected band. Repeatedly asking a drawing
 * surface to read its own pixels can force a full flush for every scanline. */
export function reflectPool(p: Brush, w: number, h: number, water: number, source: HTMLCanvasElement) {
  const { c, lin } = p
  const height = h - water
  const pixel = c.canvas.height / h
  const offset = Math.max(0, Math.floor((water - height * 1.6 - 72) * pixel))
  const lines = Math.max(1, Math.ceil(water * pixel) - offset)
  if (source.width !== c.canvas.width || source.height !== lines) {
    source.width = c.canvas.width
    source.height = lines
  }
  source.getContext('2d')!.drawImage(c.canvas, 0, -offset)
  c.save()
  c.beginPath()
  c.rect(0, water, w, height)
  c.clip()
  rect(c, 0, water, w, height, lin(0, water, 0, h, '#236478', '#1fa8a7'))
  // Reflect the actual terrace, its pot and the current tile design in broken horizontal strokes.
  const dy = Math.max(1, 1 / pixel)
  for (let y = water; y < h; y += dy) {
    const ratio = (y - water) / height
    const wave = wash(y * 0.076, 12)
    const sy = water - (y - water) * 1.59 + (7 + 44 * ratio) * wave
    const shift = 21 * noise(y / 4, 94) + noise(y / 12, 30) * 26 * ratio
    c.drawImage(
      source,
      0,
      clamp((sy - 1) * pixel - offset, 0, lines - 2),
      source.width,
      2,
      shift - 30,
      y,
      w + 60,
      dy + 1,
    )
  }
  c.restore()
}

/** The lighting over the reflection is independent of the tile design. */
export function poolLight(p: Brush, w: number, h: number, water: number, light: Light) {
  const { c, lin, rand, choose, dot, shape, rnd } = p
  const night = light === 'Twilight',
    gold = light === 'Apricot'
  const height = h - water
  c.save()
  c.beginPath()
  c.rect(0, water, w, height)
  c.clip()
  rect(
    c,
    -1,
    water,
    w + 2,
    height,
    lin(
      0,
      water,
      0,
      h,
      ...(night
        ? ['#273571b4', '#09485abb', '#084060da']
        : gold
          ? ['#197a8c79', '#007888a8', '#119e9acd']
          : ['#00557390', '#008fa0ad', '#18b5b9da']),
    ),
  )
  for (let i = 0; i < Math.floor(w * height * 0.004); i++) {
    const y = rand(water, h),
      x = rand(0, w),
      a = (y - water) / height
    const ink = choose(['#b9fee852', '#f4ffdc51', '#00577d65', '#00476936', '#8ff5dc38'])
    const r = rand(5, 60) * (a + 0.4)
    const d = rand(0.3, 3) * (a + 0.48)
    shape(
      [
        [x - r, y],
        [x - 5, y - d],
        [x + r, y + 0.8],
        [x + 7, y + d],
        [x - 8, y + d * 0.6],
      ],
      ink,
    )
  }
  for (let i = 0; i < w * height * 0.0025; i++) {
    const x = rnd() * w,
      y = rand(water, h)
    const reflection = Math.abs(x / w - 0.19)
    if (reflection < rand(0.07, 0.23) || rnd() > 0.85)
      dot(x, y, rand(0.8, 10), night ? '#fff6d777' : '#fffee79f', rand(0.4, 1.7))
  }
  c.restore()
}
