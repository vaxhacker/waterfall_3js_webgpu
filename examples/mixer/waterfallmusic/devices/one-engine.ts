import { panGains } from '@waterfallmusic/sdk/devices/stereo-pan'
import { VoiceFilter } from '@waterfallmusic/sdk/devices/one-filter'
import { curve, VoiceMod } from '@waterfallmusic/sdk/devices/one-mod'
import { normalizeWave, stretchDials, type WaveAudio } from '@waterfallmusic/sdk/devices/one-model'
import { isToneAudio, toneRate as sourceRate } from '@waterfallmusic/sdk/devices/one-tones'
import { beatFrames, readSample, resetSampleLevels, WarpReader } from '@waterfallmusic/sdk/devices/one-warp'
import { inputNotes, type AudioFrame, type Hit, type Patch } from '@waterfallmusic/sdk/devices/types'

// Sources use a fixed rate and A440. Only playback follows the score's
// concert pitch, so retuning doesn't change the extracted timbre.
export const wavePeriod = 512
const N = wavePeriod
const FRAMES = 32
const BANDS = [64, 48, 32, 24, 16, 12, 8, 6, 4, 3, 2, 1]
const TAU = Math.PI * 2
const limit = (v: number, a: number, b: number) => Math.max(a, Math.min(v, b))
const hz = (note: number, concertA = 440) => concertA * 2 ** ((note - 69) / 12)
const cos = Float64Array.from({ length: N }, (_, i) => Math.cos((TAU * i) / N))
const sin = Float64Array.from({ length: N }, (_, i) => Math.sin((TAU * i) / N))

export function settingsFor(patch: Patch, tempo = 120) {
  const p = normalizeWave(patch)
  // When the matrix targets pan, apply the dial and modulation together
  // on each voice. Leave the output panner centered.
  let voicePan = 0
  for (let i = 1; i <= 6; i++) {
    const row = 'route' + i
    if (p[row + 'Source'] && p[row + 'Target'] === 5 && p[row + 'Depth'] && p.modAmount) {
      voicePan = p.pan!
      break
    }
  }
  return {
    patch: p,
    tempo,
    mode: (['sample', 'loop', 'wave'] as const)[p.mode!]!,
    root: p.root!,
    tune: p.tune!,
    snap: !!p.snap,
    start: p.start!,
    end: p.end!,
    gate: !!p.gate,
    reverse: !!p.reverse,
    loopStart: p.loopStart!,
    loopEnd: p.loopEnd!,
    seam: p.seam!,
    handoff: p.handoff!,
    position: p.position!,
    motion: p.motion!,
    attack: p.attack!,
    decay: p.decay!,
    sustain: p.sustain!,
    release: p.release!,
    filter: !!p.filter,
    cutoff: p.cutoff!,
    res: p.res!,
    voicePan,
    pan: p.pan! - voicePan,
    level: p.level!,
  }
}
export type WaveSettings = ReturnType<typeof settingsFor>
export interface WaveBank {
  table: Float32Array
  usable: boolean
}
export type ReaderMessage =
  | { type: 'load'; audio: WaveAudio; bank: WaveBank; s: WaveSettings; seedFrame?: number }
  | { type: 'set'; s: WaveSettings; bank?: WaveBank }
  | { type: 'expression'; bend: number; wheel: number; pressure?: number }
  | { type: 'slide'; value: number }
  | { type: 'down'; key: string; midi: number; velocity: number; hit?: Hit; length?: number }
  | { type: 'up'; key: string }
  | { type: 'stop' }

function checkChannels(audio: WaveAudio) {
  if (!audio[0]?.length) throw new RangeError('A recording needs at least one frame.')
  if (audio.length > 1 && audio[1]?.length !== audio[0].length)
    throw new RangeError('One Wave channels must have equal lengths.')
}
// A high transposition can read dozens of source frames per output frame.
// Filter the recorded attack too. Halving the trimmed recording in stages
// bounds the final fractional read, even through a large upward bend.
const radius = 24
function windowedSinc(x: number, cutoff: number, width: number) {
  if (x === 0) return cutoff
  const u = Math.PI * x
  const window = 0.42 + 0.5 * Math.cos(u / width) + 0.08 * Math.cos((2 * u) / width)
  return (Math.sin(cutoff * u) * window) / u
}
const odd = Float64Array.from({ length: 6 }, (_, i) => windowedSinc(2 * i + 1, 0.5, 12))
const balance = 0.5 + 2 * odd.reduce((a, b) => a + b, 0)
const resolution = 512
const kernel = Float32Array.from({ length: radius * resolution + 2 }, (_, i) =>
  windowedSinc(i / resolution, 0.945, radius),
)

function attackLevels(data: Float32Array, lo: number, hi: number) {
  const levels = [data.subarray(lo, hi)]
  let src = levels[0]!
  while (src.length > 24) {
    const out = new Float32Array(Math.ceil(src.length / 2))
    for (let i = 0; i < out.length; i++) {
      const j = 2 * i
      let sum = 0.5 * src[j]!
      for (let k = 0; k < odd.length; k++) {
        const d = 2 * k + 1
        sum += odd[k]! * (src[Math.max(0, j - d)]! + src[Math.min(src.length - 1, j + d)]!)
      }
      out[i] = sum / balance
    }
    levels.push(out)
    src = out
  }
  return levels
}

function attackWeight(t: number) {
  // The table position is nonnegative and bounded by radius * resolution.
  const j = t | 0
  return kernel[j]! + (kernel[j + 1]! - kernel[j]!) * (t - j)
}

function attackRead(attack: Attack, x: number, speed: number) {
  const levels = attack.left
  let level = 0
  while (speed >= 4 && level + 1 < levels.length) {
    speed *= 0.5
    x *= 0.5
    level++
  }
  const src = levels[level]!
  const right = attack.right[level]!
  const start = Math.max(0, Math.ceil(x - radius * speed))
  const end = Math.min(src.length - 1, Math.floor(x + radius * speed))
  const step = resolution / speed
  let sum = 0,
    other = 0,
    weight = 0
  if (right === src) {
    for (let i = start; i <= end; i++) {
      const w = attackWeight(Math.abs(i - x) * step)
      sum += src[i]! * w
      weight += w
    }
    other = sum
  } else {
    // Both channels have the same trim, position and stride.
    for (let i = start; i <= end; i++) {
      const w = attackWeight(Math.abs(i - x) * step)
      sum += src[i]! * w
      other += right[i]! * w
      weight += w
    }
  }
  attack.a = sum / weight
  attack.b = other / weight
  if (!level && speed < 2) {
    const a = readSample(src, x, 0, src.length - 1, 1)
    const b = right === src ? a : readSample(right, x, 0, src.length - 1, 1)
    attack.a = a + (attack.a - a) * (speed - 1)
    attack.b = b + (attack.b - b) * (speed - 1)
  }
}

