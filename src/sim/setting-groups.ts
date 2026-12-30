import { stokesSettings } from '@waterfallsim/studio/scene/stokes'
import { pictureGroups } from '@waterfallsim/studio/scene/picture-devices'
/**
 * The list of all setting groups, and the tables that the rest of the app
 * reads from it. Add a new group at the end, because the order is part of
 * every link.
 */
import { feedbackSettings } from '@waterfallsim/studio/scene/controller-feedback'
import { octopusSettings } from '@waterfallsim/studio/scene/octopus-design'
import { slabGroup } from '@waterfallsim/studio/scene/monolith'
import { rockScanSettings } from '@waterfallsim/studio/scene/rock-scan'
import { debrisSettings } from '@waterfallsim/studio/scene/debris-design'
import { waterwaySettings } from '@waterfallsim/studio/scene/waterway'
import { boilSettings } from '@waterfallsim/studio/scene/boil-away'
import { iceSettings } from '@waterfallsim/studio/scene/ice-cone'
import { frontSettings } from '@waterfallsim/studio/scene/ice-front'
import { gorgeSettings } from '@waterfallsim/studio/scene/gorge-settings'
import { cliffSettings, coastSettings } from '@waterfallsim/studio/scene/lake-cliff'
import { sphereShapes } from '@waterfallsim/studio/scene/liquid-forms'
import { lavaFireSettings } from '@waterfallsim/studio/scene/lava'
import { lipDesignSettings } from '@waterfallsim/studio/scene/lip-plan'
import { lipSettings } from '@waterfallsim/studio/scene/lip-rapids'
import { mistfallSettings } from '@waterfallsim/studio/scene/mistfall'
import { mossSettings, placementSettings } from '@waterfallsim/studio/scene/moss'
import { palmSettings } from '@waterfallsim/studio/scene/palms'
import { horseSettings } from '@waterfallsim/studio/scene/placed-horses'
import { deerSettings } from '@waterfallsim/studio/scene/placed-deer'
import { patchSettings } from '@waterfallsim/studio/scene/placed-patches'
import { rockSettings } from '@waterfallsim/studio/scene/placed-rocks'
import { xmasSettings } from '@waterfallsim/studio/scene/placed-trees'
import { poppySettings } from '@waterfallsim/studio/scene/poppies'
import { realFallsSettings } from '@waterfallsim/studio/scene/real-falls'
import { redwoodSettings } from '@waterfallsim/studio/scene/redwoods'
import { courseSettings, slideSettings } from '@waterfallsim/studio/scene/rock-slide'
import { rockSpraySettings } from '@waterfallsim/studio/scene/rock-spray'
import type { Lock } from '@waterfallsim/studio/scene/setting-group'
import { surgeSettings } from '@waterfallsim/studio/scene/surge-kinds'
import { repeatSettings } from '@waterfallsim/studio/scene/surge-pattern'
import { tensionSettings } from '@waterfallsim/studio/scene/tension'
import { underwaterSettings } from '@waterfallsim/studio/scene/underwater'
import { treeRootSettings } from '@waterfallsim/studio/scene/tree-roots'
import { videoEffectSettings } from '@waterfallsim/studio/scene/video-effects'
import { stainSettings } from '@waterfallsim/studio/scene/water-stain'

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
  coastSettings,
  sphereShapes,
  stokesSettings,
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
