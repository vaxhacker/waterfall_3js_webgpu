import type { DisplayControl } from '@waterfallsim/studio/scene/display-control'
import type { VideoInput } from '@phosphor/sdk/live'
import { falls, attractor } from '@phosphor/sdk/falls'
import { palettes, type Scene } from '@phosphor/sdk/model'
import { models, respond, silence, type Motion } from '@phosphor/sdk/music'
import { Filaments } from '@phosphor/sdk/filaments'
import { Video } from '@phosphor/sdk/video'

const tau = Math.PI * 2
const { sin, cos } = Math
const fraction = (x: number) => x - Math.floor(x)
const noise = (i: number) => fraction(43758.54 * sin(i * 12.9898 + 78.233))
// Reuse points across frames. Only their age and position change.
const dust = Array.from({ length: 2350 }, (_, i) => [noise(i), noise(i + 2450), noise(i + 4900)] as const)

function field(s: Scene, t: number, signal: Motion) {
  const { size: low, ripple, sparks: flash } = signal
  const twist = (s.twist + signal.twist) / 100
  const fold = Math.max(0, (s.fold + signal.fold) / 100)
  const turn = t * 0.21 + twist * 0.74
  const pitch = 0.51 + twist * 0.62 + 0.34 * sin(t * 0.42)
  const sinPitch = sin(pitch),
    cosPitch = cos(pitch)
  // u runs along a strand, v across the bundle. Project the filaments and
  // spray from the same moving surface without allocating per vertex.
  let x = 0,
    y = 0
  function point(u: number, v: number) {
    const a = u * tau
    const rough = ripple * (0.051 * sin(a * 13 - t * 2 + v * 2) + 0.023 * sin(a * 27 + t))
    if (s.form === 9) {
      const side = v < 0 ? -1 : 1
      const r = (0.34 + 0.14 * Math.abs(v) + 0.075 * low + rough) * (1 + 0.17 * fold * sin(6 * a + t))
      const theta = a + turn + v * twist
      x = 0.56 * side + r * cos(theta)
      y = 0.18 * side * sin(t) + r * sin(theta)
    } else if (s.form === 6) {
      const radius = 0.55 + 0.12 * low + 0.19 * fold * sin(7 * a + sin(3 * a - t) + v) + 0.099 * v + rough
      const ang = a + turn + twist * v
      x = radius * cos(ang)
      y = radius * sin(ang)
    } else if (s.form === 7) {
      x = 3.5 * (u - 0.5)
      const part = v < 0 ? -1 : 1
      const phase = x * 2.9 + t * 0.56 + twist
      y =
        0.3 * sin(phase + 0.72 * sin(t - phase)) +
        0.16 * fold * sin(phase * 2.4 - t) +
        part * (0.15 + 0.09 * low) * cos(phase * 2.3 + t) +
        0.12 * v +
        rough
    } else if (s.form === 8) {
      const theta = turn + a + v * twist
      const k = 1 + 0.4 * fold * cos(a * 4 + t * 0.52) + rough
      x = (0.69 + v * 0.4) * cos(theta) * k
      y = (0.69 + v * 0.4) * sin(theta) * k
      for (let i = 0; i < 3; i++) {
        const length = 0.53 / (0.26 + x * x + y * y)
        x = length * Math.abs(x) - 0.45
        y = length * Math.abs(y) - 0.43
        const c = cos(0.64 + turn * 0.26),
          d = sin(0.64 + turn * 0.26)
        const nx = c * x - d * y
        y = (d * x + c * y) * 1.78
        x = nx * 1.78
      }
    } else if (s.form === 0) {
      const theta = a + turn + v * (0.14 + twist * 0.54)
      const swell = sin(3 * a + v * 2 + t * 0.62) + 0.55 * sin(5 * a - v + t * 0.84)
      const curl = cos(7 * a - 4 * v - t * 0.72 + sin(2 * a + t))
      const r = 0.6 + 0.118 * v + 0.135 * fold * swell + 0.069 * fold * curl + rough
      const z = 0.21 * sin(a * 2 - t + 2 * v) + 0.1 * cos(3 * a + v * 2)
      const d = (1 + 0.38 * z) * (0.96 + 0.135 * low)
      x = d * (r * cos(theta) + 0.1 * z)
      y = d * (r * sin(theta) * (0.92 + 0.07 * sin(t * 0.37)) + 0.34 * z)
    } else if (s.form === 1) {
      const h = a - Math.PI
      const envelope = 0.25 + 0.75 * cos(h * 0.5)
      const z = sin(1.8 * h + v * 2 + t * 0.47 + twist)
      x = h * 0.57 + 0.08 * z
      y =
        (0.34 * sin(h * 1.3 + t * 0.6 + twist * v * 2.6) +
          0.34 * fold * z +
          0.15 * v +
          0.09 * cos(4 * h + v * 2 - t) +
          rough) *
        envelope *
        (1 + 0.41 * low)
    } else if (s.form === 2) {
      const b = a * 2 + turn
      const r = 0.49 + (0.1 + fold * 0.19) * cos(a * 3 + t * 0.47 + v * twist) + v * 0.12 + rough
      const z = (0.23 + 0.11 * fold) * sin(a * 3 + t * 0.47 + v * twist) + 0.064 * v
      const d = (1 + 0.15 * low) / (1.07 - 0.35 * (r * sin(b) * sinPitch + z * cosPitch))
      x = d * r * cos(b)
      y = d * (r * sin(b) * cosPitch - z * sinPitch)
    } else {
      const depth = (v + 1) * 0.5
      const offset = (u - 0.5) * (3.2 + depth)
      const wave = 2 * offset + twist * depth * 3 + t * 0.36
      const ridge = sin(wave + 6 * depth - t) * 0.22 + 0.08 * cos(4 * wave + depth * 16 - t)
      const valley = Math.exp(-3 * offset * offset)
      x = offset
      y =
        -0.18 +
        depth * depth * 1.18 +
        (0.2 + fold * 0.46 + low * 0.26) *
          ((ridge + rough - 0.34) * (1 - valley) + 0.05 * cos(wave * 3 - depth * 11 + t))
    }
  }
  return {
    point,
    get x() {
      return x
    },
    get y() {
      return y
    },
    flash,
    low,
  }
}