// Snap to a sign change in the first channel within 512 frames. Keep exact
// document percentages and derive the same audio boundaries in every reader.
function crossing(data: Float32Array, edge: number, lo: number, hi: number) {
  const center = limit(edge, lo, hi)
  if (center === 0 || center === data.length) return center
  const zero = (i: number) => i >= lo && i <= hi && i > 0 && i < data.length && data[i - 1]! * data[i]! <= 0
  for (let d = 0; d <= 512; d++) {
    if (zero(center - d)) return center - d
    if (zero(center + d)) return center + d
  }
  return center
}
export function region(data: Float32Array, settings: WaveSettings): [number, number] {
  if (!data.length) throw new RangeError('A recording needs at least one frame.')
  // Clamp before the optional zero-crossing search. A one-frame sample is valid.
  const hi = limit(Math.round((settings.end * data.length) / 100), 1, data.length)
  const minimum = settings.mode === 'loop' && hi >= 2 ? 2 : 1
  const lo = limit(Math.floor((settings.start * data.length) / 100), 0, hi - minimum)
  if (!settings.snap) return [lo, hi]
  const a = crossing(data, lo, 0, hi - minimum)
  return [a, crossing(data, hi, a + minimum, data.length)]
}

// Build one source period per frame. Reuse the strongest frame's phases to
// prevent cancellation when moving through the table. Quiet frames borrow
// their closest usable neighbor. If all are silent, use recorded playback.
export function buildTable(audio: WaveAudio, sr: number, s: WaveSettings, _concertA = 440): WaveBank {
  checkChannels(audio)
  const left = audio[0]!,
    right = audio[1] ?? left
  const [lo, hi] = region(left, s)
  const period = Math.min(hi - lo, Math.max(4, sr / hz(s.root - s.tune / 100)))
  const bins = [],
    raw = new Float64Array(N)
  let loud = -1,
    ref = 0
  for (let f = 0; f < FRAMES; f++) {
    const base = lo + (hi - lo - period) * (s.reverse ? 1 - f / (FRAMES - 1) : f / (FRAMES - 1))
    const re = new Float64Array(65),
      im = new Float64Array(65),
      amp = new Float64Array(65)
    let power = 0
    for (let j = 0; j < N; j++) {
      const offset = limit(base + ((s.reverse ? N - 1 - j : j) * period) / N, lo, hi - 1)
      const a = readSample(left, offset, lo, hi - 1, 1)
      raw[j] = left === right ? a : (a + readSample(right, offset, lo, hi - 1, 1)) * 0.5
    }
    for (let k = 1; k <= 64; k++) {
      let a = 0,
        b = 0
      for (let j = 0; j < N; j++) {
        const u = (k * j) & (N - 1)
        a += raw[j]! * cos[u]!
        b += raw[j]! * sin[u]!
      }
      re[k] = a
      im[k] = b
      const mag = (Math.hypot(a, b) * 2) / N
      amp[k] = mag
      power += mag * mag * 0.5
    }
    const rms = Math.sqrt(power)
    if (rms > loud) {
      ref = f
      loud = rms
    }
    bins.push({ re, im, amp, rms })
  }
  const table = new Float32Array(BANDS.length * FRAMES * N)
  const best = bins[ref]!,
    target = Math.min(0.17, loud * 0.75)
  const usable = bins.map((b, i) => (b.rms >= loud * 0.025 ? i : -1)).filter(i => i >= 0)
  for (let f = 0; f < FRAMES; f++) {
    const near = usable.reduce((a, b) => (Math.abs(b - f) < Math.abs(a - f) ? b : a), ref)
    const entry = bins[near]!,
      v = new Float64Array(N)
    for (let k = 1; k <= 64; k++) {
      const mag = entry.amp[k]! * Math.min(10, target / Math.max(1e-9, entry.rms))
      const phase = Math.atan2(best.im[k]!, best.re[k]!),
        a = mag * Math.cos(phase),
        b = mag * Math.sin(phase)
      for (let j = 0; j < N; j++) {
        const u = (j * k) & (N - 1)
        v[j] = v[j]! + (a * cos[u]! + b * sin[u]!)
      }
      const band = BANDS.indexOf(k)
      if (band >= 0) table.set(v, (band * FRAMES + f) * N)
    }
  }
  let peak = 0
  for (const value of table) peak = Math.max(peak, Math.abs(value))
  if (peak > 0.9) for (let i = 0; i < table.length; i++) table[i] = table[i]! * (0.9 / peak)
  return { table, usable: loud > 1e-5 }
}

function bankKey(s: WaveSettings) {
  return [s.root, s.tune, s.start, s.end, s.snap, s.reverse].join('/')
}

interface PreparedBank {
  key: string
  bank: WaveBank
}
interface ToneBank {
  playback?: PreparedBank
  preview?: PreparedBank
  attack?: Pick<Attack, 'lo' | 'hi' | 'left' | 'right'>
}
const banks = new WeakMap<WaveAudio, ToneBank>()
function bankFor(audio: WaveAudio, s: WaveSettings, use: 'playback' | 'preview') {
  // A caller's decoded PCM can change between renders.
  if (s.mode !== 'wave' || !isToneAudio(s.patch.tone!, audio)) return buildTable(audio, sourceRate, s)
  const key = bankKey(s)
  const tone: ToneBank = banks.get(audio) ?? {}
  const prior = tone[use]
  if (prior?.key === key) return prior.bank
  // A panel editing a different trim can prepare it without evicting
  // the playing bank. Matching requests share the full extraction.
  const other = tone[use === 'playback' ? 'preview' : 'playback']
  const entry = other?.key === key ? other : { key, bank: buildTable(audio, sourceRate, s) }
  tone[use] = entry
  banks.set(audio, tone)
  return entry.bank
}

export function wavePreview(audio: WaveAudio, s: WaveSettings) {
  const { table, usable } = bankFor(audio, s, 'preview')
  // The display reads the widest band only. A separate array lets callers
  // keep or edit the preview without retaining or altering the bank.
  return { table: table.slice(0, FRAMES * N), usable }
}

function smoothRead(t: Float32Array, band: number, f: number, fade: number, phase: number) {
  const x = wave(t, band, f, phase)
  return fade > 0 ? x + (wave(t, band + 1, f, phase) - x) * fade : x
}

function wave(t: Float32Array, band: number, f: number, phase: number) {
  const frame = Math.min(FRAMES - 2, Math.floor(f)),
    mix = f - frame
  const j = Math.floor(phase),
    a = (band * FRAMES + frame) * N
  const b = a + j,
    c = a + ((j + 1) & (N - 1)),
    x = phase - j
  // Four-point Lagrange interpolation. Wrap inside one source cycle.
  const prev = a + ((j + N - 1) & (N - 1)),
    next = a + ((j + 2) & (N - 1))
  const m = (-x * (x - 1) * (x - 2)) / 6,
    u = ((x + 1) * (x - 1) * (x - 2)) / 2,
    v = (-(x + 1) * x * (x - 2)) / 2,
    w = ((x + 1) * x * (x - 1)) / 6
  return (
    (m * t[prev]! + u * t[b]! + v * t[c]! + w * t[next]!) * (1 - mix) +
    (m * t[prev + N]! + u * t[b + N]! + v * t[c + N]! + w * t[next + N]!) * mix
  )
}

