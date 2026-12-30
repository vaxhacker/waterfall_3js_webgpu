import type { Scene } from '@phosphor/sdk/model'
import type { Motion } from '@phosphor/sdk/music'

const { sin, cos, PI } = Math
const tau = PI * 2
const fract = (n: number) => n - Math.floor(n)
const random = (i: number) => fract(7651.34 * sin(i * 133.73 + 0.581))

// A projected curtain with a lip, free fall, ballistic spray and ripples.
// Each thread has a fixed launch point. Motion follows time of flight so
// the sheet stretches on the way down and its drops reach the same pool.
export function falls(
  ctx: CanvasRenderingContext2D,
  scene: Scene,
  m: Motion,
  t: number,
  detail: number,
  colors: string[],
) {
  const { width, height } = ctx.canvas
  const r = Math.min(height * 0.5, width * 0.55),
    extent = width / (2 * r)
  const pixel = 1 / Math.min(r, 540)
  const compact = width < 205
  const twist = (scene.twist + m.twist) * 0.01
  const fold = (scene.fold + m.fold) * 0.01
  const pressure = 1 + 0.23 * m.size
  const spray = 1 + 0.64 * m.sparks
  const pool = 0.47
  const clock = t * 0.83
  const [foam, ice, teal, blue, violet] = colors as [string, string, string, string, string]
  ctx.save()
  ctx.setTransform(r, 0, 0, r, width / 2, height / 2)
  ctx.globalCompositeOperation = 'lighter'
  const glow = (x: number, y: number, sx: number, sy: number, color: string, amount: number) => {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(sx, sy)
    const mist = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
    mist.addColorStop(0, color)
    mist.addColorStop(1, color + '00')
    ctx.fillStyle = mist
    ctx.globalAlpha = amount
    ctx.fillRect(-1, -1, 2, 2)
    ctx.restore()
  }
  glow(0, -0.64, 1.57, 0.85, blue, 0.22)
  glow(-0.21, -0.68, 0.92, 0.48, violet, 0.21)
  // Broken horizon, distant crags and short reflections.
  for (let layer = 0; layer < 4; layer++) {
    ctx.strokeStyle = layer % 2 ? blue : teal
    const count = compact ? 140 : 462
    ctx.lineWidth = (2 * extent) / count
    ctx.beginPath()
    for (let i = 0; i <= count; i++) {
      const x = ((2 * i) / count - 1) * extent
      const n = 4 * layer + x
      const edge =
        0.16 * sin(n * 5) + 0.08 * cos(n * 9) + 0.045 * sin(n * 16) + 0.027 * cos(n * 39) + 0.018 * random(i)
      const y = -0.64 + layer * 0.22 + edge + Math.max(0, 0.5 - Math.abs(x)) * 0.65
      ctx.moveTo(x, y)
      ctx.lineTo(x, pool + 0.05 * random(i * 3))
    }
    ctx.globalAlpha = 0.04
    ctx.stroke()
  }
  // The circular aperture recalls the WaterfallSim orb.
  for (let i = 0; i < 9; i++) {
    ctx.globalAlpha = 0.22
    ctx.lineWidth = pixel
    ctx.strokeStyle = colors[i % 5]!
    ctx.beginPath()
    ctx.ellipse(0, -0.415, 0.135 * pressure, 0.435 * pressure, (PI * i) / 9 + t * 0.077, 0, tau)
    ctx.stroke()
  }
  const count = Math.round(compact ? 115 : 385 * detail)
  const curtain = ctx.createLinearGradient(0, -0.54, 0, pool)
  curtain.addColorStop(0, ice)
  curtain.addColorStop(0.17, teal)
  curtain.addColorStop(0.55, blue)
  curtain.addColorStop(0.86, teal)
  curtain.addColorStop(1, foam)
  ctx.lineCap = 'round'
  for (let i = 0; i < count; i++) {
    const u = (2 * (i + 0.5)) / count - 1
    const lane = i % 7 === 0 ? -1 : i % 7 === 1 ? 1 : 0
    const strand = random(i)
    const span = lane ? 0.14 : 0.51
    const center = lane * 0.83
    const x0 = center + u * span * pressure
    const lip =
      -0.56 + 0.23 * Math.abs(lane) + 0.11 * u * u + 0.055 * sin(x0 * 9 + 0.8 * t) * fold + 0.02 * strand
    const sway = twist * (0.16 + 0.06 * sin(clock * 2 + 3 * u)) + 0.09 * u * fold
    const curl = 0.014 * fold * (1 + m.ripple) * sin(8 * u + clock * 3)
    const x = (p: number) =>
      x0 + sway * p + curl * sin(9 * p + 3 * u - 4 * clock) + 0.08 * (strand - 0.5) * p * p
    const y = (p: number) => lip + (pool - lip + 0.06 * strand) * p * p
    const shine = 0.45 + 0.35 * cos(25 * u + sin(u * 45) + clock * 1.8) + 0.2 * sin(48 * u - clock)
    const alpha = (0.045 + 0.17 * shine) * (lane ? 0.75 : 1)
    ctx.globalAlpha = alpha
    ctx.strokeStyle = curtain
    ctx.lineWidth = (0.65 + 2.1 * strand) * pixel
    ctx.beginPath()
    ctx.moveTo(x0 - 0.13 * twist, lip - 0.08 * strand)
    ctx.quadraticCurveTo(x0, lip - 0.035, x(0), lip)
    for (let j = 1; j <= 12; j++) ctx.lineTo(x(j / 12), y(j / 12))
    ctx.stroke()
    // Packets accelerate away from the rim. Keep the same origin at wrap.
    const p = fract(clock * (0.89 + strand * 0.3) + random(i + 415))
    const head = Math.min(1, p + 0.026 + strand * 0.07)
    ctx.strokeStyle = i % 4 === 0 ? foam : ice
    ctx.globalAlpha = (0.23 + 0.65 * shine) * sin(PI * p) ** 0.5
    ctx.lineWidth = (0.52 + 0.97 * shine) * pixel
    ctx.beginPath()
    ctx.moveTo(x(p), y(p))
    ctx.lineTo(x(head), y(head))
    ctx.stroke()
    const age = fract(clock * 1.7 + random(i * 17))
    const launch = x(1)
    const splashX = launch + (random(i + 523) - 0.5) * age * 0.84 * spray
    const splashY = pool - 0.9 * age * (1 - age) * strand * spray + random(i + 720) * 0.09
    ctx.fillStyle = i % 2 ? foam : ice
    ctx.globalAlpha = (1 - age) * 0.87
    const px = (1 + strand * 1.5) * pixel
    ctx.fillRect(splashX, splashY, px, px)
  }
  for (let i = 0; i < 12; i++) {
    const x = (i / 11 - 0.5) * 1.62 + 0.13 * twist
    glow(x, pool + 0.005 * sin(i + t), 0.26, 0.09 + 0.16 * spray * random(i), i % 3 ? teal : foam, 0.25)
  }
  // Ellipses in perspective spread from the collision with the pool.
  for (let i = 0; i < (compact ? 64 : 304); i++) {
    const p = fract(random(i) * 2 + t * 0.29)
    const x = (random(i + 764) - 0.5) * 1.72 + twist * 0.15
    const a = random(i + 187) * PI
    ctx.strokeStyle = colors[i % 5]!
    ctx.globalAlpha = (1 - p) * 0.48
    ctx.lineWidth = (0.62 + random(i + 7) * 1.12) * pixel
    ctx.beginPath()
    ctx.ellipse(
      x,
      pool + 0.032 + 0.08 * random(i + 70),
      0.01 + p * 1.43,
      0.001 + p * p * 0.42,
      0,
      a,
      a + 0.12 + 0.13 * random(i + 233),
    )
    ctx.stroke()
  }
  ctx.restore()
}