function wash(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, size)
  gradient.addColorStop(0, color)
  gradient.addColorStop(1, color.slice(0, 7) + '00')
  ctx.fillStyle = gradient
  ctx.fillRect(x - size, y - size, size * 2, size * 2)
}

function paint(
  ctx: CanvasRenderingContext2D,
  s: Scene,
  t: number,
  signal: Motion,
  detail: number,
  energy = 1,
) {
  const w = ctx.canvas.width,
    h = ctx.canvas.height
  const radius = Math.min(w * 0.51, h * 0.53)
  // Keep filaments visible when a UHD backing store fits a smaller preview.
  const pixel = 1 / Math.min(radius, 540)
  const surface = field(s, t, signal)
  const colors = palettes[s.palette]!.colors.map(hex => {
    if (!signal.hue) return hex
    const c = Math.cos((signal.hue * Math.PI) / 180),
      d = Math.sin((signal.hue * Math.PI) / 180) / Math.sqrt(3)
    const rgb = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))
    const mean = (rgb[0]! + rgb[1]! + rgb[2]!) / 3
    return (
      '#' +
      rgb
        .map((v, i) => {
          const shifted = mean + (v - mean) * c + (rgb[(i + 2) % 3]! - rgb[(i + 1) % 3]!) * d
          return Math.round(Math.max(0, Math.min(255, shifted)))
            .toString(16)
            .padStart(2, '0')
        })
        .join('')
    )
  })
  if (s.form === 4) return falls(ctx, s, signal, t, detail, colors)
  if (s.form === 5) return attractor(ctx, s, signal, t, detail, colors)
  ctx.save()
  ctx.setTransform(radius, 0, 0, radius, w / 2, h / 2)
  const gradient = ctx.createLinearGradient(-0.85, -0.32, 0.85, 0.32)
  colors.forEach((color, i) => {
    gradient.addColorStop(i / (colors.length - 1), color)
  })
  ctx.globalCompositeOperation = 'lighter'
  ctx.globalAlpha = energy
  wash(ctx, -0.45, -0.18, 1.15, colors[1] + '19')
  wash(ctx, 0.44, 0.16, 1.23, colors[3] + '22')
  if (s.form === 3) {
    const sun = ctx.createLinearGradient(0, -0.83, 0, -0.18)
    colors.forEach((color, i) => {
      sun.addColorStop(i / (colors.length - 1), color)
    })
    wash(ctx, 0, -0.46, 0.66, colors[1] + '64')
    ctx.fillStyle = sun
    ctx.save()
    ctx.beginPath()
    ctx.arc(0, -0.46, 0.285 + surface.low * 0.038, 0, tau)
    ctx.clip()
    for (let i = 0; i < 24; i++) ctx.fillRect(-0.37, -0.79 + 0.028 * i, 0.74, 0.03 - i * 0.00093)
    ctx.restore()
  }
  const small = w < 205
  const count = Math.round((small ? 32 : 106) * detail)
  // Choose curve subdivisions by projected radius. High ripple adds
  // short wavelengths. Retain the full sampling budget on large stages.
  const steps = Math.round((small ? 120 : Math.min(362, 132 + radius * 0.15 + signal.ripple * 55)) * detail)
  ctx.lineJoin = 'round'
  ctx.strokeStyle = gradient
  for (let i = 0; i <= count; i++) {
    const v = (i * 2) / count - 1
    ctx.beginPath()
    for (let j = 0; j <= steps; j++) {
      surface.point(j / steps, v)
      ctx.lineTo(surface.x, surface.y)
    }
    const crest = i % 11 === 0 || i === count
    const edge = (1 + cos(10 * v + t * 0.61)) / 2
    ctx.lineWidth = (crest ? 1.42 : 0.78) * pixel
    ctx.globalAlpha = energy * (crest ? 0.72 : 0.12 + 0.22 * edge) * (small ? 0.68 : 1)
    ctx.stroke()
    if (crest && !small) {
      ctx.globalAlpha = energy * 0.075
      ctx.lineWidth = 0.026
      ctx.stroke()
    }
  }
  ctx.fillStyle = gradient
  for (let i = 0; i < (small ? 140 : dust.length * detail); i++) {
    const [a, b, c] = dust[i]!
    const p = fraction(b + t * (0.052 + c * 0.06))
    const sparkle = (1 + sin(t * (1 + 2 * c) + b * tau)) * 0.5
    let x: number, y: number
    if (i % 4 === 0) {
      x = ((a - 0.5) * w) / radius
      y = ((p - 0.5) * h) / radius
    } else {
      surface.point(fraction(a + t * 0.009), c * 2 - 1)
      const spread = p ** 3 * (1.12 + surface.flash * 0.35)
      x = surface.x + cos(b * 45) * spread
      y = surface.y + sin(b * 45) * spread
    }
    const size = (0.64 + c * c * 1.56 + 2.4 * surface.flash) * pixel
    ctx.globalAlpha = energy * Math.min(1, (0.34 + sparkle * 0.7 + surface.flash) * (1 - p * p))
    ctx.fillRect(x, y, size, size)
    if (!small && i % 47 === 1) {
      ctx.globalAlpha *= 0.28
      ctx.fillRect(x - size * 2, y, size * 5, size * 0.48)
      ctx.fillRect(x, y - size * 2, size * 0.48, size * 5)
    }
  }
  ctx.restore()
}

