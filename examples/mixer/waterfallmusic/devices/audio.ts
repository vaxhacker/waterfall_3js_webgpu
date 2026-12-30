import type { MusicProject } from '@waterfallmusic/sdk/project'
import type { Bus } from '@waterfallsim/studio/scene/mixer'
import { channelNumbers } from '@waterfallmusic/sdk/sequence'
import { defaultsFor, deviceBank } from '@waterfallmusic/sdk/devices/bank'
import type { Source, Stereo } from '@waterfallmusic/sdk/devices/types'

export interface RenderedPart {
  channel: number
  source: Bus
  buffer: AudioBuffer
  /** The buffer starts with this many seconds of first pass, clear of any
   * earlier tail. The pass that repeats comes after it. */
  opening?: number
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

/** The repeating pass is last. A ringing instrument has its first pass before it. */
type Render = { key: string; pool: readonly Source[]; passes: Stereo[] }
/** An instrument depends only on its patch, score, tuning and samples. Gain and pan stay live. */
const renders = new WeakMap<MusicProject, Map<string, Render>>()
/** An effect starts every pass from rest, which would cut into a note still
 * ringing through it. Bring both ends of the repeating pass to the level
 * where the first pass stops, over 8 ms. */
function join(first: Stereo, next: Stereo) {
  const count = Math.round(rate * 0.008)
  for (const side of ['left', 'right'] as const) {
    const pass = next[side]
    const level = first[side].at(-1)!
    const end = pass.length - 1
    const head = level - pass[0]!,
      tail = level - pass[end]!
    for (let i = 0; i < count; i++) {
      const u = i / count
      const ease = (1 - u) ** 2 * (1 + 2 * u)
      pass[i] = pass[i]! + head * ease
      pass[end - i] = pass[end - i]! + tail * ease
    }
  }
}
/** Render once for an entire pass. Both transport and bounce call this path.
 * Original recordings and all sibling channels remain read-only. */
export function renderDevices(
  song: MusicProject,
  _sources: MusicProject,
  parts: RenderedPart[],
  repeats = false,
) {
  const { sequence } = song
  let pool: readonly Source[] | undefined
  const cache = renders.get(song) ?? new Map<string, Render>()
  renders.set(song, cache)
  const anySolo = channelNumbers.some(ch => sequence.channel(ch).solo)
  for (const channel of channelNumbers) {
    const part = sequence.channel(channel)
    if (part.mute || (anySolo && !part.solo)) continue
    const chain = sequence.chain(channel)
    const processors = chain.order.filter(id => !chain.bypassed.includes(id) && deviceBank.get(id)?.render)
    if (!processors.length) continue
    const size = Math.ceil(rate * sequence.seconds)
    // Only a ringing instrument makes the first pass differ from the rest.
    const rings = repeats && processors.some(id => deviceBank.get(id)!.rings)
    const lead = rings ? Math.round(rate * sequence.seconds) : 0
    const output = new AudioBuffer({ length: lead + size, numberOfChannels: 2, sampleRate: rate })
    const span = (from: number, to: number): Stereo => ({
      left: output.getChannelData(0).subarray(from, to),
      right: output.getChannelData(1).subarray(from, to),
    })
    const passes = rings ? [span(0, lead), span(lead, lead + size)] : [span(0, size)]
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
      for (const { left, right } of passes)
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
    let ringing = false
    for (const id of processors) {
      const d = deviceBank.get(id)!
      const params = chain.patches?.[id] ?? defaultsFor(d)
      const fx = d.kind === 'effect'
      const frame = { ...score, scheduled: true, rate, root: song.receiver.tuning, sources: pool }
      let played = passes
      if (fx) {
        for (const pass of passes) d.render!(params, { ...frame, ...pass })
        if (ringing) join(passes[0]!, passes[1]!)
      } else {
        const both = rings && !!d.rings
        ringing ||= both
        const slot = channel + '/' + id
        const key = JSON.stringify([params, score, song.receiver.tuning, both])
        const saved = cache.get(slot)
        if (saved?.key === key && saved.pool === pool) played = saved.passes
        else {
          const blank = (): Stereo => ({ left: new Float32Array(size), right: new Float32Array(size) })
          const pass = blank()
          const opening = both ? blank() : undefined
          d.render!(params, { ...frame, ...pass, ...(opening && { opening }) })
          played = opening ? [opening, pass] : [pass]
          cache.set(slot, { key, pool, passes: played })
        }
      }
      for (const [n, { left, right }] of passes.entries()) {
        const { left: l, right: r } = played[n] ?? played[0]!
        for (let i = 0; i < left.length; i++) {
          if (!Number.isFinite(l[i]) || !Number.isFinite(r[i]))
            throw RangeError(d.title + ' produced invalid samples')
          if (!fx) {
            left[i] = left[i]! + l[i]! * gain * Math.min(1, 1 - pan)
            right[i] = right[i]! + r[i]! * gain * Math.min(1, 1 + pan)
          }
        }
      }
    }
    parts.push({ channel, source, buffer: output, ...(rings && { opening: lead / rate }) })
  }
  return parts
}
