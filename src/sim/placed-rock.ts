import { defineDials } from './dials'
import type { Settings } from './settings'

/** One solid rock of the author's own, apart from the banks. Meters: across
 * and out follow the scene's axes, height is above the pool. */
export const placedRock = defineDials({
  boulderX: [-.7, 'Rock across', -3.6, 2.2, .01, 'm', 'Move the placed rock left or right across the falls.'],
  boulderZ: [-1.35, 'Rock back or forward', -3.2, .6, .01, 'm', 'Move the placed rock out from the cliff towards you.'],
  boulderY: [.9, 'Rock above the pool', -.4, 3.3, .01, 'm', 'Raise the placed rock. It has to stand in the pool, on the bank or against the cliff, so away from the cliff it settles lower.'],
  boulderSize: [1.15, 'Rock size', .3, 1.5, .01, 'm', 'Resize the placed rock, from its center to its edge.'],
  boulderTilt: [0, 'Rock tilt', -60, 60, 1, '°', 'Lean the placed rock to the left or the right.'],
})
export const placedDefaults = { ...placedRock.defaults, boulder: false }
export const placedDials = Object.keys(placedRock.controls) as (keyof typeof placedRock.controls)[]
export const placedAdvice = {
  ...placedRock.advice,
  boulder: 'Put one solid rock in the scene. The main falls bounce off it when Rock spray is on.',
}

export interface RockPose { x: number; y: number; z: number; size: number; tilt: number }

/** The rock as it stands: its top, and how far it reaches to each side. */
export interface PlacedRock extends RockPose { top: number; left: number; right: number }
export function rockReach(pose: RockPose, points: ArrayLike<number>): PlacedRock {
  let top = -Infinity, left = Infinity, right = -Infinity
  for (let i = 0; i < points.length; i += 3) {
    left = Math.min(left, points[i]!)
    right = Math.max(right, points[i]!)
    top = Math.max(top, points[i + 1]!)
  }
  return { ...pose, top, left, right }
}

const shapes = ['Horseshoe', 'Victoria', 'Multnomah', 'Latourell']
/** Why the main falls can't break on rock here, or nothing when they can.
 * The same conditions as canStrikeRock, which also needs Rock spray. */
export function rockBlocked(s: Settings) {
  if (s.space !== 'Gorge' || s.pattern !== 'None') return 'This world has no rocky gorge, so there is nowhere to put a rock.'
  if (s.region === 'Power station') return 'The power station’s intake takes the place of the falls, so a rock can’t stand under them.'
  if (s.riverEnabled) return 'The upstream river is on. Its falls don’t break on rocks yet.'
  if (s.hardFloor) return 'The hard floor is on. The falls don’t break on rocks above it yet.'
  if (s.fallDirection <= 0) return 'The water isn’t falling, so it can’t strike a rock.'
  if (shapes.includes(s.waterfallShape)) return `${s.waterfallShape} falls follow a path of their own that doesn’t break on rocks yet.`
  return ''
}

/** A rock that no water could strike would only be decoration, so scenes
 * that can't use it keep its settings and leave it out. */
export const rockPlaced = (s: Settings) => s.boulder && !rockBlocked(s)
export const placedKey = (s: Settings) => rockPlaced(s) ? placedDials.map(key => s[key].toFixed(3)).join('/') : ''
