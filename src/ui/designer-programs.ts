import { directionRecipes } from '@waterfallsim/studio/scene/cascade'
import { ribbonRecipes } from '@waterfallsim/studio/scene/designer'
import { riverFlow, riverSurface, riverVelocity } from '@waterfallsim/studio/scene/environment'
import { readLipPlan } from '@waterfallsim/studio/scene/lip-plan'
import { lipBlocked } from '@waterfallsim/studio/scene/lip-rapids'
import { shareOf } from '@waterfallsim/studio/scene/liquid-mix'
import { nozzle, type Nozzle } from '@waterfallsim/studio/scene/nozzle'
import { slideBlocked, slideIdles } from '@waterfallsim/studio/scene/rock-slide'
import { sceneBase } from '@waterfallsim/studio/scene/scene-base'
import { defaults, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'

// This is also the search index, in faceplate order. A program can only
// touch controls on this instrument. A nozzle can only change its own jets.
export const mainDials = ['flow', 'fallDirection', 'reach', 'breakup'] as const
export const designerBanks = {
  Shape: ['lip', 'fallWaist', 'fallFocus', 'fallFlare', 'fallSpread', 'fallStrength'],
  Rapids: ['lipRocks', 'lipFoam'],
  Ribbons: [
    'fallBands',
    'fallGap',
    'fallPleat',
    'fallGather',
    'fallIrregularity',
    'fallNotch',
    'fallFray',
    'fallTrickle',
  ],
  Path: ['fallBend', 'fallArch', 'fallWave', 'fallTwist', 'fallFlutter'],
  Pulse: ['pulse', 'attack', 'hold', 'decay', 'fallSmoothing', 'fallDelay'],
  Nozzle: ['laminar', 'laminarReach', 'laminarRipple', 'sputter', 'sputterHz', 'sputterDuty', 'sputterDrift'],
  Spray: ['jetSpray', 'jetRelease', 'jetSpeed', 'jetAim', 'jetLift', 'jetCone', 'jetAspect', 'jetRim'],
  Course: ['slideDrop', 'slideBend', 'slideFinish', 'slideSplit'],
  Rock: ['slideRun', 'slideSteps', 'slideLedge', 'slideRound', 'slideBulge', 'slideCut', 'slideGather', 'slideBeds'],
} as const satisfies Record<string, readonly Parameter[]>

export type DesignerBank = keyof typeof designerBanks
export const designerKeys = ['waterfallShape', ...mainDials, ...Object.values(designerBanks).flat(), 'lipPlan'] as const
export type DesignerDial = Exclude<(typeof designerKeys)[number], 'waterfallShape' | 'lipPlan'>

/** Match openWater and the two foam sources in falls.wgsl. A river can
 * still be moving when its own foam or the local whitewater is off. */
export function lipStream(s: Settings) {
  const speed = s.riverEnabled ? riverVelocity(s) : s.fallDirection
  const still = !shareOf(s, 'Water') ? 'No water' : s.freeze >= 94 ? 'Frozen'
    : !speed || riverFlow(s) <= .01 ? 'No flow' : ''
  const foam = s.riverEnabled ? riverSurface(s)[2] : s.foam / 100
  return { speed, still, foam }
}

/** A room or pool can replace the land, including the rock under the falls. */
export function rockBlock(s: Settings) {
  const base = sceneBase(s)
  if (base === 'gallery') return 'Liminal replaces the land. Choose Fit to banks to use rock steps.'
  if (base === 'pool') return 'Riveria replaces the land. Choose Fit to banks to use rock steps.'
  return slideBlocked(s)
}

export function rockIdle(key: DesignerDial, s: Settings, blocked = rockBlock(s)) {
  if (blocked) return blocked
  if (key !== 'slideRun' && !s.slideRun) return 'Raise Slope above 0 m to add rock steps.'
  return key === 'slideLedge' && s.slideSteps < 2 ? 'Set Steps to 2 or more to adjust Ledge depth.' : ''
}

/** Why a dial changes nothing right now. */
export function designerIdle(key: DesignerDial, s: Settings, bands: number, gap: number) {
  if (key === 'lipFoam') {
    const blocked = lipBlocked(s)
    if (blocked || !s.lipRocks) return blocked || 'Lip rocks 0%'
    if (!readLipPlan(s.lipPlan).some(r => r.height)) return 'No raised rocks'
    const { still, foam } = lipStream(s)
    return still || (foam ? '' : s.riverEnabled && !s.riverLinked ? 'River foam 0%' : 'Foam 0%')
  }
  if (key === 'lipRocks') return lipBlocked(s)
  if (key.startsWith('slide')) return rockIdle(key, s)
  if (slideIdles(key, s)) return 'On rock'
  if (key === 'laminarReach' || key === 'laminarRipple') return !s.laminar ? 'Laminar 0%' : ''
  if (key === 'sputterHz' || key === 'sputterDuty' || key === 'sputterDrift')
    return !s.sputter ? 'Sputter 0%' : ''
  if (key.startsWith('jet') && key !== 'jetSpray') return !s.jetSpray ? 'Spray 0%' : ''
  if (key === 'attack' || key === 'hold' || key === 'decay') return !s.pulse ? 'Depth 0%' : ''
  if (key === 'fallGap' && bands === 1) return '1 ribbon'
  if (!gap && ['fallIrregularity', 'fallNotch', 'fallFray', 'fallTrickle'].includes(key)) return 'Gap closed'
  if (key === 'fallNotch' && !s.fallIrregularity && !s.fallTrickle) return 'Even'
  return ''
}
type Design = Pick<Settings, (typeof designerKeys)[number]>

const initial = Object.fromEntries(designerKeys.map((key) => [key, defaults[key]])) as Design
const design = (patch: Partial<Design>): Design => ({ ...initial, ...patch })
const jet = (patch: Partial<Nozzle>): Nozzle => ({ ...nozzle.defaults, ...patch })

export const nozzlePrograms = {
  Open: jet({}),
  'Optical glass': jet({ laminar: 100, laminarReach: 100, laminarRipple: 7 }),
  'Silk fringe': jet({
    laminar: 92,
    laminarReach: 48,
    laminarRipple: 91,
    jetSpray: 33,
    jetRelease: 51,
    jetSpeed: 2.2,
    jetLift: -42,
    jetCone: 72,
    jetAspect: 8,
  }),
  'Pearl string': jet({
    laminar: 98,
    laminarReach: 78,
    laminarRipple: 87,
    sputter: 100,
    sputterHz: 4,
    sputterDuty: 29,
    sputterDrift: 0,
  }),
  'Broken pump': jet({
    sputter: 94,
    sputterHz: 2.48,
    sputterDuty: 37,
    sputterDrift: 98,
    jetSpray: 57,
    jetLift: 38,
    jetAim: -48,
    jetCone: 57,
    jetAspect: 85,
  }),
  'Brass comb': jet({
    laminar: 76,
    laminarReach: 84,
    sputter: 64,
    sputterHz: 6.4,
    sputterDuty: 64,
    sputterDrift: 4,
    jetSpray: 82,
    jetSpeed: 5,
    jetCone: 76,
    jetAspect: 3,
    jetLift: 6,
  }),
  'Mist halo': jet({
    jetSpray: 93,
    jetRelease: 21,
    jetSpeed: 3.85,
    jetLift: 7,
    jetCone: 76,
    jetAspect: 94,
    jetRim: 96,
  }),
  Crosswind: jet({
    jetSpray: 85,
    jetRelease: 19,
    jetSpeed: 4.2,
    jetAim: 78,
    jetLift: 16,
    jetCone: 15,
    jetAspect: 76,
    jetRim: 47,
  }),
  Peacock: jet({
    laminar: 76,
    laminarReach: 42,
    jetSpray: 100,
    jetRelease: 72,
    jetSpeed: 8.1,
    jetLift: 67,
    jetCone: 70,
    jetAspect: 12,
    jetRim: 30,
  }),
  Fireworks: jet({
    sputter: 100,
    sputterHz: 1.5,
    sputterDuty: 23,
    sputterDrift: 9,
    jetSpray: 100,
    jetRelease: 63,
    jetSpeed: 8.8,
    jetLift: 70,
    jetCone: 30,
    jetAspect: 94,
    jetRim: 78,
  }),
}

// Landscapes inspire the flow alone. Water chemistry, terrain, lighting,
// camera, transport, routes and the user's other instruments stay intact.
export const waterfallPrograms = {
  Natural: initial,
  'Rocky rapids': design({
    lipRocks: 92, lip: 1.35, flow: 15.7, reach: 1.15, breakup: 1.14, fallGather: 100, fallFlutter: 1.12,
  }),
  'Tumpak Sewu': design({
    waterfallShape: 'Horseshoe',
    ...ribbonRecipes['Silk rain'],
    flow: 13.8,
    fallBands: 10,
    fallGap: 15,
    fallPleat: 0.19,
    fallTrickle: 56,
    fallIrregularity: 82,
    fallWaist: 0.83,
    fallFlare: 0.94,
    fallFlutter: 0.83,
    fallSpread: 0.26,
    reach: 0.82,
    lip: 1.34,
    pulse: 12,
  }),
  'Angel mist': design({
    waterfallShape: 'Horsetail',
    lip: 0.63,
    reach: 1.34,
    flow: 8.4,
    fallFocus: 31,
    fallFlare: 1.8,
    fallFlutter: 1.58,
    fallSpread: 0.67,
    fallWave: -0.35,
    fallBend: 0.59,
    breakup: 1.82,
    pulse: 35,
    laminar: 82,
    laminarReach: 24,
    jetSpray: 68,
    jetRelease: 42,
    jetSpeed: 2.9,
    jetLift: -3,
    jetAim: -53,
    jetCone: 69,
    jetAspect: 66,
  }),
  'Asik springs': design({
    waterfallShape: 'Curtain',
    ...ribbonRecipes['Worn lip'],
    flow: 5.7,
    fallBands: 8,
    fallGap: 15,
    fallTrickle: 31,
    fallSpread: 0.37,
    fallGather: 24,
    fallStrength: 83,
    reach: 0.72,
    lip: 1.51,
    fallPleat: 0.22,
    fallFlutter: 1.31,
    sputter: 55,
    sputterHz: 3.12,
    sputterDrift: 94,
  }),
  'Baatara plunge': design({
    waterfallShape: 'Latourell',
    flow: 12.7,
    lip: 0.6,
    fallSpread: -0.15,
    fallFocus: 57,
    fallBend: -0.21,
    fallArch: 0.34,
    fallFlare: 1.42,
    laminar: 87,
    laminarReach: 68,
    laminarRipple: 57,
    jetSpray: 30,
    jetRelease: 82,
    jetSpeed: 2.75,
    jetCone: 64,
  }),
  'Glacial seep': design({
    waterfallShape: 'Veil',
    ...ribbonRecipes['Rock cleft'],
    flow: 1.8,
    reach: 0.54,
    lip: 0.92,
    fallDirection: 0.38,
    fallFlutter: 0.22,
    fallSpread: -0.36,
    breakup: 0.16,
    pulse: 76,
    attack: 2,
    hold: 0.15,
    decay: 3.25,
    laminar: 82,
    laminarRipple: 65,
    sputter: 49,
    sputterHz: 0.49,
    sputterDrift: 64,
  }),
  Niagara: design({
    waterfallShape: 'Horseshoe',
    flow: 22.2,
    lip: 1.16,
    pulse: 4,
    fallFlutter: 0.51,
    fallSpread: 0.06,
    fallPleat: 0.04,
    jetSpray: 85,
    jetRelease: 88,
    jetLift: 59,
    jetAspect: 91,
    jetSpeed: 6.8,
    jetCone: 75,
  }),
  Victoria: design({
    waterfallShape: 'Victoria',
    flow: 20.4,
    lip: 1.52,
    pulse: 9,
    fallGap: 16,
    fallIrregularity: 88,
    fallFray: 98,
    fallSpread: -0.05,
    breakup: 1.62,
    fallFlutter: 0.9,
    jetSpray: 89,
    jetRelease: 78,
    jetSpeed: 5.65,
    jetLift: 73,
    jetAspect: 76,
    jetCone: 66,
  }),
  'Glass helix': design({
    waterfallShape: 'Corkscrew',
    ...nozzlePrograms['Optical glass'],
    flow: 14.3,
    pulse: 0,
    lip: 1.23,
    breakup: 0.19,
    reach: 1.18,
    fallFlare: 1.24,
    fallGap: 5,
  }),
  Counterflow: design({
    waterfallShape: 'Split fan',
    ...directionRecipes.Upstream,
    ...nozzlePrograms['Pearl string'],
    lip: 0.89,
    fallTwist: -52,
    fallArch: 0.58,
    fallFocus: 51,
    pulse: 8,
    fallSpread: 0.34,
    fallSmoothing: 0.015,
  }),
  'Fountain pen': design({
    waterfallShape: 'Serpentine',
    ...nozzlePrograms.Crosswind,
    flow: 8.2,
    fallFocus: 43,
    fallSpread: 0.27,
    fallTwist: 162,
    fallDirection: 0.7,
    pulse: 52,
  }),
  'Silk bell': design({
    waterfallShape: 'Bell',
    ...nozzlePrograms['Silk fringe'],
    flow: 12.3,
    lip: 0.98,
    fallFocus: 58,
    fallWaist: 0.4,
    fallFlutter: 0.41,
    fallBands: 8,
    fallGap: -21,
    fallPleat: 0.18,
  }),
  'Pulse engine': design({
    waterfallShape: 'Hourglass',
    ...nozzlePrograms.Fireworks,
    flow: 14.6,
    pulse: 79,
    attack: 0.2,
    hold: 0.35,
    decay: 0.8,
    fallSmoothing: 0.01,
    fallDelay: 1,
    fallSpread: 0.58,
    fallFocus: 54,
  }),
  // Water over the sandstone of Lake Superior's south shore.
  'Granite slide': design({
    slideRun: 8, slideDrop: 2.52, slideSteps: 1, slideRound: .32, slideGather: .1, slideBeds: 0, lip: .9, flow: 3.2,
  }),
  'Split gorge': design({
    slideRun: 6.4, slideSteps: 3, slideLedge: .76, slideBend: -1.2, slideSplit: .85, slideFinish: .6, slideGather: .75, lip: 1.15,
  }),
  'Sable steps': design({ slideRun: 3.2, slideSteps: 3, slideLedge: .6, slideRound: .55, slideGather: .55, lip: .95 }),
  'Bridalveil fan': design({
    slideRun: 4.2, slideSteps: 1, slideRound: .3, slideBulge: .6, slideCut: .5, slideGather: -.6, lip: .2, flow: 4.6,
  }),
  'Chapel slide': design({ slideRun: 5, slideSteps: 2, slideLedge: .15, slideRound: .4, slideGather: -.3, slideBeds: .35, lip: .5 }),
  'Mosquito steps': design({
    slideRun: 2, slideSteps: 5, slideLedge: .8, slideRound: .12, slideGather: -.1, slideBeds: .4, lip: 1.5, flow: 7.2,
  }),
} satisfies Record<string, Design>
