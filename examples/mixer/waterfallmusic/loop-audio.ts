// Play a part of a rendered sound over and over, without a click at the seam.
//
// Devices are rendered for the whole song, so every place in the song sounds the
// same with and without a loop range. A loop is a cut out of
// that render. The audio device repeats the cut itself, so it stays in time in
// a background tab too. Where the sound at the end of the cut does not meet the
// sound at its start, a crossfade over the last milliseconds joins them. It ends
// on the loop start, so an attack on the first beat keeps its full edge.

import type { PerformanceClock, StepRange } from '@waterfallmusic/sdk/loop-clock'

/** One player to start. Times are absolute, offsets are seconds in the buffer. */
export interface LoopTake {
  readonly buffer: AudioBuffer
  readonly at: number
  readonly offset: number
  readonly loop?: { readonly from: number; readonly to: number }
  readonly until?: number
  /** This is the sound of a drone that is up, see `Timeline.blend`. */
  readonly risen?: boolean | undefined
}
/** Give a player its sound. That can copy the samples, so do it before the clock is read.
 * The caller connects it and closes it. */
export function loadTake(source: AudioBufferSourceNode, { buffer, loop }: LoopTake) {
  source.buffer = buffer
  if (!loop) return
  source.loop = true
  source.loopStart = loop.from
  source.loopEnd = loop.to
}
/** Start it at `from`, or later if its own time is later. What it missed until then is left
 * out, so that it stays in time with the song. */
export function playTake(source: AudioBufferSourceNode, take: LoopTake, from: number) {
  const { loop, until } = take
  const at = Math.max(take.at, from)
  let offset = take.offset + (at - take.at)
  // The intro plays once, even if a delayed start missed several turns.
  if (loop && offset >= loop.to) offset = loop.from + ((offset - loop.from) % (loop.to - loop.from))
  source.start(at, offset)
  if (until !== undefined) source.stop(until)
}

/** A render of the song from its start, in seconds. It is silent past its end,
 * unless it goes on by repeating `repeat`. */
export interface Timeline {
  readonly buffer: AudioBuffer
  /** First attack in each returning step, in seconds. A held pad opens
   * the whole step, including its lead-in. Infinity leaves a rest.
   * For a whole-song trip each additional lap appends its own steps. */
  readonly returning?: readonly number[] | undefined
  readonly repeat?: { readonly from: number; readonly to: number } | undefined
  /** Set for a drone: the seconds in which it goes over to another place of its own sound.
   * It rises in its first pass and then stays up. A range therefore repeats the pass that
   * repeats, and not the rise. */
  readonly blend?: number | undefined
  /** The drone that plays now is up already. */
  readonly risen?: boolean | undefined
}
/** Seconds from the rise to the same place in the pass that repeats. */
const lasting = ({ blend, repeat }: Timeline) => (blend && repeat ? repeat.from : 0)

// Long enough to hide a step in a bass note, short enough to miss the last
// attack before the seam: 5 ms is a tenth of a sixteenth at 300 BPM.
const fadeSeconds = 0.005

/** The levels of two sounds that change places, the one that comes and the one that goes.
 * `up` runs from 0 to 1. Together they stay as loud as they are: two that are `alike` add
 * up in a straight line, and two that have nothing in common, at 0, add up in power. */
export function crossLevels(up: number, alike: number): readonly [number, number] {
  const down = 1 - up
  if (alike === 1) return [up, down]
  const level = 1 / Math.sqrt(up * up + down * down + 2 * up * down * alike)
  return [up * level, down * level]
}
/** How alike two sounds of one length are, from −1 to 1. Silence is like nothing. */
export function likeness(a: readonly Float32Array[], b: readonly Float32Array[]) {
  let [both, one, other] = [0, 0, 0]
  for (const [side, x] of a.entries()) {
    const y = b[side]!
    for (let i = 0; i < x.length; i++) {
      const p = x[i]!
      const q = y[i]!
      both += p * q
      one += p * p
      other += q * q
    }
  }
  return one && other ? both / Math.sqrt(one * other) : 0
}

/** Copy frames of the song into `result`, starting at `first`. */
function copySong(
  source: Float32Array,
  repeat: Timeline['repeat'],
  rate: number,
  first: number,
  result: Float32Array,
) {
  for (let done = Math.max(0, -first); done < result.length; ) {
    const frame = first + done
    let at = frame
    let count = result.length - done
    if (repeat) {
      const from = repeat.from * rate
      // Often not a whole number of frames, so count laps before rounding.
      const span = (repeat.to - repeat.from) * rate
      const lap = Math.max(0, Math.floor((frame - from) / span))
      at -= Math.ceil(lap * span)
      count = Math.min(count, Math.max(1, Math.ceil(from + (lap + 1) * span) - frame))
    }
    result.set(source.subarray(at, at + count), done)
    done += count
  }
}
/** What a chain of players plays in the next `length` frames, as they would play it: round
 * the end of a loop, and on from one player to the next. */
