import { clamp, css, mix, type Ink } from '@waterfallsim/studio/ui/growroom-ink'

export type Vec = readonly [number, number, number]
export type Brush = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D
export const turn = Math.PI * 2

export const add = (a: Vec, b: Vec, k = 1): Vec => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
export const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const cross = (a: Vec, b: Vec): Vec =>
  [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export const unit = (a: Vec): Vec => {
  const size = Math.hypot(...a) || 1
  return [a[0] / size, a[1] / size, a[2] / size]
}

/** Repeatable numbers, so a plant keeps its shape while a slider moves. */
export function sequence(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let x = Math.imul(state ^ (state >>> 15), 1 | state)
    x ^= x + Math.imul(x ^ (x >>> 7), 61 | x)
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296
  }
}

// The lamp hangs up and to the left, a little in front of the plant.
export const lamp = unit([-0.42, 0.8, 0.5])

export interface Blade {
  root: Vec
  /** Direction of the midrib where it leaves the petiole. */
  along: Vec
  /** The upper face at the root. */
  face: Vec
  length: number
  /** Half the width at the widest point. */
  width: number
  /** How far gravity pulls the tip down, in blade lengths. */
  droop: number
  teeth: number
}
export interface LeafLook {
  tone: (light: number) => Ink
  /** 0 to 1. Adds veins, then the raised quilting between them. */
  detail: number
  /** Screen pixels per unit. */
  scale: number
}

// Widest two fifths of the way up, with a long drawn-out tip.
const outline = (t: number) => t < 0.4
  ? Math.sin(Math.PI / 2 * t / 0.4) ** 0.8
  : Math.cos(Math.PI / 2 * (t - 0.4) / 0.6) ** 1.3

const steps = 14
function midrib({ root, along, face, length, droop }: Blade) {
  const side = unit(cross(along, face))
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps
    const bent: Vec = [along[0] * t, along[1] * t - droop * t * t, along[2] * t]
    const tangent = unit([along[0], along[1] - 2 * droop * t, along[2]])
    return { at: add(root, bent, length), side, normal: unit(cross(side, tangent)) }
  })
}

/** Paint one serrated leaflet. Each half is a separate plane of the fold. */
export function paintBlade(c: Brush, blade: Blade, look: LeafLook, project: (at: Vec) => readonly [number, number]) {
  const rib = midrib(blade)
  const at = (t: number, out: number) => {
    const x = clamp(t) * steps, i = Math.min(steps - 1, Math.floor(x)), f = x - i
    const a = rib[i]!, b = rib[i + 1]!
    const p: Vec = [mix(a.at[0], b.at[0], f), mix(a.at[1], b.at[1], f), mix(a.at[2], b.at[2], f)]
    // The two halves rise from the midrib in a shallow V.
    const lift = Math.abs(out) * 0.3
    return project(add(add(p, a.side, out), a.normal, lift))
  }
  const { width, teeth } = blade
  const wide = width * look.scale
  const middle = rib[Math.round(steps * 0.45)]!
  for (const half of [-1, 1] as const) {
    const plane = unit(add(middle.normal, middle.side, -half * 0.42))
    const facing = dot(plane, lamp)
    // Light that lands on the far face comes through the blade.
    const light = facing > 0 ? 0.3 + 0.62 * facing : 0.3 + 0.36 * -facing
    c.beginPath()
    c.moveTo(...at(0, 0))
    for (let i = 0; i < teeth; i++) {
      const low = i / teeth, high = (i + 1) / teeth
      const notch = outline(low) * 0.74, tip = outline(low + 0.8 / teeth)
      const bulge = outline(low + 0.45 / teeth)
      c.lineTo(...at(low + 0.02 / teeth, half * width * notch))
      c.quadraticCurveTo(...at(low + 0.4 / teeth, half * width * bulge * 0.99), ...at(mix(low, high, 0.97), half * width * tip))
    }
    c.lineTo(...at(1, 0))
    for (let i = 6; i--;) c.lineTo(...at(i / 6, 0))
    c.closePath()
    const [x0, y0] = at(0, 0), [x1, y1] = at(1, 0)
    const fill = c.createLinearGradient(x0, y0, x1, y1)
    fill.addColorStop(0, css(look.tone(light * 0.62)))
    fill.addColorStop(0.35, css(look.tone(light * 0.95)))
    fill.addColorStop(1, css(look.tone(Math.min(1, light * 1.22))))
    c.fillStyle = fill
    c.fill()
    if (wide < 1.6) continue
    c.lineWidth = Math.min(1.1, wide * 0.05)
    c.strokeStyle = css(look.tone(light * 0.3), 0.6)
    c.stroke()
    if (look.detail < 0.2) continue
    // Every side vein runs out to the point of one tooth.
    for (const [shift, tone, alpha, size] of [[0.35, light * 0.42, 0.55, 0.1], [0, Math.min(1, light + 0.3), 0.75, 0.05]] as const) {
      if (shift && look.detail < 0.6) continue
      c.beginPath()
      for (let i = 1; i < teeth * 0.84; i++) {
        const tip = mix(i / teeth, (i + 1) / teeth, 0.94), from = Math.max(0.01, tip - 0.115 - 0.05 * outline(tip))
        c.moveTo(...at(from + shift / teeth, half * width * 0.03))
        c.quadraticCurveTo(...at(mix(from, tip, 0.6) + shift / teeth, half * width * 0.45), ...at(tip + shift * 0.5 / teeth, half * width * outline(tip) * 0.93))
      }
      c.lineWidth = Math.max(0.35, wide * size)
      c.strokeStyle = css(look.tone(tone), alpha)
      c.stroke()
    }
  }
  if (wide > 1.2) {
    c.beginPath()
    c.moveTo(...at(0, 0))
    for (let i = 1; i <= 6; i++) c.lineTo(...at(i / 6 * 0.97, 0))
    c.lineWidth = Math.max(0.5, wide * 0.085)
    c.strokeStyle = css(look.tone(0.95), 0.9)
    c.stroke()
  }
}

