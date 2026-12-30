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
// Bake three short noise recordings once. Every channel and offline pass
// addresses the same fixed bank, independent of the standalone sampler.
function material(slot: number) {
  let seed = slot * 713087
  let body = 0
  const tone = [0.48, 0.085, 0.22][slot - 1]!
  const left = Float32Array.from({ length: rate }, (_, n) => {
    seed = (1664525 * seed + 1013904223) >>> 0
    const noise = seed / 2147483648 - 1
    body += tone * (noise - body)
    return body * (0.22 + 0.76 * Math.exp(-n / (slot * 4500))) * (1 - Math.exp(-n / 26))
  })
  return { left, rate }
}

// Preserve the sixteen pad addresses used by existing patches. The first
// three are the full sounds. The remaining keys play trimmed articulations.
function rackBank(): readonly Source[] {
  const sounds = [1, 2, 3].map(material)
  return Object.freeze(
    Array.from({ length: 16 }, (_, i) => {
      const sample = sounds[i % 3]!
      const row = Math.floor(i / 3)
      let left = sample.left
      if (row) {
        const count = Math.min(left.length, Math.round(sample.rate * [1, 0.12, 0.32, 0.55, 0.21, 0.08][row]!))
        const offset = Math.floor((left.length - count) * (row === 3 ? 0.12 : 0))
        const backwards = row === 2 || row === 4
        left = Float32Array.from({ length: count }, (_, k) => {
          const edge = Math.min(1, k / 24, (count - 1 - k) / 120)
          return sample.left[offset + (backwards ? count - 1 - k : k)]! * edge * (1 - k / count)
        })
      }
      return Object.freeze({ id: 'pad-' + (i + 1), left, right: left, rate: sample.rate })
    }),
  )
}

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
    rackSounds ??= rackBank()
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
