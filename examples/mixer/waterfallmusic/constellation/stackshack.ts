import { strikeCapacity } from '@waterfallmusic/sdk/constellation/voices'
import { hostFourier } from '@waterfallsim/sdk/audio/fourier'
import { padCard, preparedSample, sampleDial, sampleNames } from '@waterfallmusic/sdk/constellation/legowelt'
import type { Dial, Frame, Module, Patch, Processor } from '@waterfallmusic/sdk/constellation/types'

export const layers = [0, 1, 2, 3] as const
export const cells = Array.from({ length: 16 }, (_, i) => i)
export const sampleTitles = sampleNames
export const filters = ['Low pass', 'High pass', 'Band pass', 'Bypass']
const rate = 32000
const frames = (ms: number) => Math.round((ms * rate) / 1000)
const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x))
const ratio = (st: number) => 2 ** (st / 12)

function field(
  key: string,
  label: string,
  value: number,
  min: number,
  max: number,
  unit = '',
  step = 1,
): Dial {
  return { key, label, value, min, max, unit, step, hidden: true }
}
function menu(key: string, label: string, value: number, choices: string[]): Dial {
  return { ...field(key, label, value, 0, choices.length - 1), choices }
}

const envelope = [
  field('attack', 'Attack', 1, 0, 160, ' ms'),
  field('decay', 'Decay', 96, 1, 500, ' ms'),
  field('sustain', 'Sustain', 52, 0, 100, '%'),
  field('gate', 'Gate', 238, 5, 1000, ' ms'),
  field('release', 'Release', 95, 2, 500, ' ms'),
].map(d => ({ ...d, hidden: false }))

// Each column is a separate instrument, including its sample source. The
// matrix rows follow this list so that its bits and the editor stay aligned.
export const rows = [
  'Sample',
  'Start',
  'Delay',
  'Speed',
  'Pitch',
  'Formant',
  'Pan',
  'Balance',
  'Filter',
  'Cutoff',
  'Q',
  'Reverse',
  'Stretch',
  'Flip L',
  'Flip R',
]
const initialCards = [padCard(0), padCard(17), padCard(35), padCard(4)]
export const layerDials: Dial[][] = layers.map(i => {
  const name = 'Layer ' + (i + 1) + ' '
  return [
    sampleDial('sample' + i, name + 'sample', initialCards[i]!),
    field('start' + i, name + 'start', 0, 0, 99.9, '%', 0.1),
    field('delay' + i, name + 'delay', [0, 6, 13, 2][i]!, 0, 240, ' ms', 0.1),
    field('speed' + i, name + 'speed', [100, 95, 114, 104][i]!, 25, 250, '%'),
    field('pitch' + i, name + 'pitch', [0, 2, -4, 5][i]!, -24, 24, ' st', 0.1),
    field('formant' + i, name + 'formant', 0, -12, 12, ' st', 0.1),
    field('pan' + i, name + 'pan', [0, -21, 29, 12][i]!, -100, 100, '%'),
    field('balance' + i, name + 'balance', [88, 44, 34, 25][i]!, 0, 100, '%'),
    menu('filter' + i, name + 'filter', [0, 1, 2, 1][i]!, filters),
    field('cutoff' + i, name + 'cutoff', [74, 34, 73, 70][i]!, 0, 100, '%'),
    field('q' + i, name + 'Q', 0.7, 0.5, 6, '', 0.1),
    menu('reverse' + i, name + 'direction', 0, ['Forward', 'Reverse']),
    menu('stretch' + i, name + 'playback', 0, ['Repitch', 'Stretch']),
    menu('left' + i, name + 'left polarity', 0, ['Normal', 'Inverted']),
    menu('right' + i, name + 'right polarity', 0, ['Normal', 'Inverted']),
  ]
})
export const allRows = (1 << rows.length) - 1
const rhythm = '2000100020012010'
const dials = [
  ...envelope,
  ...layerDials.flat(),
  field('solo', 'Solo layer', 0, 0, 4),
  field('focus', 'Edited layer', 0, 0, 3),
  field('page', 'Editor page', 0, 0, 1),
  field('seed', 'Variation seed', 37, 0, 65535),
  field('amount', 'Deviation', 25, 0, 100, '%'),
  field('tap', 'Strike', 0, 0, 65535),
  ...layers.flatMap(i => [
    field('mute' + i, 'Mute layer ' + (i + 1), 0, 0, 1),
    field('mask' + i, 'Matrix layer ' + (i + 1), i ? 0b1001101 : 0, 0, allRows),
  ]),
  ...cells.map(i => field('hit' + i, 'Strike ' + (i + 1), Number(rhythm[i]), 0, 2)),
]
const base: Patch = Object.fromEntries(dials.map(d => [d.key, d.value]))
function program(name: string, pattern: string, sources: number[], values: Patch) {
  const patch: Patch = { ...base, ...values }
  for (const i of layers) patch['sample' + i] = sources[i]!
  for (const i of cells) patch['hit' + i] = Number(pattern[i])
  return { name, patch }
}

