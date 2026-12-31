import { midiPan } from '@waterfallmusic/sdk/devices/stereo-pan'
import { guitarBypassed } from '@waterfallmusic/sdk/guitar/devices'
import { recording } from '@waterfallmusic/sdk/devices/tape'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import type { Bus } from '@waterfallsim/studio/scene/mixer'
import { channelNumbers } from '@waterfallmusic/sdk/sequence'
import { defaultsFor, deviceBank } from '@waterfallmusic/sdk/devices/bank'
import type { AudioFrame, Device, Patch, Source, Stereo } from '@waterfallmusic/sdk/devices/types'

export interface RenderedPart {
  channel: number
  source: Bus
  buffer: AudioBuffer
  /** The buffer starts with this many seconds of first pass, clear of any
   * earlier tail. The pass that repeats comes after it. */
  opening?: number
}
const rate = 48000
type Render = { key: string; passes: Stereo[]; bytes: number }
let rackSounds: readonly Source[] | undefined
const renders = new WeakMap<MusicProject, Map<string, Render>>()

/** Cache dry instrument signals only. A mix edit reuses them, but every
 * effect still sees the current audio. Bound storage to 32 MiB per project. */
function remember(slots: Map<string, Render>, slot: string, render: Render) {
  slots.delete(slot)
  slots.set(slot, render)
  let bytes = 0
  for (const entry of slots.values()) bytes += entry.bytes
  for (const [id, entry] of slots) {
    if (bytes <= 32 * 1024 * 1024) break
    slots.delete(id)
    bytes -= entry.bytes
  }
}

/** An effect starts every pass from rest, which would cut into a note still
 * ringing through it. Bring both ends of the repeating pass to the level
 * where the first pass stops, over 8 ms. For a single repeating buffer,
 * bring only the residual tail to zero, preserving the attack. */
function join(first: Stereo, next?: Stereo) {
  const count = Math.round(rate * 0.008)
  for (const side of ['left', 'right'] as const) {
    const pass = (next ?? first)[side]
    const level = next ? first[side].at(-1)! : 0
    const end = pass.length - 1
    const head = next ? level - pass[0]! : 0,
      tail = level - pass[end]!
    for (let i = 0; i < count; i++) {
      const u = i / count
      const ease = (1 - u) ** 2 * (1 + 2 * u)
      pass[i] = pass[i]! + head * ease
      pass[end - i] = pass[end - i]! + tail * ease
    }
  }
}
/** Ease the end of the repeating pass into the end of the first one, because
 * both lead to the same downbeat. The gain follows how alike the two are, so
 * neither a steady tone nor a drifting drone swells or dips on the way. */
export function blendSeam(first: Stereo, next: Stereo, count: number) {
  const size = next.left.length
  const from = size - Math.min(size, count)
  let ab = 0
  let aa = 0
  let bb = 0
  for (const side of ['left', 'right'] as const)
    for (let i = from; i < size; i++) {
      const a = next[side][i]!
      const b = first[side][i]!
      ab += a * b
      aa += a * a
      bb += b * b
    }
  const alike = aa && bb ? Math.max(0, ab / Math.sqrt(aa * bb)) : 1
  for (let i = from; i < size; i++) {
    const u = (i + 1 - from) / (size - from)
    const b = u * u * (3 - 2 * u)
    const a = 1 - b
    const gain = 1 / Math.sqrt(a * a + b * b + 2 * a * b * alike)
    for (const side of ['left', 'right'] as const)
      next[side][i] = gain * (a * next[side][i]! + b * first[side][i]!)
  }
}

/** Render the first pass and the one that repeats as one long run. An effect
 * finds its input in both, an instrument finds them silent. */
export function renderOn(d: Device, patch: Patch, frame: AudioFrame, first: Stereo, seam: number) {
  const { left, right, notes, controls, bars = 1 } = frame
  const size = left.length
  // The second pass starts on a whole frame, which may be just after the beat.
  const later = (size * frame.tempo) / (15 * frame.rate)
  const twice = <T extends { at: number }>(events: readonly T[]) => [
    ...events,
    ...events.map(e => ({ ...e, at: e.at + later })),
  ]
  const run = { left: new Float32Array(size * 2), right: new Float32Array(size * 2) }
  for (const side of ['left', 'right'] as const) {
    run[side].set(first[side])
    run[side].set(frame[side], size)
  }
  d.render!(patch, {
    ...frame,
    ...run,
    open: true,
    length: frame.length * 2,
    bars: bars * 2,
    notes: twice(notes),
    controls: twice(controls),
  })
  for (const [side, output] of [
    ['left', left],
    ['right', right],
  ] as const) {
    first[side].set(run[side].subarray(0, size))
    output.set(run[side].subarray(size))
  }
  blendSeam(first, frame, Math.round(seam * frame.rate))
}
/** Keep one signal per original bus through the effect chain. With Audio To
 * set to Instrument, receivers on the same MIDI channel keep their own faders. */
