import { choiceMenu } from '@waterfallmusic/sdk/choice'
import { noteLimit } from '@waterfallmusic/sdk/devices/types'
import { recording, readTake } from '@waterfallmusic/sdk/devices/tape'
import type { AudioFrame, Device, Dial, Face, Hit, Patch, Score } from '@waterfallmusic/sdk/devices/types'

const buses = ['Kick', 'Snare', 'Clap', 'Crash', 'Hats', 'Clave', 'Arc', 'Bell']
const voices = [...buses, 'Open']
const takes = [
  ['D2', 'D4', 'D6'],
  ['D4', 'D2', 'D5'],
  ['K B', 'S B', 'D3'],
  ['S B', 'K B', 'D6'],
  ['D4', 'K + S', 'D5'],
  ['C + R', 'D6', 'A + B'],
  ['D5', 'K B', 'D1'],
  ['D6', 'S B', 'D3'],
]
// Positive socket numbers are divider outputs. Negative sockets take a
// signal from a bus after its selector, along the lower row of jacks.
const sources = [
  [[2], [4], [6]],
  [[4], [2], [5]],
  [[-1], [-2], [3]],
  [[-2], [-1], [6]],
  [[4], [-1, -2], [5]],
  [[-3, -4], [6], [-7, -8]],
  [[5], [-1], [1]],
  [[6], [-2], [3]],
]
const ops = ['OR', 'XOR', 'AND', 'A−B', 'B−A', 'A', 'B']
const keys = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']
const sequence = [0, 7, 2, 10, 5, 12, 3, -5]
const notes = [36, 38, 39, 49, 42, 75, 48, 72, 46]
const defaultMix = [92, 79, 60, 42, 55, 49, 72, 59, 53]
const range = (n: number) => Array.from({ length: n }, (_, i) => i)
const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x))
const mod = (x: number, n: number) => ((x % n) + n) % n
const dials: Dial[] = []
function param(
  key: string,
  label: string,
  min: number,
  max: number,
  value: number,
  advanced = true,
  unit = '',
) {
  dials.push({ key, label, min, max, value, step: 1, advanced, unit })
}
function mode(key: string, label: string, choices: string[], value = 0) {
  dials.push({ key, label, choices, min: 0, max: choices.length - 1, value, step: 1, advanced: true })
}
function scale(...classes: number[]) {
  return classes.reduce((acc, c) => acc | (1 << c), 0)
}
const dark = scale(0, 3, 5, 7, 10)
const bright = scale(0, 2, 4, 7, 9)
const glass = scale(1, 2, 6, 7, 11)
const whole = scale(0, 2, 4, 6, 8, 10)
const fourths = scale(0, 2, 5, 7, 9)
param('division', 'Pulses per 16th', 1, 3, 1)
mode('down', 'Count', ['Up', 'Down'])
mode('hold', 'Divider output', ['Trig', 'Hold'])
mode('reset', 'Restart dividers', ['Bar', 'Loop'])
for (const i of range(6)) {
  param('div' + i, 'Divider ' + (i + 1), 1, 24, [4, 3, 8, 2, 3, 5][i]!)
  param('shift' + i, 'Phase ' + (i + 1), 0, 23, [0, 2, 4, 1, 0, 1][i]!)
}
for (const [i, name] of buses.entries()) {
  mode('route' + i, name + ' input', takes[i]!)
  param('prob' + i, name + ' probability', -100, 100, [8, 38, -90, -22, -69, -12, -84, -90][i]!, true, '%')
  mode('gate' + i, name + ' split', ['Gate', 'Hold'])
}
for (const [i, name] of voices.entries()) {
  param('mix' + i, name + ' level', 0, 100, defaultMix[i]!, true, '%')
  param('tail' + i, name + ' decay', 20, 220, [100, 94, 85, 95, 82, 93, 120, 108, 98][i]!, true, '%')
}
mode('kick', 'Kick logic', ops)
mode('snare', 'Snare logic', ops)
mode('logic', 'Pitch logic', ['Dual', ...ops, 'Swap'])
param('open', 'Closed / open', -100, 100, -55, true, '%')
param('burst', 'Kick strikes', 1, 3, 1)
param('seed', 'Seed', 1, 9999, 518)
param('rate', 'Hold pulses', 1, 32, 3)
param('slew', 'Slew', 0, 100, 32, true, '%')
param('drift', 'Split bias', -100, 100, 18, true, '%')
param('couple', 'Cross FM', 0, 100, 32, true, '%')
param('accent', 'Accent', 0, 100, 37, false, '%')
param('tone', 'Metal', 0, 100, 51, false, '%')
const neutralDrop = 57
param('thump', 'Kick drop', 0, 100, neutralDrop, false, '%')
param('wire', 'Snare wire', 0, 100, 62, false, '%')
for (const i of [0, 1]) {
  const name = buses[6 + i]!
  mode('ping' + i, name + ' LPG', ['Off', 'Ping'], 1)
  mode('arp' + i, name + ' octaves', ['Fixed', 'Arp'], i)
  mode('source' + i, name + ' pitch', ['Noise', 'Ramp', 'Steps', 'Cross'], i)
  mode('sh' + i, name + ' modulation', ['Slew', 'S&H'])
  param('mask' + i, name + ' keys', 0, 4095, i ? fourths : dark)
  param('level' + i, name + ' CV level', -24, 24, i ? 9 : 7)
  param('offset' + i, name + ' CV offset', -12, 12, i ? 0 : -3)
  param('trans' + i, name + ' transpose', -12, 12, 0, true, 'st')
  param('pluck' + i, name + ' pluck', 0, 100, i ? 58 : 74, true, '%')
  param('damp' + i, name + ' damp', 0, 100, i ? 25 : 58, true, '%')
}
for (const [i, n] of sequence.entries()) param('step' + i, 'Pitch step ' + (i + 1), -12, 12, n)
param('input', 'Fold input', 0, 100, 27, true, '%')
param('bend', 'Bend', -90, 90, 9, true, '%')
param('limit', 'Fold limit', 10, 100, 76, true, '%')
param('width', 'Pulse width', 10, 90, 50, true, '%')
param('shape', 'Shape', 0, 100, 44, true, '%')
param('smooth', 'Smooth', 0, 100, 19, true, '%')
param('trim', 'Output', 0, 100, 74, true, '%')