const presets = [
  program('Short order', rhythm, initialCards, {}),
  program('Tin roof', '2001002010200100', [padCard(19), padCard(6), padCard(36), padCard(14)], {
    speed0: 138,
    pitch0: 4,
    pitch1: -5,
    filter0: 1,
    cutoff0: 30,
    filter2: 0,
    cutoff2: 98,
    delay1: 24,
    delay2: 45,
    delay3: 55,
    pan1: -74,
    pan2: 70,
    pan3: -39,
    balance3: 40,
    decay: 54,
    sustain: 31,
    gate: 110,
    release: 64,
  }),
  program('Night ferry', '2000001020000100', [padCard(40), padCard(41), padCard(11), padCard(21)], {
    stretch0: 1,
    speed0: 68,
    pitch0: -6,
    formant0: -4,
    speed1: 67,
    delay1: 86,
    reverse2: 1,
    stretch2: 1,
    speed2: 178,
    pitch2: 7,
    pan2: 55,
    filter2: 0,
    cutoff2: 85,
    pan3: -60,
    delay3: 167,
    speed3: 80,
    balance3: 39,
    gate: 490,
    release: 310,
    sustain: 80,
  }),
  program('Double scoop', '2000200020002000', [padCard(12), padCard(29), padCard(34), padCard(18)], {
    speed0: 87,
    cutoff0: 61,
    delay1: 18,
    delay2: 42,
    delay3: 61,
    pan2: -78,
    pan3: 78,
    stretch1: 1,
    speed1: 136,
    pitch1: -2,
    formant1: 6,
    filter2: 1,
    cutoff2: 55,
    cutoff3: 52,
    balance1: 59,
    balance2: 45,
    balance3: 45,
    decay: 133,
    sustain: 33,
  }),
]

/** One draw per address, including unselected cells. A mask change cannot
 * perturb a different layer's draw. Playback never advances the seed. */
export function vary(p: Patch, reset = false): Patch {
  const edit: Patch = {}
  if (!reset && !p.amount) return edit
  const seed = (p.seed! + 1) & 65535
  let state = Math.imul(seed + 731, 2654435761)
  for (const i of layers) {
    const mask = p['mask' + i]!
    for (const [j, d] of layerDials[i]!.entries()) {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0
      if (!(mask & (1 << j))) continue
      if (reset) {
        edit[d.key] = d.value
        continue
      }
      const value = p[d.key]!,
        radius = ((d.max - d.min) * p.amount!) / 100
      const low = Math.max(0, Math.ceil((value - radius - d.min) / d.step - 1e-7))
      const high = Math.floor((Math.min(d.max, value + radius) - d.min) / d.step + 1e-7)
      // At low deviation, a binary switch still has a proportional chance to change.
      const r = state / 4294967296
      if (d.choices && d.max === 1) edit[d.key] = r < p.amount! / 200 ? 1 - value : value
      else
        edit[d.key] = clamp(
          Number((d.min + (low + Math.floor(r * (high - low + 1))) * d.step).toFixed(4)),
          d.min,
          d.max,
        )
      edit.seed = seed
    }
  }
  return edit
}

export const cutoffHz = (value: number) => 30 * 450 ** (value / 100)
export function audible(p: Patch, i: number) {
  return (p.solo ? p.solo === i + 1 : !p['mute' + i]) && p['balance' + i]! > 0
}
export function strikeLevel(p: Patch, tick: number) {
  const step = ((Math.floor(tick) % 16) + 16) % 16
  return [0, 0.53, 1][p['hit' + step]!]!
}

