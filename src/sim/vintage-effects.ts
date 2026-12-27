import { availableEffects, type RackEffect } from './effect-chains'
import { channelIds, type TrackId } from './insert-design'
import { readVintage, type Vintage } from './vintage-design'
import { colorMix, colorPower, isColor } from './color-design'

export type Boards = Partial<Record<RackEffect, Vintage>>
export type VintageFX = Partial<Record<TrackId, Boards>> | null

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
  } as const
  const wet = name === 'Gate' ? undefined : (`audio${stems[name]}Mix` as const)
  return [`audio${stems[name]}Bypass`, wet] as const
}
