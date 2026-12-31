import { collisions, type CollisionRegion, type CollisionView } from '@waterfallsim/sdk/audio/eq-collision'
import { averageSpectrum, fitBands, matchCurve, type SpectrumLevels } from '@waterfallsim/sdk/audio/eq-match'
import { isLinearPhase, matchedEngine } from '@waterfallsim/sdk/audio/mastering'
import { bandID, bands, eqKey, outputEQDefaults, type EQField, type EQScope, type Tuning } from '@waterfallsim/sdk/audio/eq/bands'

const columns = 512
/** Seconds of sound on both channels before their balance means something. */
const enough = 3
/** Seconds without a reading until the clash goes out. */
const stale = .5
const firstLinear = 2, firstMatchedLinear = 6
const types = { peaking: 0, lowshelf: 1, highshelf: 2 } as const

/** The dials that give one channel the balance of another. They replace the
 * first curve. Loudness stays as it is. */
export function matchTuning(source: SpectrumLevels, reference: SpectrumLevels, rate: number, engine: number) {
  const list = fitBands(matchCurve(source, reference), { rate, bands: bands.length })
  const patch: Partial<Tuning<'audio'>> = {}
  const set = (field: EQField, value: number) => { patch[eqKey('audio', field)] = value }
  // The bands are fitted on the analog curve. Pick the engine that follows it
  // and keep the phase the player chose. The three linear ones are in the same order.
  const now = Math.round(engine)
  set('Engine', now > matchedEngine ? now : isLinearPhase(now) ? now + firstMatchedLinear - firstLinear : matchedEngine)
  for (const field of ['Mode', 'LowCut', 'HighCut', 'Scale', 'Adaptive', 'Mix'] as const)
    set(field, outputEQDefaults[eqKey('audio', field)])
  for (const [i, { id }] of bands.entries()) {
    const slot = bandID(0, id), band = list[i]
    for (const field of ['On', 'Type', 'Hz', 'Gain', 'Q', 'Range'] as const)
      set(`${slot}${field}`, outputEQDefaults[eqKey('audio', `${slot}${field}`)])
    if (!band) continue
    set(`${slot}On`, 1)
    set(`${slot}Type`, types[band.type])
    set(`${slot}Hz`, Math.round(band.hz))
    set(`${slot}Gain`, Math.round(band.gain * 100) / 100)
    set(`${slot}Q`, Math.round(band.q * 100) / 100)
  }
  return patch
}

/** Listen to two channels side by side while a view is open. Match compares
 * this channel before its EQ with what the other one plays. The clash is
 * between the sounds that reach the mix, so it clears up as you cut. */
export function compareEQ(mine: EQScope, theirs: EQScope) {
  const readers = [mine.open(true), mine.open(false), theirs.open(false)] as const
  const bins = readers.map(() => new Float32Array(columns))
  const before = averageSpectrum(columns), reference = averageSpectrum(columns)
  let view: CollisionView | undefined
  let idle = 0, checked = 0, shared = false
  const heard = () => Math.min(before.read().seconds, reference.read().seconds)
  return {
    /** Call it a few times a second with the time since the last call. */
    read(seconds: number): readonly CollisionRegion[] {
      if (!readers.every((reader, i) => reader.read(bins[i]))) {
        idle += seconds
        if (idle > stale) view = undefined
        return view?.regions ?? []
      }
      idle = 0
      before.add(bins[0]!, seconds)
      reference.add(bins[2]!, seconds)
      view = collisions(bins[1]!, bins[2]!, { previous: view, seconds })
      return view.regions
    },
    get ready() {
      const seconds = heard()
      // Two sounds that never meet in one range have no balance to compare.
      if (seconds >= enough && (seconds > checked + 1 || (!shared && !checked))) {
        checked = seconds
        shared = matchCurve(before.read().levels, reference.read().levels).weight.some(value => value > 0)
      }
      return shared
    },
    match: (rate: number, engine: number) => matchTuning(before.read().levels, reference.read().levels, rate, engine),
    close() { for (const reader of readers) reader.close() },
  }
}
