import { gestures, type Gesture, type GestureId, type Stroke } from './macro-gestures'
import { layouts, type Layout } from './macro-layouts'
import { controls, defaults, presets, type Parameter, type Settings } from './settings'

// The recipe editor, short links and crossfader all work with plain settings.
// Recognise the composition from its public controls, even after a round trip.
// A title or index in a private side table would lose the bank on a copy.
const sceneFields = [
  'terrainSeed', 'frameYaw', 'region', 'backdrop', 'sky', 'liquid', 'look', 'filter',
  'waterfallShape', 'pattern', 'demo', 'space', 'weather', 'fire', 'autoSkip', 'riverEnabled', 'foliage',
  'orbCount', 'planetType', 'moonType', 'pourLocked',
] as const

// A hand edit can dim the light or thin the flock without changing the
// composition. Removing its subject entirely calls for a new arrangement.
const subjects = [
  'flow', 'liquidMix', 'freeze', 'macroRatio', 'orbSatellites', 'julia', 'orbitPlane', 'orbitFold',
  'orbitCubic', 'planet', 'moon', 'rings', 'shardCount', 'birds', 'bats', 'fish', 'rays', 'jellies',
  'fungi', 'palms', 'pines', 'barrelCount', 'outfallCount', 'glitter', 'ash', 'groundFog', 'pollen',
  'fireflies', 'lightning', 'keyPower', 'fillPower', 'rimPower',
] as const satisfies readonly Parameter[]

function composition(s: Partial<Settings>) {
  const scene = sceneFields.map((key) => s[key] ?? defaults[key]).join('/')
  const present = subjects.map((key) => Number((s[key] ?? defaults[key]) > 0)).join('')
  // The opening view and a spray bow share a camera and a landscape.
  return `${scene}/${present}${(s.bowGain ?? defaults.bowGain) > 1 ? '/bow' : ''}`
}

let library: Map<string, Layout> | undefined

export function factoryLayout(s: Settings): Layout | undefined {
  if (!library) {
    library = new Map()
    for (const { name, options } of presets) {
      const plan = layouts[name]
      if (plan) library.set(composition(options), plan)
    }
  }
  return library.get(composition(s))
}

function material(s: Settings): GestureId {
  if (s.freeze || s.iceHours) return 'ice'
  if (s.liquidMix) return 'mix'
  switch (s.liquid) {
    case 'Honey':
    case 'Maple syrup':
    case 'Molasses':
      return 'sugar'
    case 'Liquid metal': return 'mirror'
    case 'Oil': return 'oil'
    case 'Elmer’s Glue': return 'glue'
    case 'Magma': return 'lava'
    case 'Plasma': return 'plasma'
    case 'Methane': return 'iceblue'
    case 'Mud': return 'mud'
    case 'Sand': return 'sand'
    case 'Blood': return 'blood'
    case 'Kool-Aid': return 'fruit'
    case 'Sewage': return 'sludge'
    case 'Toxic waste': return 'waste'
    default: return 'crest'
  }
}

function surroundings(s: Settings): GestureId {
  if (s.fire) return 'fire'
  if (s.weather === 'Snow' || s.weather === 'Blizzard') return 'snow'
  if (s.weather !== 'Clear') return 'rain'
  if (s.birds) return 'birds'
  if (s.planet) return 'planet'
  if (s.moon) return 'moon'
  if (s.riverEnabled) return 'rapids'
  if (s.foliage) return 'wind'
  if (s.fish || s.rays || s.jellies) return 'shoal'
  if (s.barrelCount) return 'barrel'
  return 'shade'
}

function accent(s: Settings, air: GestureId): GestureId {
  if (s.julia) return s.orbitPlane ? 'orbitpan' : 'julia'
  if (s.demo !== 'Off') return 'demo'
  if (s.pattern !== 'None') return 'pattern'
  if (s.space === 'Orbit') return 'twist'
  if (s.space !== 'Gorge') return 'warp'
  if (s.autoSkip) return 'skip'
  if (s.pourLocked) return 'pour'
  if (s.shardCount) return 'shards'
  if (s.look === 'Comic ink') return 'ink'
  if (s.look === 'Film') return 'film'
  if (s.sky === 'Moonlight') return air === 'shade' ? 'stars' : 'night'
  return 'sun'
}

// Random scenes and substantial re-compositions still get a playable rack.
// Use the same gestures and limits as the individually arranged catalogue.
function improvise(s: Settings): Layout {
  if (s.orbCount) {
    const group = s.orbSatellites ? 'satellites' : s.orbCount > 1 ? 'ring' : 'stretchorb'
    return ['orbsize', group, 'lift', 'glassorb', 'prismorb', 'skin', 'breathorb', 'gloworb']
  }
  if (!s.flow) {
    if (s.temperature > s.boilingPoint) return ['boil', 'vents', 'vapor', 'stone', 'pool', 'ripples', 'sun', 'grade']
    return ['pool', 'ripples', 'shore', 'stone', 'shade', s.autoSkip ? 'skip' : 'haze',
      s.sky === 'Moonlight' ? 'stars' : 'sun', 'glow']
  }
  if (s.macroRatio)
    return ['fine', 'magnify', 'glass', 'sweep', material(s), 'air', 'slow', 'glow']
  const air = surroundings(s)
  return ['flow', 'shred', material(s), 'white', s.whirlSpeed ? 'whirl' : 'pool', air, accent(s, air), 'glow']
}