/** Seven leaflets on a hand-shaped leaf: length and angle from the middle one. */
const fan = [[1, 0], [0.92, 0.56], [0.7, 1.16], [0.36, 1.9]] as const

export interface Fan {
  root: Vec
  along: Vec
  face: Vec
  size: number
  width: number
  droop: number
  /** 3, 5, 7 or 9 leaflets. */
  count: number
}
export function fanBlades({ root, along, face, size, width, droop, count }: Fan): Blade[] {
  const side = unit(cross(along, face)), blades: Blade[] = []
  const pairs = (count - 1) / 2
  for (let i = pairs; i >= 0; i--) {
    const row = i / pairs * 3
    const low = fan[Math.floor(row)]!, high = fan[Math.min(3, Math.ceil(row))]!, f = row % 1
    const length = size * mix(low[0], high[0], f), angle = mix(low[1], high[1], f)
    for (const sign of i ? [-1, 1] : [1]) {
      blades.push({
        root, face, length, width: width * length * (0.94 + 0.06 * i), droop: droop * (0.8 + 0.4 * i / pairs),
        along: unit(add([along[0] * Math.cos(angle), along[1] * Math.cos(angle), along[2] * Math.cos(angle)], side, sign * Math.sin(angle))),
        teeth: Math.max(4, Math.round(12 * (0.45 + 0.55 * length / size))),
      })
    }
  }
  return blades
}

/** The same leaf face on, as an SVG path that stands on the origin. */
export function leafPath({ size, width, teeth, half }: { size: number; width: number; teeth: number; half?: -1 | 1 }) {
  const paths: string[] = []
  for (const [long, angle] of fan) for (const sign of angle ? [-1, 1] : [1]) {
    const length = long * size, wide = width * length, cos = Math.cos(angle * sign), sin = Math.sin(angle * sign)
    const at = (t: number, out: number) => {
      const x = out * wide, y = -t * length
      return `${(x * cos - y * sin).toFixed(2)} ${(x * sin + y * cos).toFixed(2)}`
    }
    for (const edge of half ? [half] : [-1, 1]) {
      const count = Math.max(3, Math.round(teeth * (0.4 + 0.6 * long)))
      let path = 'M' + at(0, 0)
      for (let i = 0; i < count; i++) {
        path += 'L' + at((i + 0.05) / count, edge * outline(i / count) * 0.74)
          + 'Q' + at((i + 0.4) / count, edge * outline((i + 0.45) / count)) + ' ' + at((i + 0.97) / count, edge * outline((i + 0.8) / count))
      }
      paths.push(path + 'L' + at(1, 0) + 'Z')
    }
  }
  return paths.join('')
}
