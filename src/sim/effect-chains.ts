import { colorNames } from '@waterfallsim/studio/scene/color-design'
import { channelIds, type Processor, type TrackId } from '@waterfallsim/studio/scene/insert-design'

export type RackEffect = Processor | 'Converter' | 'EQ+'
export type EffectChains = Readonly<Partial<Record<TrackId, readonly RackEffect[]>>>
export const emptyChains: EffectChains = Object.freeze({})
export const masterEffects = ['Tape', 'EQ', 'Glue', 'Converter'] as const
export const channelEffects = ['Tape', 'EQ', 'Glue'] as const
// These only join a chain when someone adds them.
const extras = ['EQ+', 'Reverb', 'BLKH0LE', 'FUMAR0LE', 'AUDIOWARMER', 'Gate', ...colorNames, 'SPACEDUB', 'Comb', 'RIPTIDE', 'MISTBANK', 'UNDERTOW'] as const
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
