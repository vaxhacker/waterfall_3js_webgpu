import { pictureGroups } from './picture-devices'
/**
 * The list of all setting groups, and the tables that the rest of the app
 * reads from it. Add a new group at the end, because the order is part of
 * every link.
 */
import { feedbackSettings } from './controller-feedback'
import { octopusSettings } from './octopus-design'
import { slabGroup } from './monolith'
import { rockScanSettings } from './rock-scan'
import { debrisSettings } from './debris-design'
import { waterwaySettings } from './waterway'
import { boilSettings } from './boil-away'
import { iceSettings } from './ice-cone'
import { frontSettings } from './ice-front'
import { gorgeSettings } from './gorge-settings'
import { cliffSettings } from './lake-cliff'
import { lavaFireSettings } from './lava'
import { lipDesignSettings } from './lip-plan'
import { lipSettings } from './lip-rapids'
import { mistfallSettings } from './mistfall'
import { mossSettings, placementSettings } from './moss'
import { palmSettings } from './palms'
import { horseSettings } from './placed-horses'
import { deerSettings } from './placed-deer'
import { patchSettings } from './placed-patches'
import { rockSettings } from './placed-rocks'
import { xmasSettings } from './placed-trees'
import { poppySettings } from './poppies'
import { realFallsSettings } from './real-falls'
import { redwoodSettings } from './redwoods'
import { courseSettings, slideSettings } from './rock-slide'
import { rockSpraySettings } from './rock-spray'
import type { Lock } from './setting-group'
import { surgeSettings } from './surge-kinds'
import { repeatSettings } from './surge-pattern'
import { tensionSettings } from './tension'
import { underwaterSettings } from './underwater'
import { treeRootSettings } from './tree-roots'
import { videoEffectSettings } from './video-effects'
import { stainSettings } from './water-stain'

/** Groups of settings that came after scenes were being shared. Add a new one
 * at the end: links and saved work count on the order of settings. */
export const settingGroups = [
  rockSpraySettings,
  realFallsSettings,
  lavaFireSettings,
  treeRootSettings,
  poppySettings,
  surgeSettings,
  repeatSettings,
  rockSettings,
  palmSettings,
  mossSettings,
  deerSettings,
  slideSettings,
  cliffSettings,
  stainSettings,
  iceSettings,
  redwoodSettings,
  xmasSettings,
  frontSettings,
  boilSettings,
  lipSettings,
  lipDesignSettings,
  videoEffectSettings,
  tensionSettings,
  placementSettings,
  patchSettings,
  waterwaySettings,
  slabGroup,
  rockScanSettings,
  underwaterSettings,
  debrisSettings,
  octopusSettings,
  gorgeSettings,
  courseSettings,
  ...pictureGroups,
  mistfallSettings,
  feedbackSettings,
  horseSettings,
] as const

type Groups = typeof settingGroups
type All<
  Part extends keyof Groups[number],
  List extends readonly unknown[] = Groups,
> = List extends readonly [infer First extends Groups[number], ...infer Rest]
  ? First[Part] & All<Part, Rest>
  : unknown
const all = <Part extends 'defaults' | 'controls' | 'advice' | 'choices'>(part: Part) =>
  Object.assign({}, ...settingGroups.map((group) => group[part])) as All<Part>

export const groupDefaults = all('defaults')
export const groupControls = all('controls')
export const groupAdvice = all('advice')
export const groupChoices = all('choices')

type Key = keyof typeof groupDefaults
type Choice = keyof typeof groupChoices
const names = (o: object) => Object.keys(o) as Key[]

/** The values each choice can take. */
export const groupOptions = Object.fromEntries(
  Object.entries(groupChoices).map(([key, [, options]]) => [key, options]),
) as { [K in Choice]: (typeof groupChoices)[K][1] }
/** How to read the settings that are a text. */
export const groupReaders = new Map(settingGroups.flatMap((group) => Object.entries(group.readers)))
export const lockedBy = (lock: Lock) =>
  settingGroups.flatMap((group) => (group.lock === lock ? names(group.defaults) : []))
/** What shuffling leaves as the scene has it, so that old seeds keep their scenes. */
export const unshuffled: ReadonlySet<string> = new Set(
  settingGroups.flatMap((group) => (group.rolls ? [] : names(group.defaults))),
)
export const groupGround = settingGroups.flatMap(
  (group) => group.ground ?? [],
) as (keyof typeof groupControls)[]
export const groupWords = Object.fromEntries(
  settingGroups.flatMap(({ words, defaults }) =>
    words ? names(defaults).map((key) => [key, words]) : [],
  ),
) as Partial<Record<Key, string>>
