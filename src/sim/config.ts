import { readAvenue } from '@waterfallsim/studio/scene/avenue'
import { ConfigHive } from '@waterfallsim/studio/app/config-hive'
import { readStoppedVoices } from '@waterfallsim/studio/scene/voice-power'
import { memoryKeys } from '@waterfallsim/studio/scene/video-router'
import { readBank } from '@waterfallsim/studio/scene/router-bank'
import { hardwareChoice } from '@waterfallsim/studio/scene/hardware'
import { rackSwitches } from '@waterfallsim/studio/scene/video-rack'
/**
 * Scene files: settings, camera and the running simulation as JSON, and back.
 * A file is checked as a whole before anything changes. Links, tours and A/B
 * slots use the same checks for their settings.
 */
import { altarForms, altarMarks, altarStones } from '@waterfallsim/studio/scene/altar'
import { lensProfiles, opticalFilters } from '@waterfallsim/studio/scene/lens-profiles'
import { ingredientDials, lava } from '@waterfallsim/studio/scene/lava'
import { infinity } from '@waterfallsim/studio/scene/infinity-design'
import { analog } from '@waterfallsim/studio/scene/analog-design'
import { readEffectChains } from '@waterfallsim/studio/scene/effect-chains'
import { brand } from '@waterfallsim/studio/app/brand'
import { HardFloor } from '@waterfallsim/studio/scene/hard-floor'
import { readOrbImpacts } from '@waterfallsim/studio/scene/sphere-contacts'
import { migrateRoom, needsRoomMigration } from '@waterfallsim/studio/scene/room-migration'
import { inheritStrips } from '@waterfallsim/studio/scene/strip-migration'
import { palace } from '@waterfallsim/studio/scene/palace'
import { activeFields } from '@waterfallsim/studio/scene/legacy'
import { readLibrary } from '@waterfallsim/studio/scene/macro-library'
import { readMacroLook } from '@waterfallsim/studio/scene/macro-look'
import { readFolders } from '@waterfallsim/studio/scene/control-folders'
import { readOctopus } from '@waterfallsim/studio/scene/octopus'
import { readMacros } from '@waterfallsim/studio/scene/macros'
import { readAirMotion } from '@waterfallsim/studio/scene/air-motion'
import { readWorksSnapshot } from '@waterfallsim/studio/scene/headworks'
import { floodActive, readFlood } from '@waterfallsim/studio/scene/flood-memory'
import { automated } from '@waterfallsim/studio/scene/moss-growth'
import { readDrums } from '@waterfallsim/studio/scene/drum-fires'
import type { CrossfaderState } from '@waterfallsim/studio/scene/crossfader'
import { inkWeaves } from '@waterfallsim/studio/scene/paint-cycle'
import { paletteAxes } from '@waterfallsim/studio/scene/zones'
import { hempForms } from '@waterfallsim/studio/scene/scenery'
import { mistStations } from '@waterfallsim/studio/scene/cascade'
import { mushrooms } from '@waterfallsim/studio/scene/life'
import { generateScene, type Shuffle } from '@waterfallsim/studio/scene/random'
export type { Shuffle } from '@waterfallsim/studio/scene/random'
import { readDye } from '@waterfallsim/studio/scene/dye-flow'
import { dyeFeeds } from '@waterfallsim/studio/scene/dye'
import { once } from '@waterfallsim/studio/scene/once'
import { nozzles } from '@waterfallsim/studio/scene/pour'
import { skipPatterns, readSkipSchedule } from '@waterfallsim/studio/scene/skipping'
import type { LinkScenes } from '@waterfallsim/studio/scene/link-releases'
import { earlierScenes } from '@waterfallsim/studio/scene/earlier-scenes'
import formerSettings from './removed-scenes.json'
import {readVintageFX} from '@waterfallsim/studio/scene/vintage-effects'
import { readVintage } from '@waterfallsim/studio/scene/vintage-design'
import { readTekherLoop } from '@waterfallsim/studio/scene/tekher-pattern'
import { readPattern } from '@waterfallsim/studio/scene/px24'
import { fittedLandscape, laterDefaults } from '@waterfallsim/studio/scene/later-settings'
import { groupOptions, groupReaders } from '@waterfallsim/studio/scene/setting-groups'
import { readWords } from '@waterfallsim/studio/scene/scripture-words'
import { stoneAtRelease, stoneColors, stoneDefaults, stoneShapes, type Stone } from '@waterfallsim/studio/scene/stone'
import { readQuench } from '@waterfallsim/studio/scene/steam'
import { assignable, liveSettings, snapshotLfo } from '@waterfallsim/studio/scene/modulation'
import { checkLane, checkRange } from '@waterfallsim/studio/scene/routing'
import { Vector3 } from 'three'
import type { CameraRig } from '@waterfallsim/studio/scene/camera'
import { debrisForms, debrisLimit, type DebrisForm } from '@waterfallsim/studio/scene/debris-design'
import { MAX_BODIES, STEP, solidDensity, type Body, type Simulation } from '@waterfallsim/studio/scene/dynamics'
import { draftFrame } from '@waterfallsim/studio/scene/frames'
import { sceneChoices } from '@waterfallsim/studio/scene/core-settings'
import { firstChannels, routeBits } from '@waterfallsim/studio/scene/lfo-sources'
import { channels, motionDefaults, controls, defaults, earlierWiring, liquids, presets, preset, presetView, settingNames, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'

// Wild draws once per eligible choice in this order. Keep it independent of
// the startup settings so a seed still gives the same scene when JSON keys move.
const choices = {
  lensProfile: lensProfiles,
  opticalFilter: opticalFilters,
  paletteAxis: paletteAxes,
  paletteWeave: inkWeaves,
  mushroom: mushrooms,
  waterfallShape: sceneChoices.waterfallShape,
  dyeFeed: dyeFeeds,
  nozzle: nozzles,
  shapeA: sceneChoices.shapeA,
  shapeB: sceneChoices.shapeB,
  shapeC: sceneChoices.shapeC,
  shapeD: sceneChoices.shapeD,
  shapeE: sceneChoices.shapeE,
  shapeF: sceneChoices.shapeF,
  shapeG: sceneChoices.shapeG,
  shapeH: sceneChoices.shapeH,
  fmFromA: sceneChoices.fmFromA,
  fmFromB: sceneChoices.fmFromB,
  fmFromC: sceneChoices.fmFromC,
  fmFromD: sceneChoices.fmFromD,
  fmFromE: sceneChoices.fmFromE,
  fmFromF: sceneChoices.fmFromF,
  fmFromG: sceneChoices.fmFromG,
  fmFromH: sceneChoices.fmFromH,
  envelopeToA: sceneChoices.envelopeToA,
  envelopeToB: sceneChoices.envelopeToB,
  envelopeToC: sceneChoices.envelopeToC,
  envelopeToD: sceneChoices.envelopeToD,
  envelopeToE: sceneChoices.envelopeToE,
  envelopeToF: sceneChoices.envelopeToF,
  envelopeToG: sceneChoices.envelopeToG,
  envelopeToH: sceneChoices.envelopeToH,
  theme: sceneChoices.theme,
  planetType: sceneChoices.planetType,
  moonType: sceneChoices.moonType,
  boltType: sceneChoices.boltType,
  stock: sceneChoices.stock,
  skipPattern: skipPatterns,
  skipShape: stoneShapes,
  skipColor: stoneColors,
  pattern: sceneChoices.pattern,
  filter: sceneChoices.filter,
  ball: sceneChoices.ball,
  bed: sceneChoices.bed,
  liquid: sceneChoices.liquid,
  liquidB: Object.keys(liquids),
  liquidC: Object.keys(liquids),
  liquidD: Object.keys(liquids),
  shelter: sceneChoices.shelter,
  backdrop: sceneChoices.backdrop,
  horizonStyle: sceneChoices.horizonStyle,
  plantLayout: sceneChoices.plantLayout,
  hempForm: hempForms,
  ...groupOptions,
  altarForm: altarForms,
  altarStone: altarStones,
  altarMark: altarMarks,
  look: sceneChoices.look,
  demo: sceneChoices.demo,
  birdDetail: sceneChoices.birdDetail,
  lettering: sceneChoices.lettering,
  model: sceneChoices.model,
  path: sceneChoices.path,
  quality: sceneChoices.quality,
  region: sceneChoices.region,
  size: sceneChoices.size,
  sky: sceneChoices.sky,
  space: sceneChoices.space,
  weather: sceneChoices.weather,
} satisfies typeof sceneChoices & Record<string, readonly string[]>
type Choice = keyof typeof choices

/** The same scenes under a new name. They keep their stars. */
export const renamedScenes = new Map([
  ['Somebody Left the Maze On', 'Somebody Left the Lights On'],
  ['100% Electronica', '300% Electronica'],
])
// Scenes that were taken out, beside the one that opens in their place. It is
// usually from the same tour or close to them in its water, architecture or light.
const successors = {
  'Temple of Tides': ['Sunken Keep'],
  'Porcelain Thread': ['White Ribbon'],
  'Beat Frequency': ['Saddle of Stars'],
  'Helical Spring': ['The Gorge Breathes', 'Strange Attractor'],
  'Mooncap Grotto': ['Lissajous Falls'],
  'Saffron Moon': ['Nix • Methane Sea'],
  'Storm Organ': ['Chain Reaction', 'Thunderhead'],
  'Missing Macaws': ['Neon Negative'],
  'Macaw Crossing': ['Scarlet Flyway', 'Bonus Lagoon'],
  'A Fire in the Snow': ['Night Watch'],
  'The Red Comes Back': ['Silver Nitrate'],
  'Hailstone': ['Thundersnow'],
  'The Mercurial Well': ['Three Against Two'],
  'Caldera': ['Fault Line', 'Black Transit'],
  'Blood Moon': ['Harvest of Cinders'],
  'Through the Ferns': ['Jade Cathedral'],
  'Scarlet in Profile': ['Last Flight Out'],
  'Cherry Rush': ['Ruby Narrows'],
  'Obsidian Forge': ['Furnace of Stars'],
  'Liquid Mandala': ['Lotus Engine', 'π = 4'],
  'Mode 13h': ['Palette Thief'],
  'Postcard, Second Printing': ['Bad Registration'],
  'Low Battery, High Water': ['Four Shades of Moss'],
  'The Ibis Gate': ['A Wizard’s Palace'],
  'The Fourteenth Mark': ['The Bronze Meridian', 'The Missing Astronomer'],
  'Ice Cathedral': ['Winter Orrery', 'The Pale Choir', 'Three Lanterns', 'Blue by Degrees'],
  'Catchment': ['The Orchard Is Weightless', 'Rain Made of Mirrors'], // Weightless Records
  'Nickel Orchard': ['Two Bodies, One Shadow', 'A Ribbon with One Side'],
  'Twelve Places at Midnight': ['Spare Parts for the Sun', 'Static in the Fruit Bowl'],
  'Radio at the Narrows': ['Capacitor Beach'], // Reverse Label
  'Two Signals West': ['Pocket Archipelago'],
  'Black on Chrome': ['Runout Groove', 'Salt on the Needle', 'Mercury Loop'],
  'Motor Oil Mirage': ['The Mirror Gives Way', 'Alien Spring'], // Signal damage
  'Dial-Up Paradise': ['The Last Chord'], // 300% Electronica
  'The Apricot Sea': ['Inside the Petal'], // Paper Current
  'The Night Crew': ['Soft Circuit'],
  'The Singing Spine': ['Amber Lens'],
  'Weld Light': ['The Brine Organ'],
  'The Last Dry Dock': ['Salvage Weather'],
  'Check the Loop for Leaks': ['Mind Your Head on the Hatch'],
  'The Lacquer Garden': ['Neon Mycelium'], // The Black Index
  'Moth Light': ['Lantern Hollow', 'The Mourning Mantle'],
  'Golden Hour': ['Last Light'],
  'Heather Honey': ['Amber Thread', 'Heather Under Glass'],
  'Lunar Falls': ['Lunar Tide'],
  'The Red Sacrament': ['Event Horizon'],
  'Firefly Garden': ['Quiet Current'],
  'Silver Meadow': ['Wind Through Reeds'],
  'Bamboo Downpour': ['Rain in Stillness'],
  'Gravity Rose': ['Negative Time'],
  'Yellowstone · Sky Vent': ['Hot Springs'],
  'Havasu Falls': ['River Glass'],
  'Autumn Takes the Floor': ['The Ninth Bath', 'The Threadbare Sky'],
  'The Sysop Breaks In': ['Terminal Velocity'],
  'Bass Fissure': ['Kiln Run'],
  'The Melt Line': ['Under the Ice Shelf', 'Ice in the Blue Hour'],
  'Palm Spring': ['Sandstone Oasis'],
  'Ember Grotto': ['Camp at Blue Hour'],
  'Before the Plunge': ['Time Is a River'],
  'Jade Monsoon': ['Florida Electric'],
  'Please Do Not Pull the Thread': ['Single Thread'],
  'Mosquito Falls': ['Three Measures of Chalk'],
  'Uranus · Sideways Light': ['Red at a Distance'],
  'Silver Before Breakfast': ['Unbroken Silver'],
  'The Emerald Window': ['A Green Interval'],
  'Worth Its Weight': ['Amber in the Bell Jar'],
  'Keeper of the Coals': ['Burning through the Glass'],
  'Last Call at the Spillway': ['Ultraviolet Orchard'],
  'Each Skip a Lantern': ['Runway beneath the Tide'],
  'The Gilded Shoal': ['Executive Aquarium'],
  'Butter Beyond Orion': ['The Diner at Light Speed'],
  'Breakfast at 3 AM': ['Ninety-Nine Open Windows'],
  'Rose Plotter': ['Last Screen before Sleep'],
  'Neptune · Eye of the Wind': ['The Bell of Rime'],
  'The Blue Inheritance': ['The Pale Flood'],
  'Off Air at Dawn': ['Rain at the Narrows'],
  'Clear Over the Lip': ['Cold Flow'],
  'Blackstrap Nocturne': ['The Last Molasses'],
  'Moon Crossing the Spray': ['A Bow by Moonlight'],
}
/** Their settings stay in removed-scenes.json, only for the edited copies that people made. */
const removedScenes = new Map(Object.entries(successors).flatMap(([title, gone]) => gone.map((old) => [old, title] as const)))
// Old scene files, tour cues and short links share the same title migration.
export const previousTitles = new Map([...renamedScenes, ...removedScenes])
export const sceneConfig = new ConfigHive('scene', presets, validateSettings)
export function presetIndex(title: unknown) {
  if (typeof title !== 'string') return -1
  const name = previousTitles.get(title) ?? title
  return sceneConfig.indexOf(name)
}

function number(x: unknown, min = -1e6, max = 1e6, field?: string) {
  if (typeof x === 'number' && Number.isFinite(x) && x >= min && x <= max) return x
  if (!field) throw Error('Scene contains an invalid number')
  throw Error(`Scene contains an invalid number for ${field} (expected ${min} to ${max})`)
}
function flag(x: unknown) {
  if (typeof x !== 'boolean') throw Error('Expected a boolean')
  return x
}
function count(x: unknown) {
  if (!Number.isInteger(x)) throw Error('Expected an integer')
  return number(x, 0, 16)
}
function record(x: unknown): Record<string, unknown> {
  if (!x || typeof x !== 'object' || Array.isArray(x)) throw Error('Invalid scene structure')
  return x as Record<string, unknown>
}
function vec(x: unknown) {
  if (!Array.isArray(x) || x.length !== 3) throw Error('Expected xyz coordinates')
  return new Vector3(number(x[0]), number(x[1]), number(x[2]))
}
function readManualLens(value: unknown, pitch: number): CameraRig['manualLens'] {
  // Older handoffs saved no lens. Only a pitch outside the orbit range
  // identifies one, in which case use the scene's lens controls.
  if (value === undefined) return pitch < -.55 || pitch > 1.54 ? {} : undefined
  const lens = record(value)
  const manual: CameraRig['manualLens'] = {}
  if (lens.roll !== undefined) manual.roll = number(lens.roll)
  if (lens.fov !== undefined) {
    const fov = number(lens.fov)
    if (fov <= 0 || fov >= 180) throw Error('Invalid camera field of view')
    manual.fov = fov
  }
  return manual
}
function readStone(value: unknown, settings: Settings): Stone {
  if (value === undefined) return stoneAtRelease(settings)
  const rock = record(value)
  const skipShape = stoneShapes.find((shape) => shape === rock.skipShape)
  const skipColor = stoneColors.find((color) => color === rock.skipColor)
  if (!skipShape || !skipColor) throw Error('Invalid stone')
  return {
    skipShape,
    skipColor,
    skipEnglish: number(rock.skipEnglish, controls.skipEnglish[1], controls.skipEnglish[2]),
    spin: number(rock.spin, controls.spin[1], controls.spin[2]),
  }
}
// In 1.3 a send to A or B went straight to tape. Preserve that path
// for old sends, including silent ones opened by automation. Sparse links
// written today save these switches even when equal to the scene default.
function returnPower(values: Record<string, unknown>, current?: Settings) {
  const power: Partial<Settings> = {}
  if ('audioReturnEchoBypass' in values && 'audioReturnReverbBypass' in values) return power
  function send(key: unknown) {
    if (typeof key !== 'string' || !key.startsWith('audioMix')) return
    if (key.endsWith('TapeA')) power.audioReturnEchoBypass = current?.audioReturnEchoBypass ?? 1
    if (key.endsWith('TapeB')) power.audioReturnReverbBypass = current?.audioReturnReverbBypass ?? 1
  }
  for (const [key, value] of Object.entries(values)) if (typeof value === 'number' && value > -60) send(key)
  if (values.routes && typeof values.routes === 'object') Object.keys(values.routes).forEach(send)
  if (Array.isArray(values.macroMap)) {
    for (const macro of values.macroMap) {
      if (Array.isArray(macro?.targets)) for (const target of macro.targets) send(target?.key)
    }
  }
  return power
}

// Preview 27's vertical sluices stored only deviations from these defaults
// in compact links. A bypassed project can use the new divider on first edit.
function inheritGate(settings: Record<string, unknown>, supplied: Record<string, unknown>) {
  if (settings.worksEnabled !== true || Object.hasOwn(supplied, 'worksDivider')) return
  settings.worksDivider = false
  if (!Object.hasOwn(supplied, 'worksSpill')) settings.worksSpill = 8
  if (!Object.hasOwn(supplied, 'worksGate')) settings.worksGate = .61
  if (!Object.hasOwn(supplied, 'worksSpeed')) settings.worksSpeed = .48
}

// Through 1.22 the colony used the same distance and seed as the birds.
// Copy those two values once on import. A separate dial, even one turned
// back to its factory value, always wins. Never link the live controls.
const wildlife = [
  ['audioCricketDistance', 'audioNatureDistance'],
  ['audioCricketSeed', 'audioNatureSeed'],
] as const
type Habitat = Pick<Settings, (typeof wildlife)[number][number]>
const habitat = eachScene((index): Habitat => {
  const { audioCricketDistance, audioCricketSeed, audioNatureDistance, audioNatureSeed } = presetView(index)
  return { audioCricketDistance, audioCricketSeed, audioNatureDistance, audioNatureSeed }
})

function inheritCrickets(settings: Record<string, unknown>, saved: Record<string, unknown>, scene?: Habitat) {
  for (const [key, old] of wildlife) {
    if (Object.hasOwn(saved, key)) continue
    const value = settings[old] ?? scene?.[old] ?? defaults[old]
    // Compact stops inherit their scene. Keep only the necessary overrides.
    if (scene && value === scene[key]) delete settings[key]
    else settings[key] = value
  }
}

// Cliff surfaces shipped with a different starting point at each site.
// A sparse camera edit inherits that rock, so a tour needn't repeat the
// three dials at every cut. Full scene files still use the global defaults.
const { cliffFracture: _fracture, cliffGrain: _grain, cliffLichen: _lichen, ...patchBaseline } = laterDefaults
/** Values that a patch leaves out although they are not those of its scene. */
const leftOut = eachScene((index): Readonly<Partial<Settings>> => ({
  ...earlierWiring(index), ...patchBaseline, ...earlierScenes[presets[index]?.name ?? ''],
}))
/** The settings of a scene that a patch always writes, edited or not. */
const alwaysWritten = eachScene((index) => {
  const original = presetView(index), left = leftOut(index)
  return (Object.keys(left) as (keyof Settings)[]).filter((key) => key === 'hardFloor' || !same(original[key], left[key]))
})
// A compact stop already inherits its preset. Of all the controls added
// since that stop was saved, only the ones where the preset now differs
// need a value here. Otherwise each new mixer strip grows every old stop.
const tourDefaults = eachScene((index) => {
  const left = leftOut(index)
  return Object.fromEntries(alwaysWritten(index).map(key => [key, left[key]]))
})
const laterTourDefaults = eachScene((index) =>
  Object.fromEntries(Object.entries(tourDefaults(index)).filter(([key]) => Object.hasOwn(laterDefaults, key))))

// Compact edits have no release number. Both dye scenes changed before
// 1.13 began writing standalone foundations. Ribbon Candy also changed its
// saved Crisp borders value from 80 to 65. Without either clue the earliest
// settings win. Choose the same baseline when writing a patch back out.
function patchDefaults(index: number, values: Record<string, unknown>, compact = false): Readonly<Partial<Settings>> {
  const name = presets[index]?.name
  if (name === 'Porcelain Eddy' || name === 'Ribbon Candy, Still Warm') {
    const newer = (values.hallCut !== undefined && values.hallCut !== fittedLandscape.hallCut) ||
      (values.resortReplace !== undefined && values.resortReplace !== fittedLandscape.resortReplace) ||
      (name === 'Ribbon Candy, Still Warm' && values.dyeCrisp === 65)
    if (newer) return compact ? laterTourDefaults(index) : laterDefaults
  }
  return compact ? tourDefaults(index) : leftOut(index)
}
/** Works something out once for each scene. A long tour asks for every stop. */
function eachScene<T>(make: (index: number) => T) {
  const known = new Map<number, T>()
  return (index = -1) => {
    if (!known.has(index)) known.set(index, make(index))
    return known.get(index)!
  }
}

const formers: Readonly<Record<string, object>> = formerSettings
/** Worked out once for each title, because a long tour asks for every stop. */
const formerScenes = new Map<string, Readonly<Partial<Settings>>>()
/** An edited copy holds only what differs from its scene. If that scene was
 * taken out, this is what else it had, unlike the scene that opens instead. */
export function formerScene(title: string | undefined): Readonly<Partial<Settings>> | undefined {
  if (!title || !removedScenes.has(title)) return
  const known = formerScenes.get(title)
  if (known) return known
  const now = preset(presetIndex(title))
  // A retired scene may itself have changed. Older patches omitted the
  // original values, newer ones explicitly carry any changes to them.
  const then = { ...defaults, ...activeFields(record(formers[title])), hardFloor: false, ...laterDefaults, ...earlierScenes[title] }
  const former = Object.fromEntries(Object.entries(then).filter(([key, value]) => !same(value, now[key as keyof Settings])))
  formerScenes.set(title, former)
  return former
}

// Files, share links and both sides of A/B use the same migration and
// validation. This path must reject unknown keys before merging a patch.
export function restorePatch(index: number, patch: unknown, invalid: () => Error, title?: string, scenes?: LinkScenes) {
  if (!presets[index] || !patch || typeof patch !== 'object' || Array.isArray(patch)) throw invalid()
  const base = preset(index)
  const values = activeFields(migrateRoom(record(patch)))
  const independent = Object.hasOwn(values, '$mix')
  if (independent) {
    if (values.$mix !== 1) throw invalid()
    delete values.$mix
  }
  if (Object.keys(values).some((key) => !Object.hasOwn(base, key))) throw invalid()
  // Presets can now opt into a solid floor. An existing saved patch
  // predates the switch and should keep its water surface.
  const legacy = formerScene(title) ?? patchDefaults(index, values)
  const released = title === undefined ? undefined : scenes?.get(title)
  const settings = { ...base, hardFloor: false, ...legacy, ...released, ...returnPower(values), ...values }
  inheritCrickets(settings, values)
  if (!independent) {
    inheritGate(settings, values)
    inheritStrips(settings, values)
  }
  return settings
}

// What a file made before one of these controls existed gets for it.
const introduced = once(() => Object.entries({
  philterBypass: defaults.philterBypass,
  demoBypass: defaults.demoBypass,
  juliaBypass: defaults.juliaBypass,
  ...rackSwitches,
  bashBypass: defaults.bashBypass,
  saverBypass: defaults.saverBypass,
  hallBypass: defaults.hallBypass,
  filmBypass: defaults.filmBypass,
  ...palace.defaults,
  ...lava.defaults, ...ingredientDials.defaults,
  ...analog.defaults, ...infinity.defaults, ...motionDefaults, ...stoneDefaults, ...laterDefaults,
}))

export function validateSettings(input: unknown, title?: string): Settings {
  const source = record(input)
  const values = needsRoomMigration(source) ? migrateRoom(source) : source
  // validateFields makes the final copy. Until then, a frame over the supplied
  // values stores only what the file leaves out.
  const o: Record<string, unknown> = draftFrame(values as Settings)
  for (const [key, value] of [...introduced(), ...Object.entries(returnPower(values))])
    if (!Object.hasOwn(values, key)) o[key] = value
  // Scene files and older tour stops omit automatic Macros panels. Resolve
  // them against the original title before switching to its replacement.
  const panel = formerScene(title)?.macroLook
  if (panel && !Object.hasOwn(values, 'macroLook')) o.macroLook = panel
  inheritCrickets(o, values)
  inheritGate(o, values)
  inheritStrips(o, values)
  // Most files are complete. Reading thousands of fields through an empty
  // frame would take several times as long as reading them directly.
  return validateFields(Object.keys(o).length ? o : values, settingNames) as Settings
}

// Browser tour saves are relative to a validated catalog scene. Check every
// override without reconstructing thousands of unchanged fields on menu open.
export function readTourPatch(patch: unknown, title?: string): Partial<Settings> {
  const { $mix, ...values } = record(patch)
  if ($mix !== 1) throw Error('Unsupported tour settings')
  // A stop saved before its scene gained a new setting keeps the look it had.
  const index = presetIndex(title)
  const inherited = title === undefined ? leftOut() : formerScene(title) ?? patchDefaults(index, values, true)
  const saved = activeFields(migrateRoom(values))
  const clean = { ...inherited, ...saved }
  inheritCrickets(clean, saved, index < 0 ? undefined : habitat(index))
  const keys = Object.keys(clean)
  if (keys.some(key => !Object.hasOwn(defaults, key))) throw Error('Unknown tour setting')
  return validateFields(clean, keys)
}

const dials = once(() => new Map(Object.entries(controls).map(([key, [, min, max]]) =>
  [key, { min, max, hardware: hardwareChoice(key), detector: key.endsWith('GlueSource'), circuit: key.endsWith('GlueModel') }])))

// App presets contain only fields owned by their app. No scene defaults or
// inherited mixer fields are filled in when reading a partial snapshot.
export function readAppPatch(input: unknown, allowed: ReadonlySet<string>) {
  const fields = activeFields(record(input))
  const keys = Object.keys(fields)
  if (!keys.length || keys.some(key => !allowed.has(key) || !Object.hasOwn(defaults, key))) throw Error('Invalid app preset')
  return validateFields(fields, keys)
}

function validateFields(o: Record<string, unknown>, keys: readonly string[]): Partial<Settings> {
  if (o.altarForm === 'Horned skull') o = Object.assign(draftFrame(o as Settings), { altarForm: 'Black star' })
  // Both historical looks map to opposite ends of the same continuous finish.
  if (o.look === 'Anime cel' || o.look === 'Modern anime') {
    o = Object.assign(draftFrame(o as Settings), { look: 'Anime', celEra: o.look === 'Anime cel' ? 0 : 100 })
    if (!keys.includes('celEra')) keys = [...keys, 'celEra']
  }
  const result: Record<string, unknown> = {}
  const ranges = dials()
  for (const key of keys) {
    const dial = ranges.get(key)
    if (dial) {
      if (dial.circuit && !Number.isInteger(o[key])) throw Error('Invalid glue circuit')
      if (dial.hardware && !Number.isInteger(o[key])) throw Error('Invalid hardware selection')
      if (dial.detector && !Number.isInteger(o[key])) throw Error('Invalid glue detector')
      result[key] = number(o[key], dial.min, dial.max, key)
      continue
    }
    const value = o[key]
    const read = groupReaders.get(key)
    if (read) {
      read(value)
      if (key === 'routerBank') {
        for (const patch of readBank(value)) if (patch) readAppPatch(patch, memoryKeys)
      }
      result[key] = value
    } else if (key === 'audioTekherLoop') {
      readTekherLoop(value)
      result[key] = value
    } else if (key === 'scriptureWords') {
      readWords(value)
      result[key] = value
    } else if (key === 'effectChains') result[key] = readEffectChains(value)
    else if (key === 'vintageFX') result[key] = readVintageFX(value)
    else if (key === 'vintageEQ') result[key] = readVintage(value)
    else if (key === 'stoppedVoices') result[key] = readStoppedVoices(value)
    else if (key === 'fallsOff') {
      if (value !== null && value !== true) throw Error('Invalid Falls power')
      result[key] = value
    } else if (key === 'avenue') result[key] = readAvenue(value)
    else if (key === 'px24') result[key] = readPattern(value)
    else if (key === 'explorerFolders') result[key] = readFolders(value)
    else if (key === 'octopus') result[key] = readOctopus(value)
    else if (key === 'macroMap') result[key] = readMacros(value)
    else if(key==='macroLibrary')result[key]=readLibrary(value)
    else if (key === 'macroLook') result[key] = readMacroLook(value)
    else if (key === 'lfoClock') {
      const clock = record(value)
      const vector = (field: string, lo: number, hi: number) => {
        const data = clock[field]
        // A scene shared while there were four LFOs has four numbers here.
        if (!Array.isArray(data) || (data.length !== channels.length && data.length !== firstChannels.length)) throw Error('Invalid LFO clock')
        return channels.map((_, i) => i < data.length ? number(data[i], lo, hi) : 0)
      }
      result[key] = {
        time: number(clock.time, 0),
        cycles: vector('cycles', 0, 2e7),
        signals: vector('signals', -1, 1),
        triggers: vector('triggers', 0, 1e6),
      }
    } else if (key === 'chainLanes') {
      const lanes = value === undefined ? {} : activeFields(record(value))
      for (const [name, lane] of Object.entries(lanes)) {
        if (!Object.hasOwn(controls, name) || !assignable(name as Parameter) ||
          typeof lane !== 'number' || lane < 1) throw Error('Invalid sidechain lane')
        checkLane(name, lane)
      }
      result[key] = { ...lanes }
    } else if (key === 'routeAmounts' || key === 'routeRanges') {
      const amounts = activeFields(record(value ?? {}))
      for (const [name, bits] of Object.entries(amounts)) {
        if (!Object.hasOwn(controls, name) || !assignable(name as Parameter))
          throw Error('Invalid route destination')
        for (const [bit, amount] of Object.entries(record(bits))) {
          if (!routeBits.some(known => String(known) === bit)) throw Error('Invalid route input')
          if (key === 'routeAmounts') number(amount, -1, 1)
          else checkRange(name as Parameter, Number(bit), record(amount))
        }
      }
      result[key] = structuredClone(amounts)
    } else if (key === 'routes') {
      const routes = activeFields(record(value))
      for (const [target, mask] of Object.entries(routes))
        if (
          !Object.hasOwn(controls, target) ||
          !assignable(target as Parameter) ||
          typeof mask !== 'number' ||
          !Number.isInteger(mask) ||
          mask < 1 ||
          mask >= 1 << (channels.length + 1)
        )
          throw Error('Invalid LFO route')
      result[key] = { ...routes }
    } else {
      const options: readonly string[] | undefined = choices[key as Choice]
      if (options ? typeof value !== 'string' || !options.includes(value) : typeof value !== 'boolean')
        throw Error('Invalid ' + key)
      result[key] = value
    }
  }
  return result as Partial<Settings>
}

export function randomScene(current: Settings, options: Shuffle, random = Math.random) {
  return generateScene(current, options, choices, random)
}

const isLater = (key: string): key is keyof typeof laterDefaults => Object.hasOwn(laterDefaults, key)

/** Whether settings read from a link or file differ from their scene. */
export function differsFromPreset(index: number, settings: Settings) {
  const original = preset(index)
  const { $mix, lfoClock, ...changes } = presetPatch(index, settings, original)
  // A patch also holds values that the scene has itself, and leaves out some that it has not.
  return (Object.keys({ ...changes, ...leftOut(index) }) as (keyof Settings)[]).some((key) => !same(settings[key], original[key]))
}

/** For JSON.stringify. Leaves later settings that are off out of a scene's
 * settings, so files made before them keep their bytes. Routes and sidechain
 * lanes are numbers under the same names, and always stay. */
export const skipUnused = (key: string, value: unknown) =>
  key === 'settings' && value
    ? Object.fromEntries(Object.entries(record(value)).filter(([name, setting]) => {
      if (name === 'audioCricketDistance') return setting !== record(value).audioNatureDistance
      if (name === 'audioCricketSeed') return setting !== record(value).audioNatureSeed
      return !isLater(name) || !same(setting, laterDefaults[name])
    }))
    : value

// URL snapshots and A/B slots diff against the same named preset, preserving
// exact values between slider steps as well as routes and display settings.
export function presetPatch(index: number, settings: Settings, original: Readonly<Settings> = preset(index)): Partial<Settings> & { $mix: 1 } {
  return changes(index, settings, Object.keys(settings) as (keyof Settings)[], original)
}

const fieldOrder = once(() => new Map(Object.keys(defaults).map((key, i) => [key, i])))
/** The same result for settings known to be the preset plus a few edits. It
 * looks at those edits only, so a tour of many stops needs no full copies. */
export function sparsePatch(index: number, edits: Partial<Settings>) {
  const original = presetView(index)
  // Later settings are written whenever they are on, edited or not.
  const keys = new Set([...(Object.keys(edits) as (keyof Settings)[]), ...alwaysWritten(index)])
  // Even an unchanged colony needs writing if the bird dials differ.
  for (const [key] of wildlife) keys.add(key)
  if (original.hardFloor) keys.add('hardFloor')
  const order = fieldOrder()
  const sorted = [...keys].sort((a, b) => order.get(a)! - order.get(b)!)
  return changes(index, Object.assign(presetView(index), edits), sorted, original)
}

const same = (a: unknown, b: unknown) => a === b || (typeof a === 'object' && JSON.stringify(a) === JSON.stringify(b))
function changes(index: number, settings: Settings, keys: (keyof Settings)[], original: Readonly<Settings>): Partial<Settings> & { $mix: 1 } {
  const left = patchDefaults(index, settings)
  const values = Object.fromEntries(
    keys
      .filter((k) => {
        if (k === 'audioCricketDistance') return settings[k] !== settings.audioNatureDistance
        if (k === 'audioCricketSeed') return settings[k] !== settings.audioNatureSeed
        if (k === 'hardFloor' && original.hardFloor) return true
        return !same(settings[k], (Object.hasOwn(left, k) ? left : original)[k])
      })
      .map((k) => [k, settings[k]]),
  )
  // The absence of a child key used to mean "share its parent's mix".
  // In a new sparse scene, tour or A/B patch it means "keep the preset".
  return { $mix: 1, ...returnPower(values, settings), ...values }
}

// Runoff raises the water on a private weather frame, leaving the manual
// flood switch untouched. A route can also open a gate or raise a zero dial.
function keepFlood(settings: Settings, sim: Simulation) {
  if (settings.hardFloor) return false
  if (floodActive(settings) || (settings.worksEnabled && sim.works.active)) return true
  return (settings.seasonStrength > 0 || automated(settings, 'seasonStrength')) &&
    (settings.flow > 0 || automated(settings, 'flow'))
}

// A clock can run past what a file may hold, and the scene could then
// not be opened again. Save it at the limit.
const capped = (time: number) => Math.min(time, 1e6)
const clocks = new Set(['signalTime', 'clock', 'arrival', 'age', 'steamAge'])
const within = (value: number, most: number) => Math.max(-most, Math.min(most, value))
/** Whole turns look the same. A random LFO reads their count, so they stay until they no longer fit. */
const wound = (cycles: number) => cycles > 2e7 ? cycles % 1e6 : cycles
/** How much slower than drawn the water falls: under 1 on some rock slopes, over 100 down a tall one. */
const slowest = 1000, fastest = .01
/** A scene left running for weeks still has to open again. */
function savedTransit(sim: Simulation, settings: Settings) {
  const transit = sim.transit.snapshot(settings)
  if (!transit) return transit
  const { seconds, cycles, pace } = transit
  return {
    ...transit, seconds: within(seconds, 2e6), cycles: within(cycles, 1e8),
    ...(pace ? { pace: [within(pace[0]!, 2e6), within(pace[1]!, 1e8), ...pace.slice(2).map(slow => Math.min(slowest, Math.max(fastest, slow)))] } : {}),
  }
}
/** Each wake holds the time it began, and keeps its age when the clock is capped. */
function savedWakes(sim: Simulation) {
  const wakes = sim.wakeSnapshot()
  const late = sim.time - capped(sim.time)
  if (!wakes || !late) return wakes
  return { ...wakes, rings: wakes.rings.map((x, i) => i % 4 === 2 ? within(x - late, 1e6) : x) }
}
function saveValue(this: object, key: string, value: unknown) {
  if (clocks.has(key) && typeof value === 'number') return capped(value)
  if (key !== 'lfoClock' || !value) return skipUnused.call(this, key, value)
  const clock = value as Settings['lfoClock']
  return { ...clock, time: capped(clock.time), cycles: clock.cycles.map(wound), triggers: clock.triggers.map(capped) }
}

export function sceneJSON(
  settings: Settings,
  camera: CameraRig,
  sim: Simulation,
  index: number,
  crossfader?: CrossfaderState,
) {
  const h = sim.hearth
  return JSON.stringify({
    version: 1,
    crossfader,
    preset: presets[index]?.name,
    settings: snapshotLfo(settings, sim.signalTime),
    camera: {
      target: camera.target.toArray(),
      yaw: camera.yaw % (2 * Math.PI),
      pitch: camera.pitch,
      ...(camera.lookPitch && { lookPitch: camera.lookPitch }),
      ...(camera.lookYaw && { lookYaw: camera.lookYaw }),
      ...(camera.lookRoll && { lookRoll: camera.lookRoll }),
      radius: camera.radius,
      auto: camera.auto,
      clock: camera.clock,
      arrival: camera.arrival,
      descent: camera.descent || undefined,
      manualLens: camera.manualLens,
      dive: settings.diveEnabled ? camera.dive.snapshot() : undefined,
    },
    physics: {
      time: capped(sim.time),
      speed: settings.timeScale,
      signalTime: sim.signalTime,
      remainder: sim.remainder,
      riverTravel: sim.riverTravel,
      transit: savedTransit(sim, settings),
      headworks: settings.worksEnabled ? sim.works.snapshot() : undefined,
      floor: settings.hardFloor ? sim.floorSnapshot() : undefined,
      dye: sim.dye.snapshot(settings.dyeLead > 0),
      airMotion: sim.airMotion.snapshot(),
      floodMemory: keepFlood(settings, sim) ? sim.floodMemory.snapshot() : undefined,
      mossGrowth: sim.mossGrowth.snapshot(settings, sim.time),
      debrisFeed: settings.debrisRate || sim.debrisFeed.sequence || sim.debrisFeed.fraction ? sim.debrisFeed : undefined,
      forge: sim.forge.phase == null ? undefined : { phase: sim.forge.phase, age: sim.forge.age },
      paused: sim.paused,
      skips: sim.skips,
      skipSchedule: sim.skipSchedule.snapshot(),
      quench: sim.quench.snapshot(),
      sphereImpacts: sim.spheres.snapshot(),
      dripPhase: sim.spheres.dripPhase || undefined,
      drumFires: sim.drumFires.snapshot(),
      wakes: savedWakes(sim),
      bodies: sim.bodies.map((b) => ({ ...b, p: b.p.toArray(), v: b.v.toArray() })),
      hearth: {
        state: h.state,
        tip: h.tip.toArray(),
        velocity: h.velocity.toArray(),
        age: h.wood.age || undefined,
        overBrink: h.wood.overBrink,
        remaining: h.remaining,
        destination: h.destination,
        steamAt: h.steamAt.toArray(),
        heat: h.heat,
        steam: h.steam,
        steamAge: h.steamAge,
        wet: h.wet,
      },
    },
  }, saveValue)
}
export function restoreScene(text: string, camera: CameraRig, sim: Simulation) {
  const data = record(JSON.parse(text))
  if (data.version !== 1) throw Error(`Unsupported ${brand.name} scene version`)

  const c = record(data.camera),
    physics = record(data.physics),
    h = record(physics.hearth)
  const settings = validateSettings({
    timeScale: number(physics.speed, 0.05, 2),
    ...record(data.settings),
  }, typeof data.preset === 'string' ? data.preset : undefined)
  if (!Array.isArray(physics.bodies) || physics.bodies.length > MAX_BODIES) throw Error('Invalid body count')
  let debrisCount = 0
  let hasChecker = false
  const bodies: Body[] = physics.bodies.map((item) => {
    const b = record(item)
    if (typeof b.kind !== 'string' || (b.kind !== 'drop' && !Object.hasOwn(solidDensity, b.kind)))
      throw Error('Unknown body')
    const debris = b.debris as DebrisForm | undefined
    if (debris !== undefined && (b.kind !== 'Crate' || !debrisForms.includes(debris) || ++debrisCount > debrisLimit))
      throw Error('Invalid debris')
    const drive = b.kind === 'Checkerball' ? record(b.drive) : undefined
    if (drive && hasChecker) throw Error('Duplicate checkerball')
    if (drive) hasChecker = true
    return {
      kind: b.kind as Body['kind'],
      p: vec(b.p),
      v: vec(b.v),
      ...(debris && { debris }),
      age: number(b.age, 0, drive ? 1e6 : debris ? controls.debrisLife[2] : 30),
      radius: drive
        ? number(b.radius, Number.MIN_VALUE, controls.checkerBall[2])
        : number(b.radius, b.kind === 'drop' ? 1e-9 : 0.00001, 0.6),
      angle: number(b.angle),
      skips: count(b.skips),
      ...(drive
        ? {
            drive: {
              x: number(drive.x, controls.checkerX[1], controls.checkerX[2]),
              z: number(drive.z, controls.checkerZ[1], controls.checkerZ[2]),
              phase: number(drive.phase, 0, Math.PI * 2),
              compression: number(drive.compression, 0, 1),
            },
          }
        : {}),
      ...(b.kind === 'Rubber duck'
        ? { pitch: number(b.pitch ?? 0, -0.82, 0.82), pitchRate: number(b.pitchRate ?? 0, -50, 50) }
        : {}),
      ...(b.kind === 'Oil drum' ? { heat: number(b.heat ?? 1, 0, 1) } : {}),
      ...(b.kind === 'drop' && b.suspended !== undefined ? { suspended: number(b.suspended,-1,1) } : {}),
      ...(b.kind === 'drop' && b.poured !== undefined ? { poured: flag(b.poured) } : {}),
      ...(b.overBrink !== undefined ? { overBrink: flag(b.overBrink) } : {}),
      ...(b.kind === 'stone' ? { stone: readStone(b.stone, settings) } : {}),
    }
  })
  const dive = c.dive == null ? undefined : record(c.dive)
  const crossing = dive && {
    progress: number(dive.progress, 0, 1),
    phase: number(dive.phase, 0, 1),
    age: number(dive.age, 0),
    touched: flag(dive.touched),
  }
  const pitch = number(c.pitch, -Math.PI / 2, Math.PI / 2)
  const view = {
    yaw: number(c.yaw),
    pitch,
    manualLens: readManualLens(c.manualLens, pitch),
    lookPitch: number(c.lookPitch ?? 0, -Math.PI / 2, Math.PI / 2),
    lookYaw: number(c.lookYaw ?? 0, -2 * Math.PI, 2 * Math.PI),
    lookRoll: number(c.lookRoll ?? 0, -2 * Math.PI, 2 * Math.PI),
    radius: number(c.radius, 0.45, 37),
    target: vec(c.target),
    descent: number(c.descent ?? 0, 0),
    auto: flag(c.auto),
    clock: number(c.clock, 0),
    arrival: number(c.arrival ?? 20, 0),
  }
  const state = {
    time: number(physics.time, 0),
    signalTime: number(physics.signalTime ?? physics.time, 0),
    riverTravel: number(physics.riverTravel ?? 0, -1e8, 1e8),
    paused: flag(physics.paused),
    skips: count(physics.skips),
  }
  if (
    typeof h.state !== 'string' ||
    typeof h.destination !== 'string' ||
    !['Ready', 'Heating', 'Held', 'Airborne', 'Floating', 'Resting'].includes(h.state) ||
    !['Fire', 'Pool'].includes(h.destination)
  )
    throw Error('Invalid stick state')
  const tip = vec(h.tip)
  const velocity = vec(h.velocity)
  const age = number(h.age ?? 0, 0)
  const overBrink = h.overBrink !== undefined ? flag(h.overBrink) : undefined
  const hearth = {
    state: h.state,
    destination: h.destination,
    remaining: number(h.remaining, 0, 12),
    steamAt: vec(h.steamAt),
    heat: number(h.heat, 0, 1),
    steam: number(h.steam, 0, 1),
    steamAge: number(h.steamAge === undefined ? 0 : h.steamAge, 0),
    wet: number(h.wet === undefined ? +(h.state === 'Floating') : h.wet, 0, 1),
  }
  const transit = physics.transit == null ? null : record(physics.transit)
  if (transit && (!Array.isArray(transit.profile) || transit.profile.length !== 16))
    throw Error('Invalid discharge history')
  const runoff = transit?.runoff
  if (runoff !== undefined && (!Array.isArray(runoff) || runoff.length !== 16))
    throw Error('Invalid runoff history')
  const mist = transit?.mist
  if (mist !== undefined && (!Array.isArray(mist) || mist.length !== mistStations))
    throw Error('Invalid mist history')
  const pace = transit?.pace
  if (pace !== undefined && (!Array.isArray(pace) || pace.length !== 4)) throw Error('Invalid pace of the falls')
  const coils = transit?.coils
  if (coils !== undefined && (!Array.isArray(coils) || coils.length !== 2)) throw Error('Invalid coils of the syrup')
  const profile = transit
    ? {
        seconds: number(transit.seconds, -2e6, 2e6),
        cycles: number(transit.cycles, -1e8, 1e8),
        profile: (transit.profile as unknown[]).map((q) => number(q, 0, 24)),
        ...(runoff ? { runoff: runoff.map(q => number(q, 0, 24)) } : {}),
        ...(mist ? { mist: mist.map(q => number(q, 0, 24)) } : {}),
        ...(pace ? { pace: [number(pace[0], -2e6, 2e6), number(pace[1], -1e8, 1e8), number(pace[2], fastest, slowest), number(pace[3], fastest, slowest)] } : {}),
        ...(coils ? { coils: [number(coils[0], -1, 1), number(coils[1], 0, 9)] } : {}),
      }
    : null
  const remainder = number(physics.remainder ?? 0, 0, STEP)
  const wet = physics.floor == null ? null : record(physics.floor)
  const floor = wet && {
    field: HardFloor.read(wet.field),
    seed: number(wet.seed, 0, 0xffffffff),
    outlet: number(wet.outlet, 0, controls.pourJets[2] + 1),
    rain: number(wet.rain, 0, 1),
    pour: number(wet.pour, 0, 1),
  }
  if (floor && !Number.isInteger(floor.seed)) throw Error('Invalid hard floor seed')
  // The floor and the weather share a partial strike. A whole strike
  // has already fallen and cannot be carried into the next saved frame.
  if (floor?.rain === 1) throw Error('Invalid weather history')
  const airMotion = readAirMotion(physics.airMotion)
  const feed = physics.debrisFeed == null ? undefined : record(physics.debrisFeed)
  // Before the feed had its own clock, time times the rate determined
  // both the delay until the next crate and its cross-stream lane.
  const elapsed = state.time * settings.debrisRate / 60
  const fraction = feed ? number(feed.fraction, 0, 1) : elapsed % 1
  const sequence = feed ? number(feed.sequence, 0, Number.MAX_SAFE_INTEGER) : Math.floor(elapsed)
  if (fraction === 1 || !Number.isSafeInteger(sequence)) throw Error('Invalid debris feed')
  const headworks = readWorksSnapshot(physics.headworks)
  if (headworks && !profile) throw new Error('Missing hydraulic discharge profile')
  const floodMemory = readFlood(physics.floodMemory)
  const mossGrowth = physics.mossGrowth == null ? undefined : number(physics.mossGrowth, -100, 100)
  const dye = readDye(physics.dye)
  const forge = physics.forge == null ? undefined : record(physics.forge)
  const drive = forge && { phase: number(forge.phase, 0, 2 * Math.PI), age: number(forge.age, 0, 10) }
  const schedule = readSkipSchedule(physics.skipSchedule)
  const drums = readDrums(physics.drumFires)
  const quench = readQuench(physics.quench)
  const spheres=readOrbImpacts(physics.sphereImpacts)
  const dripPhase=number(physics.dripPhase??0,0,Number.MAX_SAFE_INTEGER-8)
  const wakes = physics.wakes == null ? null : record(physics.wakes)
  const cursor = wakes ? number(wakes.cursor, 0, 7) : 0
  const poured = number(wakes?.poured ?? 0, 0, 255)
  if (!Number.isInteger(poured) || !Number.isInteger(cursor) || (wakes && (!Array.isArray(wakes.rings) || wakes.rings.length !== 32)))
    throw Error('Invalid wake history')
  const rings =
    wakes && (wakes.rings as unknown[]).map((x, i) => (i % 4 === 3 ? number(x, 0, 100) : number(x)))
  // Validate the entire snapshot before mutating the live simulation.
  // Restore the initial orbit distance before the current zoom. A macro
  // lens uses their ratio to reproduce the same physical working distance.
  camera.frame(settings)
  const { target, ...motion } = view
  camera.target.copy(target)
  Object.assign(camera, motion)
  if (settings.diveEnabled && crossing) camera.dive.restore(crossing)
  sim.clear()
  sim.restoreRemainder(remainder)
  sim.transit.restore(profile)
  sim.works.restore(settings.worksEnabled ? headworks : undefined, sim.transit.profile)
  sim.airMotion.restore(airMotion)
  Object.assign(sim.debrisFeed, { fraction, sequence })
  if (floor && settings.hardFloor) {
    floor.field.configure(settings)
    sim.restoreFloor(floor.field, floor.seed, floor.outlet, floor.rain, floor.pour)
  }
  sim.dye.restore(dye)
  sim.floodMemory.restore(keepFlood(settings, sim) ? floodMemory : undefined)
  sim.mossGrowth.restore(mossGrowth, settings)
  if (drive) Object.assign(sim.forge, drive)
  sim.skipSchedule.restore(schedule)
  sim.quench.restore(quench)
  sim.spheres.restore(spheres,dripPhase)
  sim.drumFires.restore(drums)
  Object.assign(sim, state)
  // The first step tells the waves, the particles and the patterns how fast they
  // go, so that they go on from there when a speed moves. A paused scene waits for that step.
  if (sim.paused) {
    const live = liveSettings(settings, sim)
    sim.swell.follow(live, sim.time)
    sim.motes.follow(live, sim.time)
    sim.paces.follow(live, sim.time)
    sim.videoPaces.follow(live, sim.time)
    sim.boils.follow(live, sim.time)
  }
  sim.restoreBodies(bodies)
  if (rings) sim.restoreWakes(cursor, rings, poured)
  Object.assign(sim.hearth, hearth)
  sim.hearth.tip.copy(tip)
  sim.hearth.velocity.copy(velocity)
  sim.hearth.wood.age = age
  if (overBrink !== undefined) sim.hearth.wood.overBrink = overBrink
  return {
    index: Math.max(0, presetIndex(data.preset)),
    settings,
  }
}
