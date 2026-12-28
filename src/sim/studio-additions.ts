import { echoReel } from './echo-reel-design'
import { vintageRoom } from './vintage-room-design'
import { warmStation } from './audiowarmer-catalog'
import { flightStation } from './flight-design'
import { converter, converterStation } from './converter-design'
import { insertDefaults, insertOwners } from './insert-design'
import { tape, tapeIds, tapeKey, tapeStation } from './tape-design'

// A new dial on an existing effect produces one address per strip. Keep each
// release's group together, including the old unprefixed Master and return
// addresses. Walking the extended table in strip order would renumber links.
const tapeFields = Object.keys(tapeStation) as (keyof typeof tapeStation)[]
const groups = [
  new Set<string>(tapeIds.flatMap(id => tapeFields.map(key => tapeKey(id, key)))),
  new Set<string>(Object.keys(converterStation)),
  new Set<string>(Object.keys(flightStation)),
  new Set<string>(Object.keys(warmStation)),
  new Set<string>(Object.keys(vintageRoom.defaults)),
  new Set<string>(Object.keys(echoReel.defaults)),
]
const direct = { ...tape.defaults, ...converter.defaults, ...vintageRoom.defaults }
export const studioAdditions = new Map<string, number>()
for (const fields of groups) {
  for (const [key, value] of Object.entries(direct)) if (fields.has(key)) studioAdditions.set(key, value)
  for (const [key, value] of Object.entries(insertDefaults)) {
    if (fields.has(insertOwners.get(key)!.key)) studioAdditions.set(key, value)
  }
}
