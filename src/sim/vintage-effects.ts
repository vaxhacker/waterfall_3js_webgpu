import { availableEffects, type RackEffect } from '@waterfallsim/studio/scene/effect-chains'
import { channelIds, type TrackId } from '@waterfallsim/studio/scene/insert-design'
import { readVintage, sameVintage, type Vintage, type VintageRack } from '@waterfallsim/studio/scene/vintage-design'
import { colorMix, colorPower, isColor } from '@waterfallsim/studio/scene/color-design'

export type Boards = Partial<Record<RackEffect, Vintage>>
export type VintageFX = Partial<Record<TrackId, Boards>> | null
export type VintageBanks = { vintageEQ: VintageRack; vintageFX: VintageFX }

// A/B checks the two scenes every frame. Stop at the first different
// board and never serialize the whole mixer in that loop.
function sameRows<T extends object>(
  left: Record<string, T> | null,
  right: Record<string, T> | null,
  equal: (a: T, b: T) => boolean,
) {
  if (left === right) return true
  if (!left || !right) return false
  for (const name in left) {
    const a = left[name],
      b = right[name]
    if (a !== b && (!a || !b || !equal(a, b))) return false
  }
  for (const name in right) if (!Object.hasOwn(left, name)) return false
  return true
}

export const sameBoards = (a: Record<string, Vintage> | null, b: Record<string, Vintage> | null) =>
  sameRows<Vintage>(a, b, sameVintage)
export const sameVintageFX = (a: VintageFX, b: VintageFX) => sameRows<Boards>(a, b, sameBoards)

// Only Tape and EQ can sit before the crossfader on Master. Changes on
// the shared bus leave both decks' sequencers and room tails intact.
export function sameDeckFX(a: VintageFX, b: VintageFX) {
  return a === b || (
    sameVintage(a?.Master?.Tape, b?.Master?.Tape) &&
    sameVintage(a?.Master?.EQ, b?.Master?.EQ) &&
    channelIds.every(id => sameBoards(a?.[id] ?? null, b?.[id] ?? null))
  )
}

export function readVintageFX(value: unknown): VintageFX {
  if (value === null) return null
  const result: NonNullable<VintageFX> = {}
  const fail = () => Error('Invalid vintage effect')
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw fail()
  for (const [key, raw] of Object.entries(value)) {
    const track = key as TrackId
    if (track !== 'Master' && !channelIds.includes(track)) throw fail()
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw fail()
    const boards: Boards = {}
    for (const [name, v] of Object.entries(raw)) {
      const effect = name as RackEffect
      if (!availableEffects(track).includes(effect)) throw fail()
      boards[effect] = readVintage({ [track]: v })![track]!
    }
    if (Object.keys(boards).length) result[track] = boards
  }
  return Object.keys(result).length ? result : null
}

export function deviceControls(name: RackEffect) {
  // EQ+ owns its circuit's power switch. Only attached boards follow a host.
  if (name === 'EQ+') return [undefined, undefined] as const
  if (isColor(name)) return [colorPower[name], colorMix[name]] as const
  const stems = {
    EQ: 'Eq',
    Glue: 'Glue',
    Tape: 'Tape',
    Converter: 'Converter',
    Gate: 'Gate',
    Reverb: 'Reverb',
    SPACEDUB: 'Dub',
    Comb: 'Comb',
    AUDIOWARMER: 'Warm',
    BLKH0LE: 'Hole',
    FUMAR0LE: 'Vent',
    RIPTIDE: 'Rip',
    MISTBANK: 'Mist',
    UNDERTOW: 'Tow',
  } as const
  const wet = name === 'Gate' ? undefined : (`audio${stems[name]}Mix` as const)
  return [`audio${stems[name]}Bypass`, wet] as const
}