// MIDI slide rests at 64. Preserve the endpoints in both directions.
const slideValue = (v: number) => limit((v - 64) / (v < 64 ? 64 : 63), -1, 1)

// The first and last points span the gate, including after the score
// trims a note. Hold the last value through the release.
function expression(hit: Hit, axis: 'bend' | 'pressure' | 'timbre', age: number, duration: number) {
  const values = hit.curves?.[axis]
  let value = hit[axis] ?? 0
  if (values?.length) {
    const at = (values.length - 1) * (duration > 0 ? Math.min(age / duration, 1) : 0)
    const i = Math.floor(at)
    value = values[i]! + (values[Math.ceil(at)]! - values[i]!) * (at - i)
  }
  if (!Number.isFinite(value)) return 0
  if (axis === 'timbre') return slideValue(value)
  return axis === 'bend' ? limit(value, -48, 48) : limit(value, 0, 127) / 127
}

// Periodic antiderivatives. The difference over a sample gives the exact
// mean modulation, including any corner or wrap inside the interval.
// Sampling just one side of a saw or square can bend the carrier off pitch.
function fmArea(phase: number, shape: number) {
  const edge = Math.min(phase, 1 - phase)
  if (shape === 1) return edge * (2 * phase - 1)
  if (shape === 2) return phase * (phase - 1)
  if (shape === 3) return edge
  return -Math.cos(TAU * phase) / TAU
}

interface Attack {
  a: number
  b: number
  lo: number
  hi: number
  left: Float32Array[]
  right: Float32Array[]
}

interface Oscillator {
  band: number
  fade: number
  inc: number
}

function tuneOscillator(osc: Oscillator, sr: number, frequency: number, peak: number, outer: number) {
  osc.inc = (N * Math.min(frequency, (sr * 0.49) / outer)) / sr
  const highest = peak * outer
  while (osc.band < BANDS.length - 1 && BANDS[osc.band]! * highest >= 0.45 * sr) osc.band++
  while (osc.band > 0 && BANDS[osc.band - 1]! * highest < 0.45 * sr) osc.band--
  // Fade partials before changing bands at 0.45 times the sample rate.
  osc.fade =
    osc.band + 1 >= BANDS.length ? 0 : Math.max(0, ((BANDS[osc.band]! * highest) / sr - 0.432) / 0.018)
}

// A detuned stack starts on the carrier's current phase. Coherent copies
// with zero detune reduce exactly to the solo oscillator, at any width.
class Stack implements Oscillator {
  readonly phases: Float64Array
  readonly ratios: Float64Array
  readonly spread: Float64Array
  started = false
  // The outgoing stack keeps its own tuning until the crossfade ends.
  band = 0
  fade = 0
  inc = 0
  left = 0
  right = 0
  constructor(p?: Patch) {
    // A solo oscillator needs its own running phase only while fading out.
    const n = p?.unison ?? 1
    this.phases = new Float64Array(n)
    this.ratios = new Float64Array(n)
    this.spread = new Float64Array(n)
    for (let k = 0; k < n; k++) {
      const side = n === 1 ? 0 : (2 * k) / (n - 1) - 1
      this.ratios[k] = 2 ** ((side * (p?.detune ?? 0)) / 1200)
      this.spread[k] = (side * (p?.width ?? 0)) / 100
    }
  }
  get outer() {
    return this.ratios[this.ratios.length - 1]!
  }
  read(table: Float32Array, v: Voice, osc: Oscillator = v) {
    if (!this.started) {
      this.phases.fill(v.phase)
      this.started = true
    }
    let left = 0,
      right = 0
    const { phases, spread, ratios } = this
    const { band, fade, inc } = osc
    const { frame } = v
    const count = phases.length
    for (let k = 0; k < count; k++) {
      const w = smoothRead(table, band, frame, fade, phases[k]!) / count
      left += w * (1 - spread[k]!)
      right += w * (1 + spread[k]!)
      const next = phases[k]! + inc * ratios[k]!
      phases[k] = next >= N ? next - N : next
    }
    this.left = left
    this.right = right
  }
}

interface Voice extends Oscillator {
  readonly table: Float32Array
  onset: Attack | undefined
  warp: WarpReader | undefined
  readonly warpEligible: boolean
  crossing: { head: Voice; ping: boolean; frames: number } | undefined
  edge: number
  edgeFade: number
  repitch: number
  midi: number
  hit: Hit | undefined
  duration: number
  glideFrom: number
  glide: number
  keyPitch: number
  fmPhase: number
  fmShape: number
  fmArea: number
  mod: VoiceMod
  filter: VoiceFilter
  releaseStart: number
  releaseFrames: number
  key: string
  mode: WaveSettings['mode']
  gate: boolean
  reverse: boolean
  lo: number
  hi: number
  speed: number
  len: number
  hold: number
  xfade: number
  loopStart: number
  loopEnd: number
  seam: number
  returning: boolean
  // Set once the loop has come round. Until then the recording before Loop
  // start has just been heard and belongs to the sound.
  looped: boolean
  stack: Stack | undefined
  outgoing: Stack | undefined
  // A queued solo is null. Undefined means no edit is waiting.
  queued: Stack | null | undefined
  transition: number
  tailSeam: number
  pos: number
  time: number
  phase: number
  frame: number
  vel: number
  env: number
  rest: number
  attack: number
  decay: number
  sustain: number
}

// Keep voice order for glide and stealing. Avoid allocating splice's result
// array in the audio callback, especially when the only pad voice ends.
function removeVoice(voices: Voice[], index: number) {
  const voice = voices[index]!
  if (index < voices.length - 1) voices.copyWithin(index, index + 1)
  voices.pop()
  return voice
}

// A single clock and envelope follow each key from the recorded onset to
// the held oscillator. Stealing a voice leaves only a bounded de-click tail.
export class Reader {
  readonly sr: number
  readonly concertA: number
  readonly sourceRate: number
  readonly voices: Voice[] = []
  readonly tail: Voice[] = []
  audio?: WaveAudio
  table!: Float32Array
  usable = false
  bend = 0
  wheel = 0
  pressure = 0
  slide = 0
  // A pad with an independent random seed can share the host LFO clock.
  // Consumed once, on the next note-on.
  clockFrame: number | undefined
  private onset: Attack | undefined
  private tableKey: string | undefined
  private readonly transitionFrames: number
  private frame = 0
  s!: WaveSettings

