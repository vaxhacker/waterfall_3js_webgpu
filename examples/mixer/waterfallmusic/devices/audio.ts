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
 * where the first pass stops, over 8 ms. */
function join(first: Stereo, next: Stereo) {
  for (const side of ['left', 'right'] as const) {
    const pass = next[side]
    const level = first[side].at(-1)!
    const end = pass.length - 1
    const head = level - pass[0]!,
      tail = level - pass[end]!
    for (let i = 0; i < seam; i++) {
      pass[i] = pass[i]! + head * ease(i)
      pass[end - i] = pass[end - i]! + tail * ease(i)
    }
  }
}

/** Eight milliseconds in samples at the render rate. */
const seam = Math.round(rate * 0.008)
/** Runs from 1 at the loop to 0 where the seam ends. */
const ease = (i: number, count = seam) => (1 - i / count) ** 2 * (1 + (2 * i) / count)

// Half a wave at 20 Hz. Even a bass note reaches a peak in this window.
const halfWave = Math.round(rate * 0.025)

/** Bring the louder edge down to the quieter one, or both to zero when
 * their signs differ. Neither edge can get louder. */
function settle(pass: Float32Array, cut = Infinity) {
  const end = pass.length - 1
  const first = pass[0]!
  if (pass[end]) {
    const kept = Math.max(0, Math.min(1, first / pass[end]))
    for (let i = 0; i < seam; i++) pass[end - i] = pass[end - i]! * (1 - (1 - kept) * ease(i))
  }
  if (!first) return
  const level = Math.abs(first)
  const drop = Math.min(cut, level - Math.abs(pass[end]!))
  let steepest = 0
  for (let i = 0; i < seam; i++) steepest = Math.max(steepest, Math.abs(pass[i + 1]! - pass[i]!))
  if (drop <= steepest) return
  // The cubic's peak slope is 1.5. Match the ordinary change per sample
  // up to the 8 ms limit, including a flat opening with zero slope.
  // Give a rising attack at least 0.125 ms (six samples) to reach full gain.
  const count = Math.max(6, Math.min(seam, Math.ceil((1.5 * drop) / steepest)))
  for (let i = 0; i < count; i++) pass[i] = pass[i]! * (1 - (drop / level) * ease(i, count))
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

// Preserve a trimmed sample's attack after silence. Only fade as much of
// the opening as the preceding sound can account for.
function settleReceiver(pass: Float32Array) {
  if (runsOn(pass)) return
  let cut = 0
  for (const x of pass.subarray(-halfWave)) cut = Math.max(cut, Math.abs(x))
  settle(pass, cut)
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
    // Skip bypassed inserts before deciding which part gets the final fade.
    const processors = chain.order.filter(id => {
      const patch = chain.patches?.[id]
      if (chain.bypassed.includes(id) || !deviceBank.get(id)?.render) return false
      if (id === 'bufferbend' && patch?.mode === 0 && patch.amount === 0) return false
      return !guitarBypassed(id, patch)
    })
    const last = processors.findLastIndex(id => deviceBank.get(id)!.kind === 'effect')
    // A dry sampler buffer ends at the loop. WF-33 has a separate release.
    if (loop && last < 0)
      for (const part of parts)
        if (part.channel === channel && part.source === 'Grains')
          for (const side of [0, 1]) settleReceiver(part.buffer.getChannelData(side))
    if (!processors.length) continue
    const score = sequence.score(channel)
    const gain = (part.expression * part.volume) / (127 * 127)
    const placed = midiPan(part.pan)
    rackSounds ??= Object.freeze(Array.from({ length: 16 }, (_, i) => recording(i + 1)))
    const length = Math.ceil(rate * sequence.seconds)
    // Only Synth has instruments that can carry tails into the next lap.
    // Other buses keep their own buffers, faders and one-pass effect state.
    const carries = (id: string) => !!deviceBank.get(id)!.rings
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
    if (last >= 0) {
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
    // Only Synth mixes ringing instruments. Other buses stay dry until their last effect.
    for (const [index, id] of processors.entries()) {
      const d = deviceBank.get(id)!
      const ends = loop && (rings || index >= last)
      const params = chain.patches?.[id] ?? defaultsFor(d)
      if (d.kind === 'effect') {
        for (const [source, { passes }] of signals) {
          for (const pass of passes) d.render!(params, { ...frame, ...pass })
          if (ringing && passes[1]) join(passes[0]!, passes[1])
          else if (source === 'Synth' ? ends : loop && index === last)
            for (const { left, right } of passes)
              for (const side of [left, right]) {
                if (source === 'Synth') settle(side)
                else settleReceiver(side)
              }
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