export function renderDevices(
  song: MusicProject,
  _sources: MusicProject,
  parts: RenderedPart[],
  loop = false,
) {
  const { sequence } = song
  const cache = renders.get(song) ?? new Map<string, Render>()
  renders.set(song, cache)
  for (const channel of channelNumbers) {
    const part = sequence.channel(channel)
    if (!sequence.channelAudible(channel)) continue
    const chain = sequence.chain(channel)
    // A completely dry insert must not force a new loop join or sum the dry buses.
    const processors = chain.order.filter(id => {
      const patch = chain.patches?.[id]
      if (chain.bypassed.includes(id) || !deviceBank.get(id)?.render) return false
      if (id === 'bufferbend' && patch?.mode === 0 && patch.amount === 0) return false
      return !guitarBypassed(id, patch)
    })
    if (!processors.length) continue
    const score = sequence.score(channel)
    const gain = (part.expression * part.volume) / (127 * 127)
    const placed = midiPan(part.pan)
    rackSounds ??= Object.freeze(Array.from({ length: 16 }, (_, i) => recording(i + 1)))
    const length = Math.ceil(rate * sequence.seconds)
    const patchOf = (id: string) => chain.patches?.[id] ?? defaultsFor(deviceBank.get(id)!)
    const seamOf = (id: string) => (loop ? (deviceBank.get(id)!.carries?.(patchOf(id)) ?? 0) : 0)
    // Only Synth has instruments that can carry tails into the next lap.
    // Other buses need a first pass of their own when an effect runs on.
    const flows = processors.some(id => deviceBank.get(id)!.kind === 'effect' && seamOf(id))
    const rings = flows || processors.some(id => (loop && deviceBank.get(id)!.rings) || seamOf(id))
    const signals = new Map<Bus, { buffer: AudioBuffer; passes: Stereo[]; lead: number }>()
    const signal = (source: Bus) => {
      let output = signals.get(source)
      if (!output) {
        const lead = rings && (flows || source === 'Synth') ? Math.round(rate * sequence.seconds) : 0
        const buffer = new AudioBuffer({ length: lead + length, numberOfChannels: 2, sampleRate: rate })
        const span = (from: number, to: number): Stereo => ({
          left: buffer.getChannelData(0).subarray(from, to),
          right: buffer.getChannelData(1).subarray(from, to),
        })
        const passes = lead ? [span(0, lead), span(lead, lead + length)] : [span(0, length)]
        output = { buffer, passes, lead }
        signals.set(source, output)
      }
      return output
    }
    if (processors.some(id => deviceBank.get(id)!.kind === 'effect')) {
      for (let index = parts.length - 1; index >= 0; index--) {
        const item = parts[index]!
        if (item.channel !== channel) continue
        const { passes } = signal(item.source)
        for (const { left, right } of passes) {
          const l = item.buffer.getChannelData(0)
          const r = item.buffer.getChannelData(1)
          for (let i = 0; i < Math.min(l.length, left.length); i++) {
            left[i] = left[i]! + l[i]!
            right[i] = right[i]! + r[i]!
          }
        }
        parts.splice(index, 1)
      }
    }
    const frame = { ...score, scheduled: true, loop, rate, root: song.receiver.tuning, sources: rackSounds }
    let ringing = false
    for (const id of processors) {
      const d = deviceBank.get(id)!
      const params = patchOf(id)
      const seam = seamOf(id)
      if (d.kind === 'effect') {
        ringing ||= seam > 0
        for (const { passes } of signals.values()) {
          if (seam) {
            renderOn(d, params, { ...frame, ...passes[1]! }, passes[0]!, seam)
            continue
          }
          for (const pass of passes) d.render!(params, { ...frame, ...pass })
          if (loop && (ringing || passes.length === 1)) join(passes[0]!, passes[1])
        }
        continue
      }
      const both = seam > 0 || (loop && !!d.rings)
      ringing ||= both
      const slot = channel + '/' + id
      const key = JSON.stringify([params, score, frame.root, loop])
      let dry = cache.get(slot)
      if (dry?.key !== key) {
        const blank = (): Stereo => ({ left: new Float32Array(length), right: new Float32Array(length) })
        const pass = blank()
        const opening = both ? blank() : undefined
        if (seam) renderOn(d, params, { ...frame, ...pass }, opening!, seam)
        else d.render!(params, { ...frame, ...pass, ...(opening && { opening }) })
        const passes = opening ? [opening, pass] : [pass]
        dry = { key, passes, bytes: passes.length * (pass.left.byteLength + pass.right.byteLength) }
        remember(cache, slot, dry)
      }
      for (const [n, { left, right }] of signal('Synth').passes.entries()) {
        const input = dry.passes[n] ?? dry.passes[0]!
        for (let i = 0; i < left.length; i++) {
          const l = input.left[i]! * gain
          const r = input.right[i]! * gain
          left[i] = left[i]! + l * placed.left[0] + r * placed.right[0]
          right[i] = right[i]! + l * placed.left[1] + r * placed.right[1]
        }
      }
    }
    for (const [source, { buffer, lead }] of signals) {
      if (
        !buffer.getChannelData(0).every(Number.isFinite) ||
        !buffer.getChannelData(1).every(Number.isFinite)
      )
        throw RangeError('Invalid samples on MIDI channel ' + channel)
      parts.push({ channel, source, buffer, ...(lead ? { opening: lead / rate } : {}) })
    }
  }
  return parts
}