  constructor(rate: number, concertA = 440, inputRate = sourceRate) {
    this.sr = rate
    this.concertA = concertA
    this.sourceRate = inputRate
    this.transitionFrames = Math.max(1, Math.round(rate * 0.004))
  }
  receive(m: ReaderMessage) {
    if (m.type === 'load') {
      checkChannels(m.audio)
      resetSampleLevels(m.audio)
      this.clockFrame = undefined
      this.voices.length = 0
      this.tail.length = 0
      // A pad can start at its per-strike noise seed without rendering
      // silence. Its free LFO still follows the independent clockFrame.
      this.frame = m.seedFrame ?? 0
      this.bend = 0
      this.wheel = 0
      this.pressure = 0
      this.slide = 0
      this.onset = undefined
      this.audio = m.audio
      this.table = m.bank.table
      this.usable = m.bank.usable
      this.tableKey = m.s.mode === 'wave' ? bankKey(m.s) : undefined
      this.s = m.s
    } else if (m.type === 'set') {
      const prior = this.s.patch,
        next = m.s.patch
      // Only a change to the extraction inputs needs a new bank. Hosts can
      // prepare it off the audio thread. Sounding voices retain their table.
      if (m.bank || m.s.mode === 'wave') {
        const key = bankKey(m.s)
        if (m.bank || key !== this.tableKey) {
          const bank = m.bank ?? buildTable(this.audio!, this.sourceRate, m.s)
          this.table = bank.table
          this.usable = bank.usable
          this.tableKey = key
        }
      }
      const changeWarp =
        (prior.warp || next.warp) &&
        (((next.warp === 2 || next.warp === 3) && m.s.tempo !== this.s.tempo) ||
          prior.warp !== next.warp ||
          prior.warpStyle !== next.warpStyle ||
          stretchDials.some(d => prior[d.key] !== next[d.key]) ||
          prior.warpBeats !== next.warpBeats ||
          prior.grainMs !== next.grainMs ||
          prior.warpAnchor !== next.warpAnchor ||
          prior.warpTarget !== next.warpTarget ||
          prior.pingPong !== next.pingPong)
      this.s = m.s
      this.trimVoices(m.s.patch.voices!)
      for (const v of this.voices) {
        if (changeWarp && v.warpEligible && m.s.mode !== 'wave') {
          this.retime(v, !!prior.pingPong)
        }
        if (
          v.mode === 'wave' &&
          (prior.unison !== next.unison || prior.detune !== next.detune || prior.width !== next.width)
        ) {
          const stack = next.unison! > 1 && next.detune ? new Stack(next) : undefined
          // Replacing an audible stack mid-fade would jump straight to the
          // incoming wave. Keep only the latest edit until that fade ends.
          if (v.outgoing) v.queued = stack ?? null
          else this.switchStack(v, stack)
        }
        v.attack = Math.max(1, this.s.attack * 0.001 * this.sr)
        v.decay = Math.max(1, this.s.decay * 0.001 * this.sr)
        v.sustain = this.s.sustain / 100
      }
    } else if (m.type === 'expression') {
      this.bend = limit(m.bend, -100, 100)
      this.wheel = limit(m.wheel, 0, 100)
      this.pressure = limit(m.pressure ?? 0, 0, 1)
    } else if (m.type === 'slide') {
      this.slide = Number.isFinite(m.value) ? slideValue(m.value) : 0
    } else if (m.type === 'stop') {
      for (const v of this.voices) this.fade(v, 0.007)
    } else if (m.type === 'down' && this.audio) this.note(m.key, m.midi, m.velocity, m.hit, m.length)
    else if (m.type === 'up')
      for (const v of this.voices)
        if (v.key === m.key && (v.mode !== 'sample' || v.gate)) {
          if (v.mode === 'loop' && this.s.patch.playTail) {
            // Near the cut, the tail can be shorter than a single audio
            // block. Fade inside the existing loop rather than dropping
            // the gain in one frame or reading into the following slice.
            const fade = Math.min(0.002, this.s.release * 0.001)
            const left = v.warp ? v.warp.tailFrames(v.pos) : (v.len - v.pos) / v.speed
            if (left < fade * this.sr) {
              this.fade(v, fade)
              continue
            }
            v.mode = 'sample'
            v.edgeFade = this.transitionFrames
            if (v.warp) this.setWarp(v)
            else if (!this.s.patch.pingPong && v.seam && v.pos >= v.loopEnd - v.seam)
              v.tailSeam = this.transitionFrames
          }
          this.fade(v, this.s.release * 0.001)
        }
  }
  private switchStack(v: Voice, stack: Stack | undefined) {
    const previous = v.stack
    v.stack = stack
    if (previous ? !previous.started : !stack || (v.time <= v.hold && v.pos <= 0.68 * v.len)) return
    if (stack && previous && previous.phases.length === stack.phases.length) {
      stack.phases.set(previous.phases)
      stack.started = true
    }
    v.outgoing = previous ?? new Stack()
    v.outgoing.band = v.band
    v.transition = this.transitionFrames
  }
  fade(v: Voice, seconds: number) {
    const frames = Math.max(1, Math.floor(this.sr * seconds))
    if (v.rest > frames) {
      v.rest = frames
      v.releaseStart = v.env
      v.releaseFrames = frames
    }
  }
  private steal(index: number) {
    const old = removeVoice(this.voices, index)
    // A simultaneous chord can replace several never-sounded keys. Do not
    // let silent voices evict the actual de-click tail.
    if (!old.time || !old.env) return
    this.fade(old, 0.004)
    this.tail.push(old)
    if (this.tail.length > 8) this.tail.shift()
  }
  private trimVoices(max: number) {
    // Take a released voice before cutting a note whose key is still down.
    while (this.voices.length > max)
      this.steal(
        Math.max(
          0,
          this.voices.findIndex(v => v.rest < Infinity),
        ),
      )
  }
  // Warp is a Sample/Loop operation. A silent table's fallback still
  // belongs to Wavetable and must retain the original playback behavior.
  private retime(v: Voice, ping: boolean) {
    const mode = this.s.patch.warp
    const switching = !!v.warp !== (!!mode && mode !== 3)
    if (v.time) v.edgeFade = this.transitionFrames
    if (switching && v.time) {
      // The direct cursor can be far from the audible grains. If we
      // switch back mid-fade, reverse the weights and resume the actual
      // outgoing head. Never restart from an unheard intermediate head.
      const outgoing = { ...v, crossing: undefined }
      let frames = this.transitionFrames
      if (v.crossing) {
        const { head } = v.crossing
        frames -= v.crossing.frames
        v.warp = head.warp
        v.pos = head.pos
        v.returning = head.returning
        v.looped = head.looped
        v.tailSeam = head.tailSeam
      }
      v.crossing = frames ? { head: outgoing, ping, frames } : undefined
    }
    this.setWarp(v)
  }
  private setWarp(v: Voice) {
    const { s, sr, sourceRate: source, audio } = this
    const p = s.patch
    if (!audio || !v.warpEligible || s.mode === 'wave') return
    if (p.warp === 3) {
      v.warp = undefined
      v.repitch = (v.len / source) * (sr / beatFrames(p, sr, s.tempo))
    } else {
      v.repitch = 1
      v.warp = p.warp
        ? new WarpReader(
            v,
            audio[0]!,
            audio[1] ?? audio[0]!,
            p,
            sr,
            source,
            s.tempo,
            hz(s.root - s.tune / 100),
          )
        : undefined
    }
  }
  note(key: string, midi: number, velocity: number, hit?: Hit, length = 1) {
    if (!this.audio || velocity <= 0) return
    const { s, sr } = this
    const p = s.patch
    const previous = this.voices.at(-1)
    const glideFrom = previous?.time ? previous.keyPitch : midi
    for (let index = this.voices.length - 1; index >= 0; index--) {
      const v = this.voices[index]!
      if (
        (v.key === key && v.rest === Infinity && (v.mode !== 'sample' || v.gate)) ||
        (p.retrigger && v.midi === midi)
      )
        this.steal(index)
    }
    this.trimVoices(p.voices! - 1)
    const [lo, hi] = region(this.audio[0]!, s)
    const base =
      s.root +
      ((midi - s.root) * p.tracking!) / 100 +
      p.transpose! +
      p.fine! / 100 +
      12 * p.octave! +
      (this.bend * p.bendRange!) / 100 +
      (hit ? expression(hit, 'bend', 0, length) : 0)
    const speed = (this.sourceRate / sr) * (this.concertA / 440) * 2 ** ((base - s.root + s.tune / 100) / 12),
      len = hi - lo,
      duration = len / speed
    const pitch = hz(base, this.concertA),
      band = BANDS.findIndex(k => pitch * k < 0.45 * sr)
    const mode = len < 2 || (s.mode === 'wave' && !this.usable) ? 'sample' : s.mode
    const hold = Math.min(0.68 * duration, (sr * s.handoff) / 1000)
    const xfade = Math.max(1, Math.min(0.055 * sr, 0.3 * duration))
    let loopStart = p.linkStart ? 0 : Math.round((Math.max(0, len - 2) * s.loopStart) / 100)
    let loopEnd = Math.min(len, Math.max(loopStart + 2, Math.round((len * s.loopEnd) / 100)))
    if (s.snap && mode === 'loop') {
      const nearest = (at: number, min: number, max: number) =>
        s.reverse
          ? hi - crossing(this.audio![0]!, hi - at, hi - max, hi - min)
          : crossing(this.audio![0]!, lo + at, lo + min, lo + max) - lo
      if (loopStart > 0) loopStart = nearest(loopStart, 0, loopEnd - 2)
      if (loopEnd < len) loopEnd = nearest(loopEnd, loopStart + 2, len)
    }
    const seam = Math.min((this.sourceRate * s.seam) / 1000, (loopEnd - loopStart) * 0.45)
    // Share one bank per trim. Held notes keep their original boundaries.
    if (mode === 'wave' && (this.onset?.lo !== lo || this.onset.hi !== hi)) {
      // A fresh transport pass has a fresh Reader, even for the same
      // built-in tone. Its half-rate levels depend on the source trim,
      // not the key, the output rate or the direction of travel. Keep one
      // trim for the recording. A held voice keeps its old one.
      // Externally supplied banks and editable PCM always build their own.
      const entry = banks.get(this.audio)
      const tone = entry?.playback?.bank.table === this.table ? entry : undefined
      let levels = tone?.attack
      if (!levels || levels.lo !== lo || levels.hi !== hi) {
        const left = attackLevels(this.audio[0]!, lo, hi)
        const right = this.audio[1] ? attackLevels(this.audio[1], lo, hi) : left
        levels = { lo, hi, left, right }
        if (tone) tone.attack = levels
      }
      // The interpolation result belongs to this reader, never to the bank.
      this.onset = { ...levels, a: 0, b: 0 }
    }
    const voice: Voice = {
      table: this.table,
      onset: mode === 'wave' ? this.onset : undefined,
      warp: undefined,
      crossing: undefined,
      edge: 1,
      edgeFade: 0,
      warpEligible: s.mode !== 'wave',
      repitch: 1,
      key,
      lo,
      hi,
      mode,
      gate: s.gate,
      reverse: s.reverse,
      speed,
      len,
      hold,
      xfade,
      loopStart,
      loopEnd,
      seam,
      band: band < 0 ? BANDS.length - 1 : band,
      fade: 0,
      returning: false,
      looped: false,
      stack: mode === 'wave' && p.unison! > 1 && p.detune ? new Stack(p) : undefined,
      outgoing: undefined,
      queued: undefined,
      transition: 0,
      tailSeam: 0,
      pos: 0,
      time: 0,
      phase: 0,
      inc: (N * pitch) / sr,
      frame: s.position * 0.31,
      vel: limit(velocity / 127, 0, 1),
      env: 0,
      midi,
      hit:
        hit?.curves || hit?.pressure !== undefined || hit?.bend || hit?.timbre !== undefined
          ? hit
          : undefined,
      duration: length,
      glideFrom,
      glide: (p.glide! * sr) / 1000,
      keyPitch: midi,
      mod: new VoiceMod(sr, midi, velocity, this.frame, this.clockFrame),
      filter: new VoiceFilter(sr),
      fmPhase: 0,
      fmShape: -1,
      fmArea: 0,
      releaseStart: 0,
      releaseFrames: 1,
      rest: Infinity,
      attack: Math.max(1, s.attack * 0.001 * sr),
      decay: Math.max(1, s.decay * 0.001 * sr),
      sustain: s.sustain / 100,
    }
    this.clockFrame = undefined
    if (p.warp) this.setWarp(voice)
    this.voices.push(voice)
  }
  // Pitch modulation changes the recording stride and phase increment
  // together. The FM oscillator is never mixed into either audio channel.
  private tune(v: Voice, p: Patch, speed: number, pitch: number, fine: number, bend: number) {
    v.keyPitch = v.time < v.glide ? v.glideFrom + ((v.midi - v.glideFrom) * v.time) / v.glide : v.midi
    const delta = ((v.keyPitch - v.midi) * p.tracking!) / 100 + v.mod.pitch + bend
    let ratio = delta ? 2 ** (delta / 12) : 1
    // Select the band by peak excursion to avoid switching at audio rate.
    const peak = pitch * ratio * (p.fm ? 1 + v.mod.fmAmount * 0.01 : 1)
    if (p.fm) {
      const rate = (p.fmFixed ? p.fmHz! : pitch * ratio * p.fmRatio!) * fine
      const step = Math.min(rate / this.sr, 0.49)
      const end = v.fmPhase + step
      const next = end >= 1 ? end - 1 : end
      // Consecutive intervals share their boundary unless the shape changed.
      const shape = p.fmShape!
      const prior = shape === v.fmShape ? v.fmArea : fmArea(v.fmPhase, shape)
      v.fmShape = shape
      v.fmArea = fmArea(next, shape)
      const mean = (v.fmArea - prior) / step
      // Keep the recording moving at both extremes without a bias at full depth.
      ratio *= 1 + Math.min(0.9999, v.mod.fmAmount * 0.01) * limit(mean, -1, 1)
      v.fmPhase = next
    }
    v.speed = speed * ratio * v.repitch
    if (v.mode === 'wave') {
      // Detune can move only one side of a crossfade past a band or pitch limit.
      tuneOscillator(v, this.sr, pitch * ratio, peak, v.stack?.outer ?? 1)
      if (v.outgoing) tuneOscillator(v.outgoing, this.sr, pitch * ratio, peak, v.outgoing.outer)
    }
  }
  render(l: Float32Array, r: Float32Array) {
    this.renderBlock(l, r, false)
  }
  // Only the read head is doubled during a Warp switch. Both sides
  // feed the same filter, modulation and amp envelope, once per frame.
  private sampleLeft = 0
  private sampleRight = 0
  private readHead(v: Voice, left: Float32Array, right: Float32Array, ping: boolean) {
    let a: number,
      b: number,
      edge = 1
    if (v.warp) {
      v.warp.process(v, true)
      a = v.warp.left
      b = v.warp.right
      edge = v.warp.edge
    } else {
      // Bound both interpolation taps to the repeated region at the far edge.
      const pos = v.mode === 'loop' ? Math.min(v.pos, v.loopEnd - 1) : v.pos
      const x = limit(v.reverse ? v.hi - 1 - pos : v.lo + pos, v.lo, v.hi - 1)
      // Above twice the recorded speed the reader also draws on frames up to
      // two strides away. In a loop those must not come from before its start.
      const near = v.looped ? v.loopStart : 0
      const far = v.mode === 'loop' ? v.loopEnd : v.len
      const first = v.reverse ? v.hi - far : v.lo + near
      const last = (v.reverse ? v.hi - near : v.lo + far) - 1
      if (v.onset && v.speed > 1) {
        attackRead(v.onset, x - v.lo, v.speed)
        a = v.onset.a
        b = v.onset.b
      } else {
        a = readSample(left, x, first, last, v.speed)
        b = right === left ? a : readSample(right, x, first, last, v.speed)
      }
      if (v.tailSeam || (v.mode === 'loop' && !ping && v.seam > 0 && v.pos >= v.loopEnd - v.seam)) {
        const j = v.pos - (v.loopEnd - v.seam),
          seamPos = v.loopStart + j
        const y = limit(v.reverse ? v.hi - 1 - seamPos : v.lo + seamPos, v.lo, v.hi - 1)
        // A key-up inside a splice phases the second head out while
        // the first continues into the release tail.
        const weight = Math.min(1, j / v.seam) * (v.tailSeam ? v.tailSeam-- / this.transitionFrames : 1)
        // The second head is always at the start of the loop, on the first lap too.
        const from = v.reverse ? first : v.lo + v.loopStart
        const to = v.reverse ? v.hi - 1 - v.loopStart : last
        a += (readSample(left, y, from, to, v.speed) - a) * weight
        b = left === right ? a : b + (readSample(right, y, from, to, v.speed) - b) * weight
      }
      if (v.mode === 'sample') {
        // Limit the closing ramp to the last 30% of short hits so the
        // attack remains identical to Wave Hold through the handoff.
        const ramp = Math.min(0.002 * this.sr, (0.3 * v.len) / v.speed)
        edge = limit((v.len - v.pos) / v.speed / ramp, 0, 1)
      }
      if (v.mode === 'loop' && ping) {
        // Reflect at the last playable frame and preserve overshoot,
        // even when a transposition skips several very short loops.
        const width = v.loopEnd - 1 - v.loopStart
        const next = v.pos + (v.returning ? -v.speed : v.speed)
        if (next >= v.loopEnd - 1 || (v.returning && next <= v.loopStart)) {
          const travel = (v.returning ? v.loopStart - next : next - v.loopStart) % (2 * width)
          v.returning = travel >= width
          v.looped = true
          v.pos = v.loopStart + (v.returning ? 2 * width - travel : travel)
        } else v.pos = next
      } else {
        v.pos += v.speed
        v.returning = false
        if (v.mode === 'loop' && v.pos >= v.loopEnd) {
          const start = v.loopStart + v.seam
          v.looped = true
          v.pos = start + ((v.pos - v.loopEnd) % (v.loopEnd - start))
        }
      }
    }
    this.sampleLeft = a
    this.sampleRight = b
    return edge
  }
  // Voices run newest first. When tracing, stop the other voices on the
  // same frame as the displayed key, even if pitch or warp changes its end.
  // A single pad voice can take its amp envelope separately so that
  // sample-and-hold never freezes the attack or the release.
  renderBlock(
    l: Float32Array,
    r: Float32Array,
    stopAtEdge: boolean,
    padAmp?: Float32Array,
    chopped = !!padAmp,
    count = l.length,
  ) {
    // A scheduled event or a choke can split a render quantum. Keep the
    // backing planes and touch only the requested prefix, including amp.
    let frames = Math.min(count, l.length)
    l.fill(0, 0, frames)
    r.fill(0, 0, frames)
    padAmp?.fill(0, 0, frames)
    if (!this.audio || !frames) return frames
    const follow = stopAtEdge ? this.voices.at(-1) : undefined
    const { s, sr } = this,
      left = this.audio[0]!,
      right = this.audio[1] ?? left
    const p = s.patch
    const ampCurve = p.ampCurve ?? 0
    const ping = !!p.pingPong
    const filter = !!p.filter
    const offset = p.transpose! + p.fine! / 100 + 12 * p.octave! + (this.bend * p.bendRange!) / 100
    const fine = 2 ** (p.fmFine! / 1200)
    for (let group = 0; group < 2; group++) {
      const voices = group ? this.tail : this.voices
      for (let z = voices.length - 1; z >= 0; z--) {
        const v = voices[z]!
        const base = s.root + ((v.midi - s.root) * p.tracking!) / 100 + offset
        const speed =
          (this.sourceRate / sr) * (this.concertA / 440) * 2 ** ((base - s.root + s.tune / 100) / 12)
        const pitch = hz(base, this.concertA)
        const velocity = p.velocity === 100 ? v.vel : 1 - ((1 - v.vel) * p.velocity!) / 100
        const mod = v.mod
        const bendHit = v.hit?.curves?.bend?.length ? v.hit : undefined
        const bend = !bendHit && v.hit?.bend ? expression(v.hit, 'bend', v.time, v.duration) : 0
        const pressureHit =
          v.hit?.pressure !== undefined || v.hit?.curves?.pressure?.length ? v.hit : undefined
        const slideHit = v.hit?.timbre !== undefined || v.hit?.curves?.timbre?.length ? v.hit : undefined
        const moving = mod.movingSources(
          p,
          !!pressureHit?.curves?.pressure?.length,
          !!slideHit?.curves?.timbre?.length,
        )
        // Key, patch, expression and wheel edits land on block boundaries.
        // A held key always refreshes both modulation and tuning on the
        // first sample. After that, update only what can still move.
        const changingPitch =
          v.outgoing || p.fm || bendHit || (v.glide && v.time < v.glide) || mod.changesPitch(moving)
        let pan = 0,
          kept = 0,
          moved = 0
        let i = 0
        for (; i < frames; i++) {
          if (v.rest <= 0 || (v.mode === 'sample' && v.pos >= v.len)) break
          const released = v.rest < Infinity
          if (!i || moving) {
            const pressure = pressureHit
              ? expression(pressureHit, 'pressure', v.time, v.duration)
              : this.pressure
            const slide = slideHit ? expression(slideHit, 'timbre', v.time, v.duration) : this.slide
            mod.tick(p, s.tempo, v.time, released, this.wheel, pressure, slide)
            // A wheel or key route can stay fixed even as other sources
            // move. Recompute both gains only when the actual pan changes.
            const nextPan = limit(s.voicePan + mod.pan, -100, 100)
            if (nextPan !== pan) {
              pan = nextPan
              const angle = (Math.abs(pan) * Math.PI) / 200
              kept = Math.abs(pan) === 100 ? 0 : Math.cos(angle)
              moved = Math.sin(angle)
            }
          }
          if (!i || changingPitch) {
            const amount = bendHit ? expression(bendHit, 'bend', v.time, v.duration) : bend
            this.tune(v, p, speed, pitch, fine, amount)
          }
          if (released) {
            v.rest--
            v.env = v.releaseStart * (1 - curve(1 - v.rest / v.releaseFrames, ampCurve))
          } else if (v.time < v.attack)
            v.env = curve(Math.min(1, (v.time + (padAmp ? 0 : 1)) / v.attack), ampCurve)
          else if (v.sustain === 1) v.env = 1
          else v.env = 1 - (1 - v.sustain) * curve(Math.min(1, (v.time - v.attack) / v.decay), ampCurve)
          let a = 0,
            b = 0,
            edge = 1
          // A rising pitch can exhaust the recording earlier than predicted.
          // Crossfade by the last 30% in either time or source position.
          const blend =
            v.mode === 'wave'
              ? limit(Math.max((v.time - v.hold) / v.xfade, (v.pos / v.len - 0.68) / 0.3), 0, 1)
              : 0
          if (blend < 1) {
            edge = this.readHead(v, left, right, ping)
            a = this.sampleLeft
            b = this.sampleRight
            const crossing = v.crossing
            if (crossing) {
              this.readHead(crossing.head, left, right, crossing.ping)
              const old = crossing.frames / this.transitionFrames
              a += (this.sampleLeft - a) * old
              b += (this.sampleRight - b) * old
              if (!--crossing.frames) v.crossing = undefined
            }
          }
          if (v.mode === 'wave') {
            const motion = s.motion ? Math.sin((TAU * 0.19 * v.time) / sr) * s.motion * 0.12 : 0
            v.frame += (limit((s.position + mod.position) * 0.31 + motion, 0, 31) - v.frame) * 0.003
            if (blend > 0) {
              let wl = 0,
                wr = 0
              if (v.stack) {
                v.stack.read(v.table, v)
                wl = v.stack.left
                wr = v.stack.right
              } else wl = wr = smoothRead(v.table, v.band, v.frame, v.fade, v.phase)
              if (v.outgoing) {
                v.outgoing.read(v.table, v, v.outgoing)
                const old = v.transition / this.transitionFrames
                wl += (v.outgoing.left - wl) * old
                wr += (v.outgoing.right - wr) * old
                if (!--v.transition) {
                  v.outgoing = undefined
                  if (v.queued !== undefined) {
                    this.switchStack(v, v.queued ?? undefined)
                    v.queued = undefined
                  }
                }
              }
              const dry = blend >= 1 ? 0 : Math.cos(blend * Math.PI * 0.5),
                wet = blend >= 1 ? 1 : Math.sin(blend * Math.PI * 0.5)
              a = a * dry + wl * wet
              b = b * dry + wr * wet
            }
            v.phase += v.inc
            if (v.phase >= N) v.phase -= N
          }
          if (filter || !i) {
            v.filter.process(a, b, p, mod.cutoff, mod.res, mod.drive)
            a = v.filter.left
            b = v.filter.right
          }
          if (pan) {
            if (pan > 0) {
              b += a * moved
              a *= kept
            } else {
              a += b * moved
              b *= kept
            }
          }
          // Fade the filtered output. A resonant filter can still ring at
          // full level after its input has faded out at the trim boundary.
          if (v.mode === 'sample' && (chopped || v.edgeFade)) {
            const remaining = v.warp ? v.warp.remaining : (v.len - v.pos) / v.speed
            if (chopped) {
              // A one-shot has no key-up. Close it at the actual cut, allowing
              // at most the last 30% for release so short chops keep their hit.
              const release = Math.max(1, Math.min(s.release * 0.001 * sr, 0.3 * (v.time + remaining)))
              const u = 1 - curve(limit(1 - remaining / release, 0, 1), ampCurve)
              edge = u * u * (3 - 2 * u)
            }
            if (v.edgeFade) {
              // Moving a marker or leaving a loop can put us partway
              // through a new release. Approach its gain from the last
              // audible value, reaching zero by the cut even on a short tail.
              const frames = Math.min(v.edgeFade--, Math.max(0, remaining))
              edge += (v.edge - edge) * (frames / (frames + 1))
            }
          }
          v.edge = edge
          if (padAmp) padAmp[i] = v.env * edge
          const gain = padAmp ? velocity * mod.volume : velocity * v.env * mod.volume * edge
          l[i] = l[i]! + a * gain
          r[i] = r[i]! + b * gain
          v.time++
        }
        if (v === follow) frames = i
        // Retire the voice before any note-on at this exact block boundary
        // can consult the glide source or enforce the polyphony limit.
        if (v.rest <= 0 || (v.mode === 'sample' && v.pos >= v.len)) removeVoice(voices, z)
      }
    }
    this.frame += frames
    return frames
  }
}

