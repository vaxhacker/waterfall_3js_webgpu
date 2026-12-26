import { hasMasonry } from '../../../simulation/plants/growth'
import { mossChoices, type LichenKind, type MossKind } from '../../../simulation/plants/moss/moss'
import { automated } from '../../../simulation/plants/moss/moss-growth'
import { defaults, type Parameter, type Settings } from '../../../simulation/settings/settings'
import type { Field } from '../../settings/fields'

/** The sliders of each group, in the order the window shows them. */
export const peltGroups = {
  Moss: ['mossDepth', 'mossShoots', 'mossScale', 'mossPile', 'mossHang', 'mossStalks', 'mossDrops', 'mossGlow', 'mossBlush', 'mossHue'],
  Lichen: ['lichenSize', 'lichenCurl', 'lichenHue'],
  Place: ['mossHabitat', 'mossDry', 'mossSpeed', 'propGrowth', 'growthWet'],
} as const satisfies Record<string, readonly Parameter[]>
export type PeltGroup = keyof typeof peltGroups
export const peltKeys = [
  'mossPlacement', 'mossKind', 'lichenKind', 'mossCover', 'lichen', 'mossSpread', ...peltGroups.Moss, ...peltGroups.Lichen, ...peltGroups.Place,
] as const satisfies readonly Field[]

/** Automation can bring an amount up from zero, so it counts as raised. */
const raised = (s: Settings, key: Parameter) => !!s[key] || automated(s, key)
/** What a press on a picture sets. Someone who picks a plant wants to see it. */
export const growMoss = (s: Settings, mossKind: MossKind): Partial<Settings> => ({ mossKind, ...(!raised(s, 'mossCover') && { mossCover: 1 }) })
export const growLichen = (s: Settings, lichenKind: LichenKind): Partial<Settings> => ({ lichenKind, ...(!raised(s, 'lichen') && { lichen: .5 }) })

const forBoth: readonly Field[] = ['mossSpread', 'mossSpeed', 'mossHabitat', 'mossDry']
const onNewMoss: readonly Field[] = ['mossDepth', 'mossShoots', 'mossStalks', 'mossDrops', 'mossGlow', 'mossBlush']
const onAnyMoss: readonly Field[] = ['mossScale', 'mossPile', 'mossHue']
const onAnyLichen: readonly Field[] = ['lichenSize', 'lichenHue']
/** Why a slider would change nothing right now. Mold and mycelium have their
 * sliders elsewhere, and still follow the last two of Place. */
export function peltIdle(key: Field, s: Settings) {
  const moss = raised(s, 'mossCover'), lichen = raised(s, 'lichen')
  const mossy = moss && s.mossKind !== mossChoices.mossKind, crusted = lichen && s.lichenKind !== mossChoices.lichenKind
  const fungal = raised(s, 'mold') || raised(s, 'fungus'), built = hasMasonry(s)
  const hangs = mossy || (crusted && (s.lichenKind === 'Beards' || s.lichenKind === 'Wild mix'))
  if (forBoth.includes(key) && !mossy && !crusted) return 'Pick a moss other than Carpet or a lichen other than Stain first.'
  if ((onAnyMoss.includes(key) || onNewMoss.includes(key)) && !moss) return 'Raise Moss cover first.'
  if (key === 'mossHang' && !hangs) return 'Pick a moss other than Carpet, or Beards, first.'
  if (onNewMoss.includes(key) && !mossy) return 'Pick a moss other than Carpet first.'
  if (key === 'mossStalks' && s.mossKind === 'Curtain') return 'Pick a moss other than Curtain first.'
  if (key === 'mossBlush' && s.mossKind !== 'Peat' && s.mossKind !== 'Wild mix') {
    if (s.mossKind === 'Curtain') return 'Pick Peat, or a moss with spore stalks, first.'
    if (!raised(s, 'mossStalks')) return 'Pick Peat or raise Spore stalks first.'
  }
  if ((onAnyLichen.includes(key) || key === 'lichenCurl') && !lichen) return 'Raise Lichen cover first.'
  if (key === 'lichenCurl' && !crusted) return 'Pick a lichen other than Stain first.'
  if (key === 'propGrowth' && !built) return 'This scene has no buildings.'
  if (key === 'propGrowth' && !moss && !lichen && !fungal) return 'Raise Moss cover or Lichen cover first.'
  if (key === 'growthWet' && !fungal) {
    if (!moss || mossy) return 'Only Carpet, mold and mycelium follow it. The other kinds have Natural spots only.'
    if (s.mossCover <= 1 && !automated(s, 'mossCover') && !(built && raised(s, 'propGrowth'))) return 'Raise Moss cover above 1× first.'
  }
}

