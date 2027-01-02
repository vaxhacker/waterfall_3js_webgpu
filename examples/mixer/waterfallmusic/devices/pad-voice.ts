import { Reader, settingsFor } from '@waterfallmusic/sdk/devices/one-engine'
import { normalizeWave, waveDials } from '@waterfallmusic/sdk/devices/one-model'
import { panGains } from '@waterfallmusic/sdk/devices/stereo-pan'
import type { Dial, Hit, Patch, Source } from '@waterfallmusic/sdk/devices/types'

// The bank validates the complete set of pad edits. Recall replaces every
// setting, including edits the next kit leaves at its default.
const controls = new Map<string, Dial>()
function add(key: string, label: string, min: number, max: number, value: number, step = 1) {
  controls.set(key, { key, label, min, max, value, step })
}
const fixed = new Set([
  'tone',
  'root',
  'tracking',
  'octave',
  'tune',
  'mode',
  'gate',
  'position',
  'motion',
  'handoff',
  'linkStart',
  'glide',
  'keyTrack',
  'bendRange',
  'retrigger',
])
for (const field of waveDials) if (!fixed.has(field.key)) controls.set(field.key, field)
add('bitVelocity', 'To bits', -14, 14, 0)
add('loopStart', 'Loop start', 0, 98, 28, 0.01)
add('loopEnd', 'Loop end', 2, 100, 68, 0.01)
add('bits', 'Bits', 2, 16, 10)
add('holdFrames', 'Hold', 1, 48, 4)
add('crush', 'Lo-fi mix', 0, 100, 0)
add('play', 'Playback', 0, 2, 0)
add('chop', 'Slices', 1, 16, 1)
add('slice', 'Slice', 1, 16, 1)
add('pick', 'Slice play', 0, 3, 0)
add('accent', 'Velocity to pitch', -1200, 1200, 0)
add('curve', 'Velocity curve', -100, 100, 0)
add('group', 'Choke group', 0, 8, 0)
add('jitter', 'Start scatter', 0, 50, 0, 0.1)
add('drift', 'Pitch scatter', 0, 1200, 0)
add('sensitivity', 'Gate threshold', 1, 127, 1)
add('seed', 'Seed', 0, 999, 17)
for (let i = 1; i < 16; i++) add('cut' + i, 'Marker ' + i, 0, 100, 0, 0.01)
const base: Patch = {
  ...Object.fromEntries([...controls].map(([k, d]) => [k, d.value])),
  level: 100,
  attack: 1,
  sustain: 100,
  release: 75,
  cutoff: 8000,
  tune: 0,
  tracking: 0,
  root: 60,
  mode: 0,
  gate: 0,
}
export const fieldFor = (name: string) => controls.get(name)!
// Build these names once for the dials, worker signatures and live strikes.
// Even a single note needs every mapping, but only the pads it plays need settings.
const fields = [...controls.keys()]
const columns = Array.from({ length: 16 }, (_, pad) => ({
  note: 'note' + pad,
  threshold: 'p' + pad + '.sensitivity',
  keys: fields.map(key => 'p' + pad + '.' + key),
}))
export function audibleSettings(patch: Patch, pads: ReadonlySet<number>, overridesOnly = false) {
  const heard: Patch = {}
  if (patch.preset !== undefined) heard.preset = patch.preset
  for (let pad = 0; pad < columns.length; pad++) {
    const { note, keys } = columns[pad]!
    const mapping = patch[note]
    if (mapping !== undefined && (!overridesOnly || mapping !== 36 + pad)) heard[note] = mapping
    if (!pads.has(pad)) continue
    // Worklet strikes are reconstructed by padSettings. Compare against
    // its base, not the kit dials (the two hats override the choke group).
    for (let i = 0; i < keys.length; i++) {
      const key = keys[i]!
      const value = patch[key]
      if (value !== undefined && (!overridesOnly || !Object.is(value, base[fields[i]!]))) heard[key] = value
    }
  }
  return heard
}
// Incoming notes belong to the sixteen physical pads across all presets.
export function padNote(patch: Patch, pad: number) {
  return patch[columns[pad]?.note ?? 'note' + pad] ?? 36 + pad
}
/** The pads that a note strikes. One without a pad of its own strikes the pad 16, 32 or
 * more notes away, like the banks of a pad controller. A pattern starts at note 60,
 * above the last pad, and is heard as well. */
