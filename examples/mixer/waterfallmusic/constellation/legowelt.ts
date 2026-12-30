const local = { rate: 32000, kits: [], cuts: [], tones: [] }

// Every host shares the same prepared cards. Official builds carry an empty
// catalog. A private build can supply mono hits and single-cycle spectra.
type Tone = { label: string; harmonics: number[] }
const bank: { rate: number; kits: string[]; cuts: string[]; tones: Tone[] } = local
export const kitNames = bank.kits.map(title => 'Legowelt · ' + title)
export const hitNames = kitNames.flatMap(name => ['kick', 'snare', 'hat'].map(role => name + ' ' + role))
const decoded: Float32Array[] = []
function read(index: number) {
  if (!Number.isInteger(index) || index < 0 || index >= bank.cuts.length) throw RangeError('Unknown hit')
  decoded[index] ??= unpack(bank.cuts[index]!)
  return decoded[index]!
}
function unpack(encoded: string) {
  const pcm = atob(encoded)
  const cut = new Float32Array(pcm.length / 2)
  for (let i = 0; i < cut.length; i++) {
    const word = pcm.charCodeAt(2 * i) | (pcm.charCodeAt(2 * i + 1) << 8)
    cut[i] = ((word << 16) >> 16) / 32768
  }
  return cut
}
export function legoweltHit(index: number) {
  return { signal: read(index).slice(), rate: bank.rate }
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
  const speed = (bank.rate / rate) * 2 ** (tune / 12)
  const count = Math.min(out.length - start, Math.ceil((cut.length - 1) / speed), Math.round(gate * rate))
  for (let i = 0; i < count; i++) {
    const pos = i * speed
    const a = Math.floor(pos)
    const sample = cut[a]! + (cut[a + 1]! - cut[a]!) * (pos - a)
    out[start + i] = out[start + i]! + level * sample * Math.min(1, (count - i) / (rate * 0.003))
  }
}

// Pitched voices use Waterfall's measured single-cycle spectra, not drum hits.
const tones = bank.tones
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

// A private host can add a short, ordered list of sustained one-shots.
// The indices of these sources are independent of the percussion kit count.
type Reel = { label: string; root: number; pcm: string }
const reels: Reel[] = (bank as typeof bank & { reels?: Reel[] }).reels ?? []
const voices = ['Round', 'Braid', 'Glass', 'Reed', 'Bell', 'Hush', 'Tine', 'Wire']
const padLabels = [
  'Kick',
  'Snare',
  'Clap',
  'Rim',
  'Closed hat',
  'Open hat',
  'Shaker',
  'Cymbal',
  'Low tom',
  'High tom',
  'Hand drum',
  'Bell',
  'Kick II',
  'Snare II',
  'Blip',
  'Sweep',
]
export const reelNames = reels.map(x => 'Legowelt · ' + x.label)
export const sampleNames = [
  ...(reels.length ? reelNames : voices),
  ...kitNames.flatMap(name => padLabels.map(role => name + ' · ' + role)),
]
export function sampleDial(key = 'sourceCard', label = 'Source', value = 0) {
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
  const out = new Float32Array(bank.rate * 4)
  const fundamental = 440 * 2 ** (((index < 4 ? 48 : 60) - 69) / 12)
  for (let i = 0; i < out.length; i++) {
    const t = i / bank.rate,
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
  const reel = reels[index]
  const signal =
    index >= voices.length ? read(index - voices.length) : reel ? unpack(reel.pcm) : referenceTone(index)
  const sample = { signal, rate: bank.rate, root: reel?.root ?? (index < 4 ? 48 : 60) }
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
