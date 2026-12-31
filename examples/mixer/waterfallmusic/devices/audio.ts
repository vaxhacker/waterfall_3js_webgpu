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

/** New songs fade over 8 ms, given here in samples. */
const seam = Math.round(rate * 0.008)
/** Runs from 1 at the loop to 0 where the seam ends. */
const ease = (i: number) => (1 - i / seam) ** 2 * (1 + (2 * i) / seam)

/** Nothing rings past the end of this pass, so fade its last 8 ms unless the
 * sound ends there by itself. The gain stays between 0 and 1, so no tail gets
 * louder. It falls only as far as the first sample when both are on the same
 * side of zero. */
function settle(pass: Float32Array) {
  const end = pass.length - 1
  const first = pass[0]!
  if (pass[end]) {
    const kept = Math.max(0, Math.min(1, first / pass[end]))
    for (let i = 0; i < seam; i++) pass[end - i] = pass[end - i]! * (1 - (1 - kept) * ease(i))
  }
  // A note can start at full height. Its attack is not a fault of the loop,
  // so share a step that stands out between two samples and keep the rest.
  let near = 0
  for (let i = 0; i < seam; i++)
    near = Math.max(near, Math.abs(pass[i + 1]! - pass[i]!), Math.abs(pass[end - i]! - pass[end - i - 1]!))
  if (Math.abs(first - pass[end]!) > near) pass[0] = (pass[end]! + pass[1]!) / 2
}

/** An instrument starts each pass from rest, but a WF-33 or Sampler part can be
 * cut to the length of the loop. That sound bends no more at the seam than it
 * does on both sides, and a fade would only put a hole in it. */
function runsOn(pass: Float32Array) {
  const { length } = pass
  const bend = (i: number) => pass[(i + 1) % length]! - 2 * pass[i]! + pass[(i || length) - 1]!
  const usual = (from: number) => {
    let sum = 0
    for (let i = from; i < from + seam; i++) sum += bend(i) ** 2
    return Math.sqrt(sum / seam)
  }
  const most = 3 * Math.min(usual(1), usual(length - 1 - seam))
  return Math.abs(bend(length - 1)) <= most && Math.abs(bend(0)) <= most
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
    // Songs from 1.28 and older keep the join they were saved with. In new songs
    // a sound fades once, after its last effect, so every effect hears all of it.
    // A chain that rings needs each part to end cleanly before they are summed.
    const fades = loop && song.soundVersion > 0
    const last = processors.findLastIndex(id => deviceBank.get(id)!.kind === 'effect')
    for (const [index, id] of processors.entries()) {
      const d = deviceBank.get(id)!
      const ends = fades && (rings || index >= last)
      const params = chain.patches?.[id] ?? defaultsFor(d)
      if (d.kind === 'effect') {
        for (const [source, { passes }] of signals) {
          for (const pass of passes) d.render!(params, { ...frame, ...pass })
          if (fades ? ringing && passes[1] : loop && (ringing || passes.length === 1))
            join(passes[0]!, passes[1])
          else if (ends)
            for (const { left, right } of passes)
              for (const side of [left, right]) if (source === 'Synth' || !runsOn(side)) settle(side)
        }
        continue
      }
      const both = loop && carries(id)
      ringing ||= both
      const slot = channel + '/' + id
      const key = JSON.stringify([params, score, frame.root, loop, ends])
      let dry = cache.get(slot)
      if (dry?.key !== key) {
        const blank = (): Stereo => ({ left: new Float32Array(length), right: new Float32Array(length) })
        const pass = blank()
        const opening = both ? blank() : undefined
        d.render!(params, { ...frame, ...pass, ...(opening && { opening }) })
        // Only a device that rings carries its tail past the seam. Others stop there.
        if (ends && !opening) for (const side of [pass.left, pass.right]) settle(side)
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
