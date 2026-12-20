import type { Send } from './color-recipes'
import {
  effectFor,
  sendKey,
  zoneNames,
  type EffectSettings,
  type ZoneEffect,
  type ZoneSend,
} from './zone-effects'
import { zones, type GradeSettings, type Zone } from './zones'

export const bankNames = { ...zoneNames, Blend: 'All color', Eq: 'Color EQ', Palette: 'Palette' } as const
export type ZoneBank = ZoneEffect | Send
export type MaterialSettings = GradeSettings & EffectSettings
type LevelKey = ZoneSend | `zone${Zone}${Send}`
type Levels = Readonly<Record<Zone, number>>
export const levelKey = (bank: ZoneBank, id: Zone): LevelKey =>
  effectFor(bank) ? sendKey(bank, id) : `zone${id}${bank}`

/** The amount belongs to the material. The master, macro assignments
 * and modulator ranges travel separately from the seven percentages. */
export function zoneBank(key: string): ZoneBank | undefined {
  switch (key) {
    case 'gradeMix':
      return 'Blend'
    case 'paletteAmount':
      return 'Palette'
    case 'eqMix':
      return 'Eq'
    case 'revealLevel':
      return 'reveal'
    default:
      return effectFor(key) ? key : undefined
  }
}

export const readLevels = (s: MaterialSettings, bank: ZoneBank) =>
  Object.fromEntries(zones.map((z) => [z, s[levelKey(bank, z)]])) as Levels

export const writeLevels = (bank: ZoneBank, levels: Levels) =>
  Object.fromEntries(zones.map((z) => [levelKey(bank, z), levels[z]])) as Partial<Record<LevelKey, number>>

export function soloLevel(s: MaterialSettings, bank: ZoneBank): Zone | undefined {
  let only: Zone | undefined
  for (const z of zones) {
    const amount = s[levelKey(bank, z)]
    if (amount === 0) continue
    if (only || amount !== 100) return
    only = z
  }
  return only
}

/** Owned by one Color window. Copy survives changing tabs. A second
 * solo press restores the mix from before the first solo. */
export class ZoneMemory {
  private cut?: { bank: ZoneBank; mix: Levels }
  private listen: { bank: ZoneBank; zone: Zone; mix: Levels } | undefined
  get from() {
    return this.cut?.bank
  }
  copy(s: MaterialSettings, bank: ZoneBank) {
    this.cut = { bank, mix: readLevels(s, bank) }
  }
  paste(bank: ZoneBank) {
    if (!this.cut) return
    this.clearSolo()
    return writeLevels(bank, this.cut.mix)
  }
  clearSolo() {
    this.listen = undefined
  }

  isolate(s: MaterialSettings, bank: ZoneBank, zone: Zone) {
    const only = soloLevel(s, bank)
    const keep = this.listen?.bank === bank && this.listen.zone === only ? this.listen.mix : undefined
    if (only === zone) {
      this.clearSolo()
      return writeLevels(bank, keep ?? full)
    }
    this.listen = { bank, zone, mix: keep ?? readLevels(s, bank) }
    return writeLevels(bank, { ...empty, [zone]: 100 })
  }
}
const full = Object.fromEntries(zones.map((z) => [z, 100])) as Levels
const empty = Object.fromEntries(zones.map((z) => [z, 0])) as Levels
