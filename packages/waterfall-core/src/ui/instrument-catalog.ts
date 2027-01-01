import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Bus } from '@waterfallsim/studio/scene/strip-catalog'
import type { MonitoredVoice, VoiceId } from '@waterfallsim/studio/scene/voice'
import { definedSpecs } from '@waterfallsim/studio/ui/apps'
import type { Field } from '@waterfallsim/studio/ui/fields'
import { liquidGate } from '@waterfallsim/studio/ui/liquid-programs'

export interface InstrumentSpec {
  title: string
  group: 'Tools' | 'Water' | 'Sky' | 'World' | 'Video' | 'Sound' | 'Interface' | 'Modulation' | 'Educational' | 'Timekeeping'
  bus?: Bus
  voice?: VoiceId
  monitor?: MonitoredVoice
  keys: readonly string[]
  /** The face covers its whole window, so only the title bar needs glass. */
  opaque?: boolean
  /** The face has its own channel controls, so its window leaves out the
   * strip and the rack. Both stay in the Mixer. */
  console?: boolean
}

/** Shared by Apps, parameter search and the source strip. Metadata does not
 * depend on any custom element or live sound context. */
export const instruments = definedSpecs
export type InstrumentId = keyof typeof instruments
export const instrumentIds = Object.keys(instruments) as InstrumentId[]
export const isInstrument = (id: string): id is InstrumentId => Object.hasOwn(instruments, id)
export const isOpaque = (id: InstrumentId) => !!(instruments[id] as InstrumentSpec).opaque
const owners = new Map<Field, InstrumentId>()
const sources = new Map<Bus, InstrumentId>()
for (const id of instrumentIds) {
  const spec: InstrumentSpec = instruments[id]
  for (const key of spec.keys) owners.set(key as Field, id)
  if (spec.bus) sources.set(spec.bus, id)
}
export const instrumentFor = (key: Field, s?: Settings) =>
  key === 'rasterLines' && s?.filter === 'CRT' && s.look !== 'PlayStation' ? 'philter'
    : key === 'tension' && s && liquidGate(key, s) ? 'liquid' : owners.get(key)
export const instrumentOn = (bus: Bus) => sources.get(bus)
