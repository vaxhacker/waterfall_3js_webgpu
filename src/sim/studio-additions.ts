import { mistbankFields } from './mistbank-design'
import { undertowFields } from './undertow-design'
import { riptideFields } from './riptide-design'
import { physicalHeads, serviceKeys } from './tape-service-design'
import { rotorFields } from './rotor-design'
import { echoReel } from './echo-reel-design'
import { vintageRoom } from './vintage-room-design'
import { warmStation } from './audiowarmer-catalog'
import { flightStation } from './flight-design'
import { glue, glueStation } from './glue-design'
import { converter, converterStation } from './converter-design'
import { insertDefaults, insertOwners } from './insert-design'
import { tape, tapeIds, tapeKey, tapeStation } from './tape-design'

// A new dial on an existing effect produces one address per strip. Keep each
// release's group together, including the old unprefixed Master and return
// addresses. Walking the extended table in strip order would renumber links.
const tapeFields = Object.keys(tapeStation) as (keyof typeof tapeStation)[]
const direct = { ...tape.defaults, ...converter.defaults, ...vintageRoom.defaults, ...glue.defaults }
export const studioAdditions = new Map<string, number>()
function register(keys: readonly string[]) {
  const fields = new Set(keys)
  for (const [key, value] of Object.entries(direct)) if (fields.has(key)) studioAdditions.set(key, value)
  for (const [key, value] of Object.entries(insertDefaults)) {
    if (fields.has(insertOwners.get(key)!.key)) studioAdditions.set(key, value)
  }
}

register(tapeIds.flatMap(id => tapeFields.map(key => tapeKey(id, key))))
register(Object.keys(converterStation))
register(Object.keys(flightStation))
const firstBank = studioAdditions.size
register(Object.keys(warmStation))
register(Object.keys(vintageRoom.defaults))
register(Object.keys(echoReel.defaults))
register(riptideFields)
register(mistbankFields)
register(undertowFields)

// Glue already has a place in each rack. Append only its two new controls
// after all earlier insert banks, never beside the original Glue settings.
register(Object.keys(glueStation))

// A separate pass preserves every existing per-strip address.
register(tapeIds.flatMap(id => serviceKeys.map(key => tapeKey(id, key))))
register(Object.keys(physicalHeads.defaults))
register(rotorFields)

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