function draw(seed: number, index: number, port: number) {
  let v = Math.imul(seed, 0x3f9b17) ^ Math.imul(index + 19, 0x62a9d9ed) ^ Math.imul(port + 5, 0x5ad4e6b)
  v = Math.imul(v ^ (v >>> 16), 0x7feb352d)
  v = Math.imul(v ^ (v >>> 15), 0x846ca68b)
  return ((v ^ (v >>> 16)) >>> 0) / 4294967296
}
function voltage(p: Patch, t: number, port: number) {
  const clock = t / p.rate!
  const step = Math.floor(clock)
  const last = draw(p.seed!, step - 1, port) * 2 - 1
  const held = draw(p.seed!, step, port) * 2 - 1
  const u = p.slew! ? Math.min(1, ((clock - step) * 100) / p.slew!) : 1
  return { held, out: last + (held - last) * u * u * (3 - 2 * u) }
}
function logic(a: boolean, b: boolean, op: number) {
  return [a || b, a !== b, a && b, a && !b, b && !a, a, b][op]!
}
// Dual keeps the sources separate. A and B fan one source out to both
// splitters. The two difference modes retain the opposing gate on Bell.
function pitchGates(a: boolean, b: boolean, mode: number): [boolean, boolean] {
  if (mode === 0) return [a, b]
  if (mode === 6) return [a, a]
  if (mode === 7) return [b, b]
  if (mode === 8) return [b, a]
  return [logic(a, b, mode - 1), logic(b, a, mode - 1)]
}

function pitch(p: Patch, i: number, t: number, index: number, cv: number, other: number) {
  const mask = p['mask' + i]!
  const phase = mod((p.down! ? -1 : 1) * index, 8)
  const source = [cv, phase / 3.5 - 1, p['step' + phase]! / 12, other][p['source' + i]!]!
  const base = Math.round(notes[6 + i]! + p['offset' + i]! + p['level' + i]! * source)
  const jump = p['arp' + i]! && (index + Math.floor(t / 8)) % 2 ? (i ? -12 : 12) : 0
  for (let distance = 0; distance <= 6; distance++)
    for (const test of [base - distance, base + distance])
      if (mask & (1 << mod(test, 12))) return clamp(test + p['trans' + i]! + jump, 0, 127)
  return -1
}

// A complete pass starts with all trigger latches low. A held rail stays
// connected to its selected outlet until the divider falls.
function play(p: Patch, s: Score) {
  const out: Hit[] = []
  const subdivision = p.division!
  const steps = Math.min(128 * (s.bars ?? 1), Math.ceil(s.length * subdivision))
  const history = new Array<number>(9).fill(0)
  const last = new Array<boolean>(8).fill(false)
  const count = [0, 0]
  const rows: {
    div: boolean[]
    inputs: boolean[]
    branch: number[]
    fired: boolean[]
    raw: number
    cv: number
  }[] = []
  let feedback = 0
  for (let t = 0; t < steps; t++) {
    const at = t / subdivision
    const div = range(6).map(i => {
      const period = p['div' + i]!
      const cycle = mod((p.down! ? -1 - t : t) - p['shift' + i]!, period)
      return cycle < (p.hold! ? Math.ceil(period / 2) : 1)
    })
    const motion = voltage(p, t, 20)
    const other = voltage(p, t, 21)
    const inputs = new Array<boolean>(8).fill(false)
    const branch = new Array<number>(9).fill(0)
    const fired = new Array<boolean>(9).fill(false)
    const route = (i: number, ...choices: boolean[]) => choices[p['route' + i]!]!
    function split(i: number, high: boolean) {
      if (i < 8) inputs[i] = high
      const prob = i === 8 ? p.open! : p['prob' + i]!
      const bias = (clamp((i % 2 ? other.out : motion.out) * 0.72 + feedback * 0.28, -1, 1) * p.drift!) / 100
      const threshold = (100 - prob + (100 - Math.abs(prob)) * bias) / 200
      const held = (p.hold! || p['gate' + (i === 8 ? 4 : i)]!) && history[i]!
      const gate = high ? held || (draw(p.seed!, t, i) < threshold ? 1 : 2) : 0
      history[i] = gate
      branch[i] = gate
      return gate
    }
    const k = split(0, route(0, div[1]!, div[3]!, div[5]!))
    const n = split(1, route(1, div[3]!, div[1]!, div[4]!))
    const kick = logic(div[0]!, k === 1, p.kick!)
    const snare = logic(div[2]!, n === 1, p.snare!)
    const clap = split(2, route(2, k === 2, n === 2, div[2]!))
    const crash = split(3, route(3, n === 2, k === 2, div[5]!))
    const hat = split(4, route(4, div[3]!, kick || snare, div[4]!))
    const style = split(8, hat === 1)
    const a = route(6, div[4]!, k === 2, div[0]!)
    const b = route(7, div[5]!, n === 2, div[2]!)
    const [arcGate, bellGate] = pitchGates(a, b, p.logic!)
    const arc = split(6, arcGate)
    const bell = split(7, bellGate)
    const clave = split(5, route(5, clap === 2 || crash === 2, div[5]!, arc === 2 || bell === 2))
    const gates = [kick, snare, clap === 1, crash === 1, style !== 0, clave === 1, arc === 1, bell === 1]
    for (let i = 0; i < 8; i++) {
      const high = gates[i]!
      const edge = high && !(last[i] && (p.hold! || p['gate' + i]!))
      last[i] = high
      if (!edge) continue
      const lane = i === 4 && style === 2 ? 8 : i
      let note = notes[lane]!
      if (i >= 6) {
        const osc = i - 6
        if (!p['ping' + osc]!) continue
        const index = count[osc]!
        count[osc] = index + 1
        const sample = p['sh' + osc]! ? 'held' : 'out'
        note = pitch(p, osc, t, index, (osc ? other : motion)[sample], (osc ? motion : other)[sample])
        if (note < 0) continue
      }
      fired[lane] = true
      const anchor = (i === 0 && div[0]) || (i === 1 && div[2])
      const repeats = i === 0 && !anchor ? p.burst! : 1
      const force = anchor ? 112 : 92 + (t % 4 === 0 ? 8 : 0)
      const feel = anchor
        ? 0
        : p.accent! * (0.19 * motion.out + 0.16 * feedback + 0.14 * (draw(p.seed!, t, 30 + i) - 0.5))
      for (let r = 0; r < repeats; r++) {
        const start = at + r / (repeats * subdivision)
        if (start >= s.length) break
        const length = Math.min(s.length - start, (i >= 6 ? 0.94 : 0.62) / (repeats * subdivision))
        out.push({
          at: start,
          length,
          lane,
          note,
          velocity: clamp(Math.round((force + feel) * (1 - 0.19 * r)), 1, 127),
        })
      }
    }
    rows.push({ div, inputs, branch, fired, raw: motion.held, cv: motion.out })
    feedback = clamp(
      feedback * 0.48 +
        (fired[0] ? 0.45 : 0) -
        (fired[1] ? 0.45 : 0) +
        (fired[6] ? 0.22 : 0) -
        (fired[7] ? 0.22 : 0),
      -1,
      1,
    )
  }
  // Preserve the kick and snare, including grouped hits. Apportion the
  // remaining slots across secondary lanes before thinning each full pass.
  const limit = noteLimit(s)
  if (out.length > limit) {
    const core = out.filter(h => h.lane! < 2)
    const groups = range(7)
      .map(i => out.filter(h => h.lane === i + 2))
      .filter(group => group.length)
    const reserve = limit - core.length >= groups.length ? 1 : 0
    let remaining = limit - core.length - groups.length * reserve
    let total = out.length - core.length - groups.length * reserve
    out.length = 0
    out.push(...core)
    for (const group of groups) {
      const lane = group[0]!.lane!
      const available = group.length - reserve
      const share = total ? Math.round((remaining * available) / total) : 0
      remaining -= share
      total -= available
      const quota = share + reserve
      // Stagger equal-rate voices so the retained notes interleave.
      const offset = (lane - 1.5) / 7
      let kept = 0
      for (const [index, hit] of group.entries()) {
        if (kept < quota && index === Math.floor(((kept + offset) * group.length) / quota)) {
          out.push(hit)
          kept++
        } else {
          rows[Math.round(hit.at * subdivision)]!.fired[lane] = false
        }
      }
    }
  }
  return { notes: out.sort((a, b) => a.at - b.at), rows }
}

