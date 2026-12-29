import { availableEffects, type RackEffect } from '@waterfallsim/studio/scene/effect-chains'
import type { TrackId } from '@waterfallsim/studio/scene/insert-design'
import { unassignedMacro } from '@waterfallsim/studio/scene/macros'
import { rackOrder } from '@waterfallsim/studio/scene/rack-edit'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Field } from '@waterfallsim/studio/ui/fields'
import { mixerAddress } from '@waterfallsim/studio/ui/mixer-address'

// Use the authored scene throughout. Live modulation must never make a
// device appear or disappear. Legacy chains require inspecting all EQ dials,
// so look up each strip only once per immutable settings snapshot.
const racks = new WeakMap<Settings, Map<TrackId, readonly RackEffect[]>>()

export function stripEffects(scene: Settings, track: TrackId) {
  let strips = racks.get(scene)
  if (!strips) {
    strips = new Map()
    racks.set(scene, strips)
  }
  let effects = strips.get(track)
  if (!effects) {
    effects = rackOrder(scene, track)
    strips.set(track, effects)
  }
  return effects
}

/** A missing insert has one destination in the mixer. Fixed return
 * generators, sources and the safety limiter never need inserting. */
export function missingInsert(scene: Settings, field: Field) {
  const address = mixerAddress(field)
  if (!address?.device) return
  const effect = availableEffects(address.track).find((name) => name === address.device)
  if (effect && !stripEffects(scene, address.track).includes(effect)) return `${address.track}/${effect}`
}

/** Why a saved setting would do nothing in this scene, if it would not. */
export function inactiveSetting(scene: Settings, field: Field) {
  if (unassignedMacro(scene, field)) return 'macro'
  if (missingInsert(scene, field)) return 'insert'
  return
}

/** Keep the best search match for each unavailable insert. Never collapse
 * individually saved favorites, tags or changes into one another. */
export function searchRows(scene: Settings, matches: readonly Field[]) {
  const previews = new Set<string>()
  return matches.filter((field) => {
    if (unassignedMacro(scene, field)) return false
    const missing = missingInsert(scene, field)
    if (!missing) return true
    if (previews.has(missing)) return false
    previews.add(missing)
    return true
  })
}