// Protect the instrument output after pan and gain. Use one continuous
// gain for both sides so a hot chord cannot push the stereo image sideways.
export function protectStereo(left: Float32Array, right: Float32Array, from = 0, to = left.length) {
  for (let i = from; i < to; i++) {
    const a = left[i]!,
      b = right[i]!,
      peak = Math.max(Math.abs(a), Math.abs(b))
    if (peak <= 0.95) continue
    const ratio = (0.95 + 0.05 * Math.tanh((peak - 0.95) * 20)) / peak
    left[i] = a * ratio
    right[i] = b * ratio
  }
}

function mix(left: Float32Array, right: Float32Array, s: WaveSettings) {
  const gain = s.level / 100
  const placed = panGains(s.pan / 100)
  for (let i = 0; i < left.length; i++) {
    const l = left[i]!,
      r = right[i]!
    left[i] = gain * (l * placed.left[0] + r * placed.right[0])
    right[i] = gain * (l * placed.left[1] + r * placed.right[1])
  }
}

interface Event {
  at: number
  message: Extract<ReaderMessage, { type: 'down' | 'up' | 'expression' | 'slide' }>
}

/** Read the newest sounding key at a display boundary. The waveform spans
 * the whole recording. The warp graph follows the trim in playback order,
 * including the return leg of a ping-pong loop. */
