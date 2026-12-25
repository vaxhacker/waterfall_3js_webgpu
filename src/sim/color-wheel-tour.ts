/**
 * Twelve scenes around the color circle, from red over yellow, green, blue and
 * violet back to red. Synesthesia plays the picture of each one. The key goes
 * round with the colors: every stop is a fifth above the one before it, so the
 * twelfth leads home to the first.
 */
import { sweepSettings } from './color-sweep'
import { mixerBuses, mixKey } from './mixer'
import { once } from './once'
import { defaults, preset, presets, type Parameter, type Settings } from './settings'
import type { Bus } from './strip-catalog'
import { choosePlayer } from './sweep-players'
import type { Cue, Tour } from './tours'

const tempo = 84
const bar = 240 / tempo
/** Two passes of the line in each direction, then one bar into the next stop. */
const bars = 8

/** Only the water and the instrument that follows the colors are heard. The
 * others are muted, not removed, because pictures can move to their rhythm. */
const audible: Record<string, Bus> = { steel: 'Steel', koto: 'Sankyoku' }
const water: readonly Bus[] = ['Falls', 'Field']

/** `loudWater` turns a fall down by so many dB where it would cover the notes. */
function stop(scene: string, root: number, player: 'steel' | 'koto', loudWater = 0): Cue {
  const index = presets.findIndex(({ name }) => name === scene)
  if (index < 0) throw Error(`Unknown color wheel scene ${scene}`)
  const resolved = once(() => {
    const base: Settings = { ...preset(index), intro: 0, audioRoot: root, audioTempo: tempo, tempo }
    for (const { id } of mixerBuses) base[mixKey(id, 'Mute')] = id === audible[player] || water.includes(id) ? 0 : 1
    base.audioMixFallsDry -= loudWater
    // Both instruments start as they are in the box, whatever the scene had
    // them do, and nothing but the colors moves them.
    const mine = (key: string) => /^audio(Steel|Sankyoku)/.test(key)
    for (const key of (Object.keys(defaults) as Parameter[]).filter(mine)) base[key] = defaults[key]
    base.routes = Object.fromEntries(Object.entries(base.routes).filter(([key]) => !mine(key)))
    return {
      ...base,
      ...choosePlayer(base, player),
      ...sweepSettings.defaults,
      sweepPath: 'There and back',
    } satisfies Settings
  })
  return {
    scene,
    keepVolume: true,
    mode: 'Soft morph',
    hold: (bars - 1) * bar,
    out: bar / 2,
    in: bar / 2,
    feather: 92,
    warp: 6,
    get settings() { return resolved() },
  }
}

export const colorWheel: Tour = {
  name: 'Once Around the Color Wheel',
  loop: true,
  cues: [
    stop('The Wrong Floor', 131, 'steel'),
    stop('Ribbon Candy, Still Warm', 98, 'steel'),
    stop('Solar Disc', 147, 'steel', 7),
    stop('Acid Test No. 5', 110, 'koto'),
    stop('Trouble in Paradise', 165, 'koto', 10),
    stop('Mint Condition', 123, 'koto'),
    stop('The Other Side of the Lilies', 92, 'koto'),
    stop('Ice Cathedral', 139, 'steel'),
    stop('Rinse Until Blue', 104, 'steel'),
    stop('Last Call at the Spillway', 156, 'steel'),
    stop('Each Skip a Lantern', 117, 'koto'),
    stop('The Red Sacrament', 87, 'koto'),
  ],
}