export function hearTakes(takes: readonly LoopTake[], time: number, length: number) {
  const sides = [new Float32Array(length), new Float32Array(length)]
  for (const { buffer, at, offset, loop, until = Infinity } of takes) {
    const { sampleRate: rate } = buffer
    const from = Math.max(0, Math.round((at - time) * rate))
    const to = Math.min(length, Math.round((until - time) * rate))
    if (from >= to) continue
    const first = Math.round((offset + Math.max(0, time - at)) * rate)
    for (const [side, heard] of sides.entries()) {
      copySong(buffer.getChannelData(side), loop, rate, first, heard.subarray(from, to))
    }
  }
  return sides
}

// Join one forward slice to the next. Take the lead-in to an attack
// from the incoming slice, so its first sample is never faded out.
function splice(
  source: Float32Array,
  repeat: Timeline['repeat'],
  rate: number,
  first: number,
  result: Float32Array,
  next: number,
  ahead: Float32Array,
  opens = 0,
  quietLead = false,
  drone = false,
) {
  const skip = Math.max(0, Math.round(opens * rate) - first)
  if (skip < result.length) copySong(source, repeat, rate, first + skip, result.subarray(skip))
  const fade = Math.min(ahead.length - 2, result.length >> 1)
  ahead.fill(0)
  if (!quietLead) copySong(source, repeat, rate, next - fade, ahead)
  const join = result.length - fade
  const alike = drone ? Math.max(0, likeness([result.subarray(join)], [ahead])) : 1
  for (let i = 0; i < fade; i++) {
    const [comes, goes] = crossLevels((i + 1) / fade, alike)
    result[join + i] = result[join + i]! * goes + ahead[i]! * comes
  }
  return ahead.subarray(fade, fade + 2)
}

/** Copy the song from `from` to `to` and lead its end over to what comes just
 * before `next`, the place where the song goes on. All in seconds. */
export function cutLoop({ buffer, repeat, blend }: Timeline, from: number, to: number, next: number) {
  const { sampleRate: rate, numberOfChannels } = buffer
  const first = Math.floor(from * rate)
  const frames = Math.max(1, Math.round(to * rate) - first)
  // A loop end between two samples reads one frame past it.
  const spare = 2
  const cut = new AudioBuffer({ numberOfChannels, length: frames + spare, sampleRate: rate })
  const fade = Math.min(Math.round((blend || fadeSeconds) * rate), frames >> 1)
  const ahead = new Float32Array(fade + spare)
  for (let side = 0; side < numberOfChannels; side++) {
    const source = buffer.getChannelData(side)
    const result = cut.getChannelData(side)
    const tail = splice(
      source,
      repeat,
      rate,
      first,
      result.subarray(0, frames),
      Math.round(next * rate),
      ahead,
      0,
      false,
      !!blend,
    )
    result.set(tail, frames)
  }
  return { buffer: cut, base: first / rate }
}

/** How a round trip reads the song. Over the whole song it can play some laps `once` before
 * the one that it repeats. Otherwise it stays in the pass that repeats, which is `later` by so
 * many seconds. A drone that still rises does that on its way into the trip, see loopTakes. */
function tripOf(timeline: Timeline, { start, length }: StepRange, tick: number) {
  const { repeat, returning, risen } = timeline
  const whole = !start && repeat && Math.abs(repeat.to - repeat.from - length * tick) < 1e-9
  const once = whole && returning?.length ? Math.floor((returning.length - 1) / length) : 0
  return { once, later: once && !risen ? 0 : lasting(timeline) }
}
/** Assemble a single cycle on the audio device. Play each returning
 * sixteenth in its original direction, including its swing and attacks.
 * Round absolute frame positions only, so a non-integer tick never drifts. */
