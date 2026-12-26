/**
 * Scene files: settings, camera and the running simulation as JSON, and back.
 * A file is checked as a whole before anything changes. Links, tours and A/B
 * slots use the same checks for their settings.
 */
import { altarForms, altarMarks, altarStones } from '../../buildings/altar/altar'
import { lensProfiles, opticalFilters } from '../../camera/lens/lens-profiles'
import { ingredientDials, lava } from '../../water/lava/lava'
import { infinity } from '../../instruments/infinity/infinity-design'
import { analog } from '../../effects/analog-design'
import { readEffectChains } from '../../sound/mixer/effect-chains'
import { brand } from '../../../brand'
import { migrateRoom, needsRoomMigration } from '../../sound/rooms/room-migration'
import { inheritStrips } from '../../sound/mixer/strip-migration'
import { palace } from '../../buildings/palace'
import { activeFields } from '../../settings/legacy'
import { readLibrary } from '../../modulation/macros/macro-library'
import { readMacroLook } from '../../modulation/macros/macro-look'
import { readMacros } from '../../modulation/macros/macros'
import type { CrossfaderState } from '../crossfader/crossfader'
import { inkWeaves } from '../../picture/color/paint-cycle'
import { paletteAxes } from '../../picture/zones'
import { hempForms, horizonStyles, plantLayouts } from '../../land/terrain/scenery'
import { mushrooms } from '../../objects/life'
import { generateScene, type Shuffle } from '../random'
export type { Shuffle } from '../random'
import { dyeFeeds } from '../../water/dye/dye'
import { waterfallShapes } from '../../water/designer/designer'
import { once } from '../../core/once'
import { nozzles } from '../../water/pour/pour'
import { skipPatterns } from '../../water/skipping/skipping'
import { earlierScenes } from './earlier-scenes'
import formerSettings from '../removed-scenes.json'
import { laterDefaults } from '../../settings/later-settings'
import { groupOptions, groupReaders } from '../../settings/setting-groups'
import { readWords } from '../../instruments/scripture/scripture-words'
import { stoneColors, stoneDefaults, stoneShapes } from '../../objects/stone'
import { assignable, liveSettings, snapshotLfo } from '../../modulation/modulation'
import { checkLane, checkRange } from '../../modulation/routing'
import type { CameraRig } from '../../camera/camera'
import { capped, flag, number, record, xyz } from './checks'
import type { Simulation } from '../../core/dynamics'
import { draftFrame } from '../../core/frames'
import { shapes, channels, themes, planetTypes, moonTypes, boltTypes, stocks, dropObjects, filters, distortions, motionDefaults, beds, controls, defaults, detail, liquids, shelters, horizons, looks, demos, plumageLevels, lettering, models, paths, presets, preset, presetView, regions, settingNames, sizes, skies, spaces, weatherTypes, type Parameter, type Settings } from '../../settings/settings'

const choices = {
  lensProfile: lensProfiles,
  opticalFilter: opticalFilters,
  paletteAxis: paletteAxes,
  paletteWeave: inkWeaves,
  mushroom: mushrooms,
  waterfallShape: waterfallShapes,
  dyeFeed: dyeFeeds,
  nozzle: nozzles,
  shapeA: shapes,
  shapeB: shapes,
  shapeC: shapes,
  shapeD: shapes,
  theme: themes,
  planetType: planetTypes,
  moonType: moonTypes,
  boltType: boltTypes,
  stock: stocks,
  skipPattern: skipPatterns,
  skipShape: stoneShapes,
  skipColor: stoneColors,
  pattern: distortions,
  filter: filters,
  ball: dropObjects,
  bed: beds,
  liquid: Object.keys(liquids),
  liquidB: Object.keys(liquids),
  liquidC: Object.keys(liquids),
  liquidD: Object.keys(liquids),
  shelter: shelters,
  backdrop: horizons,
  horizonStyle: horizonStyles,
  plantLayout: plantLayouts,
  hempForm: hempForms,
  ...groupOptions,
  altarForm: altarForms,
  altarStone: altarStones,
  altarMark: altarMarks,
  look: looks,
  demo: demos,
  birdDetail: plumageLevels,
  lettering,
  model: models,
  path: paths,
  quality: detail,
  region: regions,
  size: sizes,
  sky: skies,
  space: spaces,
  weather: weatherTypes,
}
type Choice = keyof typeof choices

