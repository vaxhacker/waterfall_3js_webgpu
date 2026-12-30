import { mistbankFields } from '@waterfallsim/studio/scene/mistbank-design'
import { undertowFields } from '@waterfallsim/studio/scene/undertow-design'
import { riptideFields } from '@waterfallsim/studio/scene/riptide-design'
import { physicalHeads, serviceKeys } from '@waterfallsim/studio/scene/tape-service-design'
import { rotorFields } from '@waterfallsim/studio/scene/rotor-design'
import { echoReel } from '@waterfallsim/studio/scene/echo-reel-design'
import { vintageRoom } from '@waterfallsim/studio/scene/vintage-room-design'
import { warmStation } from '@waterfallsim/studio/scene/audiowarmer-catalog'
import { flightStation } from '@waterfallsim/studio/scene/flight-design'
import { glue, glueStation } from '@waterfallsim/studio/scene/glue-design'
import { converter, converterStation } from '@waterfallsim/studio/scene/converter-design'
import { insertDefaults, insertKeys, insertOwners } from '@waterfallsim/studio/scene/insert-design'
import { tape, tapeIds, tapeKey, tapeStation } from '@waterfallsim/studio/scene/tape-design'

// A new dial on an existing effect produces one address per strip. Keep each
// release's group together, including the old unprefixed Master and return
// addresses. Walking the extended table in strip order would renumber links.
const tapeFields = Object.keys(tapeStation) as (keyof typeof tapeStation)[]
const direct = { ...tape.defaults, ...converter.defaults, ...vintageRoom.defaults, ...glue.defaults }
export const studioAdditions = new Map<string, number>()
const firstBank = register()

// Walk the rack once. Each group keeps the direct addresses first, then
// the per-strip addresses in their original order, regardless of field order.
function register() {
  type Group = [string, number][]
  const byField = new Map<string, Group>()
  function group(keys: readonly string[]) {
    const entries: Group = []
    for (const key of keys) if (!byField.has(key)) byField.set(key, entries)
    return entries
  }
  const initial = [
    group(tapeIds.flatMap(id => tapeFields.map(key => tapeKey(id, key)))),
    group(Object.keys(converterStation)),
    group(Object.keys(flightStation)),
  ]
  const effects = [
    group(Object.keys(warmStation)),
    group(Object.keys(vintageRoom.defaults)),
    group(Object.keys(echoReel.defaults)),
    group(riptideFields),
    group(mistbankFields),
    group(undertowFields),
    group(Object.keys(glueStation)),
    group(tapeIds.flatMap(id => serviceKeys.map(key => tapeKey(id, key)))),
    group(Object.keys(physicalHeads.defaults)),
    group(rotorFields),
  ]
  for (const [key, value] of Object.entries(direct)) byField.get(key)?.push([key, value])
  for (const key of insertKeys) {
    const owner = insertOwners.get(key)
    if (!owner) throw new Error(`Missing insert owner for ${key}`)
    // Later strips save their whole rack together, after these banks.
    if (owner.id !== 'NoiseMachine') byField.get(owner.key)?.push([key, insertDefaults[key]])
  }
  for (const entries of initial) for (const [key, value] of entries) studioAdditions.set(key, value)
  const boundary = studioAdditions.size
  for (const entries of effects) for (const [key, value] of entries) studioAdditions.set(key, value)
  return boundary
}

/** Save the same two banks in the same order for controls and scene values. */
export function studioBanks(table: object) {
  const initial = {}, effects = {}
  let index = 0
  for (const key of studioAdditions.keys()) {
    Reflect.set(index < firstBank ? initial : effects, key, Reflect.get(table, key))
    index++
  }
  return [initial, effects] as const
}

/** The board banks and gorge settings can sit between the two releases.
 * Keep their addresses even when all the devices live on the same strip. */
export function withStudioEffects<T extends { defaults: object }>(groups: readonly T[], initial: object, effects: T) {
  const end = groups.findLastIndex(({ defaults }) =>
    defaults === initial || 'vintageFX' in defaults || 'bridgeModel' in defaults) + 1
  return [...groups.slice(0, end), effects, ...groups.slice(end)]
}