const turns = 2 * Math.PI
const pans = [0, 0.09, -0.31, 0.37, -0.4, 0.3, -0.18, 0.27, -0.32]
const times = [0.39, 0.245, 0.21, 0.83, 0.073, 0.135, 0.55, 0.815, 0.36]
const gains = [0.61, 0.37, 0.39, 0.185, 0.175, 0.235, 0.38, 0.3, 0.19]

function folder(p: Patch) {
  const limit = p.limit! * 0.01
  const gain = (0.32 + 3.7 * (p.input! * 0.01) ** 2) / limit
  const bend = p.bend! * 0.006
  const shape = p.shape! * 0.01
  const pos = p.width! * 0.02,
    neg = 2 - pos
  return (sample: number) => {
    // Preserve digital silence exactly even for fractional turning points.
    if (sample === 0) return 0
    const x = sample * gain
    // Offset the positive and negative turning points without moving zero.
    const z = mod(x + Math.abs(x) * bend + neg, 4)
    const tri = z < 2 ? z - neg : 4 - z - neg
    const arc = tri / (tri >= 0 ? pos : neg)
    return limit * (arc + shape * (Math.sin((arc * Math.PI) / 2) - arc))
  }
}

function render(p: Patch, f: AudioFrame) {
  const { rate, root, left, right } = f
  left.fill(0)
  right.fill(0)
  const events = f.scheduled ? f.notes : play(p, f).notes
  const tick = (15 * rate) / f.tempo
  const hz = (m: number) => root * 2 ** ((m - 69) / 12)
  const peaks = new Array<number>(9).fill(0)
  const chokes = new Array<number>(9).fill(left.length)
  const voicesAt = events
    .slice(0, noteLimit(f))
    .map(h => {
      const lane = h.lane ?? notes.indexOf(h.note)
      return { h, id: lane >= 0 && lane < 9 ? lane : 6, start: Math.round(h.at * tick), end: left.length }
    })
    .sort((a, b) => a.start - b.start)
  for (let j = voicesAt.length - 1; j >= 0; j--) {
    const v = voicesAt[j]!
    const slot = v.id === 8 ? 4 : v.id
    v.end = chokes[slot]!
    chokes[slot] = v.start
  }
  // Each ping has its own envelope. A partner's residual energy and
  // frequency set the phase modulation at the instant of excitation.
  const rings = [
    { hz: 0, at: 0, decay: 1 },
    { hz: 0, at: 0, decay: 1 },
  ]
  const edge = p.tone! * 0.01
  for (const { h, id, start, end } of voicesAt) {
    const osc = id === 6 || id === 7
    const index = id - 6
    if (osc && !p['ping' + index]!) continue
    const modulator = voltage(p, h.at * p.division!, id === 7 ? 21 : 20)
    const cv = osc && p['sh' + index]! ? modulator.held : modulator.out
    const vib = hz(h.note)
    const ratio = vib / hz(notes[id]!)
    const pan = pans[id]!
    const gain = (gains[id]! * p['mix' + id]! * 0.01 * h.velocity) / 115
    if (!gain) continue
    const length = times[id]! * rate * p['tail' + id]! * 0.01
    const frames = Math.min(end - start, left.length - start, Math.ceil(length))
    const velocity = h.velocity / 127
    const attack = 1 / (rate * (osc ? 0.0015 : 0.0006))
    const release = Math.exp(-6 / length)
    const damp = osc ? p['damp' + index]! * 0.01 : 0
    const pluck = osc ? p['pluck' + index]! * 0.01 : 0
    const decay = osc ? Math.exp(-(3.6 + 3 * damp) / length) : release
    const partner = rings[id === 7 ? 0 : 1]!
    const coupled = p.couple! * 0.01 * (0.3 + Math.exp((-(start - partner.at) * 5) / partner.decay))
    const mf = partner.hz || vib * 1.5
    if (osc) rings[index] = { hz: vib, at: start, decay: length }
    const r = turns / rate
    const factor = (r * ratio * root) / 440
    const step = r * Math.min(rate * 0.36, vib)
    const modStep = r * Math.min(rate * 0.36, mf)
    const cutoff = clamp(((4 + edge * 7 + cv * 1.5) * ratio * 360) / rate, 0.012, 0.22)
    const wire = p.wire! * 0.01
    const membrane = hz(33) * ratio * r
    // Snare, clave and both resonators use this decay for their transients.
    // Only the kick sweeps its membrane with the adjustable drop control.
    const punch = (id === 0 ? p.thump! : neutralDrop) * 0.01
    const sweep = Math.exp(-1 / (rate * (0.009 + punch * 0.021)))
    const snap = Math.exp(-1 / (rate * 0.005))
    const tap = Math.round(rate * 0.0107)
    let noise = 0,
      band = 0,
      body = 0,
      phase = 0,
      env = 1,
      drop = 1,
      click = 1,
      slap = 1
    const take = osc ? undefined : recording(id === 8 ? 13 : [4, 5, 7, 13, 6, 8][id]!)
    const speed = take ? (take.rate * ratio * root) / (440 * rate) : 0
    let rnd = Math.floor(draw(p.seed!, Math.round(h.at * 360), id + 40) * 4294967296)
    for (let i = 0; i < frames; i++) {
      rnd = (Math.imul(rnd, 1664525) + 1013904223) >>> 0
      const white = rnd / 2147483648 - 1
      noise += cutoff * (white - noise)
      band += cutoff * 0.19 * (noise - band)
      let sound: number
      if (id === 0) {
        phase += membrane * (1 + punch * (4 * drop + 6 * click))
        sound = Math.sin(phase) + click * (white * 0.23 + 0.18 * Math.sin(phase * 3))
      } else if (id === 1) {
        const t = i * factor
        const shell = Math.sin(178 * t - 0.96 * drop) + 0.53 * Math.sin(289 * t)
        sound = (1 - 0.7 * wire) * shell + (noise - band) * (1 + 5 * wire) + wire * 0.34 * white
      } else if (id === 2) {
        if (i === tap || i === tap * 2 || i === tap * 3) slap = 1
        sound = (noise - band) * 4 * (0.38 + slap * 1.7)
        slap *= i < tap * 3 ? snap : release
      } else if (id === 5) {
        sound = Math.sin(i * factor * 904) + 0.45 * Math.sin(i * factor * 1326) * drop
      } else if (osc) {
        const core = step * i
        const ring = Math.sin(core * 2.019 + Math.sin(core * 3.81) * drop)
        const fm = Math.sin(i * modStep) * coupled * 2.9
        const struck = Math.sin(core + (fm + ring * pluck * (id === 6 ? 1.8 : 3.7)) * env)
        const light = clamp((0.16 + 0.86 * pluck + 0.15 * cv) * env, 0, 1)
        const pole = clamp(vib * (1.3 + light * (15 - 11 * damp)) * r, 0.001, 0.94)
        body += pole * (struck + click * white * pluck * 0.22 - body)
        sound = body * (0.62 + 0.84 * light)
      } else {
        // A brushed noisy wash and two inharmonic, ring-modulated plates.
        const t = i * factor * (1.05 + 0.28 * edge)
        const plate = Math.sin(t * 2461) * Math.sin(t * 4177) + Math.sin(t * 5557) * Math.sin(t * 3271)
        sound = (white - noise) * (0.72 + edge) + plate * (id === 3 ? 0.83 : 0.48)
      }
      const level = Math.min(1, (i + 1) * attack, (frames - i) / (rate * 0.002))
      if (take) sound = readTake(take, i * speed) * 1.4 + sound * 0.33
      const sample = sound * env * level * gain * (0.74 + 0.32 * velocity)
      left[start + i] = left[start + i]! + sample * (1 - pan)
      right[start + i] = right[start + i]! + sample * (1 + pan)
      peaks[id] = Math.max(peaks[id]!, Math.abs(sample))
      env *= decay
      drop *= sweep
      click *= snap
    }
  }
  const fold = folder(p)
  const lp = 1 - Math.exp((-turns * (20000 * 2 ** (-p.smooth! * 0.047))) / rate)
  const hp = 1 - Math.exp((-turns * 14) / rate)
  let pre = 0,
    post = 0
  for (const data of [left, right]) {
    let dc = 0,
      low = 0,
      prev = 0
    for (let i = 0; i < data.length; i++) {
      const x = data[i]!
      pre = Math.max(pre, Math.abs(x))
      const y = (fold(x) + fold((x + prev) * 0.5)) * 0.5
      prev = x
      low += (y - low) * lp
      dc += (low - dc) * hp
      data[i] = clamp((low - dc) * p.trim! * 0.01, -0.99, 0.99)
      post = Math.max(post, Math.abs(data[i]!))
    }
  }
  return { peaks, pre, post }
}

