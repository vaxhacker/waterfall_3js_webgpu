import { gestures, type Gesture, type GestureId } from './macro-gestures'
import { arrangement, layouts, type Layout } from './macro-layouts'
import { players, type Player } from './macro-players'
import { controls, defaults, presets, type Parameter, type Settings } from './settings'

// The recipe editor, short links and crossfader all work with plain settings.
// Recognise the composition from its public controls, even after a round trip.
// A title or index in a private side table would lose the bank on a copy.
const sceneFields = [
  'terrainSeed', 'frameYaw', 'region', 'backdrop', 'sky', 'liquid', 'look', 'filter',
  'waterfallShape', 'pattern', 'demo', 'space', 'weather', 'fire', 'autoSkip', 'riverEnabled', 'foliage',
  'orbCount', 'planetType', 'moonType', 'pourLocked', 'dyeEnabled',
] as const

// A hand edit can dim the light or thin the flock without changing the
// composition. Removing its subject entirely calls for a new arrangement.
const subjects = [
  'flow', 'liquidMix', 'freeze', 'macroRatio', 'orbSatellites', 'julia', 'orbitPlane', 'orbitFold',
  'orbitCubic', 'planet', 'moon', 'rings', 'shardCount', 'birds', 'bats', 'fish', 'rays', 'jellies',
  'fungi', 'palms', 'pines', 'barrelCount', 'outfallCount', 'glitter', 'ash', 'groundFog', 'pollen',
  'fireflies', 'lightning', 'keyPower', 'fillPower', 'rimPower',
  'palaceHeight', 'wizardHat', 'oreForge', 'tideWheel', 'paletteIndexed', 'patternMix', 'branchCover', 'relicGate',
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
  if (s.julia && !s.juliaBypass) return s.orbitPlane ? 'orbitpan' : 'julia'
  if (s.demo !== 'Off' && !s.demoBypass) return 'demo'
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

// Custom compositions have no authored orchestration. Keep a musical part
// on an appropriate visible gesture, including after a change of subject.
function improvisePlayer(s: Settings, plan: Layout): Partial<Record<GestureId, Player>> {
  const find = (...ids: GestureId[]) => plan.find((id, i) => i < 7 && ids.includes(id))
  const play = (voice: Player, ...ids: GestureId[]) => ({ [find(...ids) ?? plan[1]]: voice })
  if (find('fire', 'barrel', 'lava') && players.fire[0](s)) return play('fire', 'fire', 'barrel', 'lava')
  if (find('birds') && players.macaw[0](s))
    return play(s.audioBirdsong ? 'flock' : s.audioCalls ? 'calls' : 'macaw', 'birds')
  if (find('wind', 'palm', 'grass') && s.audioBirdsong) return play('birds', 'wind', 'palm', 'grass')
  if (s.audioSynth) return play('sweep', 'trap', 'orbitdrop', 'stretchorb', 'pulse', 'pattern')
  if (s.audioChant) return play('chant', 'ritual', 'shardlight', 'spectrum', 'lunar')
  if (s.audioEuclid) return play('accent', 'skip', 'wheel', 'surge', 'shred')
  if (s.audioBeat && s.audioBeat >= s.audioGrains) return play('fills', 'shred', 'surge', 'tear', 'glitter')
  if (s.audioBells && s.audioBells >= s.audioGrains) return play('bells', 'stonewake', 'glitter', 'ripples', 'prismorb')
  if (s.audioChoir > s.audioGrains) return play('choir', 'syrup', 'limb', 'stars', 'moon')
  if (s.audioPad > 1.5 * s.audioGrains) return play('drone', 'twist', 'warp', 'sweep')
  if (s.audioGrains) return play('scatter', 'bubbles', 'slick', 'glitter', 'rain', 'snow', 'etch', 'spray')
  if (players.surge[0](s)) return play('surge', 'white', 'spray', 'flow', 'pool')
  return {}
}

// A six-unit throw is generous on a flood and would turn a thin stream off.
// Preserve a positive operating range on sources, time, optics and lights.
// These limits constrain the factory stops only. Editing stays full-range.
const relative: Partial<Record<Parameter, number>> = {
  paletteAmount: .58,
  bowVeil:.68, bowDiameter:.78, bowRadius:.32, bowHeight:.71, bowSpan:.67,
  flow: 0.57, lip: 0.28, reach: 0.22, fallThickness: 0.56, fallWaist: 0.53, fallFlare: 0.42,
  waveK: 0.72, spray: 0.75, foam: 0.75, ripple: 0.72, swell: 0.85, mist: 0.8, impactMist: 0.72, rain: 0.73,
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
  patternMix:.79, patternRate:.76, dyeDose:.71, dyeWidth:.63, dyePeriod:.74, toneMix:.82,
  audioDrops: 0.59, audioDamping: 0.61, audioDensity: 0.53, audioSongGap: 0.45, audioCricketRate: 0.58,
  audioOrbit: 0.52, audioSwell: 0.83,
  audioCutoff: 0.72, audioTapeBLevel: 0.33, audioGrainSize: 0.59, audioCycle: 0.53,
}

// Speed is signed on these controls. Turn up a retrograde motion in
// its original direction. Pulling back slows it without stopping it.
const signedRates = new Set<Parameter>([
  'whirlSpeed', 'rate', 'demoRate', 'pulseRate', 'veilSpeed', 'cloudSpeed',
  'paletteSpeedA',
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
  const parts = arrangement(plan)?.parts ?? improvisePlayer(s, plan)
  return plan.map((id, index): MacroRecipe => {
    const [label, ...strokes]: Gesture = gestures[id]
    const part = parts[id]
    if (part) {
      const [active, ...links] = players[part]
      if (active(s)) strokes.push(...links)
    }
    if (index === 7) strokes.push(['audioCutoff', 6800, 1.16], ['audioTapeBLevel', 5, 1.42])
    const links = strokes.map(([key, amount, curve = 1]): Link => {
      const [, min, max] = controls[key]
      return [key, scale(s, key, amount) / (max - min), curve]
    })
    return [label, ...links]
  })
}
