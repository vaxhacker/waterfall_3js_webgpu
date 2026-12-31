import { kitTitles, padLabel, padSound } from '@waterfallmusic/sdk/devices/legowelt-pads'
import { breakLoop, breakNames, breakRate, loopNames } from '@waterfallmusic/sdk/devices/breaks'
import { heldTakes } from '@waterfallmusic/sdk/devices/pad-recordings'
import { unpack } from '@waterfallmusic/sdk/devices/tape'

// The Legowelt recordings every Constellation instrument can play: DRUMWELT's
// kits, twelve held notes, and single-cycle spectra when a host supplies them.
type Tone = { label: string; harmonics: number[] }
export const kitNames = kitTitles
export const hitNames = kitNames.flatMap(name => ['kick', 'snare', 'hat'].map(role => name + ' ' + role))
const kitRate = 32000
/** Hits count through the kits, sixteen pads each. */
function read(index: number) {
  if (!Number.isInteger(index) || index < 0 || index >= 16 * kitNames.length) throw RangeError('Unknown hit')
  return padSound(index >> 4, index & 15).left
}
export function legoweltHit(index: number) {
  return { signal: read(index).slice(), rate: kitRate }
}

/** Interpolate at the host clock. No allocation in the sample loop. */
export function addDrum(
  out: Float32Array,
  rate: number,
  start: number,
  kit: number,
  pad: number,
  level: number,
  tune = 0,
  gate = Infinity,
) {
  if (!Number.isInteger(pad) || pad < 0 || pad > 15 || !kit || !level || start < 0 || start >= out.length)
    return
  const cut = read(16 * (kit - 1) + pad)
  const speed = (kitRate / rate) * 2 ** (tune / 12)
  const count = Math.min(out.length - start, Math.ceil((cut.length - 1) / speed), Math.round(gate * rate))
  for (let i = 0; i < count; i++) {
    const pos = i * speed
    const a = Math.floor(pos)
    const sample = cut[a]! + (cut[a + 1]! - cut[a]!) * (pos - a)
    out[start + i] = out[start + i]! + level * sample * Math.min(1, (count - i) / (rate * 0.003))
  }
}

// Pitched voices use Waterfall's measured single-cycle spectra, not drum hits.
const tones: Tone[] = []
export const toneNames = tones.map(w => 'Legowelt · ' + w.label)
export function legoweltCycle(index: number, size: number, limit = 48) {
  const tone = tones[index]
  if (!tone) throw RangeError('Unknown tone')
  const cycle = new Float32Array(size)
  let peak = 0
  for (let i = 0; i < size; i++) {
    let signal = 0
    for (let k = 0; k < Math.min(limit, tone.harmonics.length); k++)
      signal += tone.harmonics[k]! * Math.sin((2 * Math.PI * (k + 1) * i) / size)
    peak = Math.max(peak, Math.abs(signal))
    cycle[i] = signal
  }
  return cycle.map(v => v / (peak || 1))
}

const voices = ['Round', 'Braid', 'Glass', 'Reed', 'Bell', 'Hush', 'Tine', 'Wire']
// Each of the first eight stands in for the synthesized voice at the same
// place. Roots are MIDI notes measured from the recordings, with cents.
const heldNotes: [name: string, root: number][] = [
  ['FM tone', 59.97],
  ['Sailor strings', 60.02],
  ['FM bell', 71.01],
  ['Spook organ', 47.97],
  ['Foil bell', 60.05],
  ['Voice', 48],
  ['FM piano', 60.02],
  ['Koto', 60.11],
  ['DX200 bass', 35.99],
  ['FM horn', 47],
  ['FM pad', 48.01],
  ['Harp', 60.01],
]
export const heldNames = heldNotes.map(([name]) => 'Legowelt · ' + name)
/** Menu place of a held note. Songs store it, so new notes go at the end and
 * the eight synthesized voices keep the first eight places. */