function roundTrip(timeline: Timeline, range: StepRange, tick: number) {
  const { buffer, repeat, returning } = timeline
  const { start, length } = range
  const { sampleRate: rate, numberOfChannels } = buffer
  const frame = (step: number) => Math.round(step * tick * rate)
  const { once, later } = tripOf(timeline, range, tick)
  const read = (step: number) => frame(step) + Math.round(later * rate)
  const opens = (step: number) => returning && returning[step]! + later
  const period = 2 * (length - 1)
  const end = (once + 1) * period
  const cut = new AudioBuffer({ numberOfChannels, length: frame(end) + 2, sampleRate: rate })
  const ahead = new Float32Array(Math.round(fadeSeconds * rate) + 2)
  for (let side = 0; side < numberOfChannels; side++) {
    const source = buffer.getChannelData(side)
    const result = cut.getChannelData(side)
    for (let lap = 0; lap <= once; lap++) {
      const base = start + lap * length
      const at = lap * period
      const turn = base + length - 2
      // Preserve the forward leg intact, then copy each returning step.
      splice(
        source,
        repeat,
        rate,
        read(base),
        result.subarray(frame(at), frame(at + length)),
        read(turn),
        ahead,
        0,
        !!returning?.[turn],
      )
      for (let i = length; i < period; i++) {
        const step = base + period - i
        const last = i === period - 1
        const next = last && lap < once ? base + length : step - 1
        const tail = splice(
          source,
          repeat,
          rate,
          read(step),
          result.subarray(frame(at + i), frame(at + i + 1)),
          read(next),
          ahead,
          opens(step),
          !last && !!returning?.[next],
        )
        if (last && lap === once) result.set(tail, frame(end))
      }
    }
  }
  return { buffer: cut, loop: { from: once * period * tick, to: end * tick } }
}

/** Keep at most the most recent cut of each immutable playback buffer. A
 * transport can do the copying before choosing its start time. Standalone
 * calls to loopTakes still read any edits to the supplied samples. */
export class RoundTrips {
  private readonly cuts = new WeakMap<AudioBuffer, { key: string; trip: ReturnType<typeof roundTrip> }>()
  forward(timeline: Timeline, from: number, to: number) {
    const { buffer, repeat } = timeline
    const start = from + lasting(timeline)
    const end = to + lasting(timeline)
    const key = ['forward', start, end, repeat?.from, repeat?.to].join(',')
    const previous = this.cuts.get(buffer)
    if (previous?.key === key) return previous.trip
    const cut = cutLoop(timeline, start, end, start)
    const trip = { buffer: cut.buffer, loop: { from: start - cut.base, to: end - cut.base } }
    this.cuts.set(buffer, { key, trip })
    return trip
  }
  get(timeline: Timeline, range: StepRange, tick: number) {
    const { buffer, repeat } = timeline
    const { later } = tripOf(timeline, range, tick)
    const key = [
      range.start,
      range.length,
      tick,
      repeat?.from,
      repeat?.to,
      later,
      timeline.returning?.join(),
    ].join(',')
    const previous = this.cuts.get(buffer)
    if (previous?.key === key) return previous.trip
    const trip = roundTrip(timeline, range, tick)
    this.cuts.set(buffer, { key, trip })
    return trip
  }
}

function leadInto(
  timeline: Timeline,
  at: number,
  place: number,
  end: number,
  start: number,
  turn: LoopTake,
): LoopTake[] {
  const jump = turn.at
  // Never copy minutes of lead-in on the booked audio clock. Before
  // the range the samples are already contiguous. Behind it only the
  // final seam needs a copy, with room for splice's full crossfade.
  const { buffer, repeat, risen } = timeline
  const direct = Math.min(buffer.duration, repeat?.to ?? Infinity)
  if (end === start && end <= direct) return [{ buffer, at, offset: place, until: jump, risen }, turn]
  const rate = buffer.sampleRate
  const fade = timeline.blend || fadeSeconds
  const seam = (Math.round(end * rate) - 2 * Math.round(fade * rate) - 1) / rate
  const split = seam > place && seam <= direct ? seam : place
  const lead = cutLoop(timeline, split, end, start)
  const enter = at + (split - place)
  const tail = { buffer: lead.buffer, at: enter, offset: split - lead.base, until: jump, risen }
  if (split === place) return [tail, turn]
  return [{ buffer, at, offset: place, until: enter, risen }, tail, turn]
}

// In seconds. The cut is copied while the song plays, which takes 0.3 ms, and 4 ms the first time.
const lingering = 4
/** A drone that has just its first pass, and has to go on past the end of that. It repeats the
 * last seconds, in which it is up, until the pass that repeats has been rendered. */
