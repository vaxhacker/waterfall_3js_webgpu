import { shareOf } from './liquid-mix'
import { clockBlock, inBlocks } from './long-clock'
import type { Settings } from './settings'
import { syrupShare } from './syrup'

/** The clocks of a picture: the flights and the seconds of the falling water,
 * the flights of beads of liquid metal, the flights of the splash, the seconds
 * at the lip and the time of the scene. */
const names = ['flights', 'seconds', 'beads', 'splash', 'lip', 'scene'] as const
export type FallClocks = Record<(typeof names)[number], number>

/** How much of each clock a layer counts. `within` names the layer that the
 * shader starts from, and `by` its factor there. The pool counts up. In the
 * sheet, a place is where the water is, less what has gone by. */
interface Layer { rates: Partial<FallClocks>, by: number, within?: string | undefined, up: boolean }
const layer = (rates: Partial<FallClocks>, by = 1, within?: string, up = false): Layer => ({ rates, by, within, up })
const times = (rates: Partial<FallClocks>, by: number) =>
  Object.fromEntries(Object.entries(rates).map(([name, rate]) => [name, rate * by])) as Partial<FallClocks>

/** Layers of the water that a setting makes faster or slower: the larger the
 * folds, the fewer of them pass. The place of a fold is how far it has come, a
 * sum over the time of the scene. The setting times the clock is another place,
 * and in a scene that was open for a day the smallest move of the setting would
 * throw thousands of folds past. The shader cannot look back, so the sums are
 * made here. The order is that of the names in common.wgsl. */
export function waterLayers(s: Settings, photoreal: boolean) {
  const syrup = syrupShare(s), thick = Math.log10(1 + s.viscosity), size = s.fallScale
  // The threads of a photographed sheet are drawn in flights, all else in seconds.
  const threads = photoreal && shareOf(s, 'Water') + shareOf(s, 'Liquid metal') + shareOf(s, 'Oil') > 0
  const mesh = { seconds: 1 - syrup, flights: 1.61 * syrup }
  const sheet = threads ? { beads: 1.18 * (1 - syrup), flights: 1.61 * syrup } : mesh
  const travel = s.travel * s.eddies / (1 + .57 * thick)
  const pool = { scene: travel * (1 - syrup), splash: 1.61 * travel * syrup }, current = .49 + 3.9 * s.current
  const on = (name: 'mesh' | 'sheet', by: number) => layer(times(name === 'mesh' ? mesh : sheet, by), by, name)
  return {
    mesh: layer(mesh),
    meshFolds: on('mesh', 1 / size),
    meshBends: on('mesh', 1 / Math.max(.49, size)),
    meshWave: on('mesh', 7 + 4 / (1 + .64 * thick)),
    sheet: layer(sheet),
    folds: on('sheet', 1 / size),
    packets: layer(times(sheet, 1 / size / s.cellScale), 1 / s.cellScale, 'folds'),
    clumps: on('sheet', 1 / s.frothSize),
    gas: on('sheet', .27 / Math.max(.0003, s.syrupBubble * .001)),
    crust: on('sheet', 2 ** ((50 - s.magmaPlate) / 32)),
    grit: on('sheet', 1 / s.sandGrain),
    ridges: layer({ flights: 1 / Math.max(.57, size) }, 1 / Math.max(.57, size)),
    combs: layer({ flights: 1 / Math.max(.62, Math.sqrt(size)) }, 1 / Math.max(.62, Math.sqrt(size))),
    coils: layer({ flights: s.syrupCoils }, s.syrupCoils),
    meltClumps: layer({ seconds: 1 / s.frothSize }, 1 / s.frothSize),
    meltCrust: layer({ seconds: 2 ** ((50 - s.magmaPlate) / 32) }, 2 ** ((50 - s.magmaPlate) / 32)),
    pool: layer(pool, 1, undefined, true),
    current: layer(times(pool, current), current, 'pool', true),
    rings: layer({ lip: s.foamDrift }, s.foamDrift, undefined, true),
  }
}
export type WaterLayer = keyof ReturnType<typeof waterLayers>

/** The sums, for one picture after the other. */
export class LayerClocks {
  private before?: { layers: Record<WaterLayer, Layer>, clocks: FallClocks }
  /** How far each layer is from its setting times its clock. It stays at zero
   * until a setting moves, and a scene that nobody touches looks as it did. */
  private apart: Partial<Record<string, number>> = {}
  /** Two numbers for each layer: what the shader has to add to the place it
   * works out, over whole blocks of 512, and those blocks. It has already taken
   * off what the clocks and the layer before it are over their own blocks. */
  follow(layers: Record<WaterLayer, Layer>, clocks: FallClocks) {
    const { before } = this, over: Partial<Record<string, number>> = {}, apart: Partial<Record<string, number>> = {}
    this.before = { layers, clocks }
    const shifts = Object.entries(layers).flatMap(([name, { rates, by, within, up }]) => {
      let off = this.apart[name] ?? 0, whole = 0
      for (const clock of names) {
        const rate = rates[clock] ?? 0, last = before?.layers[name as WaterLayer].rates[clock] ?? 0
        if (before && rate !== last) off -= (rate - last) * before.clocks[clock]
        if (rate) whole += rate * clockBlock * inBlocks(clocks[clock])[1]
      }
      apart[name] = off
      const taken = within ? by * over[within]! : 0
      const [rest, blocks] = inBlocks(off + whole - taken)
      over[name] = taken + rest
      return up ? [rest, blocks] : [-rest, -blocks]
    })
    this.apart = apart
    return shifts
  }
  fork() {
    return Object.assign(new LayerClocks(), this)
  }
}
