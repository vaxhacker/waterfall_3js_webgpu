import { snap } from '@waterfallsim/studio/ui/press-drag'

/** A color of the stone: a hue in degrees and a saturation from 0 to 1. */
export interface Shade { hue: number, saturation: number }

const spread = 62, inner = 52, outer = 101
const radians = Math.PI / 180

/** The turn from the middle of the fan, in degrees. */
export function shadeAngle(hue: number) {
  return (hue / 360 * 2 - 1) * spread
}

/** Where a shade lies on the fan, right and down from its rivet. */
export function shadePoint({ hue, saturation }: Shade) {
  const way = shadeAngle(hue) * radians, far = inner + 9 + saturation * (outer - inner - 16)
  return { x: far * Math.sin(way), y: -far * Math.cos(way) }
}
/** The shade at a point of the fan, or the nearest one. */
export function shadeAt(x: number, y: number): Shade {
  const way = Math.atan2(x, Math.max(1, -y)) / radians / spread, far = Math.hypot(x, y)
  return { hue: snap((way + 1) * 180, 0, 360, 1), saturation: snap((far - inner - 9) / (outer - inner - 16), 0, 1, .01) }
}