// Two luminous strokes share a moving baseline. Simultaneous signed
// samples move the pen along different axes. The hands of the loop meet
// at a tapered seam, so the ends never need a spurious closing segment.
function stereoGlass(ctx: CanvasRenderingContext2D, scene: Scene, t: number, m: Motion, xy: Float32Array) {
  const { width, height } = ctx.canvas
  const radius = Math.min(width, height) * 0.31
  const colors = palettes[scene.palette]!.colors
  ctx.save()
  ctx.translate(width * 0.5, height * 0.5)
  ctx.rotate(t * 0.43 + m.twist * 0.012 + m.angle)
  ctx.globalCompositeOperation = 'lighter'
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  for (const sign of [-1, 1]) {
    ctx.beginPath()
    for (let i = 0; i < xy.length; i += 2) {
      const a = (tau * i) / (xy.length - 2)
      const gain = Math.min(1, 6 * sin(a * 0.5))
      const r =
        0.68 +
        0.15 * m.size +
        0.22 * m.kick +
        sign * 0.21 * sin(3 * a + t + m.angle) +
        0.13 * sin(5 * a - t * 1.7 + m.ripple)
      const x = r * cos(a) + sign * gain * Math.tanh(xy[i]! * 2.6) * 0.63
      const y = r * sin(a) - gain * Math.tanh(xy[i + 1]! * 2.6) * 0.63
      ctx.lineTo(x * radius, y * radius)
    }
    ctx.strokeStyle = colors[sign > 0 ? 1 : 3]!
    ctx.lineWidth = Math.max(2, radius * 0.029)
    ctx.globalAlpha = Math.min(1, m.trace) * 0.22
    ctx.stroke()
    ctx.lineWidth = Math.max(1, radius * 0.007)
    ctx.globalAlpha = Math.min(1, m.trace)
    ctx.stroke()
  }
  ctx.restore()
}

