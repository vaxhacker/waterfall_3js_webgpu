// The one answer to "where in the song are we now?" while a part of it repeats.
//
// Every sound source counts from the same start on the audio clock. While the
// whole song repeats, that time and the place in the song only differ by whole
// laps. With a loop range the song runs up to the end of the range and jumps
// back to its start. Rendered audio, MIDI, strip gates, the rack and the ruler
// all ask this clock, so they jump together.
//
// All numbers are sixteenths of the straight grid, before swing. A range starts
// and ends on one, so its edges are whole numbers and never drift.

/** Seconds of outgoing audio to book before a synchronous edit can block refills. */
export const renderAhead = 2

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
  /** One sixteenth on the way back. Its attacks still play forwards. */
  readonly returning?: true
  readonly shift: number
  /** Where playback began or last jumped. An edit can move `from` ahead of it. */
  readonly since: number
  readonly from: number
  readonly to: number
}
/** The part of a run that lies in one lap of the score. Its places count from
 * the start of that lap. */
export interface Piece {
  readonly returning?: true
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
  // In Ping-Pong each trip plays the range forwards, then its interior
  // steps in reverse order. A B C D C B repeats with no doubled ends.
  private backSteps = 0
  private returning = false
  private nextForward = 0
  private nextForwardPass = 0

  /** `song` is the length of the song and `from` the place where it starts. */
  constructor(
    range: StepRange | undefined,
    private song: number,
    private from: number,
    private pingPong = false,
  ) {
    this.since = from
    if (range || pingPong) this.enter(range ?? { start: 0, length: song }, false)
  }
  /** Keep the outgoing player's position while a new range is booked. */
  copy(): LoopClock {
    return Object.assign(new LoopClock(undefined, this.song, this.from), this)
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
  /** The range to splice into a repeating round trip for rendered parts. */
  get bounce() {
    return this.backSteps ? this.range : undefined
  }
  private enter(range: StepRange, returning: boolean) {
    this.range = range
    this.backSteps = this.pingPong ? Math.max(0, range.length - 2) : 0
    this.whole = !this.backSteps && range.length === this.song
    const end = range.start + range.length
    const step = Math.floor(this.from + epsilon)
    this.returning = !!this.backSteps && returning && step > range.start && step < end - 1
    // A resize or resume exactly on a return edge can round to just
    // below it. The clock already chose this step. Keep the rendered
    // offset and the rack's first pulse on the same side of the edge.
    if (this.returning) {
      this.from = Math.max(step, this.from)
      this.since = Math.max(step, this.since)
    }
    // A start behind the range plays the rest of the song before it loops.
    // Pausing on the way back resumes the rest of that sixteenth first.
    const behind = this.from >= end - epsilon
    this.until = this.shift + (behind ? this.song : this.returning ? step + 1 : end)
    const back = behind ? 0 : this.returning ? step - range.start - 1 : this.backSteps
    this.nextForward = this.until + back
    this.nextForwardPass = this.pass + 1 + back
  }
  /** Follow a new range, or a song that became longer or shorter by whole bars,
   * from here on. What sounds now goes on undisturbed. */
  change(
    range: StepRange | undefined,
    elapsed: number,
    song = this.song,
    pingPong = this.pingPong,
    returning = false,
  ) {
    this.pingPong = pingPong
    if (!range && !this.range && !pingPong) {
      this.song = song
      return
    }
    const now = Math.max(this.from + this.shift, elapsed)
    if (this.range) {
      const run = this.stretch(this.passAt(now))
      this.pass = run.pass
      returning = !!run.returning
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
    this.enter(range ?? { start: 0, length: this.song }, returning)
    this.version++
  }
  /** How often the song has jumped at this moment. */
  passAt(elapsed: number) {
    if (!this.range || elapsed < this.until - epsilon) return this.pass
    const offset = elapsed - this.nextForward + epsilon
    const period = this.range.length + this.backSteps
    const cycle = Math.floor(offset / period)
    // A forward run is one stretch. Each sixteenth on the way back is
    // another, so gates and voices use their usual seek and tie handling.
    const back = Math.max(0, Math.floor(offset - cycle * period) - this.range.length + 1)
    return this.nextForwardPass + cycle * (1 + this.backSteps) + back
  }
  /** A page lasts through all the returning steps of a round trip. */
  forwardPassAt(elapsed: number) {
    const pass = this.passAt(elapsed)
    if (pass < this.nextForwardPass) return this.pass
    return pass - ((pass - this.nextForwardPass) % (1 + this.backSteps))
  }
  /** The next opening of the range, strictly after the current trip. */
  nextForwardRun(elapsed: number): Stretch {
    if (!this.range) {
      const pass = Math.floor((elapsed + epsilon) / this.song) + 1
      return { pass, shift: pass * this.song, since: 0, from: 0, to: this.song }
    }
    const now = this.forwardPassAt(elapsed)
    return this.stretch(now === this.pass ? this.nextForwardPass : now + 1 + this.backSteps)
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
        ...(this.returning && { returning: true }),
        shift: this.shift,
        since: this.since,
        from: this.from,
        to: this.until - this.shift,
      }
    const offset = pass - this.nextForwardPass
    const cycle = Math.floor(offset / (1 + this.backSteps))
    const back = offset - cycle * (1 + this.backSteps)
    const opens = this.nextForward + cycle * (range.length + this.backSteps)
    if (back) {
      const from = range.start + range.length - 1 - back
      const shift = opens + range.length + back - 1 - from
      return { pass, returning: true, shift, since: from, from, to: from + 1 }
    }
    return {
      pass,
      shift: opens - range.start,
      since: range.start,
      from: range.start,
      to: range.start + range.length,
    }
  }
  /** The return steps still belong to the forward lap just heard. Only
   * crossing the whole song's start advances the delayed-note schedule. */
  tripAt(pass: number) {
    if (this.range?.length !== this.song || !this.backSteps || pass < this.nextForwardPass) return 0
    return 1 + Math.floor((pass - this.nextForwardPass) / (1 + this.backSteps))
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
    const laps = Math.round(this.song / score)
    return { step, lap: this.tripAt(pass) * laps + lap, id: pass * laps + lap }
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
        ...(run.returning && { returning: true }),
        shift: run.shift + base,
        from: Math.max(0, run.from - base),
        to: Math.min(score, run.to - base),
        // A song that repeats as a whole passes its own end, and picks up the
        // notes that were delayed past it. A range starts over each time.
        lap: (this.whole ? run.pass : this.tripAt(run.pass)) * laps + lap,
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
      yield {
        id,
        lap,
        base,
        from: piece.from * tick,
        to,
        opens,
        ends,
        ...(piece.returning && { returning: true }),
      }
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

/** Last piece before a queued page may take over. A reversing clock
 * makes a new piece at every step, but only the next forward trip opens
 * another page. Score laps and ordinary loops keep their usual rule. */
export function recallAfter({ origin, loop }: PerformanceClock, score: Timed, now: number, heard: number) {
  if (!loop?.bounce) return heard
  const next = loop.nextForwardRun(((now - origin) * score.tempo) / 15)
  return loop.read(next.shift + next.from, score.length * score.bars).id - 1
}
