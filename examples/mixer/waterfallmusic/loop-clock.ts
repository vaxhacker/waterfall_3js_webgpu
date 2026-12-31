// The one answer to "where in the song are we now?" while a part of it repeats.
//
// Every sound source counts from the same start on the audio clock. While the
// whole song repeats, that time and the place in the song only differ by whole
// laps. With a loop range the song runs up to the end of the range and jumps
// back to its start. Rendered audio, MIDI, strip gates, the rack, recordings,
// the ruler and the metronome all ask this clock, so they jump together.
//
// All numbers are sixteenths of the straight grid, before swing. A range starts
// and ends on one, so its edges are whole numbers and never drift.

/** A part of the song, in sixteenths. */
export interface StepRange {
  readonly start: number
  readonly length: number
}

/** One run through the song without a jump. Elapsed time minus `shift` is the
 * place in the song, from `from` to `to`. */
export interface Stretch {
  /** Counts up with every jump. */
  readonly pass: number
  readonly shift: number
  /** Where playback began or last jumped. An edit can move `from` ahead of it. */
  readonly since: number
  readonly from: number
  readonly to: number
}
/** The part of a run that lies in one lap of the score. Its places count from
 * the start of that lap. */
export interface Piece {
  /** Names the notes of this piece. No other piece has the same number. */
  readonly id: number
  readonly shift: number
  readonly from: number
  readonly to: number
  /** The lap of the score to read. A note can be delayed into a later one. */
  readonly lap: number
  /** The song jumps to `from`, or away at `to`. */
  readonly opens: boolean
  readonly ends: boolean
}

// Two sums that reach the same sixteenth can differ in the last digits. This is
// under a tenth of a microsecond at the slowest tempo, far below one sample.
const epsilon = 1e-7

export function checkedRange(range: StepRange): StepRange {
  const { start, length } = range
  if (
    !Number.isSafeInteger(start) ||
    start < 0 ||
    !Number.isSafeInteger(length) ||
    length < 1 ||
    !Number.isSafeInteger(start + length)
  )
    throw RangeError('Choose a loop start and length in whole sixteenths.')
  return { start, length }
}

/** The part of the wanted range that the song has now. Undefined means the whole
 * song: nothing was chosen, or an edit left nothing of the choice. The wish stays
 * with the owner, so it comes back when the song grows again. */
export function fittedRange(range: StepRange | undefined, song: number): StepRange | undefined {
  if (!range || range.start >= song) return
  const length = Math.min(range.length, song - range.start)
  return length === song ? undefined : { start: range.start, length }
}

export class LoopClock {
  /** Counts the changes, so a source knows when to plan again. */
  version = 0
  private range: StepRange | undefined
  private whole = false
  // The run that is on now, and the elapsed time at which it jumps.
  private pass = 0
  private shift = 0
  private since: number
  private until = Infinity