export function thumbnail(scene: Scene) {
  const image = document.createElement('canvas')
  image.width = 156
  image.height = 96
  const ctx = image.getContext('2d')!
  const still = respond(models[scene.model]!, silence(), 0)
  paint(ctx, scene, 1.5, still, 1)
  if (scene.fractal) new Video().draw(ctx, scene, still, 1.5, 0, 1)
  return image.toDataURL()
}

/** Recirculate a dim, expanding copy of the last frame. A slow device sheds
 * samples and pixels, never advances the song or edits the scene. */
export class Light {
  private readonly ctx: CanvasRenderingContext2D
  private readonly echo = document.createElement('canvas')
  private readonly glow = document.createElement('canvas')
  private video = new Video()
  private readonly filaments = new Filaments()
  private previous: Scene | undefined
  private dissolve = document.createElement('canvas')
  private remaining = 0
  private time = 1.5
  private detail = 0
  constructor(
    canvas: HTMLCanvasElement,
    private readonly display: DisplayControl,
  ) {
    this.ctx = canvas.getContext('2d', { alpha: false })!
  }
  private revision = 0
  private mix = 0
  /** Nothing will move until the next change. Draw that at its sharpest. */
  rest() {
    this.video.rest()
  }
  draw(scene: Scene, levels: Motion, dt: number, reduced: boolean, input?: VideoInput, trace?: Float32Array) {
    const { ctx, echo, glow } = this
    const { canvas } = ctx
    const { width: w, height: h } = this.display.dimensions(
      canvas.clientWidth,
      canvas.clientHeight,
      devicePixelRatio,
    )
    const quality = this.display.limits.quality
    const detail = quality === 'Low' ? 0.55 : quality === 'High' ? 0.85 : 1
    const resize = canvas.width !== w || canvas.height !== h
    const revision = input?.revision ?? 0
    const mix = input?.mix ?? 0
    const changed = this.revision !== revision
    if (!dt && !resize && detail === this.detail && this.previous === scene && !changed && this.mix === mix)
      return
    this.detail = detail
    if (changed) {
      this.revision = revision
      this.video.clear()
      this.dissolve.width = 0
    }
    this.mix = mix
    if (resize) {
      this.dissolve.width = 0
      canvas.width = w
      canvas.height = h
      echo.width = Math.ceil(w / 2)
      echo.height = Math.ceil(h / 2)
      glow.width = Math.ceil(w / 8)
      glow.height = Math.ceil(h / 8)
    }
    // Sample the visible composite on a cut, even halfway through another
    // transition. Don't feed the old palette back into the new trails.
    if (changed || resize || reduced || !dt || !scene.drift) this.remaining = 0
    else if (
      this.previous &&
      (this.previous.form !== scene.form ||
        this.previous.palette !== scene.palette ||
        this.previous.fractal !== scene.fractal)
    ) {
      const scale = Math.min(1, 1920 / Math.max(w, h))
      this.dissolve.width = Math.ceil(w * scale)
      this.dissolve.height = Math.ceil(h * scale)
      this.dissolve.getContext('2d')!.drawImage(canvas, 0, 0, this.dissolve.width, this.dissolve.height)
      this.remaining = 1
    }
    if (!reduced) this.time += (dt * scene.drift) / 48
    const carry =
      !resize &&
      !reduced &&
      !changed &&
      this.previous?.form === scene.form &&
      this.previous.fractal === scene.fractal &&
      this.previous.palette === scene.palette &&
      this.previous.model === scene.model &&
      (!this.previous.strength || scene.strength)
    const field =
      scene.form >= 6
        ? this.filaments.draw(ctx, scene, levels, this.time, carry ? dt : 0, detail, trace)
        : undefined
    if (!field) {
      ctx.fillStyle = '#05060b'
      ctx.fillRect(0, 0, w, h)
      const memory = echo.getContext('2d')!
      let energy = 1
      if (carry && scene.trail && dt > 0) {
        const bleed = Math.min(1, (scene.trail + levels.trail) / 100)
        const zoom = 1 + dt * (0.06 + 0.21 * bleed + 0.65 * levels.kick)
        ctx.save()
        ctx.translate(w / 2, h / 2)
        ctx.rotate(dt * (levels.spin * 0.28 + Math.sin(this.time) * 0.13))
        // One elapsed-time decay. Scale continuous injection along with it
        // so a higher refresh rate cannot accumulate a brighter background.
        const lifetime = 0.013 + 0.097 * bleed * bleed
        const retention = Math.exp(-dt / lifetime)
        ctx.globalAlpha = retention
        energy = Math.min(1, (1 - retention) / (1 - 0.64 * Math.exp(-1 / (60 * (0.012 + 0.135 * bleed)))))
        ctx.drawImage(echo, (-w * zoom) / 2, (-h * zoom) / 2, w * zoom, h * zoom)
        ctx.restore()
      }
      paint(ctx, scene, this.time, levels, this.detail, energy)
      if (trace && levels.trace) stereoGlass(ctx, scene, this.time, levels, trace)
      // Keep the bloom out of the feedback loop.
      memory.drawImage(canvas, 0, 0, echo.width, echo.height)
      const soft = glow.getContext('2d')!
      soft.drawImage(echo, 0, 0, glow.width, glow.height)
      ctx.globalCompositeOperation = 'lighter'
      ctx.globalAlpha = 0.78 * 0.64
      ctx.drawImage(glow, 0, 0, w, h)
      ctx.globalAlpha = 1
      ctx.globalCompositeOperation = 'source-over'
    }
    this.previous = scene
    input?.draw(ctx, dt)
    this.video.draw(ctx, scene, levels, this.time, reduced ? 0 : dt, this.detail, true)
    if (this.remaining) {
      this.remaining = Math.max(0, this.remaining - dt / 0.52)
      ctx.globalAlpha = this.remaining * this.remaining * (3 - 2 * this.remaining)
      ctx.drawImage(this.dissolve, 0, 0, w, h)
      ctx.globalAlpha = 1
    }
    this.display.effects = [field, this.video.resolution].filter(Boolean).join(' · ')
  }
}