export function lingerTakes(
  { buffer, blend }: Pick<Timeline, 'buffer' | 'blend'>,
  at: number,
  place: number,
  end: number,
): LoopTake[] {
  const from = Math.max(end / 2, end - lingering)
  const cut = cutLoop({ buffer, blend }, from, end, from)
  const loop = { from: from - cut.base, to: end - cut.base }
  const round = { buffer: cut.buffer, loop, risen: true }
  if (place >= from) return [{ ...round, at, offset: place - cut.base }]
  const enter = at + from - place
  return [
    { buffer, at, offset: place, until: enter },
    { ...round, at: enter, offset: loop.from },
  ]
}

/** The players for one sound, from `at` on. `tick` is a sixteenth in seconds. */
export function loopTakes(
  timeline: Timeline,
  { origin, loop }: PerformanceClock,
  tick: number,
  at: number,
  trips?: RoundTrips,
): LoopTake[] {
  if (!loop?.jumps) throw RangeError('This song does not jump')
  const elapsed = (at - origin) / tick
  const run = loop.stretch(loop.passAt(elapsed))
  const place = Math.max(0, loop.at(elapsed) * tick)
  const later = lasting(timeline)
  if (loop.bounce) {
    const { start, length } = loop.bounce
    const stop = start + length
    const trip = trips?.get(timeline, loop.bounce, tick) ?? roundTrip(timeline, loop.bounce, tick)
    const phase = loop.at(elapsed) - start
    const here = timeline.risen ? later : 0
    /** Play through to `end`, and go on from `next` of the song, so many steps into the trip. */
    const enter = (end: number, next: number, steps: number) => {
      const turn = { ...trip, at: origin + (run.shift + end) * tick, offset: steps * tick }
      return leadInto(timeline, at, place + here, end * tick + here, next * tick + later, turn)
    }
    // A cue outside the range plays through to its start or the song end.
    if (phase < 0) return enter(start, start, 0)
    if (run.to > stop) return enter(run.to, start, 0)
    // A drone rises on the way to the first turn, and is up from there on.
    if (later > here && !trip.loop.from && !run.returning) return enter(stop, stop - 2, length)
    const offset = run.returning ? phase + 2 * (stop - run.to) : phase
    const lead = Math.min(trip.loop.from, loop.tripAt(run.pass) * (trip.loop.to - trip.loop.from))
    return [{ ...trip, at, offset: lead + offset * tick, risen: timeline.risen || undefined }]
  }
  // Every later run is the range itself.
  const { from, to } = loop.stretch(run.pass + 1)
  const start = from * tick
  const end = to * tick
  if (later) {
    const { risen } = timeline
    const cut = (trips ?? new RoundTrips()).forward(timeline, start, end)
    if (risen && place >= start && run.to === to)
      return [{ ...cut, at, offset: place - start + cut.loop.from, risen }]
    // A drone that still rises plays on to the jump, and is up from there on.
    const here = risen ? later : 0
    const jump = origin + (run.shift + run.to) * tick
    const turn = { ...cut, at: jump, offset: cut.loop.from, risen: true }
    return leadInto(timeline, at, place + here, run.to * tick + here, start + later, turn)
  }
  if (trips && run.to === to) {
    if (place >= start) {
      const cut = trips.forward(timeline, start, end)
      return [{ ...cut, at, offset: place - start + cut.loop.from }]
    }
    // The source is contiguous up to the cut. Don't copy the entire lead-in
    // after choosing the clock. A repeated source still uses the splice below.
    if (start <= Math.min(timeline.buffer.duration, timeline.repeat?.to ?? Infinity)) {
      const enter = origin + (run.shift + from) * tick
      const cut = trips.forward(timeline, start, end)
      return [
        { buffer: timeline.buffer, at, offset: place, until: enter },
        { ...cut, at: enter, offset: cut.loop.from },
      ]
    }
  }
  if (run.to === to) {
    // The song reaches the loop end from here, perhaps from before its start.
    const { buffer, base } = cutLoop(timeline, Math.min(place, start), end, start)
    return [{ buffer, at, offset: place - base, loop: { from: start - base, to: end - base } }]
  }
  const jump = origin + (run.shift + run.to) * tick
  if (trips) {
    const cut = trips.forward(timeline, start, end)
    return leadInto(timeline, at, place, run.to * tick, start, { ...cut, at: jump, offset: cut.loop.from })
  }
  const lead = cutLoop(timeline, place, run.to * tick, start)
  const cut = cutLoop(timeline, start, end, start)
  return [
    { buffer: lead.buffer, at, offset: place - lead.base, until: jump },
    {
      buffer: cut.buffer,
      at: jump,
      offset: start - cut.base,
      loop: { from: start - cut.base, to: end - cut.base },
    },
  ]
}
