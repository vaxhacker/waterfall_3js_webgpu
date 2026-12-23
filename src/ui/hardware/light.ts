/** The one room every drawn part stands in: a long window above and a little
 * to the left, smaller ones beside it and a dim floor. x points right, y
 * points up and z points at the viewer. Colours are linear until the end. */
export type Vector = readonly [x: number, y: number, z: number]
export type Colour = readonly [r: number, g: number, b: number]

export interface Finish {
  /** Light the body gives back in every direction. */
  readonly body: Colour
  /** Light the surface mirrors when seen straight on. Metals have only this. */
  readonly gloss: Colour
  /** 0 is a mirror and 1 is chalk. */
  readonly rough: number
}

const unit = (x: number, y: number, z: number): Vector => {
  const length = Math.sqrt(x * x + y * y + z * z)
  return [x / length, y / length, z / length]
}
const cross = (a: Vector, b: Vector) =>
  unit(a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])

interface Window {
  readonly at: Vector
  readonly across: Vector
  readonly along: Vector
  readonly wide: number
  readonly high: number
  readonly soft: number
  readonly power: number
}
const pane = (at: Vector, wide: number, high: number, soft: number, power: number): Window => {
  const across = cross([0, 0, 1], at)
  return { at, across, along: cross(at, across), wide, high, soft, power }
}
/** Where the main light comes from. Shadows fall the other way. */
export const lamp = unit(-0.2, 0.62, 0.76)
const windows = [
  pane(lamp, 0.85, 0.24, 0.05, 3.6),
  pane(unit(0.88, 0.26, 0.4), 0.22, 0.4, 0.1, 1),
  pane(unit(-0.92, -0.1, 0.4), 0.16, 0.3, 0.12, 0.6),
  pane(unit(0.18, -0.9, 0.4), 0.8, 0.08, 0.08, 0.6),
]

export const step = (from: number, to: number, x: number) => {
  if (x <= from) return 0
  if (x >= to) return 1
  const t = (x - from) / (to - from)
  return t * t * (3 - 2 * t)
}

/** How bright the room is in one direction, seen in a surface this rough. */
export function reflected(x: number, y: number, z: number, rough: number) {
  const blur = rough * 1.15
  let light = 0.04 + 0.3 * step(-0.1 - blur, 0.5 + blur, y) + 0.1 * step(0.35 - blur, 1 + blur, z)
  for (let i = 0; i < windows.length; i++) {
    const pane = windows[i]!, { at, across, along } = pane
    const facing = x * at[0] + y * at[1] + z * at[2]
    if (facing <= 0.05) continue
    const s = pane.soft + blur
    const u = Math.abs(x * across[0] + y * across[1] + z * across[2]) / facing
    if (u >= pane.wide + s) continue
    const v = Math.abs(x * along[0] + y * along[1] + z * along[2]) / facing
    if (v >= pane.high + s) continue
    light += pane.power * (1 - step(pane.wide - s, pane.wide + s, u)) * (1 - step(pane.high - s, pane.high + s, v)) *
      pane.wide * pane.high / ((pane.wide + s * 0.5) * (pane.high + s * 0.5))
  }
  return light
}

/** Light falling on a matt surface that faces this way. */
export const falling = (x: number, y: number, z: number) =>
  1.7 * Math.max(0, x * lamp[0] + y * lamp[1] + z * lamp[2]) + 0.16 + 0.16 * y + 0.1 * z

/** Linear light to a screen value from 0 to 255, easing into white. */
export const developed = (light: number) => {
  const x = light * (1 + light / 7.5) / (1 + light * 0.42)
  return 255 * (x <= 0.0031308 ? 12.92 * x : 1.055 * Math.min(1, x) ** (1 / 2.4) - 0.055)
}

/** A screen colour as linear light. */
export const linear = (hex: string): Colour => {
  const [r, g, b] = [1, 3, 5].map(i => {
    const c = Number.parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return [r!, g!, b!]
}
