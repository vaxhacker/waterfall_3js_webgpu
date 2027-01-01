import { shareOf } from '@waterfallsim/studio/scene/liquid-mix'
import { poolStage } from '@waterfallsim/studio/scene/ripples'
import type { Settings } from '@waterfallsim/studio/scene/settings'

export type Point = readonly [x: number, y: number, z: number]
const smooth = (from: number, to: number, at: number) => {
  const t = Math.min(1, Math.max(0, (at - from) / (to - from)))
  return t * t * (3 - 2 * t)
}
const turned = (a: number, b: number, by: number) => [a * Math.cos(by) - b * Math.sin(by), a * Math.sin(by) + b * Math.cos(by)] as const

/** Where a scene that bends space shows a point as it opens: `warp` in common.wgsl at time 0. */
export function bendSpace(s: Settings, [px, py, pz]: Point): Point {
  const radius = Math.hypot(px, pz), strength = s.amplitude * (1 - smooth(5, 12, radius)), f = s.frequency * s.pi / Math.PI
  let x = px, y = py, z = pz
  if (strength > 0) switch (s.pattern) {
    case 'Helix': [x, z] = turned(x, z, (.22 * y * f + .51 * Math.sin(y)) * strength * (1 - smooth(2.5, 5.3, radius))); break
    case 'Breathing': { const size = 1 + .21 * strength * Math.sin(.61 * y * f); x *= size; y *= size; z *= size; break }
    case 'Lissajous': [x, y, z] = [x + strength * Math.sin(y * f), y + .21 * strength * Math.sin(x * f), z + strength * Math.cos(y * f)]; break
    case 'Kaleidoscope': {
      const around = Math.atan2(z, x) * s.folds, size = 1 + .12 * strength * Math.cos(around)
      y += strength * Math.sin(around) * Math.sin(radius * f)
      x *= size; y *= size; z *= size
      break
    }
    case 'Ripple tunnel': y += .54 * strength * Math.sin(2.7 * radius * f); break
    case 'Origami': {
      const crease = (x + z) * .53 * f
      const magma = shareOf(s, 'Magma') * (1 - s.freeze / 100)
      const slope = 1 - .8 * magma * (1 - smooth(.2, 2.6, Math.abs(py - poolStage(s, 0))))
      y += 1.92 * strength * slope * (Math.abs(crease - Math.floor(crease) - .5) - .25)
      break
    }
  }
  const k = s.warp * (1 - smooth(4, 11, Math.hypot(x, z)))
  switch (s.space) {
    case 'Klein bottle': [x, y] = turned(x, y, .42 * k * Math.sin(.47 * z)); break
    case 'Vortex': [x, z] = turned(x, z, .12 * k * y * (1 - smooth(3, 6, radius))); break
    case 'Möbius strip': { const flat = x; [x, y] = turned(x, y, .52 * k * Math.sin(.54 * z)); z += k * Math.sin(.8 * flat); break }
    case 'Saddle': y += .045 * k * (x * x - z * z); break
  }
  return [x, y, z]
}
