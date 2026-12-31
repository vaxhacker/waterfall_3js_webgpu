import type { ControlSample } from '@waterfallsim/studio/controls/midi-input'
import { channelNumbers, type StepSequence, type TapNote } from '@waterfallmusic/sdk/sequence'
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

type Notes = ReturnType<typeof decodePart>['notes']
type Decoded = { revision: number; lap: number; input: Notes[]; output: Notes[] }
// Every open view reads the same notes. Decode them once per edit and lap.
const decoded = new WeakMap<StepSequence, Decoded>()
function decode(sequence: StepSequence, lap: number) {
  const saved = decoded.get(sequence)
  const revision = sequence.performanceVersion
  if (saved?.revision === revision && saved.lap === lap) return saved
  const read = (stage: 'input' | 'output') => {
    const messages = sequence.messages(stage)
    return channelNumbers.map(n => decodePart(n, messages).notes)
  }
  const [notes] = sequence.laps(() => ({ input: read('input'), output: read('output') }), lap, lap)
  const next = { revision, lap, ...notes! }
  decoded.set(sequence, next)
  return next
}

/** One read-only meter bank per open view. Raw controller input never
 * acquires a MIDI port and is never forwarded to the output queue. */
export class MidiLevels {
  private revision = -1
  private lap = 0
  private previous?: number | undefined
  private channels = channelNumbers.map(() => ({
    keys: new Map<string, number>(),
    pulse: 0,
    hardware: stage(),
    before: stage(),
    after: stage(),
    input: [] as Notes,
    output: [] as Notes,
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
    const dirty = this.revision !== s.performanceVersion
    const lap = position === undefined ? this.lap : s.heardLap(position)
    if (dirty || lap !== this.lap) {
      this.revision = s.performanceVersion
      this.lap = lap
      const { input, output } = decode(s, lap)
      for (const [i, channel] of this.channels.entries()) {
        channel.input = input[i]!
        channel.output = output[i]!
      }
    }
    const clock = position === undefined ? 0 : s.patternTime(position)
    const elapsed =
      position === undefined || this.previous === undefined || dirty
        ? 0
        : Math.max(0, Math.min(0.12, position - this.previous))
    const start = clock - elapsed
    const current = (notes: Notes) => {
      let value = 0
      if (position !== undefined)
        for (const hit of notes) {
          const end = hit.start + hit.duration
          if ((hit.start <= clock && end > start) || (start < 0 && end > s.seconds + start))
            value = Math.max(value, hit.velocity)
        }
      return value
    }
    this.previous = position
    return this.channels.map(channel => {
      if (position === undefined || dirty) {
        channel.before = stage()
        channel.after = stage()
      }
      const input = peak(channel.before, current(channel.input), now)
      const hardware = peak(channel.hardware, Math.max(0, ...channel.keys.values()), now)
      return {
        input: Math.max(input, hardware),
        output: peak(channel.after, current(channel.output), now),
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
  private readonly notes = new Map<string, TapNote[]>()
  constructor(private readonly sequence: StepSequence) {}
  read(track: number, stage: 'pre' | 'post', position: number | undefined) {
    if (position === undefined) return 0
    const { sequence } = this
    const lap = sequence.heardLap(position)
    if (this.revision !== sequence.performanceVersion || this.lap !== lap) {
      this.revision = sequence.performanceVersion
      this.lap = lap
      this.notes.clear()
    }
    const key = track + stage
    const notes = this.notes.get(key) ?? sequence.laps(() => sequence.tap(track, stage), lap, lap)[0]!
    this.notes.set(key, notes)
    const clock = sequence.patternTime(position)
    return notes.reduce(
      (value, { start, end, velocity }) =>
        start <= clock && end + hold / 1000 > clock ? Math.max(value, velocity) : value,
      0,
    )
  }
}
