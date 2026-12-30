import { recording } from '@waterfallmusic/sdk/devices/tape'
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
let rackSounds: readonly Source[] | undefined

/** Render once for an entire pass. Both transport and bounce call this path.
 * Original recordings and all sibling channels remain read-only. */
export function renderDevices(song: MusicProject, _sources: MusicProject, parts: RenderedPart[]) {
  const { sequence } = song
  const anySolo = channelNumbers.some(ch => sequence.channel(ch).solo)
  for (const channel of channelNumbers) {
    const part = sequence.channel(channel)
    if (part.mute || (anySolo && !part.solo)) continue
    const chain = sequence.chain(channel)
    const processors = chain.order.filter(id => !chain.bypassed.includes(id) && deviceBank.get(id)?.render)
    if (!processors.length) continue
    const output = new AudioBuffer({
      length: Math.ceil(rate * sequence.seconds),
      numberOfChannels: 2,
      sampleRate: rate,
    })
    const left = output.getChannelData(0),
      right = output.getChannelData(1)
    const score = sequence.score(channel)
    for (let index = parts.length - 1; index >= 0; index--) {
      const item = parts[index]!
      if (item.channel !== channel) continue
      const l = item.buffer.getChannelData(0),
        r = item.buffer.getChannelData(1)
      for (let i = 0; i < Math.min(l.length, left.length); i++) {
        left[i] = left[i]! + l[i]!
        right[i] = right[i]! + r[i]!
      }
      parts.splice(index, 1)
    }
    const gain = (part.expression * part.volume) / (127 * 127)
    const pan = (part.pan - 64) / (part.pan < 64 ? 64 : 63)
    rackSounds ??= Object.freeze(Array.from({ length: 16 }, (_, i) => recording(i + 1)))
    const pool = rackSounds
    for (const id of processors) {
      const d = deviceBank.get(id)!
      const params = chain.patches?.[id] ?? defaultsFor(d)
      const fx = d.kind === 'effect'
      const l = fx ? left : new Float32Array(left.length)
      const r = fx ? right : new Float32Array(right.length)
      d.render!(params, {
        ...score,
        scheduled: true,
        left: l,
        right: r,
        rate,
        root: song.receiver.tuning,
        sources: pool,
      })
      for (let i = 0; i < left.length; i++) {
        if (!Number.isFinite(l[i]) || !Number.isFinite(r[i]))
          throw RangeError(d.title + ' produced invalid samples')
        if (!fx) {
          left[i] = left[i]! + l[i]! * gain * Math.min(1, 1 - pan)
          right[i] = right[i]! + r[i]! * gain * Math.min(1, 1 + pan)
        }
      }
    }
    parts.push({ channel, source: 'Synth', buffer: output })
  }
  return parts
}