// Offsets are relative to the leading edge in the selected direction.
// Stretch separates the timeline speed from the pitch of individual grains.
export function playback(p: Patch, i: number, root = 110) {
  const { signal, rate: sourceRate } = preparedSample(p['sample' + i]!)
  const speed = p['speed' + i]! / 100,
    stretch = !!p['stretch' + i]
  const tuning = clamp(root / 110, 0.125, 8) * ratio(p['pitch' + i]!)
  const sign = p['reverse' + i] ? -1 : 1
  const cut = Math.round(((signal.length - 1) * p['start' + i]!) / 100)
  const position = sign > 0 ? cut : signal.length - 1 - cut
  const step = ((sign * sourceRate) / rate) * (stretch ? tuning : speed * tuning)
  const advance = stretch ? ((sign * sourceRate) / rate) * speed : step
  return { signal, position, step, advance, count: Math.ceil((signal.length - cut) / Math.abs(advance)) }
}

/** Access for the Music face. Prepared signals belong to the shared sample bank. */
export function layerSignal(index: number) {
  return preparedSample(index).signal
}

function read(signal: Float32Array, at: number) {
  if (at < 0 || at >= signal.length) return 0
  const i = Math.floor(at),
    u = signal[i]!
  return u + ((signal[i + 1] ?? 0) - u) * (at - i)
}

const hop = 320
const fade = Float32Array.from({ length: hop }, (_, i) => 0.5 - 0.5 * Math.cos((Math.PI * i) / hop))

// Seek the nearest matching waveform across each overlap. The reference
// position is absolute so the small alignment corrections cannot drift.
function align(signal: Float32Array, previous: number, target: number, step: number) {
  let best = -Infinity,
    offset = 0
  for (let shift = -80; shift <= 80; shift += 4) {
    let dot = 0,
      a = 0,
      b = 0
    for (let n = 8; n < hop; n += 12) {
      const u = read(signal, previous + step * n)
      const v = read(signal, target + shift + step * n)
      dot += u * v
      a += u * u
      b += v * v
    }
    const score = dot / Math.sqrt(1e-12 + a * b) - Math.abs(shift) * 0.0008
    if (score > best) {
      offset = shift
      best = score
    }
  }
  return target + offset
}

function slice(plan: ReturnType<typeof playback>, length: number) {
  const { signal, position, step, advance } = plan
  const count = Math.min(plan.count, length)
  const out = new Float32Array(count)
  // Average subreads on faster passes, including in reverse.
  const taps = Math.min(8, Math.ceil(Math.abs(step)))
  const sample = (at: number) => {
    if (step > 0 ? at < position : at > position) return 0
    if (taps === 1) return read(signal, at)
    let sum = 0
    for (let i = 0; i < taps; i++) sum += read(signal, at + ((i - (taps - 1) / 2) * step) / taps)
    return sum / taps
  }
  if (step === advance) {
    for (let i = 0; i < count; i++) out[i] = sample(position + step * i)
    return out
  }
  let previous = position
  for (let start = 0; start < count; start += hop) {
    const target = position + (start + hop) * advance - hop * step
    const next = align(signal, previous, target, step)
    for (let n = 0; n < hop && start + n < count; n++) {
      const a = sample(previous + n * step),
        b = sample(next + n * step)
      out[start + n] = a + (b - a) * fade[n]!
    }
    previous = next + hop * step
  }
  return out
}

// Warp the smooth spectral envelope while preserving bin phases. The
// square-root Hann analysis and synthesis windows sum to unity in pairs.
const size = 512
const taper = Float64Array.from({ length: size }, (_, i) => Math.sin((Math.PI * i) / size))
export function shiftFormants(input: Float32Array, semitones: number) {
  if (!semitones) return input
  const fft = hostFourier(size)
  const scale = ratio(-semitones)
  const out = new Float32Array(input.length)
  const re = new Float64Array(size),
    im = new Float64Array(size)
  const half = size >> 1
  const energy = new Float64Array(half + 2),
    profile = new Float64Array(half + 1)
  for (let start = -half; start < input.length; start += half) {
    for (let j = 0; j < size; j++) re[j] = taper[j]! * (input[start + j] ?? 0)
    im.fill(0)
    fft(re, im)
    for (let k = 0; k <= half; k++) energy[k + 1] = energy[k]! + re[k]! ** 2 + im[k]! ** 2
    const floor = energy[half + 1]! * 1e-6 + 1e-12
    for (let k = 0; k <= half; k++) {
      const width = 3 + (k >> 4),
        a = Math.max(0, k - width),
        b = Math.min(half + 1, k + width + 1)
      profile[k] = Math.sqrt(floor + (energy[b]! - energy[a]!) / (b - a))
    }
    for (let k = 1; k < half; k++) {
      const index = Math.min(half, k * scale),
        lo = Math.floor(index)
      const wanted = profile[lo]! + (profile[Math.ceil(index)]! - profile[lo]!) * (index - lo)
      const gain = clamp(wanted / profile[k]!, 0.25, 4)
      re[k] = re[size - k] = re[k]! * gain
      im[k] = im[k]! * gain
      im[size - k] = -im[k]!
    }
    fft(im, re)
    for (let i = Math.max(0, -start); i < Math.min(size, input.length - start); i++)
      out[start + i] = out[start + i]! + (re[i]! * taper[i]!) / size
  }
  return out
}