/** Change the plants without moving them or changing the other growth. */
const keep: readonly Field[] = ['mossPlacement', 'propGrowth', 'growthWet']
const plain = Object.fromEntries(peltKeys.filter(key => !keep.includes(key)).map(key => [key, defaults[key]])) as Partial<Settings>
const look = (patch: Partial<Settings>): Partial<Settings> => ({ ...plain, ...patch })

export const peltLooks: Readonly<Record<string, Partial<Settings>>> = {
  'Old forest': look({
    mossKind: 'Wild mix', mossCover: 1.1, mossDepth: 1.4, mossScale: 1.25, mossPile: 1.1, mossHang: .42, mossStalks: .38, mossGlow: 1.6,
    lichenKind: 'Wild mix', lichen: .6,
  }),
  'Dripping gorge': look({
    mossKind: 'Curtain', mossCover: 1.5, mossDepth: 1.2, mossHang: 1.2, mossDrops: 1, mossStalks: 0, mossGlow: 1.4, mossHabitat: .55,
  }),
  'Dry orange stone': look({
    mossKind: 'Star', mossCover: .35, mossDry: .55, mossDrops: 0, mossScale: .5,
    lichenKind: 'Sunburst', lichen: .75, lichenCurl: 1.6, lichenSize: .38, mossHabitat: .35,
  }),
  'Bearded branches': look({
    mossKind: 'Feather', mossCover: .8, mossHang: 1.1, mossStalks: .1,
    lichenKind: 'Beards', lichen: .9, lichenCurl: 1.4, mossHabitat: .4,
  }),
  'Map on granite': look({
    mossKind: 'Cushion', mossCover: .3, mossScale: .4, mossDepth: .8, mossDrops: .1,
    lichenKind: 'Map', lichen: .85, lichenSize: .5, lichenCurl: 1.2, mossHabitat: .3,
  }),
  'Peat red': look({
    mossKind: 'Peat', mossCover: 1.3, mossDepth: 1.4, mossBlush: 1, mossDrops: .6, mossScale: 1.6, mossStalks: .15,
    lichenKind: 'Red cups', lichen: .6, mossHabitat: .5,
  }),
  'First green after a flood': look({
    mossKind: 'Star', mossCover: 1.2, mossDepth: .6, mossShoots: .7, mossScale: .3, mossStalks: 0, mossDrops: .8, mossGlow: 2,
    mossHue: 98, mossSpread: 22, mossSpeed: .5, mossHabitat: .9,
  }),
  'A thousand years': look({
    mossKind: 'Wild mix', mossCover: 1.4, mossDepth: 1.7, mossScale: 2, mossPile: 1.3, mossHang: .8, mossStalks: .6, mossHabitat: .4,
    lichenKind: 'Wild mix', lichen: .95, lichenSize: .7, lichenCurl: 1.8,
  }),
}

/** The colors of each kind, for the picture of the balance between the two. */
export const mossTones: Readonly<Record<MossKind, readonly string[]>> = {
  Carpet: ['#48662a', '#5c7a2a', '#6f8c35', '#3f5a28'],
  Cushion: ['#5c7a2a', '#7d9a38', '#a3be52', '#48662a', '#8fab41'],
  Feather: ['#8ea632', '#a5b83a', '#bccb55', '#748f2c'],
  Peat: ['#8e3b2c', '#b4543a', '#a3a844', '#c98a4a', '#7c9138'],
  Curtain: ['#2f6b33', '#3f8240', '#285e30', '#569a4b'],
  Star: ['#2a5a32', '#35683a', '#4a7d3f', '#28502c'],
  'Wild mix': ['#7d9a38', '#a5b83a', '#35683a', '#b4543a', '#5c7a2a', '#3f8240'],
}
export const lichenTones: Readonly<Record<LichenKind, readonly string[]>> = {
  Stain: ['#8f9176', '#a7a887', '#777961'],
  Map: ['#b7c33a', '#98a630', '#cfd653', '#7e8a2c'],
  Rosettes: ['#b7c2b4', '#cdd6c8', '#98a596'],
  Beards: ['#9aa878', '#b4c092', '#7f8d62'],
  'Red cups': ['#93a897', '#b3c3b1', '#c4402f', '#7f9484'],
  Sunburst: ['#d98526', '#e79a35', '#c4702a', '#efb550'],
  'Wild mix': ['#d98526', '#c3c65a', '#b9c2a4', '#efb550', '#c4402f', '#98a630'],
}
