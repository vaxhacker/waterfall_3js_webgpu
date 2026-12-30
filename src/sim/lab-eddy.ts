import { modeOffset } from '@waterfallsim/studio/scene/lab-modes'
import type { Settings } from '@waterfallsim/studio/scene/settings'

// Authored modes are discrete. Fractional inputs can arrive during automation.
export function labEddy(s: Settings) {
  const value = s.labEddy
  if (value === 2) return 2 // smoothed five-mode comparison
  return value && value > 0 ? Math.min(1, value) : 0
}

// Signed simulation seconds, independent of music, frame count and camera.
// No mutable playback state. Values read identically in any order.
function target(seed: number, channel: number, knot: number): number {
  let h = Math.imul(seed, 0x9e3779b9) ^ Math.imul(channel + 1, 0x85ebca77) ^ Math.imul(knot, 0xc2b2ae35)
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d)
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b)
  h ^= h >>> 16
  return (h < 0 ? -1 : 1) * (0.63 + 0.37 * Math.abs(h) / 2147483648)
}

function offset(t: number, seed: number, channel: number): number {
  const p = t * (channel % 2 ? 0.65 : 0.96) + channel * 0.237
  const knot = Math.floor(p)
  const f = p - knot
  const a = target(seed, channel, knot)
  return a + (target(seed, channel, knot + 1) - a) * f * f * (3 - 2 * f)
}

/**
 * Writes left surge, left downstream center, right surge, right downstream center.
 * Callers use the exact existing sine path when row.y is zero. Active row.y is
 * always in [0.76, 1.28] up to rounding. The caller owns and reuses the array.
 */
export function writeEddyRow(
  out: Float32Array,
  start: number,
  seconds: number,
  amount: number,
  seed = 41,
): void {
  if (!(amount > 0)) {
    out.fill(0, start, start + 4)
    return
  }
  const mix = Math.min(1, amount)
  const sample = amount === 2 ? modeOffset : offset
  for (let j = 0; j < 4; j += 2) {
    const side = j - 1
    const surge = side * sample(seconds, seed, j)
    const down = sample(seconds, seed, j + 1)
    // The same surge controls horizontal displacement and radius.
    const x = mix === 1 ? surge : (1 - mix) * Math.sin(1.73 * seconds + side * 1.94) + mix * surge
    const z = mix === 1 ? down : (1 - mix) * Math.sin(1.17 * seconds + side) + mix * down
    out[start + j] = x
    out[start + j + 1] = 1.02 + 0.26 * z
  }
}