/** The same scenes under a new name. They keep their stars. */
export const renamedScenes = new Map([
  ['Somebody Left the Maze On', 'Somebody Left the Lights On'],
  ['100% Electronica', '300% Electronica'],
])
// Scenes that were taken out, beside the one that opens in their place. It is
// usually from the same tour or close to them in its water, architecture or light.
const successors = {
  'The Ibis Gate': ['A Wizard’s Palace'],
  'The Fourteenth Mark': ['The Bronze Meridian', 'The Missing Astronomer'],
  'Ice Cathedral': ['Winter Orrery'],
  'Catchment': ['The Orchard Is Weightless', 'Rain Made of Mirrors'], // Weightless Records
  'Nickel Orchard': ['Two Bodies, One Shadow', 'A Ribbon with One Side'],
  'Twelve Places at Midnight': ['Spare Parts for the Sun', 'Static in the Fruit Bowl'],
  'Radio at the Narrows': ['Capacitor Beach'], // Reverse Label
  'Two Signals West': ['Pocket Archipelago'],
  'Black on Chrome': ['Runout Groove', 'Salt on the Needle'],
  'Motor Oil Mirage': ['The Mirror Gives Way'], // Signal damage
  'Dial-Up Paradise': ['The Last Chord'], // 300% Electronica
  'The Apricot Sea': ['Inside the Petal'], // Paper Current
  'The Night Crew': ['Soft Circuit'],
  'The Lacquer Garden': ['Neon Mycelium'], // The Black Index
}
/** Their settings stay in removed-scenes.json, only for the edited copies that people made. */
const removedScenes = new Map(Object.entries(successors).flatMap(([title, gone]) => gone.map((old) => [old, title] as const)))
// Old scene files, tour cues and short links share the same title migration.
export const previousTitles = new Map([...renamedScenes, ...removedScenes])
export function presetIndex(title: unknown) {
  if (typeof title !== 'string') return -1
  const name = previousTitles.get(title) ?? title
  return presets.findIndex((p) => p.name === name)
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

/** Values that a patch leaves out although they are not those of its scene. */
const leftOut = eachScene((index): Readonly<Partial<Settings>> => ({ ...laterDefaults, ...earlierScenes[presets[index]?.name ?? ''] }))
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
  const now = preset(presetIndex(title)), then = { ...defaults, ...formers[title], hardFloor: false, ...laterDefaults }
  const former = Object.fromEntries(Object.entries(then).filter(([key, value]) => !same(value, now[key as keyof Settings])))
  formerScenes.set(title, former)
  return former
}

// Files, share links and both sides of A/B use the same migration and
// validation. This path must reject unknown keys before merging a patch.
export function restorePatch(index: number, patch: unknown, invalid: () => Error, title?: string) {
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
  const settings = { ...base, hardFloor: false, ...formerScene(title) ?? leftOut(index), ...returnPower(values), ...values }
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
  bashBypass: defaults.bashBypass,
  saverBypass: defaults.saverBypass,
  hallBypass: defaults.hallBypass,
  filmBypass: defaults.filmBypass,
  ...palace.defaults,
  ...lava.defaults, ...ingredientDials.defaults,
  ...analog.defaults, ...infinity.defaults, ...motionDefaults, ...stoneDefaults, ...laterDefaults,
}))

export function validateSettings(input: unknown): Settings {
  const source = record(input)
  const values = needsRoomMigration(source) ? migrateRoom(source) : source
  // validateFields makes the final copy. Until then, a frame over the supplied
  // values stores only what the file leaves out.
  const o: Record<string, unknown> = draftFrame(values as Settings)
  for (const [key, value] of [...introduced(), ...Object.entries(returnPower(values))])
    if (!Object.hasOwn(values, key)) o[key] = value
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
  const inherited = title === undefined ? leftOut() : formerScene(title) ?? tourDefaults(presetIndex(title))
  const clean = { ...inherited, ...activeFields(migrateRoom(values)) }
  const keys = Object.keys(clean)
  if (keys.some(key => !Object.hasOwn(defaults, key))) throw Error('Unknown tour setting')
  return validateFields(clean, keys)
}

const dials = once(() => new Map(Object.entries(controls).map(([key, [, min, max]]) =>
  [key, { min, max, detector: key.endsWith('GlueSource') }])))

