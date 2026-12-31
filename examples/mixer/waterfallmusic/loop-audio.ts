// Play a part of a rendered sound over and over, without a click at the seam.
//
// Devices and recordings are rendered for the whole song, so every place in the
// song sounds the same with and without a loop range. A loop is a cut out of
// that render. The audio device repeats the cut itself, so it stays in time in
// a background tab too. Where the sound at the end of the cut does not meet the
// sound at its start, a crossfade over the last milliseconds joins them. It ends
// on the loop start, so an attack on the first beat keeps its full edge.

import type { PerformanceClock } from '@waterfallmusic/sdk/loop-clock'

/** A render of the song from its start, in seconds. A recording is silent past
 * its end. A pattern goes on by repeating `repeat`. */
export interface Timeline {
  readonly buffer: AudioBuffer
  readonly repeat?: { readonly from: number; readonly to: number } | undefined
}
/** One player to start. Times are absolute, offsets are seconds in the buffer. */
export interface LoopTake {
  readonly buffer: AudioBuffer
  readonly at: number
  readonly offset: number
  readonly loop?: { readonly from: number; readonly to: number }
  readonly until?: number
}

// Long enough to hide a step in a bass note, short enough to miss the last
// attack before the seam: 5 ms is a tenth of a sixteenth at 300 BPM.
const fadeSeconds = 0.005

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

/** Copy the song from `from` to `to` and lead its end over to what comes just
 * before `next`, the place where the song goes on. All in seconds. */
export function cutLoop({ buffer, repeat }: Timeline, from: number, to: number, next: number) {
  const { sampleRate: rate, numberOfChannels } = buffer
  const first = Math.floor(from * rate)
  const frames = Math.max(1, Math.round(to * rate) - first)
  // A loop end between two samples reads one frame past it.
  const spare = 2
  const cut = new AudioBuffer({ numberOfChannels, length: frames + spare, sampleRate: rate })
  const fade = Math.min(Math.round(fadeSeconds * rate), frames >> 1)
  const ahead = new Float32Array(fade + spare)
  for (let side = 0; side < numberOfChannels; side++) {
    const source = buffer.getChannelData(side)
    const result = cut.getChannelData(side)
    ahead.fill(0)
    copySong(source, repeat, rate, first, result.subarray(0, frames))
    copySong(source, repeat, rate, Math.round(next * rate) - fade, ahead)
    for (let i = 0; i < fade; i++) {
      const at = frames - fade + i
      const mix = (i + 1) / fade
      result[at] = result[at]! * (1 - mix) + ahead[i]! * mix
    }
    result.set(ahead.subarray(fade), frames)
  }
  return { buffer: cut, base: first / rate }
}

/** The players for one sound, from `at` on. `tick` is a sixteenth in seconds. */
export function loopTakes(
  timeline: Timeline,
  { origin, loop }: PerformanceClock,
  tick: number,
  at: number,
): LoopTake[] {
  if (!loop?.jumps) throw RangeError('This song does not jump')
  const elapsed = (at - origin) / tick
  const run = loop.stretch(loop.passAt(elapsed))
  // Every later run is the range itself.
  const { from, to } = loop.stretch(run.pass + 1)
  const start = from * tick
  const end = to * tick
  const place = Math.max(0, loop.at(elapsed) * tick)
  if (run.to === to) {
    // The song reaches the loop end from here, perhaps from before its start.
    const { buffer, base } = cutLoop(timeline, Math.min(place, start), end, start)
    return [{ buffer, at, offset: place - base, loop: { from: start - base, to: end - base } }]
  }
  const jump = origin + (run.shift + run.to) * tick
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

/** Start one of them. The caller connects it and closes it. */
export function playTake(source: AudioBufferSourceNode, take: LoopTake) {
  source.buffer = take.buffer
  if (take.loop) {
    source.loop = true
    source.loopStart = take.loop.from
    source.loopEnd = take.loop.to
  }
  source.start(take.at, take.offset)
  if (take.until !== undefined) source.stop(take.until)
}