export function padsFor(patch: Patch, note: number) {
  const own: number[] = []
  const banked: number[] = []
  for (let i = 0; i < 16; i++) {
    const away = padNote(patch, i) - note
    if (!away) own.push(i)
    else if (away % 16 === 0) banked.push(i)
  }
  return own.length ? own : banked
}
export const padDials: Dial[] = columns.flatMap(({ note, keys }, pad) => {
  const label = 'Pad ' + (pad + 1) + ' '
  return [
    { key: note, min: 0, max: 127, step: 1, value: 36 + pad, label: label + 'note' },
    ...Array.from(controls, ([key, d], i) => ({
      ...d,
      key: keys[i]!,
      label: label + d.label,
      value: key === 'group' && (pad === 4 || pad === 5) ? 1 : base[key]!,
    })),
  ]
})
export function padSettings(patch: Patch, pad: number): Patch {
  const p: Patch = { ...base }
  const keys = columns[pad]?.keys
  if (keys)
    for (let i = 0; i < keys.length; i++) {
      const value = patch[keys[i]!]
      if (value != null) p[fields[i]!] = value
    }
  p.end = Math.max(p.start! + 1, p.end!)
  p.loopEnd = Math.max(p.loopStart! + 2, p.loopEnd!)
  p.slice = Math.min(p.slice!, p.chop!)
  return p
}
const cutPosition = (p: Patch, j: number) => p[`cut${j}`] || (j * 100) / p.chop!
export function cuts(p: Patch) {
  const a = [0]
  for (let j = 1; j < p.chop!; j++) {
    const v = cutPosition(p, j)
    a.push(Math.min(100 - (p.chop! - j), Math.max(a[j - 1]! + 1, v)))
  }
  a.push(100)
  return a
}
export function moveCut(p: Patch, index: number, value: number): Patch | undefined {
  if (index < 1 || index >= p.chop! || !Number.isFinite(value)) return
  const edges = cuts(p)
  const min = edges[index - 1]! + 1
  const max = edges[index + 1]! - 1
  const next = Math.min(max, Math.max(min, Number(value.toFixed(2))))
  if (next === edges[index]) return
  // Old songs can have crossed cuts. Keep every displaced neighbor where
  // it sounded before the edit, leaving untouched even cuts automatic.
  const edit: Patch = { [`cut${index}`]: next }
  for (let j = 1; j < p.chop!; j++) {
    if (j !== index && cutPosition(p, j) !== edges[j]) edit[`cut${j}`] = edges[j]!
  }
  return edit
}
/** Both editors use the audible neighbors, including evenly spaced defaults. */
export function cutBounds(edges: readonly number[], i: number) {
  if (i < 1 || i >= edges.length - 1) return
  return {
    min: Number((edges[i - 1]! + 1).toFixed(2)),
    max: Number((edges[i + 1]! - 1).toFixed(2)),
    value: Number(edges[i]!.toFixed(2)),
  }
}
// Partition the trimmed region by short-time energy rises. Keep a minimum
// distance between attacks and split the widest gap when there are too few.
export function detectCuts(data: Float32Array, p: Patch) {
  const start = Math.floor((data.length * p.start!) / 100)
  const size = Math.max(1, Math.ceil((data.length * p.end!) / 100) - start)
  const win = Math.max(1, Math.min(144, Math.floor(size / 128)))
  let prior = 0
  const peaks = []
  for (let i = 0; i < size; i += win) {
    let amp = 0
    for (let j = i; j < Math.min(i + win, size); j++) amp += Math.abs(data[start + j] ?? 0)
    if (amp > prior) peaks.push({ rise: amp - prior, pos: (i / size) * 100 })
    prior = amp
  }
  const edges = [0, 100]
  for (const { pos } of peaks.sort((a, b) => b.rise - a.rise)) {
    if (edges.length > p.chop!) break
    if (edges.every(v => Math.abs(pos - v) > 50 / p.chop!)) edges.push(pos)
  }
  edges.sort((a, b) => a - b)
  while (edges.length <= p.chop!) {
    let n = 1
    for (let j = 2; j < edges.length; j++) if (edges[j]! - edges[j - 1]! > edges[n]! - edges[n - 1]!) n = j
    edges.splice(n, 0, (edges[n]! + edges[n - 1]!) / 2)
  }
  return Object.fromEntries(edges.slice(1, -1).map((v, i) => ['cut' + (i + 1), Number(v.toFixed(2))]))
}
// Test the same gate as response() without constructing every pad control.
// A layer at zero gain can still choke another voice, so only skip a layer
// when the velocity itself would reject the strike.
export function acceptsStrike(patch: Patch, pad: number, velocity: number) {
  return velocity >= (patch[columns[pad]!.threshold] ?? base.sensitivity!)
}

