/**
 * Where the music stands on the audio clock, for effects that keep time with
 * it. The mixer says once for each audio context how to ask the scene that
 * leads, so an effect on Master and one on a strip follow the same bar, and
 * nothing is worked out while no effect asks.
 */
export interface ScoreBeat {
  /** Sixteenth notes since the music began. */
  step: number
  /** When that step was due, in seconds of the audio clock. */
  time: number
  /** Length of a sixteenth note. */
  seconds: number
}
interface Source { read: () => ScoreBeat | undefined; last: ScoreBeat | undefined }
const sources = new WeakMap<BaseAudioContext, Source>()

export function keepBeat(ctx: BaseAudioContext, read: Source['read']) {
  sources.set(ctx, { read, last: undefined })
}
/** While the music rests, count on from where it was. Without any music,
 * count from the start of the audio clock at this tempo. */
export function beatOf(ctx: BaseAudioContext, tempo: number): ScoreBeat {
  const source = sources.get(ctx)
  if (!source) return { step: 0, time: 0, seconds: 15 / tempo }
  // A sixteenth is 60/(4 BPM) seconds. After a 60 BPM reading, silence still gives
  // .25 s even if a caller supplies 120. That .125 s fallback only applies before
  // the first reading for this source.
  source.last = source.read() ?? source.last
  return source.last ?? { step: 0, time: 0, seconds: 15 / tempo }
}
