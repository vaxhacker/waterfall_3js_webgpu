import type { Family, Fire, MoteAir } from '@waterfallsim/studio/scene/mote-air'
import { moteSources } from '@waterfallsim/studio/scene/motes'
import { worksRunning } from '@waterfallsim/studio/scene/headworks-design'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'
import type { Quench } from '@waterfallsim/studio/scene/steam'

/** What a layer rises from. Open air needs nothing else in the scene. */
export type MoteSource = 'Falls' | 'Air' | 'Fire'

function layer<K extends Parameter>(
  id: Family, name: string, source: MoteSource, amount: K, unit: string, keys: readonly Parameter[],
) {
  return { id, name, source, amount, unit, keys }
}
const flakes = ['ashSize', 'ashFall', 'ashFlutter', 'ashLight'] as const

/** The eight layers of the particle renderer, grouped by source. `amount`
 * sets how many there are and `keys` shape them. The two kinds of ash share
 * the look of a flake. */
export const moteLayers = [
  layer('mist', 'Impact mist', 'Falls', 'impactMist', 'billows',
    ['mistRise', 'mistFan', 'mistLife', 'mistTwist', 'mistSize', 'mistAspect', 'mistSoftness', 'mistOpacity']),
  layer('fog', 'Ground fog', 'Air', 'groundFog', 'wisps',
    ['fogX', 'fogZ', 'fogRadius', 'fogHeight', 'fogSize', 'fogDepth', 'fogSpeed', 'fogOpacity']),
  layer('ash', 'Falling ash', 'Air', 'ash', 'flakes', flakes),
  layer('pollen', 'Pollen', 'Air', 'pollen', 'grains', ['pollenSize', 'pollenFall', 'pollenLight', 'pollenHue']),
  layer('flies', 'Fireflies', 'Air', 'fireflies', 'insects', ['flySize', 'flySpeed', 'flyGlow', 'flyBlink']),
  layer('glitter', 'Glitter', 'Air', 'glitter', 'flakes',
    ['glitterSize', 'glitterFall', 'glitterSpin', 'glitterHue', 'glitterSpread', 'glitterGain', 'glitterStars',
      'glitterDrift', 'glitterReach', 'glitterHeight', 'glitterZ']),
  layer('fireAsh', 'Campfire ash', 'Fire', 'fireAsh', 'flakes', flakes),
  layer('embers', 'Embers', 'Fire', 'cinders', 'embers',
    ['emberLife', 'emberLift', 'emberSpread', 'emberCurl', 'emberSize', 'emberTrail', 'emberGlow', 'emberBurst']),
] as const
export type MoteLayer = (typeof moteLayers)[number]
export const airKeys = ['moteWind', 'moteTurbulence', 'moteSeed'] as const satisfies readonly Parameter[]
export const moteKeys: readonly Parameter[] = [
  ...new Set([...moteLayers.flatMap(({ amount, keys }): readonly Parameter[] => [amount, ...keys]), ...airKeys]),
]
/** The layer that shows a setting. Shared flake settings stay with whichever
 * ash is already selected. */
export function layerFor(key: string, current?: Family) {
  const shows = ({ amount, keys }: MoteLayer) => amount === key || (keys as readonly string[]).includes(key)
  return moteLayers.find((item) => item.id === current && shows(item)) ?? moteLayers.find(shows)
}

export interface LayerReading {
  readonly id: Family
  /** The amount set for the scene, before anything can stop it. */
  readonly configured: number
  /** Particles with some opacity at this moment. */
  readonly live: number
  readonly state: 'closed' | 'blocked' | 'fading' | 'live'
  /** Why nothing new appears, in two words and in a sentence, and the
   * setting that decides it. */
  readonly cause?: string
  readonly hint?: string
  readonly field?: Parameter | 'fire'
}

type Obstacle = Pick<LayerReading, 'cause' | 'hint' | 'field'>
/** Name the first condition that keeps a layer from releasing anything. */
function obstacle(id: Family, s: Settings, sim: { quench: Quench }): Obstacle | undefined {
  const { impact, chutes, frozen } = moteSources(s, sim)
  if (id === 'fog' && !s.fogOpacity)
    return { cause: 'opacity zero', hint: 'Fog opacity is zero, so the bank is invisible.', field: 'fogOpacity' }
  if (id === 'mist') {
    if (!s.mistOpacity) return { cause: 'opacity zero', hint: 'Mist opacity is zero, so the plume is invisible.', field: 'mistOpacity' }
    if (frozen) return { cause: 'falls frozen', hint: 'The falls are frozen solid. Nothing strikes the pool.', field: 'freeze' }
    if (!impact && !chutes) return worksRunning(s)
      ? { cause: 'gate shut', hint: 'No water passes the HEADWORKS gate, so nothing strikes the pool.', field: 'worksGate' }
      : { cause: 'falls stopped', hint: 'Flow rate is zero, so nothing strikes the pool.', field: 'flow' }
  }
  if (id === 'embers' || id === 'fireAsh') {
    if (!s.fire) return { cause: 'fire off', hint: 'The campfire is switched off.', field: 'fire' }
    if (sim.quench.out) return { cause: 'fire doused', hint: 'The fire is doused. What had already risen fades as it cools.', field: 'fire' }
  }
  return undefined
}

/** `authored` holds what the row's own control says. `s` is what plays now,
 * after modulation. The renderer reports no counts, so these come from the
 * rules it is given and each particle's own opacity. */
export function readLayers(authored: Settings, s: Settings, air: MoteAir, quench?: Fire): readonly LayerReading[] {
  const sim = { quench: (quench ?? { out: false, steam: 0, age: 0, wet: 0 }) as Quench }
  return moteLayers.map(({ id, amount }): LayerReading => {
    const configured = Math.round(authored[amount])
    const live = air.aloft(id)
    if (!Math.round(s[amount])) return { id, configured, live, state: 'closed' }
    const reason = obstacle(id, s, sim)
    if (reason) return { id, configured, live, state: live ? 'fading' : 'blocked', ...reason }
    if (live) return { id, configured, live, state: 'live' }
    return id === 'mist'
      ? { id, configured, live, state: 'blocked', cause: 'no water landing', hint: 'The next surge has not reached the pool.', field: 'flow' }
      : { id, configured, live, state: 'blocked', cause: 'logs soaked', hint: 'The logs are too wet to throw anything. They dry on their own.', field: 'fire' }
  })
}