export interface WavePosition {
  index: number
  waveform: number
  source: number
}

function position(reader: Reader, v: Voice | undefined): WavePosition | undefined {
  if (!v) return
  // After the handoff only the oscillator plays. It has no recording cursor.
  if (v.mode === 'wave' && (v.time >= v.hold + v.xfade || v.pos >= v.len * 0.98)) return
  const pos = v.mode === 'loop' ? Math.min(v.pos, v.loopEnd - 1) : v.pos
  const absolute = limit(v.reverse ? v.hi - 1 - pos : v.lo + pos, v.lo, v.hi - 1)
  return {
    index: Number(v.key),
    waveform: (100 * absolute) / reader.audio![0]!.length,
    source: (100 * pos) / v.len,
  }
}

function modulatedFM(p: Patch) {
  if (!p.fm) return false
  if (p.fmAmount) return true
  for (let i = 1; i <= 6; i++) {
    const row = 'route' + i
    if (p[row + 'Source'] && p[row + 'Target'] === 3 && p[row + 'Depth'] && p.modAmount) return true
  }
  return false
}

// A modulator below Nyquist can still send a sideband above it. For
// wavetable FM the transport and print have the entire pass, so we can
// center the low-pass over each output sample without delaying a strike.
const fmTaps = Float64Array.from({ length: 129 }, (_, i) => windowedSinc(i - 64, 0.455, 64))
const fmSum = fmTaps.reduce((a, b) => a + b, 0)

