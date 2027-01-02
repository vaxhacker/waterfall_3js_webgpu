import type { KeyReader } from '@waterfallsim/studio/scene/bus-glue'
import type { AreaResponse } from '@waterfallsim/studio/scene/environmental-acoustics'
import type { InsertFrame } from '@waterfallsim/studio/scene/insert-path'
import type { SpaceLibrary } from '@waterfallsim/studio/scene/reverb-insert'
import { colorNames } from '@waterfallsim/studio/scene/color-design'
import { channelIds, type Processor, type TrackId } from '@waterfallsim/studio/scene/insert-design'

/** Optional processors supplied on a playback frame. The host owns the
 * patches and clock. Each physical path gets its own input and dry blend. */
export interface HostedProcessor {
  readonly input: AudioNode
  readonly processing: boolean
  readonly ready?: Promise<void> | undefined
  /** An effect in here that has no processor, by name. An export ends on it. */
  readonly lost?: string | undefined
  /** The same, but only if it is switched on. Live playback pauses on it. */
  readonly missing?: string | undefined
  /** `waits` is false when the strip does not wait for its neighbours inside its rack, as on a
   * return that feeds itself. */
  update(open: boolean, frame?: InsertFrame, area?: AreaResponse, loudness?: number, waits?: boolean): void
  /** Suppress a dry copy when the last effect on a parallel input goes off. */
  route?(audible: boolean): void
  silence(): void
  close(): void
}

export interface HostedInsert {
  readonly key: string
  /** A song-local key may refer to a different model when loading a new song. */
  readonly model?: string
  /** Zero-based position including the host's other processors. */
  readonly index: number
  /** Fixed processing delay in sample frames, including the bypass path. */
  frames(rate: number, worklets: boolean): number
  /** Additional EQs need the same filter preparation as the original. */
  readonly equalizer?: InsertFrame
  /** Room pre-delay contributes to the silence allowed before export finds a tail. */
  roomWait?(tempo: number): number
  create(output: AudioNode, readKey?: KeyReader, library?: SpaceLibrary): HostedProcessor
}
export type HostedChains = Readonly<Partial<Record<TrackId, readonly HostedInsert[]>>>
const none: readonly HostedInsert[] = []
export function hostedOrder(s: object, id: TrackId): readonly HostedInsert[] {
  return (s as { hostedChains?: HostedChains }).hostedChains?.[id] ?? none
}

/** Merge in ascending index order. Native settings and their saved
 * validation stay independent of any particular host's catalog. */
export function insertOrder(order: readonly RackEffect[], hosted: readonly HostedInsert[]): readonly (RackEffect | HostedInsert)[] {
  if (!hosted.length) return order
  const chain: (RackEffect | HostedInsert)[] = [...order]
  for (const entry of hosted) chain.splice(entry.index, 0, entry)
  return chain
}

export type RackEffect = Processor | 'Converter' | 'EQ+'
export type EffectChains = Readonly<Partial<Record<TrackId, readonly RackEffect[]>>>
export const emptyChains: EffectChains = Object.freeze({})
export const masterEffects = ['Tape', 'EQ', 'Glue', 'Converter'] as const
export const channelEffects = ['Tape', 'EQ', 'Glue'] as const
// These only join a chain when someone adds them.
const extras = ['EQ+', 'Reverb', 'BLKH0LE', 'MISTBANK', 'FUMAR0LE', 'AUDIOWARMER', 'Gate', ...colorNames, 'SPACEDUB', 'Comb', 'RIPTIDE', 'UNDERTOW'] as const
const masterChoices = [...masterEffects, ...extras] as const
const channelChoices = [...channelEffects, 'Converter', ...extras] as const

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

const tracks = new Set<string>(['Master', ...channelIds])

export function readEffectChains(value: unknown): EffectChains {
  if (value === undefined) return emptyChains
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error('Invalid effect chains')
  const bank: Partial<Record<TrackId, readonly RackEffect[]>> = {}
  for (const [name, order] of Object.entries(value)) {
    if (!tracks.has(name) || !Array.isArray(order)) throw Error('Invalid audio strip')
    const id = name as TrackId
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
