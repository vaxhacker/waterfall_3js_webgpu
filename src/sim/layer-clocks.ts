import { shareOf } from '@waterfallsim/studio/scene/liquid-mix'
import { clockBlock, inBlocks } from '@waterfallsim/studio/scene/long-clock'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { syrupShare } from '@waterfallsim/studio/scene/syrup'
import { whirlField } from '@waterfallsim/studio/scene/whirlpool'

/** The clocks of a picture: the flights and the seconds of the falling water,
 * the flights of beads of liquid metal, the flights of the splash, the seconds
 * at the lip and the time of the scene. */
const names = ['flights', 'seconds', 'beads', 'splash', 'lip', 'scene'] as const
export type FallClocks = Record<(typeof names)[number], number>
/** How much of each clock a layer counts. */
type Rates = Partial<FallClocks>
const times = (rates: Rates, by: number) =>
  Object.fromEntries(Object.entries(rates).map(([name, rate]) => [name, rate * by])) as Rates

/** A layer whose clock the shader works with. `within` names the layer that the
 * shader starts from, and `by` its factor there. The pool counts up. In the
 * sheet, a place is where the water is, less what has gone by. */
interface Layer { rates: Rates, by: number, within?: string | undefined, up: boolean }
const layer = (rates: Rates, by = 1, within?: string, up = false): Layer => ({ rates, by, within, up })

/** One size of the clumps against the next. */
const clumpMarks = 2 ** 1.0704

/** Layers of the water that a setting makes faster or slower: the larger the
 * folds, the fewer of them pass. The place of a fold is how far it has come, a
 * sum over the time of the scene. The setting times the clock is another place,
 * and in a scene that was open for a day the smallest move of the setting would
 * throw thousands of folds past. The shader cannot look back, so the sums are
 * made here. The order of `shader` is that of the names in common.wgsl. */
export function waterLayers(s: Settings, photoreal: boolean) {
  const syrup = syrupShare(s), thick = Math.log10(1 + s.viscosity), size = s.fallScale
  // The threads of a photographed sheet are drawn in flights, all else in seconds.
  const threads = photoreal && shareOf(s, 'Water') + shareOf(s, 'Liquid metal') + shareOf(s, 'Oil') > 0
  const mesh = { seconds: 1 - syrup, flights: 1.61 * syrup }
  const sheet = threads ? { beads: 1.18 * (1 - syrup), flights: 1.61 * syrup } : mesh
  const travel = s.travel * s.eddies / (1 + .57 * thick)
  const pool = { scene: travel * (1 - syrup), splash: 1.61 * travel * syrup }
  const on = (name: 'mesh' | 'sheet', by: number) => layer(times(name === 'mesh' ? mesh : sheet, by), by, name)
  const crust = 2 ** ((50 - s.magmaPlate) / 32)
  const shader = {
    mesh: layer(mesh),
    meshFolds: on('mesh', 1 / size),
    meshBends: on('mesh', 1 / Math.max(.49, size)),
    meshWave: on('mesh', 7 + 4 / (1 + .64 * thick)),
    sheet: layer(sheet),
    gas: on('sheet', .27 / Math.max(.0003, s.syrupBubble * .001)),
    crust: on('sheet', crust),
    grit: on('sheet', 1 / s.sandGrain),
    coils: layer({ flights: s.syrupCoils }, s.syrupCoils),
    meltClumps: layer({ seconds: 1 / s.frothSize }, 1 / s.frothSize),
    meltCrust: layer({ seconds: crust }, crust),
    rings: layer({ lip: s.foamDrift }, s.foamDrift, undefined, true),
    lavaCrawl: layer({ scene: s.fluidity }, s.fluidity, undefined, true),
    lake: layer({ scene: s.travel * s.eddies }, s.travel * s.eddies, undefined, true),
  }
  // Which of the fixed sizes the clumps of a tall fall have, see realOctave in real-shape.wgsl.
  const height = Math.min(500, Math.max(6.4, s.realHeight))
  const clumps = Math.floor(.5 + .9343 * Math.log2((height / 60) ** .3 / s.realClumpSize))
  /** Layers that every pixel looks up, see `sheetPatterns` and `poolPatterns`. */
  const pixels = {
    water: { flights: 1 },
    sheet,
    clumps: times(sheet, 1 / s.frothSize),
    folds: times(sheet, 1 / size),
    packets: times(sheet, 1 / size / s.cellScale),
    combs: { flights: 1 / Math.max(.62, Math.sqrt(size)) },
    ridges: { flights: 1 / Math.max(.57, size) },
    marks: { flights: clumpMarks ** clumps },
    pool,
    current: times(pool, .49 + 3.9 * s.current),
    // Grains share the wrinkle field but can lag or stop independently.
    grainAcross: times(pool, s.diveDrift),
    grainAlong: times(pool, s.diveDrift * (.49 + 3.9 * s.current)),
    grainFall: { scene: s.diveDrift },
    caustic: { scene: s.causticPace },
    // The broad foam arms follow the outer current. The shader adds
    // local shear around this angle over a short, bounded interval.
    whirl: { scene: .38 * whirlField(s).speed / s.whirlRadius },
    plunge: { scene: 6.5 * s.travel * s.rippleRate / s.rippleBands },
  } satisfies Record<string, Rates>
  // Splashes, drips and films, which fall by their weight, see weightTime in common.wgsl.
  const weight = { scene: Math.sqrt(s.gravity / 9.81) }
  return { shader, pixels, clumps, weight }
}
export type WaterLayers = ReturnType<typeof waterLayers>

