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
type Render = { key: string; pool: Source[]; left: Float32Array; right: Float32Array }
/** An instrument depends only on its patch, score, tuning and samples. Gain and pan stay live. */
const renders = new WeakMap<MusicProject, Map<string, Render>>()
/** Render once for an entire pass. Both transport and bounce call this path.
 * Original recordings and all sibling channels remain read-only. */
export function renderDevices(song: MusicProject, sources: MusicProject, parts: RenderedPart[]) {
  const { sequence } = song
  let pool: Source[] | undefined
  const cache = renders.get(song) ?? new Map<string, Render>()
  renders.set(song, cache)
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
    // An effect replaces the part it processes, so the result stays on that part's strip.
    const absorbs = processors.some(id => deviceBank.get(id)!.kind === 'effect')
    let source: Bus = 'Synth'
    for (let index = parts.length - 1; index >= 0; index--) {
      const item = parts[index]!
      if (!absorbs || item.channel !== channel) continue
      source = item.source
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
    pool ??= sources.sampler.instrumentSources()
    for (const id of processors) {
      const d = deviceBank.get(id)!
      const params = chain.patches?.[id] ?? defaultsFor(d)
      const fx = d.kind === 'effect'
      const slot = channel + '/' + id
      const key = fx ? '' : JSON.stringify([params, score, song.receiver.tuning])
      const saved = cache.get(slot)
      const reuse = !fx && saved?.key === key && saved.pool === pool ? saved : undefined
      const l = fx ? left : (reuse?.left ?? new Float32Array(left.length))
      const r = fx ? right : (reuse?.right ?? new Float32Array(right.length))
      if (!reuse)
        d.render!(params, {
          ...score,
          scheduled: true,
          left: l,
          right: r,
          rate,
          root: song.receiver.tuning,
          sources: pool,
        })
      if (!fx) cache.set(slot, { key, pool, left: l, right: r })
      for (let i = 0; i < left.length; i++) {
        if (!Number.isFinite(l[i]) || !Number.isFinite(r[i]))
          throw RangeError(d.title + ' produced invalid samples')
        if (!fx) {
          left[i] = left[i]! + l[i]! * gain * Math.min(1, 1 - pan)
          right[i] = right[i]! + r[i]! * gain * Math.min(1, 1 + pan)
        }
      }
    }
    parts.push({ channel, source, buffer: output })
  }
  return parts
}
