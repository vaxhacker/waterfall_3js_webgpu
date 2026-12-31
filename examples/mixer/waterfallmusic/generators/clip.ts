import type { Hit } from '@waterfallmusic/sdk/generators/types'

type Key = Hit & { releaseVelocity?: number }
type Automation = { seconds: number; bytes: readonly number[] }
type Event = { tick: number; bytes: readonly number[] }

function check(length: number, tempo: number, channel: number) {
  if (!Number.isInteger(channel) || channel < 1 || channel > 16) throw RangeError('Invalid MIDI channel')
  if (!Number.isInteger(length) || length < 1 || length > 24 * 16 || !(tempo >= 4 && tempo <= 999))
    throw RangeError('Invalid clip clock')
}

function header(format: number, tracks: number) {
  // MThd, six header bytes, 480 ticks per quarter note.
  return [77, 84, 104, 100, 0, 0, 0, 6, 0, format, 0, tracks, 1, 224]
}
function chunk(data: number[]) {
  const n = data.length
  return [77, 84, 114, 107, n >>> 24, n >>> 16, n >>> 8, n, ...data]
}
function clock(tempo: number) {
  const micros = Math.round(60000000 / tempo)
  return [0, 255, 81, 3, micros >> 16, (micros >> 8) & 255, micros & 255]
}

// Normalize after rounding. Two distinct starts can land on the same MIDI
// tick. A channel has only one key-up for that pitch, even in a layered part.
function noteEvents(notes: readonly Key[], stop: number, channel: number) {
  const keys = notes.map(({ at, length, note, velocity, releaseVelocity = 0 }) => {
    if (
      !(
        at >= 0 &&
        at * 120 < stop &&
        length > 0 &&
        Number.isFinite(length) &&
        Number.isInteger(note) &&
        note >= 0 &&
        note <= 127 &&
        Number.isInteger(releaseVelocity) &&
        releaseVelocity >= 0 &&
        releaseVelocity <= 127 &&
        Number.isInteger(velocity) &&
        velocity > 0 &&
        velocity <= 127
      )
    )
      throw RangeError('Invalid generator note')
    const tick = Math.min(stop - 1, Math.round(at * 120))
    const end = Math.min(stop, Math.max(tick + 1, Math.round((at + length) * 120)))
    return { tick, end, note, velocity, releaseVelocity }
  })
  const last = new Map<number, (typeof keys)[number]>()
  const gates = []
  for (const hit of keys.sort((a, b) => a.tick - b.tick)) {
    const prior = last.get(hit.note)
    if (prior?.tick === hit.tick) {
      prior.velocity = Math.max(prior.velocity, hit.velocity)
      if (hit.end > prior.end) prior.releaseVelocity = hit.releaseVelocity
      prior.end = Math.max(prior.end, hit.end)
      continue
    }
    if (prior) prior.end = Math.min(prior.end, hit.tick)
    last.set(hit.note, hit)
    gates.push(hit)
  }
  return gates.flatMap(({ tick, end, note, velocity, releaseVelocity }) => [
    { tick, bytes: [0x90 | (channel - 1), note, velocity] },
    { tick: end, bytes: [0x80 | (channel - 1), note, releaseVelocity] },
  ])
}

function track(prefix: number[], events: Event[], stop: number) {
  const rank = (event: Event) => {
    const status = event.bytes[0]! >> 4
    return status === 9 ? 2 : status === 8 ? 1 : 0
  }
  events.sort((a, b) => a.tick - b.tick || rank(a) - rank(b))
  const data = [...prefix]
  let previous = 0
  function delta(tick: number) {
    const ticks = tick - previous
    // A complete 16-bar tap can have a gap of up to 46,080 ticks.
    if (ticks > 16383) data.push(128 | (ticks >> 14))
    if (ticks > 127) data.push(128 | ((ticks >> 7) & 127))
    data.push(ticks & 127)
    previous = tick
  }
  for (const event of events) {
    delta(event.tick)
    data.push(...event.bytes)
  }
  delta(stop)
  data.push(255, 47, 0)
  return chunk(data)
}

/** Standard MIDI file, format 0. One sixteenth is 120 ticks. Preserve the
 * selection's full length, including an upbeat or trailing silence. */
export function clipBytes(
  notes: readonly Key[],
  length: number,
  tempo: number,
  channel = 1,
  automation: readonly Automation[] = [],
) {
  check(length, tempo, channel)
  const stop = length * 120
  const events: Event[] = noteEvents(notes, stop, channel)
  for (const { seconds, bytes } of automation) {
    const status = bytes[0]!
    const kind = status >> 4
    if (
      !(
        Number.isFinite(seconds) &&
        seconds >= 0 &&
        Number.isInteger(status) &&
        (status & 15) === channel - 1 &&
        [11, 13, 14].includes(kind) &&
        bytes.length === (kind === 13 ? 2 : 3) &&
        bytes.slice(1).every(v => Number.isInteger(v) && v >= 0 && v < 128)
      )
    )
      throw RangeError('Invalid MIDI automation')
    const tick = Math.round(seconds * tempo * 8)
    if (tick <= stop) events.push({ tick, bytes })
  }
  return new Uint8Array([...header(0, 1), ...track(clock(tempo), events, stop)])
}

/** Format 1. The conductor track sets one common tempo. Keep empty parts in
 * their original slots and never coalesce simultaneous keys across parts. */
export function partsBytes(parts: readonly (readonly Key[])[], length: number, tempo: number, channel = 1) {
  check(length, tempo, channel)
  if (!parts.length || parts.length > 16) throw RangeError('Expected one to sixteen MIDI parts')
  const stop = length * 120
  const data = [...header(1, parts.length + 1), ...track(clock(tempo), [], stop)]
  for (const [i, notes] of parts.entries()) {
    const name = Array.from('Part ' + (i + 1), c => c.charCodeAt(0))
    const events = noteEvents(notes, stop, 1 + ((channel - 1 + i) % 16))
    for (const byte of track([0, 255, 3, name.length, ...name], events, stop)) data.push(byte)
  }
  return new Uint8Array(data)
}
