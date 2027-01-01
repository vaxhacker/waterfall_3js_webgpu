import { mistbankFields } from '@waterfallsim/studio/scene/mistbank-design'
import { undertowFields, towToneFields } from '@waterfallsim/studio/scene/undertow-design'
import { riptideFields } from '@waterfallsim/studio/scene/riptide-design'
import { physicalHeads, serviceKeys } from '@waterfallsim/studio/scene/tape-service-design'
import { rotorFields } from '@waterfallsim/studio/scene/rotor-design'
import { echoReel } from '@waterfallsim/studio/scene/echo-reel-design'
import { vintageRoom } from '@waterfallsim/studio/scene/vintage-room-design'
import { warmStation } from '@waterfallsim/studio/scene/audiowarmer-catalog'
import { flightStation } from '@waterfallsim/studio/scene/flight-design'
import { glue, glueStation } from '@waterfallsim/studio/scene/glue-design'
import { converter, converterStation } from '@waterfallsim/studio/scene/converter-design'
import { insertControls, insertDefaults, insertKeys, insertOwners } from '@waterfallsim/studio/scene/insert-design'
import { tape, tapeIds, tapeKey, tapeStation } from '@waterfallsim/studio/scene/tape-design'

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
    const owner = insertOwners.get(key)
    if (!owner) throw new Error(`Missing insert owner for ${key}`)
    // Later strips save their whole rack together, after these banks.
    if (owner.id !== 'NoiseMachine' && fields.has(owner.key)) studioAdditions.set(key, value)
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
register(mistbankFields.filter(key => key !== 'audioMistBuildup' && key !== 'audioMistFocus' && key !== 'audioMistMatch'))
register(undertowFields.filter(key => !towToneFields.has(key)))

// Append all compact cassette controls together, including the Noise Machine
// inserts, after the previous release's final setting.
const cassetteKeys = (table: object) => Object.entries(table).filter(([key]) => /Tape[AB]?Shell/.test(key))
export const cassetteBank = {
  defaults: Object.fromEntries(cassetteKeys({ ...tape.defaults, ...insertDefaults })),
  controls: Object.fromEntries(cassetteKeys({ ...tape.controls, ...insertControls })),
}

// This extension includes Noise Machine. None of its addresses belong
// inside that strip's original bank or in the older studio release.
const toneKeys = insertKeys.filter(key => towToneFields.has(insertOwners.get(key)!.key))
export const towToneBank = {
  defaults: Object.fromEntries(toneKeys.map(key => [key, insertDefaults[key]])),
  controls: Object.fromEntries(toneKeys.map(key => [key, insertControls[key]])),
}

// Append new room controls as a single block, including Noise Machine.
// Its original effects must stay together in the released strip order.
function roomBank(...fields: (typeof mistbankFields)[number][]) {
  const keys = insertKeys.filter(key => fields.some(field => insertOwners.get(key)!.key === field))
  return {
    defaults: Object.fromEntries(keys.map(key => [key, insertDefaults[key]])),
    controls: Object.fromEntries(keys.map(key => [key, insertControls[key]])),
  }
}
export const buildupBank = roomBank('audioMistBuildup')
export const voicingBank = roomBank('audioMistFocus', 'audioMistMatch')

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
