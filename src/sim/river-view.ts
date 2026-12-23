import type { Settings } from './settings'

const yaw = -35, pitch = 46

/** A camera on the whole river, from its source to the falls, seen from the side
 * that Upstream River draws. `aside` moves the river right, clear of a window. */
export function riverView(s: Settings, aside = 0) {
  const turn = yaw * Math.PI / 180, radius = 11 + .72 * s.riverLength, step = aside * radius
  return {
    path: 'Manual', roll: 0, inverted: false, frameRadius: radius, frameYaw: yaw, framePitch: pitch, frameY: 5.6,
    frameX: -.72 - step * Math.cos(turn), frameZ: Math.max(-10, -3.26 - .32 * s.riverLength + step * Math.sin(turn)),
  } satisfies Partial<Settings>
}
