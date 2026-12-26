/**
 * Every effect that can go into a rack, and the order of the racks. To add one,
 * give it a row here and its dials in insert-design.ts. The compiler then names
 * the other places, the first of them the path that builds it in insert-path.ts.
 */
import { blkhole } from '../../effects/blkhole/blkhole-design'
import type { ConverterDesign } from '../../effects/converter/converter-design'
import {
  channelIds, deviceKeys, insertReverbDefaults, isReturn,
  type Binding, type DeviceKey, type Processor, type TrackId,
} from './insert-design'
import type { TapeReturn } from '../../effects/tape/tape-design'
import { keysOf, mapValues } from '../../core/typed'

export type RackEffect = Processor | 'Converter'

interface Effect {
  readonly bypass: DeviceKey | keyof ConverterDesign // the switch that takes it out of the sound
  readonly mix: DeviceKey | keyof ConverterDesign // how much of its sound is in the mix
  readonly blend: number // the mix that a new one starts with

  readonly standard: boolean // part of every rack from the start, switched off
  readonly masterOnly: boolean
  readonly onDeck: boolean // on Master, each scene in a crossfade has its own
  readonly worklet: boolean // does nothing in a browser without audio worklets
}

/** The effects, in the order in which the menu offers them. */
export const rackEffects = {
  Tape: {
    bypass: 'audioTapeBypass', mix: 'audioTapeMix', blend: 100,
    standard: true, masterOnly: false, onDeck: true, worklet: true,
  },
  EQ: {
    bypass: 'audioEqBypass', mix: 'audioEqMix', blend: 100,
    standard: true, masterOnly: false, onDeck: true, worklet: false,
  },
  Glue: {
    bypass: 'audioGlueBypass', mix: 'audioGlueMix', blend: 100,
    standard: true, masterOnly: false, onDeck: false, worklet: true,
  },
  Converter: {
    bypass: 'audioConverterBypass', mix: 'audioConverterMix', blend: 100,
    standard: true, masterOnly: true, onDeck: false, worklet: true,
  },
  Reverb: {
    bypass: 'audioReverbBypass', mix: 'audioReverbMix', blend: insertReverbDefaults.audioReverbMix,
    standard: false, masterOnly: false, onDeck: false, worklet: false,
  },
  BLKH0LE: {
    bypass: 'audioHoleBypass', mix: 'audioHoleMix', blend: blkhole.defaults.audioHoleMix,
    standard: false, masterOnly: false, onDeck: false, worklet: true,
  },
} as const satisfies Record<RackEffect, Effect>

export type EffectChains = Readonly<Partial<Record<TrackId, readonly RackEffect[]>>>
export const emptyChains: EffectChains = Object.freeze({})
const masterChoices: readonly RackEffect[] = keysOf(rackEffects)
const channelChoices = masterChoices.filter((name) => !rackEffects[name].masterOnly)
export const masterEffects = masterChoices.filter((name) => rackEffects[name].standard)
export const channelEffects = channelChoices.filter((name) => rackEffects[name].standard)
/** The part of Master that every scene in a crossfade has for itself. */
export const deckEffects = masterEffects.filter((name) => rackEffects[name].onDeck)

export const isEffect = (name: string): name is RackEffect => Object.hasOwn(rackEffects, name)

// Fixed instruments, the two return generators and the safety limiter
// are outside the reorderable part of a chain. An absent entry preserves
// the original wiring of a scene. An explicit [] is a clean strip.
export function availableEffects(id: TrackId): readonly RackEffect[] {
  return id === 'Master' ? masterChoices : channelChoices
}

export function effectOrder(s: object, id: TrackId): readonly RackEffect[] {
  return (s as { effectChains?: EffectChains }).effectChains?.[id] ??
    (id === 'Master' ? masterEffects : channelEffects)
}

type Dial = Binding | keyof ConverterDesign | `audio${TapeReturn}HeadBypass`
type EffectDials = { readonly bypass: Dial; readonly mix?: Dial }

function dialsOf(id: TrackId, name: RackEffect): EffectDials {
  // The tape head of a return gives the wet sound alone, so it has no mix.
  if (name === 'Tape' && isReturn(id)) return { bypass: `audio${id}HeadBypass` }
  if (name === 'Converter') return rackEffects.Converter
  const keys = deviceKeys(id)
  return { bypass: keys[rackEffects[name].bypass], mix: keys[rackEffects[name].mix] }
}

const tracks: readonly TrackId[] = ['Master', ...channelIds]
const dials = new Map(
  tracks.map((id) => [id, mapValues(rackEffects, (_, name) => dialsOf(id, name))]),
)

/** Where a track keeps the switch and the mix of an effect. */
export const effectDials = (id: TrackId, name: RackEffect) => dials.get(id)![name]

/** It is switched on, and some of its sound is in the mix. */
export function effectOn(s: Partial<Record<Dial, number>>, id: TrackId, name: RackEffect) {
  const { bypass, mix } = effectDials(id, name)
  return (s[bypass] ?? 0) < 0.5 && (!mix || (s[mix] ?? rackEffects[name].blend) > 0)
}

export function readEffectChains(value: unknown): EffectChains {
  if (value === undefined) return emptyChains
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error('Invalid effect chains')
  const bank: Partial<Record<TrackId, readonly RackEffect[]>> = {}
  for (const [name, order] of Object.entries(value)) {
    const id = tracks.find((track) => track === name)
    if (!id || !Array.isArray(order)) throw Error('Invalid audio strip')
    const allowed = availableEffects(id)
    if (
      order.length > allowed.length ||
      order.some((effect) => !allowed.includes(effect)) ||
      new Set(order).size !== order.length
    )
      throw Error('Invalid effect order')
    bank[id] = Object.freeze([...order])
  }
  return Object.keys(bank).length ? Object.freeze(bank) : emptyChains
}