function bank(key: string, ...values: number[]): Patch {
  return Object.fromEntries(values.map((value, i) => [key + i, value]))
}
const bone = bank('prob', 100, 100, 100, 100, 100, 100, 100, 100)
const noDrums = bank('mix', 0, 0, 0, 0, 0, 0, 90, 82, 0)
const drums = { ping0: 0, ping1: 0 }
const presets: Device['presets'] = [
  { name: 'Amber Circuit', patch: {} },
  { name: 'Init 1 · Backbone', patch: { ...bone, drift: 0, accent: 0, input: 19, shape: 0, bend: 0 } },
  {
    name: 'Init 2 · Split',
    patch: {
      ...bank('prob', 0, 0, -100, -100, 100, 100, 100, 100),
      drift: 0,
      accent: 0,
      div1: 7,
      shift1: 0,
      div3: 5,
    },
  },
  {
    name: 'Brass Foundry',
    patch: {
      ...bank('div', 6, 3, 8, 5, 1, 4),
      division: 2,
      seed: 39,
      source0: 2,
      mask1: glass,
      prob4: -89,
      prob5: 42,
      input: 55,
      width: 42,
      shape: 85,
      tail6: 64,
    },
  },
  {
    name: 'Coal Train',
    patch: {
      ...drums,
      division: 2,
      div0: 8,
      div1: 5,
      div2: 16,
      shift2: 8,
      div3: 3,
      burst: 3,
      prob0: -48,
      route4: 2,
      open: -85,
      thump: 92,
      wire: 91,
      tail0: 75,
    },
  },
  {
    name: 'Split Rail',
    patch: {
      ...drums,
      ...bank('div', 4, 7, 8, 3, 1, 5),
      route4: 2,
      route5: 1,
      prob4: -94,
      kick: 1,
      snare: 3,
      open: -33,
      seed: 327,
      tail8: 143,
      wire: 26,
    },
  },
  {
    name: 'Porcelain',
    patch: {
      ...noDrums,
      div4: 2,
      div5: 3,
      source0: 1,
      source1: 3,
      level0: 13,
      mask0: bright,
      mask1: bright,
      trans0: 12,
      couple: 64,
      tail7: 174,
      pluck1: 84,
      smooth: 38,
    },
  },
  {
    name: 'Paired Pendulums',
    patch: {
      ...noDrums,
      division: 2,
      div4: 5,
      div5: 8,
      source0: 2,
      source1: 2,
      mask0: glass,
      mask1: glass,
      level1: -14,
      arp0: 1,
      tail6: 202,
      tail7: 215,
      slew: 90,
      couple: 89,
    },
  },
  {
    name: 'Tin Roof',
    patch: {
      ...bank('route', 1, 2, 1, 2, 1, 0, 1, 2),
      kick: 3,
      prob1: -5,
      prob3: 34,
      open: 42,
      tone: 84,
      tail3: 53,
      route5: 2,
      arp1: 0,
      wire: 77,
      seed: 1024,
    },
  },
  {
    name: 'Copper Drizzle',
    patch: {
      sh0: 1,
      sh1: 1,
      ...bank('div', 7, 3, 5, 2, 11, 4),
      ...bank('route', 0, 1, 0, 2, 0, 1, 1, 1),
      rate: 1,
      drift: 78,
      down: 1,
      source1: 0,
      mask0: whole,
      mask1: whole,
      tail3: 143,
      tail4: 36,
      tail8: 73,
    },
  },
  {
    name: 'Valve Choir',
    patch: {
      ...noDrums,
      div4: 4,
      div5: 6,
      logic: 2,
      source0: 3,
      source1: 2,
      pluck0: 26,
      pluck1: 34,
      hold: 1,
      couple: 76,
      damp1: 14,
      tail6: 196,
      tail7: 185,
      input: 78,
      smooth: 65,
    },
  },
  {
    name: 'Coke Oven',
    patch: {
      division: 2,
      ...bank('div', 8, 3, 4, 1, 5, 7),
      prob1: 86,
      prob3: 5,
      prob6: -55,
      burst: 2,
      mask0: scale(0, 1, 7),
      offset0: -9,
      tail0: 81,
      input: 89,
      limit: 45,
      bend: 28,
      width: 40,
      shape: 25,
      smooth: 42,
    },
  },
  {
    name: 'Slag Hammer',
    patch: {
      ...drums,
      ...bank('div', 3, 2, 7, 5, 1, 2),
      route2: 2,
      route4: 2,
      prob0: -60,
      prob1: 4,
      prob4: -44,
      snare: 1,
      thump: 93,
      tail0: 138,
      input: 65,
      shape: 92,
      bend: -29,
      wire: 90,
    },
  },
  {
    name: 'West Sluice',
    patch: {
      sh1: 1,
      ...bank('div', 5, 3, 7, 4, 2, 3),
      route6: 2,
      route7: 1,
      kick: 3,
      prob0: 32,
      prob1: 62,
      mask0: fourths,
      mask1: dark,
      source1: 3,
      arp0: 1,
      level0: 12,
      drift: 98,
      rate: 2,
      seed: 861,
    },
  },
  {
    name: 'Punched Tape',
    patch: {
      division: 2,
      div4: 2,
      div5: 4,
      shift5: 3,
      source0: 2,
      source1: 2,
      ...bank('step', -9, 7, 12, 5, -5, 10, 0, -7),
      level0: 12,
      level1: -12,
      mask0: bright,
      mask1: bright,
      prob6: -100,
      prob7: -100,
      tail6: 58,
      tail7: 61,
      pluck0: 99,
      tail1: 43,
      wire: 28,
    },
  },
  {
    name: 'Reverse Cascade',
    patch: {
      down: 1,
      hold: 1,
      ...bank('div', 4, 9, 6, 3, 5, 8),
      ...bank('shift', 1, 4, 5, 2, 1, 3),
      snare: 1,
      logic: 1,
      prob0: -63,
      prob1: 62,
      source0: 1,
      source1: 0,
      tail7: 205,
      slew: 92,
      rate: 6,
    },
  },
  {
    name: 'Tungsten',
    patch: {
      division: 3,
      ...bank('div', 12, 7, 12, 5, 4, 3),
      shift2: 6,
      gate0: 1,
      seed: 917,
      route4: 2,
      route5: 1,
      prob5: -21,
      prob7: 47,
      prob1: 72,
      burst: 2,
      logic: 3,
      mask0: glass,
      mask1: glass,
      tail5: 38,
      tone: 89,
      input: 51,
    },
  },
  {
    name: 'Last Light',
    patch: {
      ...bank('mix', 85, 24, 52, 24, 30, 37, 85, 69, 22),
      ...bank('div', 8, 7, 8, 4, 6, 3),
      mask0: bright,
      mask1: bright,
      arp0: 1,
      source1: 0,
      level1: 15,
      rate: 4,
      tail0: 190,
      tail6: 210,
      tail7: 210,
      damp1: 82,
      pluck0: 35,
      pluck1: 40,
      smooth: 59,
      couple: 10,
    },
  },
]