export function response(p: Patch, velocity: number) {
  return velocity < p.sensitivity!
    ? 0
    : Math.max(1, Math.round(127 * (velocity / 127) ** (2 ** (-p.curve! / 50))))
}
function noise(seed: number) {
  let x = Math.imul(seed ^ 0x9e3779b9, 0x45d9f3b)
  x = Math.imul(x ^ (x >>> 16), 0x45d9f3b)
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296
}
const whole = Object.freeze([0, 100])
export function strike(p: Patch, velocity: number, turn: number) {
  return shapeStrike(p, velocity, turn, { ...p })
}

// Public strikes expose the full pad. Playback needs only the sampler fields.
// Write the same slice and pitch decisions into each caller's own patch.
function shapeStrike(p: Patch, velocity: number, turn: number, voice: Patch) {
  const n = p.chop!
  const seed = p.seed! + turn * 17
  const slice =
    p.pick === 1
      ? turn % n
      : p.pick === 2
        ? Math.floor(((velocity - 1) * n) / 127)
        : p.pick === 3
          ? Math.floor(noise(seed) * n)
          : p.slice! - 1
  const edges = n === 1 ? whole : cuts(p)
  const span = p.end! - p.start!
  const lo = p.start! + (span * edges[slice]!) / 100
  const hi = p.start! + (span * edges[slice + 1]!) / 100
  const from = lo + ((hi - lo) * noise(seed + 1) * p.jitter!) / 100
  const strength = response(p, velocity)
  const variation = (2 * noise(seed + 2) - 1) * p.drift! + (strength / 127) * p.accent!
  const pitch = Math.min(25, Math.max(-25, p.transpose! + (p.fine! + variation) / 100))
  const semis = Math.min(24, Math.max(-24, Math.round(pitch)))
  voice.mode = p.play === 2 ? 1 : 0
  voice.gate = p.play === 1 ? 1 : 0
  voice.start = from
  voice.end = hi
  voice.transpose = semis
  voice.fine = Math.round(100 * (pitch - semis))
  return { slice, velocity: strength, voice }
}
export type PadStart = {
  sound: Source
  patch: Patch
  note: number
  velocity: number
  turn: number
  tempo: number
  root: number
  hit?: Hit
  frames?: number
  clockFrame?: number
}
// The shared normalizer supplies and validates every default. Give it only
// the overrides on a strike or a live edit, each in a separate patch.
function waveOverrides(patch: Patch) {
  const wave: Patch = {}
  for (const { key, value } of waveDials) {
    const v = patch[key]
    if (v !== undefined && v !== value) wave[key] = v
  }
  return wave
}
function padPlayback({ patch, velocity, turn, tempo }: PadStart) {
  const { slice, velocity: strength, voice } = shapeStrike(patch, velocity, turn, waveOverrides(patch))
  const settings = settingsFor(voice, tempo)
  // A chop may be shorter than the sampler's minimum trim. Keep the
  // exact boundaries and the finer loop markers on this voice only.
  settings.start = voice.start!
  settings.end = voice.end!
  settings.loopStart = patch.loopStart!
  settings.loopEnd = patch.loopEnd!
  return { slice, velocity: strength, settings }
}
const warpDials = waveDials.filter(d => d.key === 'grainMs' || d.key.startsWith('warp'))
// Snapshot only the controls PadVoice.warp consumes. Panel settings can
// change again before the speaker is ready or the next block is due.
export function warpSettings(settings: Patch) {
  const timing: Patch = {}
  for (const { key } of warpDials) if (settings[key] !== undefined) timing[key] = settings[key]!
  return timing
}
export function sameWarp(a: Patch, b: Patch) {
  for (const { key } of warpDials) if (a[key] !== b[key]) return false
  return true
}