/** The patterns of the falling sheet, each with its layer and with how many cells
 * of the noise pass in one unit of it. The numbers are those of the shaders, and
 * tests/layer-clocks.test.mjs compares them. The order is that of the names in
 * common.wgsl. A pixel looks up some twenty of them, so it gets each place ready. */
export const sheetPatterns = {
  swirl: ['sheet', 1.74 * 1.94],
  strands: ['sheet', 1.74 * 2.54],
  fine: ['sheet', 1.74 * 7.75],
  lumps: ['sheet', 1.74 * 1.04],
  striae: ['sheet', 1.74 * .8],
  wisps: ['sheet', 1.74 * 3.2],
  front: ['clumps', 1.74 * 4.62],
  turbulence: ['clumps', 1.74 * 4.62 * 1.82],
  bubbles: ['clumps', 1.74 * 4.62 * 3.11],
  face: ['folds', 1.74 * 3.84],
  pockets: ['folds', 1.74 * 3.84 * 1.54],
  filaments: ['folds', 1.74 * 3.84 * 2.41],
  granules: ['folds', 1.74 * 3.84 * 12],
  airCells: ['folds', 1.74 * 3.84 * 9.7],
  needles: ['folds', 1.74 * 3.84 * 1.38],
  eddies: ['packets', 1.74 * 3.84 * 2.13],
  comb: ['combs', 3.18],
  ridge: ['ridges', 5.26],
  ridgeCurl: ['ridges', 5.26 * 1.94],
  beading: ['water', 61],
  braids: ['water', 61 * 3.14],
  drifts: ['water', 6.5],
  column: ['water', .23],
  columnEdges: ['water', .41],
  lanes: ['water', 1.9],
  laneThreads: ['water', 4.3],
  frays: ['water', 111],
  bundles: ['water', 13],
  largeClumps: ['marks', 28],
  smallClumps: ['marks', 28 * clumpMarks],
} as const satisfies Record<string, readonly [layer: keyof WaterLayers['pixels'], cells: number]>
/** The noise repeats after 512 cells. Finer copies of it that a pattern adds have
 * two decimals in their scale, so all of them come round again after this many. */
export const patternRound = 51200

/** The same for the pool. While the water, and the current down it, go one unit
 * each, so many cells of a pattern pass across the pool and so many down it. */