  /** `song` is the length of the song and `from` the place where it starts. */
  constructor(
    range: StepRange | undefined,
    private song: number,
    private from: number,
  ) {
    this.since = from
    if (range) this.enter(range)
  }
  /** Whether a part of the song repeats. */
  get jumps() {
    return !!this.range && !this.whole
  }
  /** Whether time and place still differ by whole songs only. */
  get straight() {
    return !this.range
  }
  /** For a source that counts laps itself: the elapsed time at which its lap 0
   * would have begun. It moves when a range is dropped while the song plays. */
  get lapsFrom() {
    return this.shift - this.pass * this.song
  }
  private enter(range: StepRange) {
    this.range = range
    this.whole = range.length === this.song
    // A start behind the range plays the rest of the song before it loops.
    const end = range.start + range.length
    this.until = this.shift + (this.from < end - epsilon ? end : this.song)
  }
  /** Follow a new range, or a song that became longer or shorter by whole bars,
   * from here on. What sounds now goes on undisturbed. */
  change(range: StepRange | undefined, elapsed: number, song = this.song) {
    if (!range && !this.range) {
      this.song = song
      return
    }
    const now = Math.max(this.from + this.shift, elapsed)
    if (this.range) {
      const run = this.stretch(this.passAt(now))
      this.pass = run.pass
      // The bars after a new, earlier end are gone. Go on in the same place of
      // the bar.
      this.shift = run.shift + Math.floor((now - run.shift + epsilon) / song) * song
      // Moving the brace edits the future. Keep the part already heard.
      this.since = Math.max(0, run.since + run.shift - this.shift)
    } else {
      this.pass = Math.floor((now + epsilon) / song)
      this.shift = this.pass * song
      this.since = Math.max(0, this.since - this.shift)
    }
    this.song = song
    this.from = Math.max(0, now - this.shift)
    // When the song repeats as a whole again, keep counting by jumps. This
    // performance is no longer a whole number of laps old.
    this.enter(range ?? { start: 0, length: this.song })
    this.version++
  }
  /** How often the song has jumped at this moment. */
  passAt(elapsed: number) {
    if (!this.range || elapsed < this.until - epsilon) return this.pass
    return this.pass + 1 + Math.floor((elapsed - this.until + epsilon) / this.range.length)
  }
  /** The place in the song. */
  at(elapsed: number) {
    if (!this.range) return elapsed
    const { shift, from } = this.stretch(this.passAt(elapsed))
    return Math.max(from, elapsed - shift)
  }
  stretch(pass: number): Stretch {
    const { range } = this
    if (!range || pass <= this.pass)
      return {
        pass: this.pass,
        shift: this.shift,
        since: this.since,
        from: this.from,
        to: this.until - this.shift,
      }
    const opens = this.until + (pass - this.pass - 1) * range.length
    return {
      pass,
      shift: opens - range.start,
      since: range.start,
      from: range.start,
      to: range.start + range.length,
    }
  }
  /** What a whole step of the performance reads: the step of the song, the lap
   * of the score and the name of that lap, as in a piece. */
  read(count: number, score: number) {
    if (!this.range || this.whole) {
      const step = count - this.lapsFrom
      const lap = Math.floor(step / score)
      return { step, lap, id: lap }
    }
    const { pass, shift } = this.stretch(this.passAt(count))
    const step = count - shift
    const lap = Math.floor(step / score)
    return { step, lap, id: pass * Math.round(this.song / score) + lap }
  }
  /** The same run, cut at the laps of a score that is shorter than the song. */
  *pieces(pass: number, score: number): Generator<Piece> {
    const run = this.stretch(pass)
    const laps = Math.round(this.song / score)
    const first = Math.floor((run.from + epsilon) / score)
    for (let lap = first; lap * score < run.to - epsilon; lap++) {
      const base = lap * score
      yield {
        id: run.pass * laps + lap,
        shift: run.shift + base,
        from: Math.max(0, run.from - base),
        to: Math.min(score, run.to - base),
        // A song that repeats as a whole passes its own end, and picks up the
        // notes that were delayed past it. A range starts over each time.
        lap: this.whole ? run.pass * laps + lap : lap,
        opens: !this.whole && lap === first,
        ends: !this.whole && base + score > run.to - epsilon,
      }
    }
  }
}

/** When a performance started, in absolute seconds of the audio device. */
export interface PerformanceClock {
  /** The moment at which the place in the song would have been 0. */
  readonly origin: number
  readonly loop?: LoopClock | undefined
}
/** What the clock needs to know of a score. Its seconds are one whole lap. */
interface Timed {
  readonly tempo: number
  readonly length: number
  readonly bars: number
  readonly seconds: number
}
/** The part of one lap that sounds. `base` is the absolute time of the start of
 * that lap, `from` and `to` are seconds of the score. */
export interface SoundingLap extends Omit<Piece, 'shift'> {
  readonly base: number
}

/** The place in the song at this moment, in seconds. While the whole song repeats
 * it runs on past the end, and the reader takes whole laps off. */
export function songTime({ origin, loop }: PerformanceClock, { tempo }: Pick<Timed, 'tempo'>, now: number) {
  const elapsed = now - origin
  if (!loop || loop.straight) return elapsed
  if (!loop.jumps) return elapsed - (loop.lapsFrom * 15) / tempo
  return (loop.at((elapsed * tempo) / 15) * 15) / tempo
}

/** Every lap, or piece of one, that sounds between two moments, both included. */
export function* soundingLaps(
  { origin, loop }: PerformanceClock,
  score: Timed,
  from: number,
  until: number,
): Generator<SoundingLap> {
  const span = score.seconds
  // A nanosecond, below one sample. The same edge can come out of two sums.
  const edge = 1e-9
  if (!loop || loop.straight) {
    const first = Math.floor((from - origin + edge) / span)
    // Past this a count stops counting, and the loop below would never end.
    if (!Number.isSafeInteger(first)) throw RangeError('Song time out of range')
    for (let lap = first; origin + lap * span <= until + edge; lap++)
      yield { id: lap, lap, base: origin + lap * span, from: 0, to: span, opens: false, ends: false }
    return
  }
  const tick = 15 / score.tempo
  const steps = score.length * score.bars
  for (let pass = loop.passAt((from - origin) / tick); ; pass++)
    for (const piece of loop.pieces(pass, steps)) {
      const base = origin + piece.shift * tick
      const to = piece.to * tick
      if (base + to < from - edge) continue
      if (base + piece.from * tick > until + edge) return
      const { id, lap, opens, ends } = piece
      yield { id, lap, base, from: piece.from * tick, to, opens, ends }
    }
}

/** The one of them that sounds now. */
export function soundingLap(clock: PerformanceClock, score: Timed, now: number): SoundingLap {
  let last: SoundingLap | undefined
  // On an edge both sides are in reach. The later one is the one that starts.
  for (const lap of soundingLaps(clock, score, now, now)) last = lap
  if (!last) throw RangeError('No song at this time')
  return last
}
