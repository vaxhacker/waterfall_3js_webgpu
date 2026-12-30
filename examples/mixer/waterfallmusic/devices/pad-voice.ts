import { Reader, settingsFor } from '@waterfallmusic/sdk/devices/one-engine'
import { waveDials } from '@waterfallmusic/sdk/devices/one-model'
import type { Dial, Hit, Patch } from '@waterfallmusic/sdk/devices/types'

// A kit determines the source. Store only edits, indexed by kit slot, so a
// song with one tweaked pad doesn't acquire thousands of default parameters.
const controls = new Map<string, Dial>()
function add(key: string, label: string, min: number, max: number, value: number, step = 1) {
  controls.set(key, { key, label, min, max, value, step })
}
for (const field of waveDials) {
  if (
    !/^(asset|root$|tracking$|octave$|tune$|mode$|gate$|position$|motion$|handoff$|linkStart$|glide$|keyTrack$|bendRange$|retrigger$)/.test(
      field.key,
    )
  )
    controls.set(field.key, field)
}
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
// Incoming notes belong to the sixteen physical pads across all presets.
export function padNote(patch: Patch, pad: number) {
  return patch['note' + pad] ?? 36 + pad
}
export function padsFor(patch: Patch, note: number) {
  const matches: number[] = []
  for (let i = 0; i < 16; i++) if (padNote(patch, i) === note) matches.push(i)
  return matches
}
export function padField(key: string): Dial | undefined {
  if (/^note([0-9]|1[0-5])$/.test(key))
    return { key, min: 0, max: 127, step: 1, value: 36 + Number(key.slice(4)), label: 'Incoming note' }

  const m = /^p([0-9]|[1-3][0-9]|4[0-7])\.(\w+)$/.exec(key)
  return m ? controls.get(m[2]!) : undefined
}
export function padSettings(patch: Patch, slot: number): Patch {
  const p = { ...base, group: slot % 16 === 4 || slot % 16 === 5 ? 1 : 0 } as Patch
  const prefix = 'p' + slot + '.'
  for (const key of Object.keys(patch)) if (key.startsWith(prefix)) p[key.slice(prefix.length)] = patch[key]!
  p.end = Math.max(p.start! + 1, p.end!)
  p.loopEnd = Math.max(p.loopStart! + 2, p.loopEnd!)
  p.slice = Math.min(p.slice!, p.chop!)
  return p
}
export function plain(p: Patch) {
  return Object.keys(p).every(k => k === 'group' || k === 'voices' || k === 'seed' || p[k] === base[k])
}
export function cuts(p: Patch) {
  const a = [0]
  for (let j = 1; j < p.chop!; j++) {
    const v = p['cut' + j] || (j * 100) / p.chop!
    a.push(Math.min(100 - (p.chop! - j), Math.max(a[j - 1]! + 1, v)))
  }
  return [...a, 100]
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
export function strike(p: Patch, velocity: number, turn: number) {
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
  const edges = cuts(p)
  const at = (i: number) => p.start! + ((p.end! - p.start!) * edges[i]!) / 100
  const lo = at(slice),
    hi = at(slice + 1)
  const from = lo + ((hi - lo) * noise(seed + 1) * p.jitter!) / 100
  const strength = response(p, velocity)
  const variation = (2 * noise(seed + 2) - 1) * p.drift! + (strength / 127) * p.accent!
  const pitch = Math.min(25, Math.max(-25, p.transpose! + (p.fine! + variation) / 100))
  const semis = Math.min(24, Math.max(-24, Math.round(pitch)))
  return {
    slice,
    velocity: strength,
    voice: {
      ...p,
      mode: p.play === 2 ? 1 : 0,
      gate: p.play === 1 ? 1 : 0,
      start: from,
      end: hi,
      transpose: semis,
      fine: Math.round(100 * (pitch - semis)),
    } as Patch,
  }
}
export type PadStart = {
  audio: Float32Array[]
  patch: Patch
  note: number
  velocity: number
  turn: number
  tempo: number
  root: number
  hit?: Hit
  frames?: number
}
export type PadMessage =
  | { type: 'up' }
  | { type: 'stop' }
  | { type: 'update'; patch: Patch; tempo: number }
  | { type: 'expression'; wheel: number; pressure: number; bend: number }
// The full sampler enforces a 1% minimum trim. A chop can be much
// shorter, so pass exact boundaries after normalizing the other controls.
function padPlayback(voice: Patch, tempo: number) {
  return {
    ...settingsFor(voice, tempo),
    start: voice.start!,
    end: voice.end!,
    loopStart: voice.loopStart!,
    loopEnd: voice.loopEnd!,
  }
}
export class PadVoice {
  private reader: Reader
  private remaining = 0
  private heldLeft = 0
  private heldRight = 0
  constructor(
    rate: number,
    private args: PadStart,
  ) {
    const a = strike(args.patch, args.velocity, args.turn)
    const r = new Reader(rate, args.root)
    this.reader = r
    r.receive({
      type: 'load',
      audio: args.audio,
      s: padPlayback(a.voice, args.tempo),
      bank: { table: new Float32Array(), usable: false },
    })
    // Vary sample-and-hold and the random source with the strike, not repaint time.
    const warm = new Float32Array((args.turn * 31 + args.patch.seed!) % 257)
    r.render(warm, warm)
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
  message(m: PadMessage) {
    if (m.type === 'update') {
      this.args.patch = m.patch
      const next = strike(m.patch, this.args.velocity, this.args.turn)
      this.reader.receive({ type: 'set', s: padPlayback(next.voice, m.tempo) })
    } else if (m.type === 'up') this.reader.receive({ type: 'up', key: 'pad' })
    else this.reader.receive(m)
  }
  render(l: Float32Array, r: Float32Array) {
    this.reader.render(l, r)
    const s = this.reader.s
    const pan = s.pan / 100,
      gain = s.level / 100
    const { bits, crush, holdFrames, bitVelocity } = this.args.patch
    const offset = (response(this.args.patch, this.args.velocity) * bitVelocity!) / 127
    const scale = 2 ** (Math.max(2, Math.min(16, bits! + Math.round(offset))) - 1)
    const wet = crush! / 100
    const kept = Math.cos((Math.abs(pan) * Math.PI) / 2),
      moved = Math.sin((Math.abs(pan) * Math.PI) / 2)
    for (let j = 0; j < l.length; j++) {
      let a = l[j]!,
        b = r[j]!
      // Keep both channels on the same hold clock across render blocks.
      if (wet) {
        if (this.remaining <= 0) {
          this.heldLeft = Math.round(a * scale) / scale
          this.heldRight = Math.round(b * scale) / scale
          this.remaining = holdFrames!
        }
        this.remaining--
        a += (this.heldLeft - a) * wet
        b += (this.heldRight - b) * wet
      }
      l[j] = gain * (pan > 0 ? a * kept : a + b * moved)
      r[j] = gain * (pan > 0 ? b * kept : b + a * moved)
    }
  }
}
