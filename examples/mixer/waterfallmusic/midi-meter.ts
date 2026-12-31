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
// Every open view reads the same notes. Decode them once per edit.
const decoded = new WeakMap<StepSequence, { revision: number; input: Notes[]; output: Notes[] }>()
function decode(sequence: StepSequence) {
  const saved = decoded.get(sequence)
  const revision = sequence.performanceVersion
  if (saved?.revision === revision) return saved
  const read = (stage: 'input' | 'output') => {
    const messages = sequence.messages(stage)
    return channelNumbers.map(n => decodePart(n, messages).notes)
  }
  const next = { revision, input: read('input'), output: read('output') }
  decoded.set(sequence, next)
  return next
}

/** One read-only meter bank per open view. Raw controller input never
 * acquires a MIDI port and is never forwarded to the output queue. */
export class MidiLevels {
  private revision = -1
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
  read(position: number | undefined, now = performance.now()) {
    const s = this.sequence
    const dirty = this.revision !== s.performanceVersion
    if (dirty) {
      this.revision = s.performanceVersion
      const { input, output } = decode(s)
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
  private readonly notes = new Map<string, TapNote[]>()
  constructor(private readonly sequence: StepSequence) {}
  read(track: number, stage: 'pre' | 'post', position: number | undefined) {
    if (position === undefined) return 0
    const { sequence } = this
    if (this.revision !== sequence.performanceVersion) {
      this.revision = sequence.performanceVersion
      this.notes.clear()
    }
    const key = track + stage
    const notes = this.notes.get(key) ?? sequence.tap(track, stage)
    this.notes.set(key, notes)
    const clock = sequence.patternTime(position)
    return notes.reduce(
      (value, { start, end, velocity }) =>
        start <= clock && end + hold / 1000 > clock ? Math.max(value, velocity) : value,
      0,
    )
  }
}