const wrinkled = (by: number) => [[.33 * by, 0], [0, -by]] as const
export const poolPatterns = {
  wrinkles: wrinkled(1),
  crossWrinkles: [[.7, -1.3], [.7 + 1.3 * .33, 0]],
  churn: wrinkled(1.3),
  bubbling: wrinkled(5.3),
  rafts: wrinkled(2.57),
  foamCells: wrinkled(6.5),
  glints: [[-1.8, 0], [-1.8, 0]],
} as const satisfies Record<string, readonly (readonly [water: number, current: number])[]>
const withoutRounds = (place: number) => place - patternRound * Math.round(place / patternRound)

/** The sums, for one picture after the other. */
export class LayerClocks {
  private before?: { rates: Record<string, Rates>, clocks: FallClocks }
  /** How far each layer is from its setting times its clock. It stays at zero
   * until a setting moves, and a scene that nobody touches looks as it did. */
  private apart: Record<string, number> = {}
  /** What the shaders get, for the layers and for the patterns. A layer has two
   * numbers: what the shader has to add to the place it works out, over whole
   * blocks of 512, and those blocks. It has already taken off what the clocks and
   * the layer before it are over their own blocks. A pattern has its place. `kept`
   * has the sum of a layer that is made elsewhere. */
  follow({ shader, pixels, clumps, weight }: WaterLayers, clocks: FallClocks, kept: { coils?: number } = {}) {
    const { before, apart: past } = this
    const rates: Record<string, Rates> = {}, apart: Record<string, number> = {}, over: Record<string, number> = {}
    const keep = (name: string, now: Rates) => {
      let off = past[name] ?? 0
      for (const clock of names) {
        const rate = now[clock] ?? 0, last = before?.rates[name]?.[clock] ?? 0
        if (before && rate !== last) off -= (rate - last) * before.clocks[clock]
      }
      rates[name] = now
      apart[name] = off
      return off
    }
    const shifts = Object.entries(shader).flatMap(([name, { rates: own, by, within, up }]) => {
      let whole = 0
      for (const clock of names) if (own[clock]) whole += own[clock] * clockBlock * inBlocks(clocks[clock])[1]
      const taken = within ? by * over[within]! : 0
      const sum = keep(name, own), [rest, blocks] = inBlocks((name === 'coils' && kept.coils !== undefined ? kept.coils : sum) + whole - taken)
      over[name] = taken + rest
      return up ? [rest, blocks] : [-rest, -blocks]
    })
    const come = Object.fromEntries(Object.entries(pixels).map(([name, own]: [string, Rates]) => {
      // Clumps change in steps, and the small ones of one step are the large ones of
      // the next. Both have to be in the same place then, so they get no sum.
      let place = name === 'marks' ? 0 : keep(`pixels ${name}`, own)
      for (const clock of names) if (own[clock]) place += own[clock] * clocks[clock]
      return [name, place]
    }))
    const places = Object.values(sheetPatterns).map(([name, cells]) => {
      return withoutRounds(-cells * come[name]!)
    })
    const pool = Object.values(poolPatterns).flatMap((pattern) => pattern.map(([water, current]) => withoutRounds(water * come.pool! + current * come.current!)))
    const fallen = keep('weight', weight) + weight.scene * clocks.scene
    this.before = { rates, clocks }
    this.apart = apart
    // Where the bends of the current start over, twice in a unit of its water, and the turn of the waves around the foot.
    return { shifts, places: [...places, clumps, (come.whirl ?? 0) % (2 * Math.PI)], pool: [...pool, .5 * come.pool! % 1, come.plunge! % (2 * Math.PI)],
      submerged: [withoutRounds(.33 * come.grainAcross!) / 8, (-.028 * come.grainFall!) % 64,
        withoutRounds(-come.grainAlong!) / 8, come.caustic!],
      weight: [weight.scene, fallen, ...inBlocks(fallen)] as const }
  }
  fork() {
    return Object.assign(new LayerClocks(), this)
  }
}