// Integrate once with a midpoint step. A cumulative distance table keeps
// the illuminated segments moving smoothly through the tight turns.
function orbit() {
  const path: { x: number; y: number; z: number; at: number }[] = []
  let x = 0.2,
    y = 1,
    z = 6,
    length = 0
  const h = 0.005
  for (let j = 0; j < 8200; j++) {
    const a = x + 0.5 * h * 10 * (y - x),
      b = y + 0.5 * h * (x * (28 - z) - y),
      c = z + 0.5 * h * (x * y - (8 * z) / 3)
    const dx = h * 10 * (b - a),
      dy = h * (a * (28 - c) - b),
      dz = h * (a * b - (8 * c) / 3)
    x += dx
    y += dy
    z += dz
    if (j < 1650) continue
    if (path.length) length += Math.hypot(dx, dy, dz)
    path.push({ x, y, z, at: length })
  }
  let j = 0
  return Array.from({ length: 4096 }, (_, i) => {
    const d = (length * i) / 4096
    while (path[j + 1]!.at < d) j++
    const a = path[j]!,
      b = path[j + 1]!
    const f = (d - a.at) / (b.at - a.at)
    return [
      (a.x + (b.x - a.x) * f) / 22,
      (a.y + (b.y - a.y) * f) / 26,
      (a.z + (b.z - a.z) * f - 25) / 27,
    ] as const
  })
}
let wings: ReturnType<typeof orbit> | undefined
export function attractor(
  ctx: CanvasRenderingContext2D,
  s: Scene,
  m: Motion,
  t: number,
  detail: number,
  colors: string[],
) {
  wings ??= orbit()
  const points = wings
  const { width: w, height: h } = ctx.canvas
  const small = w < 205
  const r = Math.min(h * 0.45, w * 0.42) * (1 + 0.18 * m.size)
  const pixel = 1 / Math.min(r, 540)
  const turn = 0.5 * Math.sin(t * 0.45) + 0.009 * (s.twist + m.twist) + m.angle
  const pitch = 0.32 * sin(t * 0.29) + 0.002 * (s.fold + m.fold)
  const a = cos(turn),
    b = sin(turn),
    c = cos(pitch),
    d = sin(pitch)
  const width = 0.008 + 0.0006 * Math.max(0, s.fold + m.fold)
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  ctx.setTransform(r, 0, 0, r, w / 2, h / 2)
  const step = small ? 5 : detail < 0.8 ? 2 : 1
  const strands = small ? 5 : 13
  for (let k = 0; k < strands; k++) {
    const offset = (2 * k) / (strands - 1) - 1
    ctx.lineWidth = (k % 4 === 0 ? 1.4 : 0.82) * pixel
    ctx.strokeStyle = colors[k % colors.length]!
    let lastX = 0,
      lastY = 0
    ctx.beginPath()
    for (let i = 0; i < points.length; i += step) {
      const [x, y, z] = points[i]!
      const back = y * a - x * b
      const scale = 1 / (1.18 + 0.3 * (back * c - z * d))
      const u = (a * x + b * y) * scale,
        v = (c * z + d * back) * scale
      const normal = Math.atan2(v - lastY, u - lastX) + PI / 2
      const bend = offset * width * (0.75 + 0.25 * sin(i * 0.037 + t))
      ctx.lineTo(u + cos(normal) * bend, v + sin(normal) * bend)
      lastX = u
      lastY = v
      if (i % (step * 24) === 0 || i + step >= points.length) {
        const pulse = 0.5 + 0.5 * cos(i * 0.0092 - t * 2.7)
        ctx.globalAlpha = Math.min(1, 0.09 + 0.17 * scale + 0.36 * pulse ** 6 * (1 + m.sparks))
        ctx.stroke()
        ctx.beginPath()
        ctx.moveTo(u + cos(normal) * bend, v + sin(normal) * bend)
      }
    }
  }
  ctx.restore()
}