function validateFields(o: Record<string, unknown>, keys: readonly string[]): Partial<Settings> {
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
      if (dial.detector && !Number.isInteger(o[key])) throw Error('Invalid glue detector')
      result[key] = number(o[key], dial.min, dial.max)
      continue
    }
    const value = o[key]
    const read = groupReaders.get(key)
    if (read) {
      read(value)
      result[key] = value
    } else if (key === 'scriptureWords') {
      readWords(value)
      result[key] = value
    } else if (key === 'effectChains') result[key] = readEffectChains(value)
    else if (key === 'macroMap') result[key] = readMacros(value)
    else if(key==='macroLibrary')result[key]=readLibrary(value)
    else if (key === 'macroLook') result[key] = readMacroLook(value)
    else if (key === 'lfoClock') {
      const clock = record(value)
      const vector = (field: string, lo: number, hi: number) => {
        const data = clock[field]
        if (!Array.isArray(data) || data.length !== channels.length) throw Error('Invalid LFO clock')
        return data.map((x) => number(x, lo, hi))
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
          if (!['1', '2', '4', '8', '16'].includes(bit)) throw Error('Invalid route input')
          if (key === 'routeAmounts') number(amount, -1, 1)
          else checkRange(name as Parameter, record(amount))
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
    ? Object.fromEntries(Object.entries(record(value)).filter(([name, setting]) => !isLater(name) || setting !== laterDefaults[name]))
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
  if (original.hardFloor) keys.add('hardFloor')
  const order = fieldOrder()
  const sorted = [...keys].sort((a, b) => order.get(a)! - order.get(b)!)
  return changes(index, Object.assign(presetView(index), edits), sorted, original)
}

const same = (a: unknown, b: unknown) => a === b || (typeof a === 'object' && JSON.stringify(a) === JSON.stringify(b))
function changes(index: number, settings: Settings, keys: (keyof Settings)[], original: Readonly<Settings>): Partial<Settings> & { $mix: 1 } {
  const left = leftOut(index)
  const values = Object.fromEntries(
    keys
      .filter((k) => {
        if (k === 'hardFloor' && original.hardFloor) return true
        return !same(settings[k], (Object.hasOwn(left, k) ? left : original)[k])
      })
      .map((k) => [k, settings[k]]),
  )
  // The absence of a child key used to mean "share its parent's mix".
  // In a new sparse scene, tour or A/B patch it means "keep the preset".
  return { $mix: 1, ...returnPower(values, settings), ...values }
}

/** Whole turns look the same. A random LFO reads their count, so they stay until they no longer fit. */
const wound = (cycles: number) => cycles > 2e7 ? cycles % 1e6 : cycles
function saveValue(this: object, key: string, value: unknown) {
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
  const dive = camera.dive.snapshot()
  return JSON.stringify({
    version: 1,
    crossfader,
    preset: presets[index]?.name,
    settings: snapshotLfo(settings, sim.signalTime),
    camera: {
      target: camera.target.toArray(),
      yaw: camera.yaw % (2 * Math.PI),
      pitch: camera.pitch,
      radius: camera.radius,
      auto: camera.auto,
      clock: capped(camera.clock),
      arrival: capped(camera.arrival),
      dive: settings.diveEnabled ? { ...dive, age: capped(dive.age) } : undefined,
    },
    physics: sim.snapshot(settings),
  }, saveValue)
}

export function restoreScene(text: string, camera: CameraRig, sim: Simulation) {
  const data = record(JSON.parse(text))
  if (data.version !== 1) throw Error(`Unsupported ${brand.name} scene version`)

  const c = record(data.camera)
  // An automatic Macros panel was omitted from the file. A retired scene
  // may have worn a different panel from the scene its bookmark opens now.
  const panel = typeof data.preset === 'string' ? formerScene(data.preset)?.macroLook : undefined
  const settings = validateSettings({
    timeScale: number(record(data.physics).speed, 0.05, 2),
    ...(panel && { macroLook: panel }),
    ...record(data.settings),
  })
  const dive = c.dive == null ? undefined : record(c.dive)
  const crossing = dive && {
    progress: number(dive.progress, 0, 1),
    phase: number(dive.phase, 0, 1),
    age: number(dive.age, 0),
    touched: flag(dive.touched),
  }
  const view = {
    yaw: number(c.yaw),
    pitch: number(c.pitch, -0.55, 1.54),
    radius: number(c.radius, 0.45, 37),
    target: xyz(c.target),
    auto: flag(c.auto),
    clock: number(c.clock, 0),
    arrival: number(c.arrival ?? 20, 0),
  }
  const physics = sim.read(data.physics, settings)

  // Everything is checked. Only from here on does anything change.
  // Restore the initial orbit distance before the current zoom. A macro
  // lens uses their ratio to reproduce the same physical working distance.
  camera.frame(settings)
  const { target, ...motion } = view
  camera.target.copy(target)
  Object.assign(camera, motion)
  if (settings.diveEnabled && crossing) camera.dive.restore(crossing)
  sim.restore(physics, settings)
  // The first step tells the waves, the particles and the patterns how fast they
  // go, so that they go on from there when a speed moves. A paused scene waits for that step.
  if (sim.paused) {
    const live = liveSettings(settings, sim)
    sim.swell.follow(live, sim.time)
    sim.motes.follow(live, sim.time)
    sim.paces.follow(live, sim.time)
    sim.boils.follow(live, sim.time)
  }
  return {
    index: Math.max(0, presetIndex(data.preset)),
    settings,
  }
}