function prepareLayer(p: Patch, i: number, root: number, length: number) {
  const source = slice(playback(p, i, root), length)
  return shiftFormants(source, p['formant' + i]!)
}

function filterLayer(p: Patch, i: number, data: Float32Array) {
  const mode = p['filter' + i]!
  const g = Math.tan((Math.PI * cutoffHz(p['cutoff' + i]!)) / rate),
    k = 1 / p['q' + i]!
  const norm = 1 / (1 + g * (g + k))
  let band = 0,
    low = 0
  for (let n = 0; n < data.length; n++) {
    const x = data[n]!
    const b = norm * (band + g * (x - low))
    const l = low + g * b
    low = 2 * l - low
    band = 2 * b - band
    const filtered = mode === 0 ? l : mode === 1 ? x - k * b - l : mode === 2 ? k * b : x
    data[n] = filtered * Math.min(1, n / 8, (data.length - 1 - n) / 80)
  }
  return data
}

export function renderLayer(p: Patch, i: number, root: number, length: number) {
  return filterLayer(p, i, prepareLayer(p, i, root, length))
}

/** Gate is the note-off time. Release always starts at the instantaneous
 * current level, even when a short gate interrupts the attack or decay. */
export function gainAt(p: Patch, ms: number) {
  const t = Math.min(ms, p.gate!)
  const hold = p.sustain! / 100
  const value =
    t < p.attack! ? t / p.attack! : hold + (1 - hold) * Math.max(0, 1 - (t - p.attack!) / p.decay!) ** 2
  return value * (1 - clamp((ms - p.gate!) / p.release!, 0, 1)) ** 2
}

// One unfiltered pass per layer, at most 48,001 samples each. Filter edits
// always start from that pass so they never stack up or rerun the FFT.
type LayerCache = {
  signature: string
  data: Float32Array
  prepared?: { key: string; source: Float32Array }
}
const sourceFields = ['sample', 'start', 'speed', 'pitch', 'formant', 'reverse', 'stretch']
function cachedLayer(p: Patch, i: number, root: number, length: number, cache: LayerCache[]) {
  const sourceKey = [root, length, ...sourceFields.map(key => p[key + i]!)].join('/')
  const signature = [sourceKey, p['filter' + i], p['cutoff' + i], p['q' + i]].join('/')
  const saved = cache[i]
  if (saved?.signature === signature) return saved.data
  const prepared =
    saved?.prepared?.key === sourceKey
      ? saved.prepared
      : { key: sourceKey, source: prepareLayer(p, i, root, length) }
  const data = filterLayer(p, i, prepared.source.slice())
  cache[i] = { signature, data, prepared }
  return data
}

export function renderStack(p: Patch, root = 110, cache?: LayerCache[]) {
  const count = frames(p.gate! + p.release!) + 1
  const left = new Float32Array(count),
    right = new Float32Array(count)
  for (const i of layers) {
    if (!audible(p, i)) continue
    const offset = frames(p['delay' + i]!)
    if (offset >= count) continue
    const length = count - offset
    const data = cache ? cachedLayer(p, i, root, length, cache) : renderLayer(p, i, root, length)
    const angle = ((p['pan' + i]! + 100) * Math.PI) / 400
    const level = (0.51 * p['balance' + i]!) / 100
    const l = (p['pan' + i] === 100 ? 0 : Math.cos(angle)) * level * (p['left' + i] ? -1 : 1)
    const r = Math.sin(angle) * level * (p['right' + i] ? -1 : 1)
    for (let n = 0; n < data.length; n++) {
      left[n + offset] = left[n + offset]! + l * data[n]!
      right[n + offset] = right[n + offset]! + r * data[n]!
    }
  }
  for (let n = 0; n < count; n++) {
    const gain = gainAt(p, (n * 1000) / rate)
    left[n] = gain * left[n]!
    right[n] = gain * right[n]!
  }
  return { left, right, rate }
}

