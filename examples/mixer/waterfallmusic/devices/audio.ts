import type { MusicProject } from '@waterfallmusic/sdk/project'
import type { Bus } from '@waterfallsim/studio/scene/mixer'
import { channelNumbers } from '@waterfallmusic/sdk/sequence'
import { defaultsFor, deviceBank } from '@waterfallmusic/sdk/devices/bank'
import type { Source } from '@waterfallmusic/sdk/devices/types'

export interface RenderedPart {
  channel: number
  source: Bus
  buffer: AudioBuffer
}
const rate = 48000
type Render = { key: string; left: Float32Array; right: Float32Array }
type Cache = { pool: Source[]; slots: Map<string, Render> }
const renders = new WeakMap<MusicProject, Cache>()

/** Cache dry instrument signals only. A mix edit reuses them, but every
 * effect still sees the current audio. Bound storage to 32 MiB per project. */
function remember(slots: Map<string, Render>, slot: string, render: Render) {
  slots.delete(slot)
  slots.set(slot, render)
  let bytes = 0
  for (const { left, right } of slots.values()) bytes += left.byteLength + right.byteLength
  for (const [id, { left, right }] of slots) {
    if (bytes <= 32 * 1024 * 1024) break
    slots.delete(id)
    bytes -= left.byteLength + right.byteLength
  }
}

/** Keep one signal per original bus through the effect chain. With Audio To
 * set to Instrument, receivers on the same MIDI channel keep their own faders. */
export function renderDevices(
  song: MusicProject,
  sources: MusicProject,
  parts: RenderedPart[],
  loop = false,
) {
  const { sequence } = song
  let cache = renders.get(song)
  const anySolo = channelNumbers.some(ch => sequence.channel(ch).solo)
  for (const channel of channelNumbers) {
    const part = sequence.channel(channel)
    if (part.mute || (anySolo && !part.solo)) continue
    const chain = sequence.chain(channel)
    const processors = chain.order.filter(id => !chain.bypassed.includes(id) && deviceBank.get(id)?.render)
    if (!processors.length) continue
    const score = sequence.score(channel)
    const gain = (part.expression * part.volume) / (127 * 127)
    const pan = (part.pan - 64) / (part.pan < 64 ? 64 : 63)
    const pool = sources.sampler.instrumentSources()
    if (!cache || cache.pool !== pool) {
      cache = { pool, slots: new Map() }
      renders.set(song, cache)
    }
    const length = Math.ceil(rate * sequence.seconds)
    const signals = new Map<Bus, AudioBuffer>()
    const signal = (source: Bus) => {
      let output = signals.get(source)
      if (!output) {
        output = new AudioBuffer({ length, numberOfChannels: 2, sampleRate: rate })
        signals.set(source, output)
      }
      return output
    }
    if (processors.some(id => deviceBank.get(id)!.kind === 'effect')) {
      for (let index = parts.length - 1; index >= 0; index--) {
        const item = parts[index]!
        if (item.channel !== channel) continue
        const output = signal(item.source)
        for (let side = 0; side < 2; side++) {
          const input = item.buffer.getChannelData(side)
          const target = output.getChannelData(side)
          for (let i = 0; i < Math.min(input.length, length); i++) target[i] = target[i]! + input[i]!
        }
        parts.splice(index, 1)
      }
    }
    const frame = { ...score, scheduled: true, loop, rate, root: song.receiver.tuning, sources: pool }
    for (const id of processors) {
      const d = deviceBank.get(id)!
      const params = chain.patches?.[id] ?? defaultsFor(d)
      if (d.kind === 'effect') {
        for (const output of signals.values())
          d.render!(params, { ...frame, left: output.getChannelData(0), right: output.getChannelData(1) })
        continue
      }
      const slot = channel + '/' + id
      const key = JSON.stringify([params, score, frame.root, loop])
      let dry = cache.slots.get(slot)
      if (dry?.key !== key) {
        const left = new Float32Array(length)
        const right = new Float32Array(length)
        d.render!(params, { ...frame, left, right })
        dry = { key, left, right }
        remember(cache.slots, slot, dry)
      }
      const output = signal('Synth')
      const left = output.getChannelData(0)
      const right = output.getChannelData(1)
      for (let i = 0; i < length; i++) {
        left[i] = left[i]! + dry.left[i]! * gain * Math.min(1, 1 - pan)
        right[i] = right[i]! + dry.right[i]! * gain * Math.min(1, 1 + pan)
      }
    }
    for (const [source, buffer] of signals) {
      if (
        !buffer.getChannelData(0).every(Number.isFinite) ||
        !buffer.getChannelData(1).every(Number.isFinite)
      )
        throw RangeError('Invalid samples on MIDI channel ' + channel)
      parts.push({ channel, source, buffer })
    }
  }
  return parts
}
