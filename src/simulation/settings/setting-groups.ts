/**
 * The list of all setting groups, and the tables that the rest of the app
 * reads from it. Add a new group at the end, because the order is part of
 * every link.
 */
import { waterwaySettings } from '../water/waterway/waterway'
import { boilSettings } from '../water/boiling/boil-away'
import { iceSettings } from '../water/ice/ice-cone'
import { frontSettings } from '../water/ice/ice-front'
import { cliffSettings } from '../land/lake-cliff/lake-cliff'
import { lavaFireSettings } from '../water/lava/lava'
import { lipDesignSettings } from '../water/designer/lip-plan'
import { lipSettings } from '../water/river/lip-rapids'
import { mossSettings, placementSettings } from '../plants/moss/moss'
import { palmSettings } from '../plants/palms/palms'
import { deerSettings } from '../objects/deer/placed-deer'
import { patchSettings } from '../plants/placed-patches'
import { rockSettings } from '../land/rocks/placed-rocks'
import { xmasSettings } from '../plants/christmas/placed-trees'
import { poppySettings } from '../plants/poppies/poppies'
import { realFallsSettings } from '../water/falls/real-falls'
import { redwoodSettings } from '../plants/redwoods/redwoods'
import { slideSettings } from '../land/rock-slide/rock-slide'
import { rockSpraySettings } from '../land/rocks/rock-spray'
import type { Lock } from './setting-group'
import { surgeSettings } from '../water/surges/surge-kinds'
import { repeatSettings } from '../water/surges/surge-pattern'
import { tensionSettings } from '../water/tension/tension'
import { treeRootSettings } from '../plants/tree-roots/tree-roots'
import { videoEffectSettings } from '../picture/switcher/video-effects'
import { stainSettings } from '../land/water-stain'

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