const fields = new Map(dials.map(field => [field.key, field]))
function face(f: Face) {
  const { html, svg, patch: p, change } = f
  const { rows: all, notes: events } = play(p, f)
  // A full run keeps divider phase and feedback. Display only the playing bar.
  const pulse = clamp(Math.floor(f.tick * p.division!), 0, all.length - 1)
  const width = Math.ceil(all.length / (f.bars ?? 1))
  const start = pulse - (pulse % width)
  const rows = all.slice(start, start + width)
  const cursor = pulse - start
  const active = rows[cursor]!
  function set(key: string, value: number) {
    change({ [key]: value })
  }
  function switcher(key: string, label?: string) {
    const field = fields.get(key)!
    const val = p[key]!
    const text = label ?? field.choices![val]!
    const title = field.label + ' · ' + field.choices![val]!
    return html`<button type="button" title=${title} aria-label=${title} aria-pressed=${field.max === 1 ? !!val : undefined}
      @click=${() => set(key, (val + 1) % (field.max + 1))}>${text}</button>`
  }
  function select(key: string, label: string) {
    const field = fields.get(key)!
    return html`<label class="pf-select">${label}${choiceMenu(
      html,
      {
        ...field,
        choices: field.choices ?? range(field.max - field.min + 1).map(j => String(j + field.min)),
      },
      p[key]!,
      n => set(key, n),
    )}</label>`
  }
  function encoder(key: string, label: string) {
    const { min, max, unit, label: name } = fields.get(key)!
    const val = p[key]!
    const u = (val - min) / (max - min)
    return html`<label class="pf-pot" title=${name + ' · ' + val + (unit ?? '')}>
      ${label ? html`<span>${label}</span>` : null}
      <i style=${'--a:' + (u * 284 - 142) + 'deg'}></i><b>${min < 0 && val > 0 ? '+' : ''}${val}</b>
      <input type="range" aria-label=${name} min=${min} max=${max} step="1" .value=${String(val)}
        @input=${(e: Event) => set(key, (e.target as HTMLInputElement).valueAsNumber)}>
    </label>`
  }
  function meter(name: string, v: number) {
    const value = Math.round(100 * clamp(v, 0, 1))
    return html`<span class="pf-meter" title=${name + ' · ' + value + '%'} role="meter" aria-label=${name}
      aria-valuemin="0" aria-valuemax="100" aria-valuenow=${value}><i style=${'width:' + value + '%'}></i></span>`
  }
  const inputs = sources.map((_, i) => p['route' + i]!)
  function cable(i: number, socket: number, anchor = false) {
    const returnLead = socket < 0
    const x = returnLead ? (-socket - 0.5) * 100 : ((socket - 0.5) * 800) / 6
    const y = 50 + i * 100
    const start = returnLead ? 108 : 8
    const lift = 12 + 9 * i
    const d = returnLead
      ? 'M' + x + ' 108 C ' + x + ' ' + lift + ' ' + y + ' ' + lift + ' ' + y + ' 108'
      : 'M' +
        x +
        ' 8 C ' +
        x +
        ' ' +
        (110 - i * 6) +
        ' ' +
        y +
        ' ' +
        (anchor ? 68 : 20 + i * 4) +
        ' ' +
        y +
        ' 108'
    const lit = returnLead
      ? i === 4
        ? active.fired[-1 - socket]
        : active.branch[-1 - socket] === 2
      : active.div[socket - 1]
    const jacket = anchor ? '#e28a35' : i >= 6 ? '#7cdad2' : returnLead ? '#ff8057' : '#ffb443'
    return svg`<g fill="none" stroke-linecap="round">
      <path d=${d} stroke="#000" stroke-opacity=".75" stroke-width="11" transform="translate(2 4)"/>
      <path d=${d} stroke=${jacket} stroke-width="12" opacity=${lit ? 0.44 : 0.07}/>
      <path d=${d} stroke="#130f0b" stroke-width="9"/>
      <path d=${d} stroke=${jacket} stroke-width="6.5" opacity=${lit ? 1 : 0.65}/>
      <path d=${d} transform="translate(0 -1.6)" stroke=${lit ? '#fff6bc' : '#fff2c7'} stroke-width="1.6" opacity=${lit ? 1 : 0.5}/>
      ${[
        [x, start],
        [y, 108],
      ].map(
        ([cx, cy]) => svg`<g transform=${'translate(' + cx + ' ' + cy + ')'}>
        <circle r="8" fill="#161814" stroke="#a49d88" stroke-width="2"/>
        <circle r="5" fill=${lit ? '#fff9bc' : jacket} stroke="#352720" stroke-width="1.5"/>
        <circle r="1.9" fill=${lit ? '#ffffff' : '#321f17'}/>
      </g>`,
      )}
    </g>`
  }
  const scope = (k: 'raw' | 'cv') =>
    rows
      .map((row, i) => {
        const x = (i * 232) / rows.length,
          y = 33 - row[k] * 27
        return (
          (i ? (k === 'raw' ? 'V' + y : 'L' + x + ' ' + y) : 'M0 ' + y) +
          (k === 'raw' ? 'H' + ((i + 1) * 232) / rows.length : '')
        )
      })
      .join(' ')
  const fold = folder(p)
  const transfer = range(151)
    .map(i => (i ? 'L' : 'M') + (i * 232) / 150 + ' ' + (33 - fold((i - 75) / 75) * 30))
    .join('')
  const energy = voices.map((_, i) => {
    let max = 0
    for (const event of events) {
      if (event.lane !== i || event.at > f.tick) continue
      const dt = ((f.tick - event.at) * 15) / f.tempo
      max = Math.max(
        max,
        (event.velocity / 115) *
          p['mix' + i]! *
          0.01 *
          Math.exp((-6 * dt) / (times[i]! * p['tail' + i]! * 0.01)),
      )
    }
    return max
  })
  const pre = Math.sqrt(energy.reduce((acc, v, i) => acc + (v * gains[i]!) ** 2, 0))
  const crest = Math.max(...range(17).map(i => Math.abs(fold((pre * i) / 16)))) * p.trim! * 0.01
  function pitchPanel(i: number) {
    const mask = p['mask' + i]!
    const name = voices[6 + i]!
    return html`<div class="pf-bay pf-keybed">
      <div class="pf-row"><strong>${name}</strong>${select('source' + i, 'CV')}
      ${switcher('sh' + i)}${switcher('arp' + i, 'ARP')}${switcher('ping' + i, 'LPG')}</div>
      <div class="pf-keys">${keys.map(
        (nameKey, index) => html`<button type="button"
        data-black=${nameKey.length > 1 ? 'yes' : 'no'} aria-pressed=${!!(mask & (1 << index))}
        aria-label=${name + ' key ' + nameKey} @click=${() => set('mask' + i, mask ^ (1 << index))}>${nameKey}</button>`,
      )}
      </div>
      <div class="pf-line">${encoder('level' + i, 'Level')}${encoder('offset' + i, 'Offset')}${encoder('trans' + i, 'Trans')}
      ${encoder('pluck' + i, 'Pluck')}${encoder('damp' + i, 'Damp')}</div>
    </div>`
  }
  return html`<style>
    .pf-panel{--fire:#ffbf57;--mint:#8eebda;--rack:linear-gradient(105deg,#ffffff0a,transparent 44%,#0001),repeating-linear-gradient(0deg,#0000 0px 2px,#0a0a0c11 2px 3px),linear-gradient(#45494c,#303438 45%,#282c31);
      container-type:inline-size;background:#111416;color:#f0ece4;border-radius:7px;box-shadow:0 3px 7px #0009,inset 0 1px #999;
      font:700 11px/1.12 Arial,sans-serif;text-align:center;padding:5px;display:grid;gap:4px;grid-template-columns:minmax(0,1fr)}
    .pf-panel *{box-sizing:border-box;min-width:0}
    .pf-panel .pf-bay{background:var(--rack);box-shadow:inset 0 1px #8d9295,inset 1px 0 #ffffff2b,inset 0 -2px #171a1d,0 1px 2px #0008;border-radius:3px;padding:7px}
    .pf-panel .pf-row,.pf-panel .pf-line,.pf-panel .pf-select{display:flex;align-items:center;justify-content:space-between;gap:4px;flex-wrap:wrap}
    .pf-panel .pf-row{min-height:32px;text-transform:uppercase;letter-spacing:.06em}
    .pf-panel .pf-line{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:3px}
    .pf-panel strong{font:900 italic 14px/1 Arial,sans-serif;letter-spacing:.02em;color:var(--fire);text-shadow:1px 1px 2px #111}
    .pf-panel button,.pf-panel :is(select, music-dropdown){font:700 11px/1.15 monospace;min-height:29px;border:1px solid #14161a;border-radius:3px;box-shadow:inset 0 1px #ffffff40,0 1px #050605,0 2px 3px #16181d90;background:linear-gradient(#575b60,#2f3439 55%,#3b4145);color:#fffaf4;padding:3px 6px}
    .pf-panel button:hover,.pf-panel :is(select, music-dropdown):hover{border-color:var(--fire)}
    .pf-panel button[aria-pressed=true]{background:linear-gradient(#ffd97e,#ffac38);color:#302018;border-color:#352816;box-shadow:inset 0 1px 4px #d7850a,0 0 6px #ffac3844}
    .pf-panel :is(select, music-dropdown){background:#141718;color:var(--fire);padding:2px;font-size:12px}
    .pf-panel .pf-select{justify-content:center;gap:3px}
    .pf-panel .pf-screw{display:inline-block;flex:0 0 13px;height:13px;border-radius:50%;background:linear-gradient(132deg,transparent 41%,#252728 43% 54%,#9fa2a5 58%,transparent 64%),radial-gradient(circle at 38% 23%,#a7acaf,#555b60 60%,#2d3236);box-shadow:0 1px 1px #979da2,0 -1px 2px #000}
    .pf-panel .pf-nixie{display:grid;gap:3px;background:#181b1c;border-radius:5px;box-shadow:inset 0 1px 3px #111,0 1px #80868c;padding:4px}
    .pf-panel .pf-nixie .pf-select{display:grid;grid-template-columns:auto 1fr;color:#c9ced1;font-size:10px}
    .pf-panel .pf-nixie :is(select, music-dropdown){width:100%;font-size:12px;text-align:center}
    .pf-panel .pf-nixie .pf-select:first-child :is(select, music-dropdown){font-size:19px;color:var(--fire);text-shadow:0 0 6px #ffb94b88;border-color:#10100f;background:#241b14}
    .pf-panel .pf-nixie[data-hit='true'] .pf-select:first-child :is(select, music-dropdown){background:#5c3613;color:#fffcca;box-shadow:inset 0 0 8px #cb832e}
    .pf-panel .pf-fall{height:clamp(76px,15cqi,130px);position:relative;background:linear-gradient(90deg,#111814bb,#12202278,#100e0ada),var(--cascade) center 51% / cover;box-shadow:inset 0 6px 10px #000b,inset 0 -3px 8px #000b;overflow:hidden;border-radius:4px}
    .pf-panel .pf-fall svg,.pf-panel .pf-scope svg{display:block;width:100%;height:100%}
    .pf-panel .pf-jacks{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));font:bold 11px monospace;color:#ebc991;padding:3px 0}
    .pf-panel .pf-jacks span[data-on='true']{text-shadow:0 0 5px #ffbc68;color:#fffadd}
    .pf-panel .pf-matrix{display:grid;gap:3px;grid-template-columns:repeat(8,minmax(0,1fr))}
    .pf-panel .pf-module{padding:6px 4px;display:grid;gap:5px;align-items:center;grid-template-columns:minmax(0,1fr)}
    .pf-panel .pf-module>button{padding-inline:1px}
    .pf-panel .pf-module strong{font:700 11px Arial,sans-serif;color:#fff;text-transform:uppercase}
    .pf-panel .pf-led{display:inline-block;vertical-align:1px;width:7px;height:7px;margin-right:4px;border-radius:50%;background:#34271e;box-shadow:0 0 0 1px #141514,inset 0 1px 1px #f9eed355}
    .pf-panel .pf-led[data-on='true']{background:#fff2ad;box-shadow:0 0 4px 1px var(--fire),0 0 8px #ff9828}
    .pf-panel .pf-pot{display:grid;gap:3px;justify-items:center;align-content:center;position:relative;min-height:44px;cursor:ew-resize;border-radius:5px}
    .pf-panel .pf-pot input{touch-action:pan-y;position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:ew-resize}
    .pf-panel .pf-pot:focus-within{outline:2px solid var(--fire)}
    .pf-panel .pf-pot i{position:relative;display:block;width:26px;height:26px;border-radius:50%;margin:2px 0;border:2px solid #131618;background:radial-gradient(circle at 45% 42%,#50575f 30%,#34393d 52%,#0c0e0f 58%,transparent 60%),conic-gradient(#dad5c7,#79756f,#eeeadd,#5f6266,#dad5c7);box-shadow:1px 3px 3px #090b0cbd,0 -1px 1px #b8b9b6}
    .pf-panel .pf-module > .pf-pot i{width:36px;height:36px}
    .pf-panel .pf-module > .pf-pot i:before{content:'';position:absolute;inset:-5px;background:repeating-conic-gradient(from -143deg,#ffe4b8 0 2deg,transparent 2deg 14deg);mask:radial-gradient(transparent 61%,black 63%);border-radius:50%}
    .pf-panel .pf-pot:hover i{box-shadow:0 0 7px var(--fire)}
    .pf-panel .pf-pot i:after{content:'';position:absolute;left:calc(50% - 1px);bottom:50%;width:2px;height:12px;background:#ffe6a8;transform-origin:bottom;transform:rotate(var(--a));box-shadow:0 0 3px #ffb84b}
    .pf-panel .pf-module > .pf-pot i:after{height:16px}
    .pf-panel .pf-pot span{color:#dee1e4;font-size:11px}
    .pf-panel .pf-pot b{font:700 12px/1.1 monospace;color:var(--fire)}
    .pf-panel .pf-meter{height:7px;display:block;background:#101415;position:relative;box-shadow:inset 0 1px 2px #000,0 1px #757878}
    .pf-panel .pf-meter i{display:block;height:100%;background:var(--mint);box-shadow:0 0 4px #8eebda5e}
    .pf-panel .pf-meter:after{content:'';position:absolute;inset:0;background:repeating-linear-gradient(90deg,transparent 0 4px,#1a2221 4px 6px)}
    .pf-panel .pf-duo{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px}
    .pf-panel .pf-keybed strong,.pf-panel .pf-keybed .pf-pot b{color:var(--mint)}
    .pf-panel .pf-keys{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:2px;margin:7px 0}
    .pf-panel .pf-keys button{padding:0;min-height:37px;position:relative;background:linear-gradient(#bbb8b1,#f3f2ec);color:#151515;box-shadow:inset 0 -3px #888883,0 2px #121211}
    .pf-panel .pf-keys button[data-black=yes]{background:linear-gradient(#101112,#303335);color:white;box-shadow:inset 0 -3px #131619,0 2px #060607}
    .pf-panel .pf-keys button[aria-pressed=true]{background:linear-gradient(#bbfcf2,#6cd5c8);color:#102520;box-shadow:inset 0 -3px #4ba79b,0 1px #111,0 0 6px #7affef77}
    .pf-panel .pf-keys button:before{content:'';display:block;width:7px;height:3px;margin:auto auto 4px;background:#73787c;border-radius:1px}
    .pf-panel .pf-keys button[aria-pressed=true]:before{background:#fff;box-shadow:0 0 3px #d2ffff}
    .pf-panel .pf-scope{display:block;height:55px;background:repeating-linear-gradient(0deg,#26312e 0 1px,transparent 1px 13px),repeating-linear-gradient(90deg,#26312e 0 1px,#0e1919 1px 22px);border-radius:3px;box-shadow:inset 1px 2px 5px #0009,0 1px #7b8286;margin:6px 0}
    .pf-panel .pf-lamps{display:grid;gap:4px;grid-template-columns:auto minmax(36px,1fr);align-items:center;flex:auto;text-align:left;font:10px monospace}
    .pf-panel .pf-trace{width:100%;display:block;height:14px;background:#141819;border-radius:2px}
    .pf-panel .pf-flex{display:grid;grid-template-columns:repeat(auto-fit,minmax(100px,1fr));gap:5px;align-items:center}
    @media(forced-colors:active){
      .pf-panel .pf-pot input{position:static;opacity:1}
      .pf-panel .pf-pot i{display:none}
      .pf-panel button[aria-pressed=true]{outline:2px solid Highlight;outline-offset:-3px}
    }
    @container (max-width:610px){
      .pf-panel .pf-duo{grid-template-columns:minmax(0,1fr)}
      .pf-panel .pf-matrix{grid-template-columns:repeat(4,minmax(0,1fr))}
      .pf-panel .pf-nixie .pf-select{grid-template-columns:minmax(0,1fr);font-size:10px}
      .pf-panel .pf-nixie{padding:2px}
      .pf-panel .pf-nixie :is(select, music-dropdown){--drop-arrow:0px;appearance:none;padding:1px;text-align:center}
    }
    @container(max-width:360px){
      .pf-panel .pf-bay{padding:5px 3px}
      .pf-panel .pf-screw{display:none}
      .pf-panel .pf-keys{gap:1px}
      .pf-panel .pf-keys{grid-template-columns:repeat(6,minmax(0,1fr))}
      .pf-panel .pf-keys button{font-size:11px;min-height:30px}
      .pf-panel .pf-pot span{font-size:10px}
      .pf-panel .pf-pot i{width:23px;height:23px}
      .pf-panel .pf-line{gap:2px}
    }
  </style>
  <div class="pf-panel">
    <div class="pf-bay">
      <div class="pf-row"><i class="pf-screw"></i><strong>Divider</strong>
        ${select('division', '×')}${switcher('down')}${switcher('hold')}${switcher('reset')}
        <span>${f.tempo} BPM</span><i class="pf-screw"></i>
      </div>
      <div class="pf-line">
       ${range(6).map(
         i => html`<div class="pf-nixie" data-hit=${String(active.div[i])}>
         ${select('div' + i, 'D' + (i + 1))}${select('shift' + i, 'φ')}</div>`,
       )}
      </div>
    </div>
    <div>
      <div class="pf-fall">
       <svg viewBox="0 0 800 116" preserveAspectRatio="none" aria-hidden="true">
        <g fill="none" opacity=".52" stroke="#b4e0d3">
         ${range(23).map(i => svg`<path d=${'M' + (170 + i * 16) + ' 1 Q' + (246 + i * 12) + ' 22 ' + (250 + i * 13) + ' 33 t' + (7 + (i % 3) * 3) + ' 37 q0 20 ' + (i - 11) * 5 + ' 42'} stroke-width=${i % 4 === 0 ? 2 : 0.7}/>`)}
         ${range(4).map(i => svg`<ellipse cx="398" cy="111" rx=${60 + i * 50} ry=${4 + i * 4}/>`)}
        </g>
        ${cable(0, 1, true)}${cable(1, 3, true)}
        ${sources.map((routes, i) => routes[inputs[i]!]!.map(socket => cable(i, socket)))}
       </svg>
      </div>
      <div class="pf-jacks">${['KIK', 'SNR', 'CLP', 'CRS', 'HAT', 'CLV', 'ARC', 'BEL'].map((name, i) => html`<span data-on=${String(active.inputs[i])}>${name}</span>`)}</div>
    </div>
    <div class="pf-matrix">
     ${buses.map(
       (name, i) => html`<div class="pf-bay pf-module">
       <strong><i class="pf-led" data-on=${String(active.fired[i] || (i === 4 && active.fired[8]))}></i>${name}</strong>
       ${switcher('route' + i, inputs[i]! + 1 + ' ' + takes[i]![inputs[i]!]!)}
       ${encoder('prob' + i, 'Split')}
       <div class="pf-line">${[1, 2].map(b => html`<span><i class="pf-led" data-on=${String(active.branch[i] === b)}></i>${b === 1 ? 'A' : 'B'}</span>`)}</div>
       ${switcher('gate' + i)}
       <svg class="pf-trace" viewBox=${'0 0 ' + rows.length * 4 + ' 14'} preserveAspectRatio="none" aria-hidden="true">
         <rect x=${cursor * 4} y="0" width="4" height="14" fill="#f5e7d0" opacity=".5"/>
         ${rows.map((row, t) => svg`<path d=${'M' + (t * 4 + 2) + ' 12v' + (row.fired[i] || (i === 4 && row.fired[8]) ? '-10' : row.inputs[i] ? '-4' : '-1')} stroke=${row.fired[i] || (i === 4 && row.fired[8]) ? '#ffbc58' : '#817867'} stroke-width="2.6"/>`)}
       </svg>
       ${meter(name + ' envelope estimate', Math.max(energy[i]!, i === 4 ? energy[8]! : 0))}
       <div class="pf-line">${encoder('mix' + i, 'Vol')}${encoder('tail' + i, 'Tail')}</div>
     </div>`,
     )}
    </div>
    <div class="pf-bay pf-flex">
      ${select('kick', 'Kick')}${select('snare', 'Snare')}${select('logic', 'Pitch')}${select('burst', 'Hits')}
      <div class="pf-line">${encoder('open', 'Open')}${encoder('mix8', 'Vol')}${encoder('tail8', 'Tail')}</div>
    </div>
    <div class="pf-duo">${pitchPanel(0)}${pitchPanel(1)}</div>
    ${p.source0 === 2 || p.source1 === 2 ? html`<div class="pf-bay pf-line">${sequence.map((_, i) => encoder('step' + i, String(i + 1)))}</div>` : null}
    <div class="pf-duo">
      <div class="pf-bay">
        <div class="pf-row"><strong>Stepped CV</strong><span>Hold / slew</span>
          <button type="button" aria-label=${'Next seed · ' + p.seed} @click=${() => set('seed', (p.seed! % 9999) + 1)}>Seed ${p.seed}</button>
        </div>
        <div class="pf-scope"><svg aria-hidden="true" viewBox="0 0 232 66" preserveAspectRatio="none">
          <path d=${scope('raw')} fill="none" stroke="#f9b250" stroke-width="1"/>
          <path d=${scope('cv')} fill="none" stroke="#92ffe2" stroke-width="1.5"/>
          <rect x=${(cursor * 232) / rows.length} y="0" width=${232 / rows.length} height="66" fill="#ffe4a9" opacity=".2"/>
        </svg></div>
        <div class="pf-line">${encoder('rate', 'Hold')}${encoder('slew', 'Slew')}${encoder('drift', 'Bias')}${encoder('couple', 'FM')}</div>
      </div>
      <div class="pf-bay">
        <div class="pf-row"><strong>Fold</strong>
          <div class="pf-lamps">Pre est.${meter('Pre-fold estimate', pre)}
           Out est.${meter('Output estimate', crest)}</div>
          ${encoder('trim', 'Out')}
        </div>
        <div class="pf-scope"><svg aria-hidden="true" viewBox="0 0 232 66" preserveAspectRatio="none">
          <path d="M0 33H232 M116 0V66" stroke="#677476" stroke-width=".6"/>
          <path d=${transfer} fill="none" stroke="#ffc478" stroke-width="2"/>
        </svg></div>
        <div class="pf-line">${encoder('input', 'Input')}${encoder('bend', 'Bend')}${encoder('limit', 'Limit')}${encoder('width', 'PW')}${encoder('shape', 'Shape')}${encoder('smooth', 'Soft')}</div>
      </div>
    </div>
  </div>`
}

export const device: Device = {
  id: 'pulseforge',
  title: 'Pulse Forge',
  kind: 'generator',
  help: 'Six dividers drive a stereo percussion rack. Split sends gates to A at −100 and B at +100. Kick B feeds clap and snare B feeds crash on input 1. Arc and Bell ring through separate low-pass gates.',
  accent: '#ffbd59',
  surface: '#24282c',
  dials,
  presets,
  whole: p => !!p.reset,
  process(p, s) {
    return { notes: play(p, s).notes }
  },
  render,
  face,
}