function fmPass(reader: Reader, left: Float32Array, right: Float32Array) {
  const a = new Float32Array(512),
    b = new Float32Array(512)
  const l = new Float32Array(256),
    r = new Float32Array(256)
  let frame = 0
  function push(x: number, y: number, u: number, v: number) {
    const head = (frame * 2) & 255
    l[head] = x
    r[head] = y
    l[head + 1] = u
    r[head + 1] = v
    const out = frame++ - 32
    if (out < 0) return
    const mid = (head - 64) & 255
    // Don't ring into a silent interval before a key or after its release.
    if (!l[mid] && !r[mid] && !l[mid + 1] && !r[mid + 1]) return
    let sumL = 0,
      sumR = 0
    for (let j = 0; j < fmTaps.length; j++) {
      const k = (head - 128 + j) & 255
      sumL += l[k]! * fmTaps[j]!
      sumR += r[k]! * fmTaps[j]!
    }
    left[out] = sumL / fmSum
    right[out] = sumR / fmSum
  }
  return (end: number) => {
    while (frame < end) {
      const n = Math.min(a.length, 2 * (end - frame))
      reader.render(a.subarray(0, n), b.subarray(0, n))
      for (let i = 0; i < n; i += 2) push(a[i]!, b[i]!, a[i + 1]!, b[i + 1]!)
    }
    if (end === left.length) for (let j = 0; j < 32; j++) push(0, 0, 0, 0)
  }
}