export const held = (note: number) => voices.length + note
/** Menu place of a drum pad, counted through the kits. */
export const padCard = (index: number) => voices.length + heldNotes.length + index
/** Menu place of a one-bar drum break, after every kit. */
export const breakCard = (index: number) => padCard(16 * kitNames.length + index)
/** Menu place of a repeating sequence, after every break. */
export const loopCard = (index: number) => breakCard(breakNames.length + index)
/** Everything with a pitch: the voices and the held notes, without the drums. */
export const tunedCount = voices.length + heldNotes.length
export const sampleNames = [
  ...voices,
  ...heldNames,
  ...kitNames.flatMap((name, kit) =>
    Array.from({ length: 16 }, (_, pad) => name + ' · ' + padLabel(kit, pad)),
  ),
  ...breakNames.map(name => 'Break · ' + name),
  ...loopNames.map(name => 'Loop · ' + name),
]
export function sampleDial(key = 'sourceCard', label = 'Source', value = held(0)) {
  return {
    key,
    label,
    value,
    min: 0,
    max: sampleNames.length - 1,
    step: 1,
    sourceMenu: true,
    choices: sampleNames.slice(),
  }
}
const samples = new Map<number, { signal: Float32Array; rate: number; root: number }>()
const buffers = new WeakMap<BaseAudioContext, Map<number, AudioBuffer>>()
function referenceTone(index: number) {
  const out = new Float32Array(kitRate * 4)
  const fundamental = 440 * 2 ** (((index < 4 ? 48 : 60) - 69) / 12)
  for (let i = 0; i < out.length; i++) {
    const t = i / kitRate,
      phase = t * fundamental * Math.PI * 2
    const ring = Math.sin(phase * (1.5 + index * 0.51))
    const a = Math.sin(phase + (0.4 + index * 0.28) * ring * Math.exp(-t * 1.5))
    const b = Math.sin(phase * (2 + (index % 3)) + index * Math.sin(t * 4) * 0.31)
    out[i] = (0.32 * a + 0.14 * b) * Math.exp(-t * (0.54 + index * 0.22)) * Math.min(1, t * 220, (4 - t) * 25)
  }
  return out
}

/** Shared samples are read-only. Copy a signal before destructive processing. */
export function preparedSample(index: number) {
  if (!Number.isInteger(index) || index < 0 || index >= sampleNames.length)
    throw RangeError('Unknown prepared source')
  const found = samples.get(index)
  if (found) return found
  const note = heldNotes[index - voices.length]
  const loop = index - breakCard(0)
  const signal = note
    ? unpack('held-' + index, heldTakes[index - voices.length]!).left
    : index < voices.length
      ? referenceTone(index)
      : loop < 0
        ? read(index - tunedCount)
        : breakLoop(loop).left
  const sample = {
    signal,
    rate: loop < 0 ? kitRate : breakRate,
    root: note?.[1] ?? (index < 4 ? 48 : 60),
  }
  samples.set(index, sample)
  return sample
}
/** Playback ratio from a card's recorded MIDI note to a target in Hz. */
export function samplePitch(recorded: number, hz: number) {
  return (hz / 440) * 2 ** ((69 - recorded) / 12)
}

/** Add one tuned attack without looping. Frequency is in Hz, gate in seconds. */
export function addPitchedSample(
  out: Float32Array,
  rate: number,
  start: number,
  index: number,
  hz: number,
  level: number,
  gate = Infinity,
) {
  if (!level || !Number.isInteger(start) || start < 0 || start >= out.length || !(gate > 0)) return
  const sample = preparedSample(index)
  const stride = (sample.rate / rate) * samplePitch(sample.root, hz)
  if (!(stride > 0) || !Number.isFinite(stride)) return
  const signal = sample.signal
  const end = Math.min(out.length - start, Math.ceil((signal.length - 1) / stride), Math.round(gate * rate))
  for (let i = 0; i < end; i++) {
    const pos = i * stride
    const j = Math.floor(pos)
    const value = signal[j]! + (signal[j + 1]! - signal[j]!) * (pos - j)
    out[start + i] =
      out[start + i]! + value * level * Math.min(1, i / (rate * 0.001), (end - 1 - i) / (rate * 0.005))
  }
}

/** Share one mono buffer per source and context. Each voice owns its playback nodes. */
export function preparedBuffer(context: BaseAudioContext, index: number) {
  let cache = buffers.get(context)
  if (!cache) {
    cache = new Map()
    buffers.set(context, cache)
  }
  const existing = cache.get(index)
  if (existing) return existing
  const { signal, rate } = preparedSample(index)
  const buffer = context.createBuffer(1, signal.length, rate)
  buffer.getChannelData(0).set(signal)
  cache.set(index, buffer)
  return buffer
}
