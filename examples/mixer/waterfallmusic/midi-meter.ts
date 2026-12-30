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

// The virtual keyboard uses the normal decoder but doesn't own a physical
// port. Keep the key sets and peak holds independent even on the same pitch.
const inputBank = () =>
  channelNumbers.map(() => ({
    keys: new Map<string, number>(),
    pulse: 0,
    velocity: stage(),
  }))

function monitor(
  bank: ReturnType<typeof inputBank>,
  sample: ControlSample | undefined,
  port: number,
  now: number,
) {
  const prefix = 'midi:' + port + ':'
  if (!sample) {
    for (const channel of bank) {
      for (const id of channel.keys.keys()) if (!port || id.startsWith(prefix)) channel.keys.delete(id)
      channel.velocity = stage()
      channel.pulse = 0
    }
    return
  }
  const [, , part, key] = sample.source.split(':')
  const channel = bank[Number(part) - 1]
  if (!channel || !key) return
  channel.pulse = now + hold
  if (key === 'cc120' || key === 'cc123') {
    for (const id of channel.keys.keys()) if (id.startsWith(prefix)) channel.keys.delete(id)
    channel.velocity = stage()
  } else if (key.startsWith('note')) {
    if (sample.level) {
      const velocity = Math.round(sample.level * 127)
      channel.keys.set(sample.source, velocity)
      peak(channel.velocity, velocity, now)
    } else channel.keys.delete(sample.source)
  }
}

/** One read-only meter bank per open view. Raw controller input never
 * acquires a MIDI port and is never forwarded to the output queue. */
export class MidiLevels {
  private revision = -1
  private previous?: number | undefined
  private hardware = inputBank()
  private piano = inputBank()
  private channels = channelNumbers.map((_, i) => ({
    hardware: this.hardware[i]!,
    piano: this.piano[i]!,
    before: stage(),
    after: stage(),
    input: [] as ReturnType<typeof decodePart>['notes'],
    output: [] as ReturnType<typeof decodePart>['notes'],
  }))
  constructor(private readonly sequence: StepSequence) {}
  readonly observe = (sample: ControlSample | undefined, port: number, now = performance.now()) =>
    monitor(this.hardware, sample, port, now)
  observePiano(sample: ControlSample, now = performance.now()) {
    monitor(this.piano, sample, 1, now)
  }
  read(position: number | undefined, now = performance.now()) {
    const s = this.sequence
    const dirty = this.revision !== s.performanceVersion
    if (dirty) {
      this.revision = s.performanceVersion
      const input = s.messages('input'),
        output = s.messages()
      for (const n of channelNumbers) {
        const channel = this.channels[n - 1]!
        channel.input = decodePart(n, input).notes
        channel.output = decodePart(n, output).notes
      }
    }
    const clock = position === undefined ? 0 : s.patternTime(position)
    const elapsed =
      position === undefined || this.previous === undefined || dirty
        ? 0
        : Math.max(0, Math.min(0.12, position - this.previous))
    const start = clock - elapsed
    const current = (notes: ReturnType<typeof decodePart>['notes']) => {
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
      const hardware = peak(channel.hardware.velocity, Math.max(0, ...channel.hardware.keys.values()), now)
      const piano = peak(channel.piano.velocity, Math.max(0, ...channel.piano.keys.values()), now)
      return {
        input: Math.max(input, hardware, piano),
        output: peak(channel.after, current(channel.output), now),
        active: !!input || !!hardware || !!piano || channel.hardware.pulse > now || channel.piano.pulse > now,
      }
    })
  }
}
