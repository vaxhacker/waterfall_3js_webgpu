import { midiPan } from '@waterfallmusic/sdk/devices/stereo-pan'
import { guitarBypassed } from '@waterfallmusic/sdk/guitar/devices'
import { recording } from '@waterfallmusic/sdk/devices/tape'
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
    const placed = midiPan(part.pan, song.soundVersion)
    rackSounds ??= Object.freeze(Array.from({ length: 16 }, (_, i) => recording(i + 1)))
    const length = Math.ceil(rate * sequence.seconds)
    // Only Synth has instruments that can carry tails into the next lap.
    // Other buses keep their own buffers, faders and one-pass effect state.
    const carries = (id: string) => {
      const d = deviceBank.get(id)!
      return typeof d.rings === 'function' ? d.rings(chain.patches?.[id] ?? defaultsFor(d)) : !!d.rings
    }
    const rings = loop && processors.some(carries)
    const signals = new Map<Bus, { buffer: AudioBuffer; passes: Stereo[]; lead: number }>()
    const signal = (source: Bus) => {
      let output = signals.get(source)
      if (!output) {
        const lead = rings && source === 'Synth' ? Math.round(rate * sequence.seconds) : 0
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
      const params = chain.patches?.[id] ?? defaultsFor(d)
      if (d.kind === 'effect') {
        for (const { passes } of signals.values()) {
          for (const pass of passes) d.render!(params, { ...frame, ...pass })
          if (loop && (ringing || passes.length === 1)) join(passes[0]!, passes[1])
        }
        continue
      }
      const both = loop && carries(id)
      ringing ||= both
      const slot = channel + '/' + id
      const key = JSON.stringify([params, score, frame.root, loop])
      let dry = cache.get(slot)
      if (dry?.key !== key) {
        const blank = (): Stereo => ({ left: new Float32Array(length), right: new Float32Array(length) })
        const pass = blank()
        const opening = both ? blank() : undefined
        d.render!(params, { ...frame, ...pass, ...(opening && { opening }) })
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
