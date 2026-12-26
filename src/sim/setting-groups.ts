/**
 * The list of all setting groups, and the tables that the rest of the app
 * reads from it. Add a new group at the end, because the order is part of
 * every link.
 */
import { boilSettings } from './boil-away'
import { iceSettings } from './ice-cone'
import { frontSettings } from './ice-front'
import { cliffSettings } from './lake-cliff'
import { lavaFireSettings } from './lava'
import { lipDesignSettings } from './lip-plan'
import { lipSettings } from './lip-rapids'
import { mossSettings, placementSettings } from './moss'
import { palmSettings } from './palms'
import { deerSettings } from './placed-deer'
import { patchSettings } from './placed-patches'
import { rockSettings } from './placed-rocks'
import { xmasSettings } from './placed-trees'
import { poppySettings } from './poppies'
import { realFallsSettings } from './real-falls'
import { redwoodSettings } from './redwoods'
import { slideSettings } from './rock-slide'
import { rockSpraySettings } from './rock-spray'
import type { Lock } from './setting-group'
import { surgeSettings } from './surge-kinds'
import { repeatSettings } from './surge-pattern'
import { tensionSettings } from './tension'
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

// Night Glass and the pool switch extend older instruments. Their saved
// positions come just before the first new group in 1.13. Keep later groups
// at the end so a new slider can never move either of them.
export function orderedGroups<Part extends 'defaults' | 'controls', Extra extends object>(part: Part, extra: Extra) {
  const lists: object[] = settingGroups.map(group => group[part])
  lists.splice(settingGroups.indexOf(patchSettings), 0, extra)
  return Object.assign({}, ...lists) as All<Part> & Extra
}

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