// Pair an existing voice with an action on screen. Save the last gesture
// for room and tone. No instrument switches, impulse changes or gain rides.
function voice(s: Settings, plan: Layout): [number, Stroke, ...Stroke[]] | undefined {
  const find = (...ids: GestureId[]) => plan.findIndex((id, i) => i < 7 && ids.includes(id))
  const partner = (...ids: GestureId[]) => {
    const i = find(...ids)
    return i < 0 ? 1 : i
  }
  const flames = find('fire', 'barrel', 'lava')
  if (flames >= 0 && (s.audioFlame || s.audioTimber || s.audioEmbers))
    return [flames, ['audioFireRate', 0.65, 0.93], ['audioFireWidth', 29, 1.29]]
  // Flight and size already drive the macaws' pan, pitch and call timing.
  const birds = find('birds', 'wings')
  if (birds >= 0 && s.audioMacaw) {
    const call: Stroke = ['audioMacawChance', 23, 0.94]
    if (s.audioBirdsong) return [birds, call, ['audioSongPace', 0.43, 0.94]]
    if (s.audioCalls) return [birds, call, ['audioCallGap', -3.1, 1.2]]
    return [birds, call]
  }
  const leaves = find('wind', 'palm', 'grass')
  if (leaves >= 0 && s.audioBirdsong)
    return [leaves, ['audioSongPace', 0.43, 0.94], ['audioSongWidth', 28, 1.3]]
  if (s.audioSynth)
    return [partner('trap', 'orbitdrop', 'stretchorb', 'pulse', 'pattern'), ['audioSynthSweep', -31, 0.94], ['audioSynthLength', 0.38, 1.26]]
  if (s.audioChant)
    return [partner('ritual', 'shardlight', 'spectrum', 'lunar'), ['audioChantWidth', 26, 1.2], ['audioChantVibrato', 9, 1.34]]
  if (s.audioEuclid)
    return [partner('skip', 'wheel', 'surge', 'shred'), ['audioAccent', 32, 0.94], ['audioSwing', 13, 1.38]]
  if (s.audioBeat && s.audioBeat >= s.audioGrains)
    return [partner('shred', 'surge', 'tear', 'glitter'), ['audioBreaks', 29, 1.14], ['audioSwing', 14, 1.38]]
  if (s.audioBells && s.audioBells >= s.audioGrains)
    return [partner('stonewake', 'glitter', 'ripples', 'prismorb'), ['audioBellWidth', 37, 0.96], ['audioSwing', 16, 1.38]]
  if (s.audioChoir > s.audioGrains)
    return [partner('syrup', 'limb', 'stars', 'moon'), ['audioVowel', 34, 0.97], ['audioDrift', -11, 1.32]]
  if (s.audioPad > 1.5 * s.audioGrains)
    return [partner('twist', 'warp', 'sweep'), ['audioDetune', 8, 1.09], ['audioDrift', -14, 1.32]]
  if (s.audioGrains)
    return [partner('bubbles', 'slick', 'glitter', 'rain', 'snow', 'etch', 'spray'), ['audioGrainSize', -135, 0.91], ['audioSpread', 34, 1.31]]
  if (s.audioRoar || s.audioSpray || s.audioField || s.audioDrops)
    return [partner('white', 'spray', 'flow', 'pool'), ['audioSwell', 28, 1.15], ['audioCycle', -3.5, 0.96]]
}