// Reuse the complete hit until an audible field changes. Old hits keep
// their original buffer through edits and finish their own release.
const renderKeys = [
  ...envelope.map(d => d.key),
  ...layerDials.flat().map(d => d.key),
  'solo',
  ...layers.map(i => 'mute' + i),
]
// A press leaves these alone. A program, an undo or another scene does not. Skip
// the layer dials that a route can move, so a press still counts while one is moving.
const movable = new Set(
  layerDials
    .flat()
    .filter(d => !d.choices)
    .map(d => d.key),
)
const panel = dials.filter(d => d.hidden && d.key !== 'tap' && !movable.has(d.key)).map(d => d.key)
export interface Shack extends Processor {
  /** All MIDI keys strike the same stack. Velocity is the MIDI byte 1–127. */
  trigger(p: Patch, frame: Frame, note: number, velocity: number): void
}

export function createShack(context: BaseAudioContext, output: AudioNode): Shack {
  const guard = context.createWaveShaper()
  guard.curve = Float32Array.from({ length: 4097 }, (_, i) => 0.94 * Math.tanh((i - 2048) / 512))
  guard.connect(output)
  const cache: LayerCache[] = []
  const capacity = strikeCapacity(context, 64)
  const live = new Map<AudioBufferSourceNode, GainNode>()
  let buffer: AudioBuffer | undefined,
    previous: Patch | undefined,
    tuning = 0
  let last: Patch | undefined,
    closed = false
  function play(p: Patch, root: number, time: number, velocity: number) {
    if (closed || !velocity || !layers.some(i => audible(p, i))) return
    if (!Number.isFinite(root) || root <= 0 || !Number.isFinite(time)) return
    if (!buffer || root !== tuning || renderKeys.some(key => previous?.[key] !== p[key])) {
      const hit = renderStack(p, root, cache)
      buffer = context.createBuffer(2, hit.left.length, hit.rate)
      buffer.getChannelData(0).set(hit.left)
      buffer.getChannelData(1).set(hit.right)
      previous = { ...p }
      tuning = root
    }
    const at = Math.max(time, context.currentTime)
    if (!capacity.take(time, at, at + buffer.duration)) return
    const voice = context.createBufferSource(),
      gain = context.createGain()
    voice.buffer = buffer
    gain.gain.value = velocity / 4
    voice.connect(gain).connect(guard)
    live.set(voice, gain)
    voice.onended = () => {
      voice.disconnect()
      gain.disconnect()
      live.delete(voice)
    }
    voice.start(at)
  }
  return {
    recall: capacity.recall,
    trigger(p, frame, note, velocity) {
      if (!Number.isInteger(note) || note < 0 || note > 127) return
      if (!Number.isInteger(velocity) || velocity < 1 || velocity > 127) return
      play(p, frame.root, frame.time, velocity / 127)
    },
    update(p, root) {
      if (last && p.tap === 1 + (last.tap! % 65535) && panel.every(key => p[key] === last?.[key]))
        play(p, root, context.currentTime, 1)
      last = { ...p }
    },
    pulse(p, frame) {
      play(p, frame.root, frame.time, strikeLevel(p, frame.step))
    },
    close() {
      closed = true
      for (const [voice, gain] of live) {
        voice.onended = null
        voice.stop()
        voice.disconnect()
        gain.disconnect()
      }
      live.clear()
      cache.length = 0
      buffer = undefined
      previous = undefined
      guard.disconnect()
    },
  }
}

export const device: Module = {
  id: 'stackshack',
  title: 'Stack Shack',
  kind: 'instrument',
  accent: '#ffb863',
  help: 'Pick a drum to shape one layer. Strike plays the whole stack. Choose cells in the matrix to vary or reset only those settings.',
  patterns: true,
  tone: [...layers.map(i => 'sample' + i), ...envelope.map(d => d.key), ...layers.map(i => 'balance' + i)],
  routable: layerDials
    .flat()
    .filter(d => !d.choices)
    .map(d => d.key),
  dials,
  presets,
  create: createShack,
}
