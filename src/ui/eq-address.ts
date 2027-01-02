import { bandID, bands, eqKey, eqPresets, type EQBus, type EQField, type EQLane, type Tuning } from '@waterfallsim/sdk/audio/eq'
import { deviceKeys, eqFields, isMoving, type TrackId, type Binding } from '@waterfallsim/studio/scene/insert-design'
import { controls, defaults, type Settings } from '@waterfallsim/studio/scene/settings'
import type { FallsAudio } from '@waterfallsim/studio/scene/sound'

export function eqScope(audio: Pick<FallsAudio, 'eqScope' | 'insert'> | undefined, track: TrackId) {
  return track === 'Master' ? audio?.eqScope : audio?.insert(track)?.scope
}

/** How each band moves, by the dials that a preset of its filter sets. */
const movements = eqFields.filter(isMoving).map(key => {
  const band = key.replace(/(Range|Threshold|Attack|Release|Spectral|Firm)$/, '')
  return { key, filter: ['Hz', 'Gain', 'Q'].map(dial => band + dial) }
})
/** A preset from before bands could move says nothing about it. The bands that
 * it sets rest, whatever the ones that they replace do. A preset that holds only
 * a few dials, such as Trim, leaves all others alone. */
export function settled<T extends object>(patch: T): T {
  if (movements.some(({ key }) => key in patch)) {
    // Complete older curves predate Firm. Partial edits still touch only their own fields.
    // Music keeps the strip's power when loading a program, so it omits Bypass.
    if (!eqFields.every(key => key === 'audioEqBypass' || key.endsWith('Firm') || key in patch)) return patch
    const missing = movements.filter(({ key }) => key.endsWith('Firm') && !(key in patch))
    if (!missing.length) return patch
    return { ...patch, ...Object.fromEntries(missing.map(({ key }) => [key, defaults[key]])) }
  }
  const resting = movements.filter(({ filter }) => filter.every(dial => dial in patch))
  return { ...patch, ...Object.fromEntries(resting.map(({ key }) => [key, defaults[key]])) }
}

type Address = Binding | keyof Tuning<'chain'>
type Column = keyof Tuning<EQBus>
const inputBank = eqPresets('chain')
const outputBank = eqPresets('audio')

// A strip's Body Q predates the studio EQ and has a narrower range.
// Transfers preserve typed values between slider steps, just like a file.
function bounded(key: Address, value: number) {
  const [, min, max] = controls[key]
  return Math.max(min, Math.min(max, value))
}

/** The DSP and plot share a filter schema. Translate the addresses once
 * so pins, modulation, links and edits always refer to the real strip. */
function addressBook(bus: EQBus, track: TrackId) {
  const keys = deviceKeys(track)
  const at = (field: EQField): Address => {
    if (bus === 'chain') return eqKey('chain', field)
    return keys[eqKey('audio', field)]
  }
  const laneDials = (lane: EQLane) => bands.map(({ id }) => {
    const band = bandID(lane, id)
    return {
      hz: controls[at(`${band}Hz`)],
      gain: controls[at(`${band}Gain`)],
      q: controls[at(`${band}Q`)],
    }
  })
  const dials = [laneDials(0), laneDials(1)] as const
  const originals = bus === 'chain' ? inputBank : outputBank
  const schema = Object.keys(originals[0]!.patch) as Column[]
  const bindings = schema.map(field => ({ field, key: at(field.slice(bus.length + 2) as EQField) }))
  const members = new Set<string>(bindings.map(({ key }) => key))
  const presets = originals.map(({name,description,patch})=>{
    const data: Partial<Settings> = {}
    for (const { field, key } of bindings) data[key] = bounded(key, (patch as Tuning<EQBus>)[field])
    return {name,description,patch:data}
  })
  // Only dirty plots need a new curve. A simulation frame can be reused
  // while its numeric values change, so keep the previous values separately.
  function snapshot(settings: Settings) {
    const data = {} as Tuning<EQBus>
    for (const { field, key } of bindings) data[field] = settings[key]
    return {
      data,
      matches(next: Settings) {
        for (const { field, key } of bindings) if (next[key] !== data[field]) return false
        return true
      },
    }
  }
  return { at, members, presets, snapshot, dials, bounded }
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