// A six-unit throw is generous on a flood and would turn a thin stream off.
// Preserve a positive operating range on sources, time, optics and lights.
// These limits constrain the factory stops only. Editing stays full-range.
const relative: Partial<Record<Parameter, number>> = {
  bowVeil:.68, bowDiameter:.78, bowRadius:.32, bowHeight:.71, bowSpan:.67,
  flow: 0.57, lip: 0.28, reach: 0.22, fallThickness: 0.56, fallWaist: 0.53, fallFlare: 0.42,
  spray: 0.75, foam: 0.75, ripple: 0.72, swell: 0.85, mist: 0.8, impactMist: 0.72, rain: 0.73,
  reflection: 0.72, fogOpacity: 0.71, flare: 0.72, aperture: 0.77, fogJetOpacity: 0.68, grain: 0.75,
  shutter: 0.76, trailMix: 0.74, bloom: 0.73, lampMist: 0.81, signalPower: 0.69, tubePower: 0.69,
  riverWidth: 0.19, riverSpeed: 0.37, timeScale: 0.56, macroRatio: 0.08, fStop: 0.38,
  filterMix: 0.79, glitch: 0.74, tintWaterAmount: 0.75, syrupAir: 0.78, keyColor: 0.78,
  fillColor: 0.78, rimColor: 0.78, ventCount: 0.67, boilRate: 0.82,
  sunlight: 0.37, ambient: 0.34, skyPower: 0.36, keyPower: 0.47, fillPower: 0.47, rimPower: 0.47,
  moon: 0.39, planet: 0.29, lunarRadius: 0.28, worldPower: 0.37, flame: 0.47, firePower: 0.49,
  magmaHeat: 0.5, outfallFlow: 0.54, liquidMix: 0.72, orbRadius: 0.34, orbWidth: 0.41, orbHeight: 0.36,
  shardSpread: 0.62, shardGlow: 0.62, shardSpill: 0.54, metalRough: 0.58,
  orbitTrap: 0.82, orbitWidth: 0.79, orbitBands: 0.73, orbitHold: 0.59, orbitLight: 0.63, orbitLens: 0.72,
  cityFog: 0.79, demoMix: 0.76, amplitude: 0.72, shardPower: 0.65, orbPulse: 0.84, vapor: 0.77,
  tunnelTwist: 0.78, lattice: 0.82, pulse: 0.82, cloudCover: 0.73, pulseAmount: 0.78,
  flight: 0.81, wingbeat: 0.75, swimSpeed: 0.76, flyGlow: 0.77, batSpeed: 0.78, flySpeed: 0.75, glitterGain: 0.78,
  audioCutoff: 0.72, audioReverb: 0.63, audioGrainSize: 0.59, audioCycle: 0.53,
}

// Speed is signed on these controls. Turn up a retrograde motion in
// its original direction. Pulling back slows it without stopping it.
const signedRates = new Set<Parameter>([
  'whirlSpeed', 'rate', 'demoRate', 'pulseRate', 'veilSpeed', 'cloudSpeed',
  'checkerSpin', 'toastSpeed', 'saverRate', 'saverSpin', 'codeSpeed', 'diagramSpeed',
])

export function reversedStroke(key: Parameter, home: number) {
  return key === 'orbX' ? home > 0 : signedRates.has(key) && home < 0
}

function scale(s: Settings, key: Parameter, amount: number) {
  if (signedRates.has(key) && s[key]) amount = Math.min(amount, Math.abs(s[key]) * 0.78)
  if (reversedStroke(key, s[key])) return -amount
  // With stepped shading a sun crossing the arch can erase the top
  // contour. Hold it to the side of the opening as the sky brightens.
  if (s.look === 'Guild classic' && (key === 'sun' || key === 'sunlight' || key === 'shafts' || key === 'sunRadius'))
    amount *= 0.46
  // A two-level display turns the city walls and their fog the same grey.
  // Keep five steps per channel in the factory scene as the facets harden.
  if (key === 'vrQuant') amount = Math.max(amount, -Math.max(1, s.vrQuant - 5))
  // In the parameter plane, pan along the shore of the set. A centred
  // zoom into the interior loses all the fine bands and washes out the fall.
  if (s.orbitPlane) {
    if (key === 'orbitX') amount *= s.orbitFold ? 0.58 : 0.16
    if (key === 'orbitY') amount *= 0.56
    if (key === 'orbitLight') amount *= 0.25
    if (key === 'orbitHold') amount *= 0.27
    if (key === 'julia') amount *= 0.39
  }
  const ratio = relative[key]
  if (ratio && s[key] > 0) return Math.sign(amount) * Math.min(Math.abs(amount), ratio * s[key])
  if (key === 'warp' && s.space === 'Vortex') return amount * 0.66
  if (key === 'orbitX' || key === 'orbitY') return amount * 2 ** -s.orbitZoom
  if (key === 'temperature') return Math.min(amount, (s.temperature - s.boilingPoint) * 0.58)
  return amount
}

export type Link = readonly [Parameter, number, number?]
export type MacroRecipe = readonly [string, ...Link[]]

export function macroRecipes(s: Settings): readonly MacroRecipe[] {
  const plan = factoryLayout(s) ?? improvise(s)
  const sound = voice(s, plan)
  return plan.map((id, index): MacroRecipe => {
    const [label, ...strokes]: Gesture = gestures[id]
    if (sound && index === sound[0]) {
      const [, ...links] = sound
      strokes.push(...links)
    }
    if (index === 7) strokes.push(['audioCutoff', 6800, 1.16], ['audioReverb', 17, 1.42])
    const links = strokes.map(([key, amount, curve = 1]): Link => {
      const [, min, max] = controls[key]
      return [key, scale(s, key, amount) / (max - min), curve]
    })
    return [label, ...links]
  })
}
