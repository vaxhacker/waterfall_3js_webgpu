import type { Settings } from '@waterfallsim/studio/scene/settings'

export const philterKeys = ['filter', 'philterBypass', 'filterMix', 'pixel'] as const
type Display = Pick<Settings, typeof philterKeys[number]>
export type Format = Display['filter']

// Both allocation and presentation must agree. In particular, the final
// composite must not defer to a display pass that was never scheduled.
export function displayActive(s: Display) {
  return !s.philterBypass && s.filter !== 'None' && s.filterMix > 0
}

export function chooseFormat(s: Display, filter: Format): Partial<Display> | undefined {
  if (filter === s.filter && !s.philterBypass) return
  return s.philterBypass ? { filter, philterBypass: false } : { filter }
}

export function displayPower(s: Display, on: boolean): Partial<Display> {
  // Scenes without a selected format still have a useful power switch.
  if (on && s.filter === 'None') return { filter: 'CRT', philterBypass: false }
  return { philterBypass: !on }
}
