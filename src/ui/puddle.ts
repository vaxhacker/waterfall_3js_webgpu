/** The wet pavement of RiPPLEZ, painted once for each window size: broken
 * asphalt, its shoreline, the lights the water reflects and the beads and
 * paint on top. The water itself is live and drawn by pool-view.wgsl. */

export interface PuddleLayout {
  width: number
  height: number
  /** Where the puddle starts and ends, in CSS pixels. */
  top: number
  bottom: number
  narrow: boolean
}
type Ctx = CanvasRenderingContext2D
type Stops = readonly (readonly [number, string])[]

/** Canvas pixels for each CSS pixel. */
export const sharpness = 1.5
/** Space around the slab that a bent reflection can still reach. */
export const reflectionMargin = 200
const { abs, cos, exp, floor, max, min, sin } = Math
const turn = Math.PI * 2
const sat = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x)
const sq = (x: number) => x * x
const mix = (x: number, y: number, t: number) => x + (y - x) * t
function ease(a: number, b: number, x: number) {
  const t = sat((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
function random(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
const side = 512
let lattice: Float32Array | undefined
function grain(px: number, py: number, size: number) {
  if (!lattice) {
    const rand = random(174215)
    lattice = Float32Array.from({ length: side * side }, () => rand() * 2 - 1)
  }
  const x = px / size + 97.22, y = py / size + 2.35
  const i = floor(x), j = floor(y)
  let u = x - i, v = y - j
  u *= u * (3 - 2 * u)
  v *= v * (3 - 2 * v)
  const a = i & (side - 1), b = (i + 1) & (side - 1), c = (j & (side - 1)) * side, d = ((j + 1) & (side - 1)) * side
  return mix(mix(lattice[c + a]!, lattice[c + b]!, u), mix(lattice[d + a]!, lattice[d + b]!, u), v)
}

/** Pixels from the water line: negative on the water, positive on dry stone. */
export function shore({ width, top, bottom }: PuddleLayout, x: number, y: number) {
  const ry = (bottom - top) * 0.47
  const a = (x - 0.508 * width) / (width * 0.456), b = (y - (top + bottom) / 2) / ry
  let d = (((abs(a) ** 2.85 + abs(b + 0.072 * a) ** 2.85) ** 0.351) - 1) * ry
  d += max(0, -a - 0.33) * max(0, -b) * 65
  return d + 24 * grain(x - 96, y + 19, 83) + 13 * grain(x + 135, y, 38) + 6 * grain(x, y, 15) +
    3.1 * grain(x + 2, y, 6) + 1.4 * grain(x, y + 10, 2.3) + 0.62 * grain(x, y, 0.94)
}
/** Where the painted name hangs. ripplez.css places the drawing to match. */
export function tagBox({ width, narrow }: PuddleLayout) {
  return narrow ? { x: 2, y: 4, width: min(340, width - 155) } : { x: 4, y: -3, width: width - 295 }
}

function oval(ctx: Ctx, x: number, y: number, rx: number, ry: number, color: string | CanvasGradient, angle = 0) {
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, angle, 0, turn)
  ctx.fillStyle = color
  ctx.fill()
}
function trace(ctx: Ctx, points: readonly number[], color: string, line?: number) {
  ctx.beginPath()
  for (let i = 0; i < points.length; i += 2) ctx.lineTo(points[i]!, points[i + 1]!)
  if (line) {
    ctx.strokeStyle = color
    ctx.lineWidth = line
    ctx.stroke()
  } else {
    ctx.closePath()
    ctx.fillStyle = color
    ctx.fill()
  }
}
function blend(ctx: Ctx, x: number, y: number, right: number, down: number, stops: Stops) {
  const paint = ctx.createLinearGradient(x, y, right, down)
  for (const [at, color] of stops) paint.addColorStop(at, color)
  return paint
}
function halo(ctx: Ctx, x: number, y: number, r: number, rgb: string, alpha: number) {
  const paint = ctx.createRadialGradient(x, y, 0, x, y, r)
  paint.addColorStop(0, `rgba(${rgb},${alpha})`)
  paint.addColorStop(1, `rgba(${rgb},0)`)
  ctx.fillStyle = paint
  ctx.fillRect(x - r, y - r, r * 2, r * 2)
}
function crack(ctx: Ctx, rand: () => number, x: number, y: number, u: number, v: number, r: number, depth: number) {
  const line = [x, y]
  const split = (x: number, y: number, u: number, v: number, t: number) => {
    if (!t) return void line.push(u, v)
    const m = (x + u) / 2 + (v - y) * (rand() - 0.5) * 0.42, k = (y + v) / 2 + (u - x) * (rand() - 0.5) * 0.4
    split(x, y, m, k, t - 1)
    split(m, k, u, v, t - 1)
  }
  split(x, y, u, v, 6)
  ctx.save()
  ctx.lineJoin = 'round'
  ctx.translate(0.1, r * 0.62)
  trace(ctx, line, 'rgba(178,182,178,.38)', r * 1.32)
  ctx.translate(-0.35, -r * 0.95)
  trace(ctx, line, 'rgba(11,12,15,.38)', r * 2.7)
  trace(ctx, line, 'rgba(6,8,11,.93)', r)
  for (let i = 0; i < line.length - 2; i += 2) {
    const f = rand() * r * 0.84, a = line[i]!, b = line[i + 1]!
    trace(ctx, [a, b - f, a + f, b + f, line[i + 2]!, line[i + 3]!], '#101114')
    if (depth && rand() < 0.035)
      crack(ctx, rand, a, b, a + (u - x) * 0.35 + (rand() - 0.48) * 61, b + (v - y) * 0.24 + (rand() - 0.5) * 90, r * 0.44, depth - 1)
  }
  ctx.restore()
}
/** A bead of water, lit from the upper left. */
function bead(ctx: Ctx, x: number, y: number, r: number, tall: number, tint: string) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(r, r * tall)
  const body = ctx.createRadialGradient(-0.18, -0.32, 0.08, 0, 0, 1)
  for (const [at, color] of [[0, '#09131b'], [0.49, '#0b151e'], [0.7, '#1e3543'], [0.86, '#799eaa'], [0.94, '#263d4d'], [1, '#060e15']] as const)
    body.addColorStop(at, color)
  oval(ctx, 0, 0, 1, 1, body)
  oval(ctx, -0.21, -0.42, 0.58, 0.27, '#dffaff', -0.57)
  oval(ctx, -0.28, -0.48, 0.48, 0.143, '#fff', -0.57)
  oval(ctx, 0.33, 0.61, 0.38, 0.12, tint, -0.58)
  oval(ctx, 0.37, -0.6, 0.12, 0.1, '#fff')
  if (r >= 2.55) {
    oval(ctx, 0.52, -0.24, 0.079, 0.23, '#e3fafb', -0.45)
    oval(ctx, -0.53, 0.16, 0.14, 0.25, '#628090', -0.41)
  }
  ctx.restore()
}
function sheet(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(width * sharpness)
  canvas.height = Math.round(height * sharpness)
  const ctx = canvas.getContext('2d')
  if (!ctx) throw Error('RiPPLEZ needs a 2D canvas')
  return { canvas, ctx }
}

/** Bare asphalt over the whole slab, with the water line and grit that the
 * water shader reads. It yields between rows so the page keeps moving. */
function* pavement(layout: PuddleLayout, ctx: Ctx) {
  const { width: W, height: H, bottom: B } = layout, S = sharpness
  const w = ctx.canvas.width, h = ctx.canvas.height, rand = random(634798)
  const image = ctx.createImageData(w, h), data = image.data
  const map = new Uint8Array(w * h * 2)
  let above = new Float32Array(w), row = new Float32Array(w)
  for (let j = 0, i = 0; j < h; j++) {
    const y = j / S, b = y / H
    for (let k = 0; k < w; k++, i++) {
      const x = k / S, a = x / W, d = shore(layout, x, y)
      const fine = grain(x + 15, y, 1.5), coarse = grain(x, y, 5.4), pores = grain(x, y, 2.25)
      const grit = fine * 0.48 + 0.26 * coarse + 0.26 * grain(x, y, 12)
      map[2 * i] = 255 * sat(d / 64 + 0.5)
      map[2 * i + 1] = 255 * sat(grit / 2 + 0.5)
      const z = grain(x, y, 18) * 4.8 + coarse * 2.2 + fine * 0.82 + grain(x, y, 0.79) * 0.58 + rand() * 0.59 -
        max(0, pores - 0.33) * 3.3 + max(0, coarse - 0.2) * 2.1
      row[k] = z
      const slope = j && k ? (z - above[k]!) * 0.74 + (z - row[k - 1]!) * 0.32 : 0
      const stain = grain(x + 17, y - 39, 126) * 0.64 + grain(x, y, 39) * 0.36, m = grain(x + 6, y, 8)
      const damp = 1 - ease(0, 53, d + 18 * stain + 5 * m)
      let lit = 36 + 22 * (1 - b) + 20 * stain + 8 * m + 14 * grit + 4 * z + 14 * slope + 32 * (rand() - 0.5)
      lit += 19 * exp(-sq((a - 0.73) * 4) - sq((b - 0.07) * 5))
      lit *= 1 - 0.48 * damp
      const spec = sq(max(0, slope - 0.35)) * max(0.15, 0.65 + 0.65 * grain(x, y, 20) + damp) * 69
      let v = max(8, lit) + spec
      if (grit < -0.49) v *= 0.6
      if (grit > 0.51) v *= 1.39
      if (abs(d) < 6) v = v * (0.45 + 0.56 * ease(0, 5, abs(d))) + (damp + 0.5) * spec
      if (j < 3 || k < 2 || k > w - 3) v *= 0.38
      v *= 0.8 + 0.2 * (1 - sq(a - 0.5) * 2)
      data[4 * i] = v * 0.943 + 3 * m
      data[4 * i + 1] = v * 0.975 + 1.7
      data[4 * i + 2] = v * 1.025 + 3.7 - 3 * m
      data[4 * i + 3] = 255
    }
    ;[above, row] = [row, above]
    yield
  }
  ctx.putImageData(image, 0, 0)
  ctx.setTransform(S, 0, 0, S, 0, 0)
  crack(ctx, rand, -6, H * 0.26, W * 0.44, -12, 3.6, 2)
  crack(ctx, rand, W * 0.42, 0, W * 0.67, H * 0.2, 2, 2)
  crack(ctx, rand, W * 1.04, H * 0.26, W * 0.81, -10, 2.9, 2)
  crack(ctx, rand, -10, H * 0.71, W * 0.16, H * 0.59, 2.9, 2)
  crack(ctx, rand, W, H * 0.55, W * 0.82, H * 0.67, 1.8, 2)
  crack(ctx, rand, 0.47 * W, H + 2, 0.54 * W, B - 75, 5.2, 2)
  crack(ctx, rand, 0.52 * W, H - 69, 0.21 * W, B - 52, 2.1, 2)
  crack(ctx, rand, 0.55 * W, B - 46, W + 10, B + 13, 2.4, 2)
  for (let n = 0; n < 1100; n++) {
    const x = rand() * W, y = rand() * H, r = sq(sq(rand())) * 1.8 + 0.18
    oval(ctx, x, y, r, r * (0.32 + 0.46 * rand()), rand() < 0.54 ? 'rgba(213,215,205,.32)' : 'rgba(5,9,12,.66)', rand() * Math.PI)
  }
  return map
}
/** Overspray under the name, then dust on it and beads along the shore. */
function finish(layout: PuddleLayout, ground: Ctx, over: Ctx) {
  const box = tagBox(layout), size = (box.width / 488) * sharpness
  const rand = random(103737)
  for (const ctx of [ground, over]) {
    ctx.save()
    ctx.setTransform(size, 0, 0, size, box.x * sharpness, box.y * sharpness)
    ctx.translate(244, 96)
    ctx.rotate(-0.087)
    ctx.translate(-244, -86)
  }
  for (let i = 0; i < 238; i++) halo(ground, rand() * 450 + 16, rand() * 108 + 26, rand() * 29 + 6, '3,4,7', 0.6)
  for (const [x, y] of [[30, 96], [74, 42], [55, 143], [139, 47], [128, 147], [316, 48], [389, 43], [450, 115], [464, 62]] as const) {
    halo(ground, x, y, 56, '255,69,13', 0.29)
    for (let j = 0; j < 315; j++) {
      const r = rand() * 53, angle = rand() * turn
      const d = (sq(rand()) * 1.05 + 0.22) * (j % 47 === 1 ? 2.8 : 1)
      const a = x + r * cos(angle), b = y + r * sin(angle) * 0.83
      ground.globalAlpha = rand() * 0.7 + 0.27
      oval(ground, a, b, d, d * (1 + rand() * 0.37), j % 7 ? '#ff5d1d' : '#fd8247')
      if (j % 9) continue
      over.globalAlpha = rand() * 0.72 + 0.2
      oval(over, a, b, d * 0.65, d * 0.66, '#ff6c32')
    }
  }
  for (let j = 0; j < 13460; j++) {
    const x = rand() * 445 + 15, y = rand() * 120 + 18, r = j % 53 ? rand() * 0.88 : rand() * 1.6
    over.globalAlpha = rand() * 0.49
    oval(over, x, y, r, r * 0.8, j % 3 ? '#0a0e11' : '#f4f4ed')
  }
  over.restore()
  ground.restore()
  over.setTransform(sharpness, 0, 0, sharpness, 0, 0)
  const drop = random(564)
  for (let i = 0; i < 475; i++) {
    const x = drop() * layout.width, y = drop() * layout.height, d = shore(layout, x, y)
    if (d < -32 || d > 64) continue
    const r = 0.42 + sq(sq(drop())) * 3.5
    oval(over, x - 0.4, y + 0.42 * r, r * 1.19, r * 0.94, 'rgba(0,2,7,.67)')
    bead(over, x, y, r, 0.68 + drop() * 0.39, '#bfd5e2')
  }
}
/** What the water mirrors: strip lights under railway girders. The shader
 * looks it up along the slope of the real surface. */
function reflection(layout: PuddleLayout) {
  const { width: W, height: H, top: T, bottom: B } = layout
  const M = reflectionMargin, deep = B - T, C = (T + B) / 2, ry = deep * 0.47, scale = W / 640
  const { canvas, ctx } = sheet(W + 2 * M, H + 2 * M)
  ctx.setTransform(sharpness, 0, 0, sharpness, M * sharpness, M * sharpness)
  const fill = (x: number, y: number, w: number, h: number, color: string | CanvasGradient) => {
    ctx.fillStyle = color
    ctx.fillRect(x, y, w, h)
  }
  fill(-M, -M, W + 2 * M, H + 2 * M, blend(ctx, 0, T, W * 0.36, B, [[0, '#313c43'], [0.28, '#16222a'], [0.61, '#070e16'], [1, '#1b202b']]))
  halo(ctx, W * 0.18, T + deep * 0.25, W * 0.51, '66,124,133', 0.57)
  halo(ctx, W * 0.82, T + deep * 0.66, W * 0.47, '91,74,142', 0.35)
  ctx.save()
  ctx.translate(W * 0.53, C)
  ctx.rotate(0.34)
  for (let j = -4; j < 4; j++) {
    const u = j * 122
    fill(u, -700, 46, 1400, 'rgba(1,4,7,.48)')
    fill(u + 1, -700, 2, 1400, 'rgba(137,159,158,.17)')
    fill(u + 45, -700, 8, 1400, 'rgba(1,3,6,.44)')
    for (let k = -4; k < 4; k++) fill(u, k * 157, 124, 4, 'rgba(1,3,6,.43)')
  }
  ctx.restore()
  ctx.save()
  ctx.translate(W * 0.49, C)
  ctx.rotate(-0.26)
  for (let j = -3; j < 3; j++) {
    const v = j * 152 + 23
    fill(-620, v, 1280, 18, 'rgba(0,3,6,.47)')
    fill(-620, v + 18, 1280, 1.5, 'rgba(159,172,170,.18)')
    for (let k = 0; k < 3; k++) fill(-620, v + 34 + k * 4, 1280, 1, 'rgba(0,1,3,.55)')
  }
  ctx.restore()
  const strip = (x: number, y: number, angle: number, length: number, w: number, hot: string, glow: string, power: number) => {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)
    ctx.globalCompositeOperation = 'lighter'
    for (const t of [38, 13, 4, 1.7]) {
      const r = t * w
      fill(-r, -length / 2, r * 2, length,
        blend(ctx, -r, 0, r, 0, [[0, `rgba(${glow},0)`], [0.5, `rgba(${glow},${power / (t * 0.34 + 1)})`], [1, `rgba(${glow},0)`]]))
    }
    fill(-w / 2, -length / 2, w, length, hot)
    ctx.restore()
  }
  const tilt = Math.atan((0.37 * W) / deep), rand = random(9017)
  strip(W * 0.528, C, tilt, ry * 2.04, 5.6 * scale, '#fff', '161,221,234', 0.77)
  strip(W * 0.528 + 14 * scale, C - 3, tilt, ry * 1.92, 3.5 * scale, '#fff', '97,184,210', 0.51)
  strip(0.045 * W, C - 55, tilt, ry * 1.55, 3, '#89dedd', '72,211,222', 0.52)
  strip(0.89 * W, C + 53, tilt, ry * 1.84, 2.3, '#a6a1cd', '138,110,221', 0.47)
  for (let j = 0; j < 6; j++) {
    const x = W * (0.6 + 0.058 * j), y = T + deep * 0.12 - j * 3.2
    strip(x, y, 0.52, 7 + rand() * 10, 1 + rand() * 1.6, '#ffd5a0', '255,108,37', 0.42)
    halo(ctx, x, y, 34, '177,83,38', 0.16)
  }
  return canvas
}

/** Every still layer for one size of window. */
export interface PuddleArt {
  readonly ground: HTMLCanvasElement
  readonly over: HTMLCanvasElement
  readonly reflection: HTMLCanvasElement
  /** The water line and the grit, two bytes for each pixel. */
  readonly shoreMap: Uint8Array
}
const kept = new Map<string, PuddleArt>()
export const layoutKey = (l: PuddleLayout) => [l.width, l.height, l.top, l.bottom, l.narrow].join()
/** Paint in short slices, or hand back a size that was painted before.
 * Return a function that stops the work. */
export function paintPuddle(layout: PuddleLayout, done: (art: PuddleArt) => void) {
  const key = layoutKey(layout), known = kept.get(key)
  if (known) {
    done(known)
    return () => {}
  }
  const ground = sheet(layout.width, layout.height), rows = pavement(layout, ground.ctx)
  let timer = 0
  const work = () => {
    const until = performance.now() + 9
    for (;;) {
      const step = rows.next()
      if (step.done) {
        const over = sheet(layout.width, layout.height)
        finish(layout, ground.ctx, over.ctx)
        const art = { ground: ground.canvas, over: over.canvas, reflection: reflection(layout), shoreMap: step.value }
        // One size for each side of a rotated phone is enough.
        if (kept.size > 1) kept.delete(kept.keys().next().value!)
        kept.set(key, art)
        return done(art)
      }
      if (performance.now() > until) break
    }
    timer = window.setTimeout(work, 4)
  }
  work()
  return () => window.clearTimeout(timer)
}

export interface Splash {
  x: number
  y: number
  /** Seconds since the tap landed. */
  age: number
  size: number
  /** A crown instead of a spire, so neighbors differ. */
  crown: boolean
}
export const splashLife = 0.6
/** The water thrown up where a tap has just landed. */
export function paintSplash(ctx: Ctx, { x, y, age, size, crown }: Splash, scale: number) {
  const lift = sat((0.59 - age) / 0.2) * sat(age / 0.17) * size
  if (lift < 0.025) return
  const tint = crown ? '#c3a6ff' : '#64ffe8', rand = random(689423)
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(scale * lift, scale * lift)
  const shape = (d: string, color: string | CanvasGradient) => {
    ctx.fillStyle = color
    ctx.fill(new Path2D(d))
  }
  const stroke = (d: string, color: string, line: number) => {
    ctx.lineWidth = line
    ctx.strokeStyle = color
    ctx.stroke(new Path2D(d))
  }
  oval(ctx, 0, 1, 25, 12, 'rgba(4,11,17,.5)')
  oval(ctx, 1, 0, 21, 10, blend(ctx, 0, -15, 0, 12, [[0, '#14242c'], [0.25, '#abc6d0'], [0.35, '#273f4e'], [0.57, '#06111a'], [0.89, '#243751'], [0.99, '#93a8b5']]))
  stroke('M-33 -4 Q-23 -19 -6 -16 M-19 10 C-3 17 29 12 30 0 M14 -14 Q27 -11 31 -4', '#718793', 0.75)
  stroke('M-24 -4 C-20 -11 -7 -12 -4 -12 M-17 5 Q-9 10 5 8 M15 -7 Q20 -5 19 -3', '#dfedf9', 1.27)
  stroke('M-34 3 Q-26 14 -4 15 M8 -11 Q17 -10 24 -4', tint, 1.06)
  oval(ctx, 0, 1, 13, 6, '#07101b')
  if (crown) {
    shape('M-21 0 Q-17 -5 -19 -14 C-14 -7 -10 -10 -10 -19 Q-5 -7 1 -13 Q6 -11 9 -24 Q9 -4 17 -11 Q14 -4 21 1 Q11 8 0 7 Q-18 5 -21 0',
      blend(ctx, 0, -22, 0, 7, [[0, '#b4c9ee'], [0.32, '#334259'], [0.49, '#192132'], [0.76, '#5e6995'], [0.93, '#121328']]))
    oval(ctx, 0, -4, 13, 5, '#07101c')
    stroke('M-21 1 Q-17 -5 -19 -14 Q-14 -7 -11 -12 M-8 -15 Q-4 -9 2 -13 Q6 -11 9 -24 M15 -9 Q14 -4 20 0 M-14 -4 C-9 0 2 4 10 -1', '#e6effe', 1.2)
    stroke('M-14 2 Q-7 7 8 5 Q15 5 17 -1 M3 -10 Q6 -11 9 -16 M-18 -7 L-15 -4', tint, 1.75)
    stroke('M-21 3 Q-17 10 -3 10 M-9 2 L-5 3 M5 2 Q11 2 11 -3', '#f0eeff', 1.2)
    bead(ctx, 9, -27 + (age - 0.33) * 24, 2.9, 1.44, tint)
    bead(ctx, -20, -18, 2.1, 1.28, tint)
  } else {
    shape('M-24 2 Q-11 -1 -9 -10 C-8 -16 -7 -18 -6 -25 C-8 -38 6 -38 6 -29 C4 -21 7 -17 8 -11 Q10 -3 22 0 Q8 8 1 7 Q-13 7 -24 2',
      blend(ctx, -13, 0, 13, 0, [[0, '#2d7487'], [0.16, '#b6f9ff'], [0.33, '#194959'], [0.49, '#06151c'], [0.7, '#325161'], [0.86, '#d9eff1'], [1, '#0c2745']]))
    shape('M-18 2 Q-4 -1 -4 -17 Q-1 -12 0 -15 T4 -19 Q6 0 12 0 Q-2 9 -18 2', '#05131f')
    shape('M-7 1 Q-3 -4 -2 -10 L3 -2 L6 -3 Q4 7 -7 1', '#295868')
    stroke('M-21 1 C-7 -2 -10 -12 -6 -20 M-6 -25 Q-8 -34 -1 -34 M5 -30 Q3 -19 9 -12 M9 -8 Q12 -1 17 -1', '#eaffff', 1.25)
    stroke('M-23 2 Q-5 -2 -6 -14 M-6 -10 Q-4 -12 -4 -21 M-1 -29 Q1 -26 4 -30 M3 -6 Q4 -1 7 -2', tint, 1.35)
    stroke('M-16 3 Q-9 1 -8 3 Q-7 5 -2 4 M4 4 Q11 2 10 0', '#fdffff', 1.1)
    oval(ctx, -2, -29, 2.1, 1.1, '#fff', -0.86)
    oval(ctx, 3, -14, 1.1, 1.97, '#aff6f7', -0.21)
    stroke('M-5 10 Q7 12 11 9 M-5 14 L2 17 L-2 19 L2 20 M-3 24 L1 25', '#5d889a', 1.3)
    bead(ctx, -1.5, -46 + (age - 0.38) * 38, 7.55, 1.13, tint)
    bead(ctx, 1.6, -61 + (age - 0.38) * 60, 1.79, 1.22, tint)
  }
  for (let j = 0; j < 27; j++) {
    const out = (rand() < 0.5 ? -1 : 1) * (12 + rand() * 31), up = -rand() * (crown ? 42 : 57) + 9
    bead(ctx, out * (0.65 + age), up + (age - 0.35) * 13, 0.37 + sq(sq(rand())) * 2.03, 1.18, tint)
  }
  ctx.restore()
}
