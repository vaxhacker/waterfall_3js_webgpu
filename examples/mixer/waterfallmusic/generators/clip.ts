import type { Hit } from '@waterfallmusic/sdk/generators/types'

/** Standard MIDI file, format 0. One sixteenth is 120 ticks. Preserve the
 * selection's full length, including an upbeat or trailing silence. */
export function clipBytes(notes: readonly Hit[], length: number, tempo: number, channel = 1) {
  if (!Number.isInteger(channel) || channel < 1 || channel > 16) throw RangeError('Invalid MIDI channel')
  if (!Number.isInteger(length) || length < 1 || length > 24 * 16 || !(tempo >= 4 && tempo <= 999))
    throw RangeError('Invalid clip clock')
  const stop = length * 120
  const events: { tick: number; status: number; note: number; velocity: number }[] = []
  for (const { at, note, length: duration, velocity, channelOverride = channel } of notes) {
    if (
      !(
        at >= 0 &&
        at < length &&
        duration > 0 &&
        Number.isInteger(channelOverride) &&
        channelOverride >= 1 &&
        channelOverride <= 16 &&
        Number.isInteger(note) &&
        note >= 0 &&
        note <= 127 &&
        Number.isInteger(velocity) &&
        velocity > 0 &&
        velocity <= 127
      )
    )
      throw RangeError('Invalid generator note')
    const tick = Math.min(stop - 1, Math.round(at * 120))
    events.push(
      { tick, status: 0x90 | (channelOverride - 1), note, velocity },
      {
        tick: Math.min(stop, Math.max(tick + 1, Math.round((at + duration) * 120))),
        status: 0x80 | (channelOverride - 1),
        note,
        velocity: 0,
      },
    )
  }
  events.sort((a, b) => a.tick - b.tick || a.status - b.status)
  const micros = Math.round(60000000 / tempo)
  const track = [0, 255, 81, 3, micros >> 16, (micros >> 8) & 255, micros & 255]
  let previous = 0
  function delta(tick: number) {
    const ticks = tick - previous
    // A complete 16-bar tap can have a gap of up to 46,080 ticks.
    if (ticks > 16383) track.push(128 | (ticks >> 14))
    if (ticks > 127) track.push(128 | ((ticks >> 7) & 127))
    track.push(ticks & 127)
    previous = tick
  }
  for (const event of events) {
    delta(event.tick)
    track.push(event.status, event.note, event.velocity)
  }
  delta(stop)
  track.push(255, 47, 0)
  const n = track.length
  return new Uint8Array([
    77,
    84,
    104,
    100,
    0,
    0,
    0,
    6,
    0,
    0,
    0,
    1,
    1,
    224,
    77,
    84,
    114,
    107,
    n >>> 24,
    n >>> 16,
    n >>> 8,
    n,
    ...track,
  ])
}
