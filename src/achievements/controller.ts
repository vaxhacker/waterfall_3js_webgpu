import { slider } from '@waterfallsim/studio/controls/bindings'
import type { Devices } from '@waterfallsim/studio/controls/devices'
import { padSource } from '@waterfallsim/sdk/input/names'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { AchievementProgress } from '@waterfallsim/studio/achievements/progress'

const opposite = {
  forward: 'back', back: 'forward', left: 'right', right: 'left', rise: 'sink', sink: 'rise',
  west: 'east', east: 'west', north: 'south', south: 'north',
} as const

/** Observe the router's accepted frame. A held stick waiting for neutral, a
 * Learn gesture and a disconnected pad never supply a live output here. */
export function controllerFrame(progress: Pick<AchievementProgress, 'reach'>, devices: Devices,
  motion: ReadonlyMap<string, number>, patch?: Partial<Settings>) {
  if (!devices.busy || devices.learn || !(devices.testing || devices.hasPad)) return
  let fly = false, orbit = false
  for (const id of devices.activeInputs()) {
    if (!padSource(id)) continue
    const level = devices.level(id)
    let held: Set<string> | undefined
    for (const link of devices.links(id) ?? []) {
      const strength = devices.signal(link)
      if (!strength) continue
      const { target } = link
      const key = slider(target)
      if (key) {
        if (link.mode === 'Hold') {
          // Test can use the drawing. Live release must be a real falling
          // envelope contributing to the frame, even after the button lifts.
          if (devices.testing ? level > 0 : !level && devices.offsets.has(key)) {
            held ??= new Set()
            held.add(key)
          }
        } else if (!devices.testing && level && patch?.[key] !== undefined) progress.reach('padAdjust', 1)
      } else if (!devices.testing && level && strength >= .2 && Object.hasOwn(opposite, target)) {
        const other = opposite[target as keyof typeof opposite]
        if ((motion.get(target) ?? 0) <= (motion.get(other) ?? 0)) continue
        if (target === 'west' || target === 'east' || target === 'north' || target === 'south') orbit = true
        else fly = true
      }
    }
    if (held) progress.reach(devices.testing ? 'padTest' : 'padReturn', held.size)
  }
  if (fly && orbit) progress.reach('padFly', 1)
}
