import type { ControlSample } from '@waterfallsim/studio/controls/midi-input'
import { channelNumbers, type StepSequence } from '@waterfallmusic/sdk/sequence'
import { decodePart } from '@waterfallmusic/sdk/receiver'

const hold = 155
const stage = () => ({ peak: 0, until: 0 })
function peak(s: ReturnType<typeof stage>, velocity: number, now: number) {
  if (velocity >= s.peak || now >= s.until) {
    s.peak = velocity
    s.until = now + hold
  }
  return s.peak
}

type Level = (from: number, through: number) => number
const silent: Level = () => 0

/** Index notes in attack order and read the loudest voice over a time range.
 * Seek to the last possible attack, then stop when even the longest earlier
 * note has been released. Count attacks through the end of the range and
 * releases strictly after the beginning. */
export function indexNotes<T extends { start: number; velocity: number }>(
  notes: readonly T[],
  release: (note: T) => number,
): Level {
  if (!notes.length) return silent
  let latest = -Infinity
  const hits = notes.map(note => {
    const end = release(note)
    latest = Math.max(latest, end)
    return { start: note.start, velocity: note.velocity, end, latest }
  })
  return (from, through) => {
    let low = 0
    let high = hits.length
    while (low < high) {
      const middle = (low + high) >> 1
      if (hits[middle]!.start <= through) low = middle + 1
      else high = middle
    }
    let level = 0
    while (low) {
      const hit = hits[--low]!
      if (hit.latest <= from) break
      if (hit.end > from) level = Math.max(level, hit.velocity)
    }
    return level
  }
}

type Decoded = { revision: number; lap: number; input: Level[]; output: Level[] }
// Every open view reads the same notes. Decode them once per edit and lap.
const decoded = new WeakMap<StepSequence, Decoded>()
function decode(sequence: StepSequence, lap: number) {
  const saved = decoded.get(sequence)
  const revision = sequence.noteVersion
  if (saved?.revision === revision && saved.lap === lap) return saved
  const read = (stage: 'input' | 'output') => {
    const schedule = sequence.midiSchedule(stage)
    return channelNumbers.map(n =>
      indexNotes(decodePart(n, schedule.channel(n)).notes, hit => hit.start + hit.duration),
    )
  }
  const [notes] = sequence.laps(() => ({ input: read('input'), output: read('output') }), lap, lap)
  const next = { revision, lap, ...notes! }
  decoded.set(sequence, next)
  return next
}

/** One read-only meter bank per open view. Raw controller input never
 * acquires a MIDI port or alters the score. */
export class MidiLevels {
  private notes?: Decoded
  private sampledVersion = -1
  private previous?: number | undefined
  private channels = channelNumbers.map(() => ({
    keys: new Map<string, number>(),
    pulse: 0,
    hardware: stage(),
    before: stage(),
    after: stage(),
  }))
  constructor(private readonly sequence: StepSequence) {}
  readonly observe = (sample: ControlSample | undefined, port: number, now = performance.now()) => {
    if (!sample) {
      for (const channel of this.channels) {
        for (const id of channel.keys.keys())
          if (!port || id.startsWith('midi:' + port + ':')) channel.keys.delete(id)
        channel.hardware = stage()
        channel.pulse = 0
      }
      return
    }
    const [, , part, key] = sample.source.split(':')
    const channel = this.channels[Number(part) - 1]
    if (!channel || !key) return
    channel.pulse = now + hold
    if (key === 'cc120' || key === 'cc123') {
      for (const id of channel.keys.keys()) if (id.startsWith('midi:' + port + ':')) channel.keys.delete(id)
      channel.hardware = stage()
    } else if (key.startsWith('note')) {
      if (sample.level) {
        const velocity = Math.round(sample.level * 127)
        channel.keys.set(sample.source, velocity)
        peak(channel.hardware, velocity, now)
      } else channel.keys.delete(sample.source)
    }
  }
  /** `position` counts from the start of the performance, over all laps. */
  read(position: number | undefined, now = performance.now()) {
    const s = this.sequence
    // Keep the original peak reset and lookback on every performance edit,
    // even when the indexed velocities survive a volume or pan change.
    const dirty = this.sampledVersion !== s.scheduleVersion
    const clock = position === undefined ? 0 : s.patternTime(position)
    const elapsed =
      position === undefined || this.previous === undefined || dirty
        ? 0
        : Math.max(0, Math.min(0.12, position - this.previous))
    const start = clock - elapsed
    // A sample crossing a wrap observes two different scores. Keep the
    // outgoing tail before switching to the incoming one. A note delayed
    // until the second pass must not light up at the end of the first.
    let tail: Decoded | undefined
    let from = 0
    if (position !== undefined && start < 0) {
      from = s.seconds + start
      // A slow view can miss several laps. Only the last 120 ms count.
      const lap = s.heardLap(position - elapsed)
      tail = this.notes?.lap === lap ? this.notes : decode(s, lap)
    }
    if (position !== undefined) {
      const lap = s.heardLap(position)
      this.sampledVersion = s.scheduleVersion
      if (this.notes?.revision !== s.noteVersion || this.notes.lap !== lap) this.notes = decode(s, lap)
    }
    const current = (stage: 'input' | 'output', i: number) => {
      if (position === undefined || !this.notes) return 0
      const value = this.notes[stage][i]!(start, clock)
      return tail ? Math.max(value, tail[stage][i]!(from, Infinity)) : value
    }
    this.previous = position
    return this.channels.map((channel, i) => {
      if (position === undefined || dirty) {
        channel.before.peak = 0
        channel.after.peak = 0
      }
      const input = peak(channel.before, current('input', i), now)
      const hardware = peak(
        channel.hardware,
        channel.keys.size ? Math.max(0, ...channel.keys.values()) : 0,
        now,
      )
      return {
        input: Math.max(input, hardware),
        output: peak(channel.after, current('output', i), now),
        active: !!input || !!hardware || channel.pulse > now,
      }
    })
  }
}

/** Velocity of the notes a PX track is playing, before or after its own
 * effects. A note stays readable for a moment, so a slow view never misses it. */
export class TrackLevels {
  private revision = -1
  private lap = 0
  private readonly notes = new Map<string, Level>()
  constructor(private readonly sequence: StepSequence) {}
  read(track: number, stage: 'pre' | 'post', position: number | undefined) {
    if (position === undefined) return 0
    const { sequence } = this
    const lap = sequence.heardLap(position)
    if (this.revision !== sequence.noteVersion || this.lap !== lap) {
      this.revision = sequence.noteVersion
      this.lap = lap
      this.notes.clear()
    }
    const key = track + stage
    let level = this.notes.get(key)
    if (!level) {
      const notes = sequence.laps(() => sequence.tap(track, stage), lap, lap)[0]!
      level = indexNotes(notes, hit => hit.end + hold / 1000)
      this.notes.set(key, level)
    }
    const clock = sequence.patternTime(position)
    return level(clock, clock)
  }
}
