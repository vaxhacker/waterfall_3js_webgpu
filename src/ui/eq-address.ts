import { eqKey, eqPresets, type EQBus, type EQField, type Tuning } from '@waterfallsim/sdk/audio/eq'
import { deviceKeys, type TrackId, type Binding } from '@waterfallsim/studio/scene/insert-design'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { FallsAudio } from '@waterfallsim/studio/scene/sound'

export function eqScope(audio: Pick<FallsAudio, 'eqScope' | 'insert'> | undefined, track: TrackId) {
  return track === 'Master' ? audio?.eqScope : audio?.insert(track)?.scope
}

type Address = Binding | keyof Tuning<'chain'>
type Column = keyof Tuning<EQBus>
const inputBank = eqPresets('chain')
const outputBank = eqPresets('audio')

/** The DSP and plot share a filter schema. Translate the addresses once
 * so pins, modulation, links and edits always refer to the real strip. */
function addressBook(bus: EQBus, track: TrackId) {
  const keys = deviceKeys(track)
  const at = (field: EQField): Address =>
    bus === 'chain' ? eqKey('chain', field) : keys[eqKey('audio',field)]
  const originals = bus === 'chain' ? inputBank : outputBank
  const schema = Object.keys(originals[0]!.patch) as Column[]
  const addresses = schema.map(field=> at(field.slice(bus.length + 2) as EQField))
  const members = new Set<string>(addresses)
  const presets = originals.map(({name,description,patch})=>{
    const data: Partial<Settings> = {}
    for (let i=0; i<schema.length; i++) data[addresses[i]!] = (patch as Tuning<EQBus>)[schema[i]!]
    return {name,description,patch:data}
  })
  // Only dirty plots need a new curve. A simulation frame can be reused
  // while its numeric values change, so keep the previous values separately.
  function snapshot(settings: Settings) {
    const data = {} as Tuning<EQBus>
    for (let i=0; i<schema.length; i++) data[schema[i]!] = settings[addresses[i]!]
    return {
      data,
      matches(next: Settings) {
        for (let i = 0; i<schema.length; i++) if (next[addresses[i]!] !== data[schema[i]!]) return false
        return true
      },
    }
  }
  return {at, members, presets, snapshot}
}

const cache = new Map<TrackId | 'Input',ReturnType<typeof addressBook>>()
export function equalizerAddress(bus: EQBus, track: TrackId) {
  const id = bus === 'chain' ? 'Input' : track
  let book = cache.get(id)
  if (!book) {
    book = addressBook(bus,track)
    cache.set(id,book)
  }
  return book
}