/** Both transport and export supply an entire pass. Score positions already
 * include swing and note transforms. Round each boundary independently,
 * pairing by hit index so overlapping strikes on one pitch release separately. */
export function renderWave(
  patch: Patch,
  frame: AudioFrame,
  audio: WaveAudio,
  trace?: { stride: number; points: (WavePosition | undefined)[]; frames?: number[] },
): void {
  const { left, right, rate, root, tempo } = frame
  const notes = inputNotes(frame)
  left.fill(0)
  right.fill(0)
  const s = settingsFor(patch, tempo)
  if (!s.level || !notes.length || !audio[0]?.length) return
  const bank =
    s.mode === 'wave' ? bankFor(audio, s, 'playback') : { table: new Float32Array(0), usable: false }
  const factor = bank.usable && modulatedFM(s.patch) ? 2 : 1
  const reader = new Reader(rate * factor, root)
  const oversampled = factor === 2 ? fmPass(reader, left, right) : undefined
  reader.receive({ type: 'load', audio, bank, s })
  const framesPerStep = (rate * 15) / tempo
  const events: Event[] = []
  for (const c of frame.controls ?? []) {
    if (c.cc !== 1 && c.cc !== 74) continue
    const at = Math.max(0, Math.round(c.at * framesPerStep))
    if (at >= left.length) continue
    if (c.cc === 74) events.push({ at, message: { type: 'slide', value: c.value } })
    else events.push({ at, message: { type: 'expression', bend: 0, wheel: (100 * c.value) / 127 } })
  }
  for (const [index, hit] of notes.entries()) {
    if (hit.velocity <= 0 || hit.length <= 0) continue
    const at = Math.max(0, Math.round(hit.at * framesPerStep))
    if (at >= left.length) continue
    const key = String(index)
    const end = Math.max(at + 1, Math.round((hit.at + hit.length) * framesPerStep))
    events.push({
      at,
      message: {
        type: 'down',
        key,
        midi: hit.note,
        velocity: hit.velocity,
        hit,
        length: (end - at) * factor,
      },
    })
    if (end < left.length) events.push({ at: end, message: { type: 'up', key } })
  }
  // Release keys before new strikes that fall on the same output frame.
  events.sort((a, b) => a.at - b.at || Number(a.message.type === 'down') - Number(b.message.type === 'down'))
  let cursor = 0
  // Sample between render blocks, after all events on the same frame. Keep
  // display work out of the per-sample loop and out of standalone renders.
  let next = trace ? 0 : Infinity
  const advance = (until: number) => {
    while (cursor < until) {
      // A short strike can start and finish between two 50 Hz samples.
      // Record note edges as well as regular cursor samples.
      const voice = trace && reader.voices.findLast(v => v.rest > 0 && (v.mode !== 'sample' || v.pos < v.len))
      const age = voice?.time ?? 0
      if (trace && (trace.frames || cursor === next)) {
        trace.frames?.push(cursor)
        trace.points.push(position(reader, voice))
      }
      if (trace && cursor === next) next += Math.max(1, Math.round(trace.stride) || 1)
      // When a short key releases over a held key, resume tracing the
      // older voice on the first output frame after the release.
      const release =
        trace?.frames && voice && reader.voices.length > 1
          ? cursor + Math.ceil(voice.rest / factor)
          : Infinity
      let end = Math.min(until, next, release)
      if (oversampled) oversampled(end)
      else if (trace?.frames && voice?.mode === 'sample' && reader.voices.length > 1)
        end = cursor + reader.renderBlock(left.subarray(cursor, end), right.subarray(cursor, end), true)
      else reader.render(left.subarray(cursor, end), right.subarray(cursor, end))
      if (trace?.frames && voice && voice.time - age < (end - cursor) * factor) {
        trace.frames.push(cursor + Math.ceil((voice.time - age) / factor))
        trace.points.push(undefined)
      }
      cursor = end
    }
  }
  for (const { at, message } of events) {
    advance(at)
    reader.receive(message)
  }
  advance(left.length)
  mix(left, right, s)
  protectStereo(left, right)
}