// A sample voice never uses a wavetable. Share the empty bank across hits.
const sampleBank = { table: new Float32Array(), usable: false }

export class PadVoice {
  private readonly reader: Reader
  readonly slice: number
  private amp?: Float32Array
  private remaining = 0
  private heldLeft = 0
  private heldRight = 0
  private readonly pan: ReturnType<typeof panGains>
  private readonly gain: number
  private readonly wet: number
  private readonly scale: number
  private readonly chopped: boolean
  private readonly holdFrames: number
  constructor(rate: number, args: PadStart) {
    const a = padPlayback(args)
    this.slice = a.slice
    // Hold should freeze the recording, never the attack or release.
    // Two scalars let the original pad and strike arguments go after note-on.
    this.chopped = (args.patch.chop ?? 1) > 1
    this.holdFrames = args.patch.holdFrames!
    if (this.chopped || args.patch.crush) this.amp = new Float32Array(512)
    const r = new Reader(rate, args.root, args.sound.rate)
    this.reader = r
    r.receive({
      type: 'load',
      audio: [args.sound.left],
      s: a.settings,
      bank: sampleBank,
      seedFrame: (args.turn * 31 + args.patch.seed!) % 257,
    })
    // Levels, pan and crushing are fixed for this strike. Live Warp
    // changes only the time reader, so keep these out of the block loop.
    this.pan = panGains(r.s.pan / 100)
    this.gain = r.s.level / 100
    this.wet = args.patch.crush! / 100
    const offset = (a.velocity * args.patch.bitVelocity!) / 127
    this.scale = 2 ** (Math.max(2, Math.min(16, args.patch.bits! + Math.round(offset))) - 1)
    // Free LFOs follow the host phase, independently of the per-strike noise seed.
    r.clockFrame = args.clockFrame ?? 0
    r.receive({
      type: 'down',
      key: 'pad',
      midi: args.note,
      velocity: a.velocity,
      ...(args.hit ? { hit: args.hit, length: args.frames ?? 1 } : {}),
    })
  }
  get active() {
    return this.reader.voices.length > 0
  }
  get released() {
    return this.reader.voices[0]?.rest !== Infinity
  }
  up() {
    this.reader.receive({ type: 'up', key: 'pad' })
  }
  wheel(value: number) {
    this.reader.receive({ type: 'expression', wheel: value, bend: 0 })
  }
  slide(value: number) {
    this.reader.receive({ type: 'slide', value })
  }
  // Keep the strike's exact slice, scattered pitch, envelope and read heads.
  // The shared reader can retime an active voice without a new note-on.
  warp(settings: Patch, tempo: number) {
    const s = this.reader.s
    if (s.tempo === tempo && sameWarp(s.patch, settings)) return
    const patch = waveOverrides(s.patch)
    for (const { key, value } of warpDials) patch[key] = settings[key] ?? value
    this.reader.receive({ type: 'set', s: { ...s, patch: normalizeWave(patch), tempo } })
  }
  render(l: Float32Array, r: Float32Array, count = l.length) {
    if (this.amp && this.amp.length < count) this.amp = new Float32Array(count)
    const amp = this.amp
    const frames = this.reader.renderBlock(l, r, false, amp, this.chopped, count)
    const { pan, gain, wet, scale, holdFrames } = this
    // The reader already wrote the finished stereo pair for an unaltered
    // pad. Slices and crushing have a separate envelope to apply here.
    // Always run the reader first so filters and live Warp keep advancing.
    if (!amp && !wet && gain === 1 && !pan.left[1] && !pan.right[0]) return
    for (let j = 0; j < frames; j++) {
      let a = l[j]!,
        b = r[j]!
      // Keep both channels on the same hold clock across render blocks.
      if (wet) {
        if (this.remaining <= 0) {
          this.heldLeft = Math.round(a * scale) / scale
          this.heldRight = Math.round(b * scale) / scale
          this.remaining = holdFrames
        }
        this.remaining--
        a += (this.heldLeft - a) * wet
        b += (this.heldRight - b) * wet
      }
      const level = gain * (amp?.[j] ?? 1)
      l[j] = level * (a * pan.left[0] + b * pan.right[0])
      r[j] = level * (a * pan.left[1] + b * pan.right[1])
    }
  }
}
