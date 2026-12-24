import type { Terrain } from './terrain'

type Point = readonly [x: number, y: number, z: number]
/** A place on the stone where a window looks at moss and lichen. */
export interface MossSpot {
  at: Point
  /** The way from the place to the eye, on the ground, in radians from +z toward +x. */
  bearing: number
}

/** How far the eye stands from the place, in metres, and its usual height as an angle. */
export const spotView = { away: 1.05, pitch: 34 * Math.PI / 180, turn: 32 * Math.PI / 180, tilt: 16 * Math.PI / 180 } as const
const clamp = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value))
const ramp = (from: number, to: number, value: number) => { const t = clamp((value - from) / (to - from)); return t * t * (3 - 2 * t) }

/** How well a place suits moss, and lichen, as in moss.wgsl without rain. */
export function mossGround([x, y, z]: Point, normal: Point, sun: Point, stage: number) {
  const high = y - stage
  const shore = Math.exp(-1.15 * Math.max(0, high)) * ramp(10, 6, Math.hypot(x, z - 1))
  const spray = Math.exp(-.42 * Math.hypot(x + .7, .55 * (y - 1), z + 3))
  const damp = clamp(.8 * shore + 1.15 * spray), south = Math.hypot(sun[0], .35, sun[2])
  const sunny = .5 + .5 * (normal[0] * sun[0] + normal[1] * .35 + normal[2] * sun[2]) / south, level = ramp(-.35, .75, normal[1])
  return {
    wet: clamp(.08 + .62 * damp + .3 * (1 - sunny) + .32 * level),
    dry: clamp(.12 + .55 * (1 - damp) + .42 * sunny + .22 * ramp(.3, 3.5, high) - .16 * level),
  }
}

/** The eye before a place, turned and tilted by up to one either way. */
export function spotEye({ at: [x, y, z], bearing }: MossSpot, across: number, up: number): Point {
  const { away, pitch, turn, tilt } = spotView, around = bearing + across * turn, high = pitch + up * tilt
  return [x + away * Math.cos(high) * Math.sin(around), y + away * Math.sin(high), z + away * Math.cos(high) * Math.cos(around)]
}

/** Whether nothing stands between the place and the eye, however far the view
 * is turned. The eye is lowest when it is tilted all the way down. */
function open(land: Terrain, spot: MossSpot) {
  const [x, y, z] = spot.at
  return [0, 1, -1].every((across) => {
    const eye = spotEye(spot, across, -1)
    return [.3, .5, .7, .85, 1].every((t) => land.at(x + (eye[0] - x) * t, z + (eye[2] - z) * t) < y + (eye[1] - y) * t - .04)
  })
}

/** The best place for a close look: smooth sunny stone a little above the
 * water, where moss and lichen can both live, with air before it and the
 * falls somewhere behind. Nothing where the pool has no such stone. */
export function mossSpot(land: Terrain, sun: Point, stage: number): MossSpot | undefined {
  const reach = .28, step = Math.max(land.spacing, .1)
  let best: MossSpot | undefined, most = -Infinity
  for (let z = -1.5; z < 7.5; z += step) for (let x = -7; x < 7; x += step) {
    const y = land.at(x, z), high = y - stage
    if (high < .15 || high > 3.4 || Math.hypot(x + .7, z + 2.4) < 2.6) continue
    const near = [land.at(x + reach, z), land.at(x - reach, z), land.at(x, z + reach), land.at(x, z - reach)] as const
    const [east, west, south, north] = near
    // The four sides lie on one plane when the stone is smooth.
    const rough = Math.abs(east + west - 2 * y) + Math.abs(south + north - 2 * y) + Math.abs(east + west - south - north)
    if (rough > .5 || Math.min(...near) < stage) continue
    const nx = west - east, nz = north - south, long = Math.hypot(nx, 2 * reach, nz), normal: Point = [nx / long, 2 * reach / long, nz / long]
    if (normal[1] < .5) continue
    const { wet, dry } = mossGround([x, y, z], normal, sun, stage)
    const lit = Math.max(0, normal[0] * sun[0] + normal[1] * sun[1] + normal[2] * sun[2])
    // The eye looks toward the falls, or as near to it as the stone lets it.
    const home = Math.atan2(x + .7, z + 3)
    const score = 2 * Math.min(wet, dry) + .5 * lit - 1.2 * rough - .05 * Math.hypot(x, z - 2)
    if (score - .1 <= most) continue
    for (const aside of [0, .35, -.35, .7, -.7, 1.1, -1.1]) {
      const spot: MossSpot = { at: [x, y, z], bearing: home + aside }
      // Stone that falls away from the eye would show only its edge.
      const toward = normal[0] * Math.sin(spot.bearing) + normal[2] * Math.cos(spot.bearing), here = score - .25 * Math.abs(aside) + .5 * toward
      if (here <= most || !open(land, spot)) continue
      best = spot
      most = here
    }
  }
  return best
}
