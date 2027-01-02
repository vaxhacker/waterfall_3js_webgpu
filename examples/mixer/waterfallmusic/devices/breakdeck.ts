import { endLoop, inputNotes, padSource } from '@waterfallmusic/sdk/devices/types'
import { breakLoop, breakNames } from '@waterfallmusic/sdk/devices/breaks'
import { recording, readTake } from '@waterfallmusic/sdk/devices/tape'
import type { AudioFrame, Device, Dial, Face, Patch } from '@waterfallmusic/sdk/devices/types'
import { choiceMenu } from '@waterfallmusic/sdk/choice'
import { holdPointer } from '@waterfallsim/sdk/input/pointer'

const limit = (a: number, l: number, h: number) => Math.min(h, Math.max(l, a))
const wrap = (a: number, n: number) => a - n * Math.floor(a / n)
const list = (n: number) => Array.from({ length: n }, (_, i) => i)
const tau = 2 * Math.PI
const clock = [6, 8, 12, 16, 24, 32, 48, 96, 192] // twelfths of one sixteenth
const speeds = ['1/32', '1/16T', '1/16', '1/8T', '1/8', '1/4T', '1/4', '1/2', '1 bar']
const sizes = [3, 6, 8, 12, 18, 24, 36, 48, 72, 96, 144, 192]
const lengths = ['¼', '½', '⅔', '1', '1½', '2', '3', '4', '6', '8', '12', '16']
const slots = list(16).map(i => String(i + 1).padStart(2, '0'))
const states = ['Off', 'On']
const field = (
  key: string,
  label: string,
  value: number,
  min: number,
  max: number,
  unit = '',
  advanced = true,
): Dial => ({ key, label, min, max, step: 1, value, unit, advanced })
const menu = (key: string, label: string, value: number, choices: string[]): Dial => ({
  ...field(key, label, value, 0, choices.length - 1),
  choices,
})
const lanes = [
  menu('reel', 'Source', 0, slots),
  menu('span', 'Length', 0, lengths),
  menu('cue', 'Start', 0, slots),
  menu('accent', 'Accent', 0, ['Rest', 'Soft', 'Mid', 'High']),
  field('pitch', 'Pitch', 0, -12, 12, 'st'),
]
const dials = [
  menu('bank', 'Reels', 0, ['Drums', 'Pads', 'Breaks']),
  menu('direction', 'Travel', 0, ['Forward', 'Reverse']),
  menu('zone', 'Break start', 4, slots),
  menu('size', 'Break length', 1, lengths),
  field('strike', 'Held note', 0, 0, 96),
  field('mark', 'Trigger phase', 0, 0, 24 * 16 * 12),
  menu('selected', 'Pinned source', 0, ['Track', ...slots]),
  menu('latch', 'Latch', 0, states),
  menu('offset', 'Shift', 0, list(16).map(String)),
  field('fine', 'Fine offset', 0, -50, 50, '%'),
  field('glide', 'Glide', 18, 0, 300, 'ms', false),
  field('high', 'High accent', 100, 0, 130, '%'),
  field('mid', 'Mid accent', 74, 0, 130, '%'),
  field('release', 'Accent release', 550, 10, 2000, 'ms'),
  menu('filter', 'Filter', 1, states),
  field('hp', 'High pass', 35, 10, 3000, 'Hz'),
  field('lp', 'Low pass', 9800, 150, 18000, 'Hz'),
  field('follow', 'Follower', 26, -100, 100, '%'),
  field('attack', 'Attack', 4, 1, 150, 'ms'),
  field('fall', 'Decay', 94, 5, 500, 'ms'),
  menu('shape', 'Shaper', 1, states),
  field('pre', 'Pre', 175, 10, 800, '%'),
  field('post', 'Post', 76, 0, 150, '%'),
  field('color', 'Drive mix', 34, 0, 100, '%'),
  menu('pan', 'Auto pan', 1, states),
  menu('cycle', 'Period', 8, speeds),
  field('width', 'Pan depth', 13, 0, 100, '%'),
  menu('sync', 'Sync', 1, states),
  menu('tapL', 'Left grid', 4, speeds),
  menu('tapR', 'Right grid', 5, speeds),
  field('timeL', 'Left time', 250, 1, 1000, 'ms'),
  field('timeR', 'Right time', 375, 1, 1000, 'ms'),
  field('feedback', 'Feedback', 29, 0, 88, '%'),
  field('echo', 'Delay', 10, 0, 100, '%'),
  field('space', 'Room', 12, 0, 100, '%'),
  field('tail', 'Size', 46, 0, 95, '%'),
  field('damp', 'Absorption', 55, 0, 96, '%'),
  menu('comp', 'Compressor', 1, states),
  field('threshold', 'Threshold', -11, -42, 0, 'dB'),
  field('ratio', 'Ratio', 4, 1, 16, '×'),
  field('recovery', 'Recovery', 105, 15, 500, 'ms'),
  field('mix', 'FX blend', 86, 0, 100, '%', false),
  field('level', 'Output', 79, 0, 120, '%', false),
  ...lanes.flatMap(l => [
    field(l.key + 'Count', l.label + ' steps', 16, 1, 16),
    menu(l.key + 'Rate', l.label + ' rate', 2, speeds),
    ...list(16).map(i => ({ ...l, key: l.key + i, label: l.label + ' ' + slots[i] })),
  ]),
]
function tables(rows: [number, number[]][]): Patch {
  const result: Patch = {}
  lanes.forEach(({ key }, j) => {
    const [rate, values] = rows[j]!
    result[key + 'Rate'] = rate
    result[key + 'Count'] = values.length
    for (let i = 0; i < 16; i++) result[key + i] = values[i % values.length]!
  })
  return result
}
const initial = tables([
  [7, [0, 5, 2, 7]],
  [4, [7, 7, 7, 3, 7, 7, 3, 1]],
  [4, [0, 2, 4, 6, 8, 3, 12, 7]],
  [2, [3, 1, 2, 2, 3, 1, 2, 1]],
  [2, [0, 0, 0, 0, 0, 0, 0, -2, 0, 0, 0, 0, 0, 0, 3, 7]],
])
for (const f of dials) f.value = initial[f.key] ?? f.value
const defaults = Object.fromEntries(dials.map(f => [f.key, f.value]))
// Mapped encoders can arrive between stops. Snap once per frame, before
// selecting any lane, clock or pitch address.
function settings(values: Patch): Patch {
  const p: Patch = {}
  for (const d of dials) {
    const raw = values[d.key]
    p[d.key] = Number.isFinite(raw) ? limit(Math.round(raw!), d.min, d.max) : d.value
  }
  return p
}
const presets = [
  { name: 'Copper rush', patch: defaults },
  {
    name: 'Night courier',
    patch: {
      ...defaults,
      ...tables([
        [6, [9, 8, 11]],
        [6, [7, 7, 9, 5]],
        [6, [0, 12, 5, 8]],
        [2, [3, 1, 1, 2, 3, 0, 2, 1]],
        [4, [-3, -3, -3, -5, -3, -3, -7]],
      ]),
      hp: 19,
      lp: 1700,
      follow: 80,
      color: 70,
      space: 33,
      echo: 22,
      glide: 66,
      size: 3,
    },
  },
  {
    name: 'Trip wire',
    patch: {
      ...defaults,
      ...tables([
        [3, [2, 6, 1, 6, 4, 3, 2]],
        [4, [5, 3, 2, 1, 3]],
        [3, [0, 2, 3, 4, 4, 6, 8, 0, 11, 12, 4, 6]],
        [1, [3, 1, 2, 2, 3, 0, 1]],
        [3, [0, 2, 4, 0, -5]],
      ]),
      width: 52,
      cycle: 6,
      release: 101,
      size: 2,
      echo: 19,
      tapL: 1,
      tapR: 3,
    },
  },
  {
    name: 'Foam reversal',
    patch: {
      ...defaults,
      ...tables([
        [7, [15, 12]],
        [6, [7, 5, 3, 7]],
        [6, [4, 12, 3, 8, 1]],
        [4, [3, 2, 1, 3]],
        [6, [3, 0, 5, 7]],
      ]),
      direction: 1,
      follow: -50,
      space: 38,
      tail: 72,
      echo: 29,
      width: 65,
      glide: 100,
    },
  },
  // The recorded breaks play plainly: no added swing in pitch, little room and
  // the full top end. Every row chops the bar in eighths, by sixteenth step.
  ...(
    [
      [0, 2, 4, 6, 8, 10, 12, 14],
      [0, 2, 4, 6, 8, 10, 4, 14],
      [0, 2, 4, 6, 0, 2, 12, 14],
      [0, 2, 4, 6, 8, 10, 12, 12],
      [0, 2, 4, 6, 8, 2, 12, 6],
      [0, 2, 4, 6, 8, 10, 14, 14],
      [0, 2, 4, 6, 8, 10, 4, 4],
      [0, 0, 4, 6, 8, 10, 12, 14],
      [0, 2, 4, 6, 0, 10, 4, 14],
      [0, 2, 4, 6, 8, 10, 12, 4],
      [0, 2, 4, 2, 8, 10, 12, 14],
      [0, 2, 4, 6, 8, 8, 12, 14],
      [0, 2, 4, 6, 8, 10, 8, 14],
      [0, 2, 4, 6, 10, 10, 12, 14],
      [0, 2, 12, 6, 8, 10, 12, 14],
      [0, 2, 4, 6, 8, 14, 12, 14],
    ] as const
  ).map((cues, slot) => ({
    name: breakNames[slot]!,
    patch: {
      ...defaults,
      ...tables([
        [8, [slot]],
        [8, [11]],
        [4, [...cues]],
        [8, [3]],
        [8, [0]],
      ]),
      bank: 2,
      zone: 4,
      size: 3,
      release: 2000,
      glide: 0,
      hp: 20,
      lp: 18000,
      follow: 0,
      pre: 120,
      post: 90,
      color: 20,
      pan: 0,
      echo: 0,
      space: 6,
      level: 90,
    },
  })),
]

// Each map names sixteenth positions for the low drum, snare, ghost stroke,
// open cymbal and rim. Closed cymbals weave between the other voices.
const maps = [
  [
    [0, 3, 6, 10, 11],
    [4, 12],
    [2, 7, 9, 15],
    [6, 14],
    [5, 13],
  ],
  [
    [0, 2, 7, 8, 10],
    [4, 12, 15],
    [3, 5, 11],
    [2, 10],
    [6, 14],
  ],
  [
    [0, 3, 8, 11, 14],
    [4, 7, 12],
    [1, 6, 10, 13],
    [3, 9],
    [2, 5, 15],
  ],
  [
    [0, 5, 6, 9, 14],
    [4, 10, 12],
    [2, 3, 7, 13],
    [1, 11, 15],
    [8, 9],
  ],
]
function strokes(slot: number, play: (type: number, step: number, gain: number, pan: number) => void) {
  const tone = Math.floor(slot / 4)
  maps[slot % 4]!.forEach((row, type) => {
    for (const i of row) {
      const gain = [0.83, 0.82, 0.3, 0.27, 0.29][type]!
      play(type, i, gain * (i % 4 ? 0.85 : 1), [0, -0.09, 0.14, 0.34, -0.4][type]!)
      if (type === 1 && tone % 2) play(2, i + 0.13, 0.26, 0.35)
    }
  })
  for (let i = 0; i < 16; i++) {
    if (i % 2 && tone === 2) continue
    play(5, i, i % 2 ? 0.09 : i % 4 ? 0.21 : 0.15, 0.22)
    if (tone === 3 && i % 4 === 3) play(4, i + 0.5, 0.17, -0.54)
  }
}
interface Reel {
  left: Float32Array
  right: Float32Array
}
function drums(slot: number, tempo: number, root: number): Reel {
  const step = Math.round((24000 * 15) / tempo)
  const size = 16 * step
  const left = new Float32Array(size),
    right = new Float32Array(size)
  const color = Math.floor(slot / 4)
  const pads = [4, color % 2 ? 14 : 5, 7, 13, 8, 6]
  const pitch = (root / 440) * [1, 1.18, 0.83, 1.29][color]!
  strokes(slot, (type, pos, gain, pan) => {
    const start = Math.round(pos * step)
    const take = recording(pads[type]!)
    const speed = (pitch * take.rate) / 24000
    const end = Math.ceil(take.left.length / speed)
    for (let i = 0; i < end; i++) {
      const value = readTake(take, i * speed) * gain
      const j = (start + i) % size
      left[j] = left[j]! + value * (1 - pan)
      right[j] = right[j]! + value * (1 + pan)
    }
  })
  return { left, right }
}

function index(p: Patch, key: string, time: number) {
  return Math.floor(time / clock[p[key + 'Rate']!]!) % p[key + 'Count']!
}
function cell(p: Patch, key: string, time: number) {
  return p[key + index(p, key, time)]!
}
function read(data: Float32Array, position: number, pad: boolean) {
  const i = Math.floor(position)
  const a = data[i] ?? 0
  // A pad can end far from its first sample. Leave that join to the splice.
  return a + ((data[i + 1] ?? (pad ? a : data[0]) ?? 0) - a) * (position - i)
}

// Transport and performance have independent tape heads. Leaving the roll
// exposes the exact source phase the transport reached behind it.
class Head {
  reel: Reel | undefined
  readonly pad: boolean
  speed = 1
  phase = 0
  step = 0
  oldL = 0
  oldR = 0
  l = 0
  r = 0
  splice = 0
  constructor(pad: boolean) {
    this.pad = pad
  }
  private join() {
    this.oldL = this.l
    this.oldR = this.r
    this.splice = 1
  }
  cue(reel: Reel | undefined, start: number, stepFrames: number, reverse: number, through = false) {
    const length = reel?.left.length ?? 0
    const phase = wrap(((start + reverse) * length) / 16 - reverse, length || 1)
    // Consecutive slices can already be playing through the requested cut.
    // Keep their transients and fractional phase. Two rounded grid positions
    // can be up to one output frame apart from their ideal separation.
    // A jump across the ends of a pad or an explicit note attack still
    // needs the splice even when the circular distance would be small.
    if (through && reel === this.reel && Math.abs(this.phase - phase) <= Math.abs(this.step) + 1e-6) return
    this.reel = reel
    this.step = ((reverse ? -1 : 1) * length) / (16 * stepFrames)
    this.phase = phase
    this.join()
  }
  advance(target: number, glide: number, fade: number, velocity = 1) {
    this.speed += (target - this.speed) * glide
    const data = this.reel
    let wrapped = false
    if (data?.left.length) {
      // Scale only the incoming audio. The old side of a retrigger already
      // carries the previous note's velocity.
      this.l = read(data.left, this.phase, this.pad) * velocity
      this.r = read(data.right, this.phase, this.pad) * velocity
      const next = this.phase + this.step * this.speed
      wrapped = next < 0 || next >= data.left.length
      this.phase = wrapped ? wrap(next, data.left.length) : next
    } else {
      this.l = this.r = 0
    }
    if (this.splice > 0) {
      this.l += (this.oldL - this.l) * this.splice
      this.r += (this.oldR - this.r) * this.splice
      this.splice -= fade
    }
    if (this.pad && wrapped) this.join()
  }
}

const smooth = (ms: number, rate: number) => 1 - Math.exp(-1000 / (Math.max(ms, 0.001) * rate))
function play(p: Patch, frame: AudioFrame) {
  const { left, right, rate, tempo, root, sources } = frame
  const stepFrames = (rate * 15) / tempo
  const reels = new Map<number, Reel>()
  const source = (slot: number) => {
    if (p.bank === 1) return padSource(sources, slot + 1)
    if (p.bank === 2) return breakLoop(slot)
    if (!reels.has(slot)) reels.set(slot, drums(slot, tempo, root))
    return reels.get(slot)
  }
  const auto = new Head(p.bank === 1),
    roll = new Head(p.bank === 1)
  const glide = smooth(p.glide!, rate)
  const fade = 1 / (0.0012 * rate)
  const contour = Math.exp(-1000 / (rate * p.release!))
  const accentGains = [0, 0.43, p.mid! / 100, p.high! / 100]
  const shift = p.offset! + p.fine! / 100
  const queue = inputNotes(frame)
    .slice()
    .sort((a, b) => a.at - b.at)
  const cuePeriod = clock[p.cueRate!]!
  let event = 0,
    tick = -1,
    next = 0,
    end = 0,
    key = 0
  let gain = 0,
    env = 0,
    blend = 0,
    velocity = 1
  let target = 1,
    pitch = 1,
    slot = 0,
    origin = 0
  const held = p.strike!
  const interval = sizes[p.size!]!
  let hitAt = 0,
    repeats = 0,
    again = 0
  for (let i = 0; i < left.length; i++) {
    let restart = false
    if (i === next) {
      tick++
      next = Math.round(((tick + 1) * stepFrames) / 12)
      slot = p.selected ? p.selected - 1 : cell(p, 'reel', tick)
      const reel = source(slot)
      // A one-cell lane sets a fixed start. Each step in a longer lane
      // requests a cut, including a deliberate repeat of the same slice.
      const cut = p.cueCount! > 1 && tick % cuePeriod === 0
      if (!tick || cut || auto.reel !== reel || tick - origin >= sizes[cell(p, 'span', tick)]!) {
        auto.cue(reel, cell(p, 'cue', tick) + shift, stepFrames, p.direction!, cut)
        origin = tick
      }
      if (tick % clock[p.accentRate!]! === 0) env = accentGains[cell(p, 'accent', tick)]!
      target = 2 ** (cell(p, 'pitch', tick) / 12)
      if (tick === 0) auto.speed = target
      if (held) {
        key = held
        restart = !tick || wrap(tick - p.mark!, interval) === 0
      }
    }
    if (!held) {
      while (event < queue.length && i >= Math.round(queue[event]!.at * stepFrames)) {
        const note = queue[event++]!
        key = note.note
        hitAt = note.at
        // Quantize the landing, not the attack. A simultaneous chord uses
        // the last strike, with a single reset at its sample position.
        end = Math.round(Math.ceil(note.at + note.length - 1e-8) * stepFrames)
        velocity = note.velocity / 127
        restart = true
      }
    }
    const live = held > 0 || i < end
    if (live && (restart || (!held && i === again))) {
      if (restart) repeats = 0
      // Round once on the same grid that changes the source reel.
      again = Math.round(((hitAt * 12 + ++repeats * interval) * stepFrames) / 12)
      pitch = 2 ** (limit(key - 60, -36, 36) / 12)
      if (!blend) {
        roll.speed = pitch
        roll.l = roll.r = 0
      }
      roll.cue(source(slot), p.zone! + shift, stepFrames, p.direction!)
    }
    auto.advance(target, glide, fade)
    if (live || blend > 0) roll.advance(pitch, glide, fade, velocity)
    gain += limit(env - gain, -fade, fade)
    env *= contour
    blend = limit(blend + (live ? fade : -fade), 0, 1)
    const a = (1 - blend) * gain
    left[i] = auto.l * a + roll.l * blend
    right[i] = auto.r * a + roll.r * blend
  }
}

function effects(p: Patch, frame: AudioFrame) {
  const { left, right, rate, tempo } = frame
  const stepFrames = (rate * 15) / tempo
  const hz = (n: number) => 1 - Math.exp((-tau * n) / rate)
  // The patch is fixed for the pass. A stationary cutoff needs just one
  // coefficient, even on a long song with no incoming notes.
  const follow = p.follow!,
    cutoff = p.lp!,
    width = p.width!
  let lp = hz(limit(cutoff, 35, 0.45 * rate))
  const hp = hz(p.hp!),
    attack = smooth(p.attack!, rate),
    decay = smooth(p.fall!, rate)
  const pre = p.pre! / 100,
    post = p.post! / 100,
    color = p.color! / 100
  const angle = (tau * 12) / (clock[p.cycle!]! * stepFrames)
  const delay = (side: string) =>
    new Float32Array(
      Math.max(
        1,
        Math.round(p.sync ? (clock[p['tap' + side]!]! * stepFrames) / 12 : (rate * p['time' + side]!) / 1000),
      ),
    )
  const echo = p.echo! / 100,
    feedback = p.feedback! / 100
  const dl = echo ? delay('L') : new Float32Array(0),
    dr = echo ? delay('R') : new Float32Array(0)
  // Four diffusing lines share a damped, orthogonal feedback matrix.
  const line = (ms: number) => new Float32Array(Math.max(1, Math.round((ms * rate) / 1000)))
  const a = line(17.3),
    b = line(23.9),
    c = line(31.7),
    d = line(38.1)
  const damp = 1 - p.damp! / 100,
    tail = p.tail! / 100,
    room = p.space! / 100
  const threshold = 10 ** (p.threshold! / 20),
    slope = 1 - 1 / p.ratio!
  const recovery = smooth(p.recovery!, rate),
    onset = smooth(1.5, rate)
  let follower = 0,
    lowL = 0,
    lowR = 0,
    dcL = 0,
    dcR = 0,
    detector = 0
  let u = 0,
    v = 0,
    w = 0,
    x = 0
  const { filter, shape, pan: autoPan, comp } = p
  const mix = p.mix! / 100,
    level = p.level! / 100
  for (let i = 0; i < left.length; i++) {
    const dryL = left[i]!,
      dryR = right[i]!
    let l = dryL,
      r = dryR
    if (mix && filter) {
      if (follow) {
        const peak = Math.max(Math.abs(l), Math.abs(r))
        follower += (peak - follower) * (peak > follower ? attack : decay)
        lp = hz(limit(cutoff * 2 ** ((follow * Math.min(1, follower * 2)) / 25), 35, 0.45 * rate))
      }
      dcL += hp * (l - dcL)
      dcR += hp * (r - dcR)
      lowL += lp * (l - dcL - lowL)
      lowR += lp * (r - dcR - lowR)
      l = lowL
      r = lowR
    }
    if (mix && shape) {
      l += (post * Math.tanh(l * pre) - l) * color
      r += (post * Math.tanh(r * pre) - r) * color
    }
    if (mix && autoPan) {
      const pan = (Math.sin(i * angle) * width) / 100
      l *= Math.sqrt(1 - pan)
      r *= Math.sqrt(1 + pan)
    }
    if (mix && echo) {
      const el = dl[i % dl.length]!,
        er = dr[i % dr.length]!
      dl[i % dl.length] = l + feedback * er
      dr[i % dr.length] = r + feedback * el
      l += echo * el
      r += echo * er
    }
    if (mix && room) {
      u += (a[i % a.length]! - u) * damp
      v += (b[i % b.length]! - v) * damp
      w += (c[i % c.length]! - w) * damp
      x += (d[i % d.length]! - x) * damp
      const sum = (u + v + w + x) * 0.5
      a[i % a.length] = l + tail * (u - sum)
      b[i % b.length] = r + tail * (v - sum)
      c[i % c.length] = r + tail * (w - sum)
      d[i % d.length] = -l + tail * (x - sum)
      l += room * (u + w) * 0.58
      r += room * (v - x) * 0.58
    }
    if (mix && comp) {
      const peak = Math.max(Math.abs(l), Math.abs(r))
      detector += (peak - detector) * (peak > detector ? onset : recovery)
      if (detector > threshold) {
        const reduction = (threshold / detector) ** slope
        l *= reduction
        r *= reduction
      }
    }
    left[i] = limit((dryL + mix * (l - dryL)) * level, -1, 1)
    right[i] = limit((dryR + mix * (r - dryR)) * level, -1, 1)
  }
}

// The display traces strike envelopes directly from the active drum map.
// Imported pads expose timing only, since the face receives no PCM data.
function ridge(slot: number) {
  const bins = new Float32Array(192)
  strokes(slot, (type, at, gain) => {
    for (let j = 0; j < 20; j++) {
      const i = (Math.round(at * 12) + j) % bins.length
      const decay = [5, 4, 3, 7, 4, 2][type]!
      bins[i] = bins[i]! + gain * Math.exp(-j / decay) * (0.77 + 0.23 * Math.cos(i * 15.6))
    }
  })
  return Array.from(
    bins,
    (height, i) => 'M' + i + ' ' + (-36 * height).toFixed(1) + 'V' + (32 * height).toFixed(1),
  ).join('')
}
const traces = slots.map((_, slot) => ridge(slot))
// A recorded break shows its own waveform, drawn once it is first on screen.
const drawn = new Map<number, string>()
function waveform(slot: number) {
  const found = drawn.get(slot)
  if (found) return found
  const { left } = breakLoop(slot)
  const size = left.length / 192
  const path = Array.from({ length: 192 }, (_, i) => {
    const part = left.subarray(Math.floor(i * size), Math.floor((i + 1) * size))
    const height = part.reduce((most, x) => Math.max(most, Math.abs(x)), 0)
    return 'M' + i + ' ' + (-36 * height).toFixed(1) + 'V' + (32 * height).toFixed(1)
  }).join('')
  drawn.set(slot, path)
  return path
}
const keys = [48, 53, 60, 63, 67, 72]
const labels = ['−12', '−7', 'BREAK', '+3', '+7', '+12']

function face({ html, svg, patch: p, tick, change, now, tempo, notes }: Face) {
  const time = Math.max(0, Math.floor(tick * 12))
  const current = p.selected ? p.selected - 1 : cell(p, 'reel', time)
  const value = (key: string) => p[key]!
  const input = (key: string) => (e: Event) =>
    change({ [key]: Number((e.currentTarget as HTMLInputElement).value) })
  const select = (key: string) => {
    const f = dials.find(d => d.key === key)!
    return choiceMenu(html, { ...f, choices: f.choices ?? slots }, value(key), n => change({ [key]: n }))
  }
  const adjustment = (key: string) => {
    const f = dials.find(d => d.key === key)!
    if (f.choices?.length === 2 && f.choices === states) {
      return html`<button type="button" aria-pressed=${!!value(key)}
        @click=${() => change({ [key]: +!p[key] })}><i></i>${f.label}</button>`
    }
    if (f.choices) return html`<label>${f.label}${select(key)}</label>`
    return html`<label>${f.label}<output>${value(key)}${f.unit}</output>
      <input type="range" aria-label=${f.label} .value=${String(value(key))}
        min=${f.min} max=${f.max} step=${f.step} @input=${input(key)} /></label>`
  }
  const pointer =
    (fn: (x: number, y: number, start: boolean, el: HTMLElement) => void) => (e: PointerEvent) => {
      const el = e.currentTarget as HTMLElement
      const start = e.type === 'pointerdown'
      if (!holdPointer(e, { focus: true })) return
      e.preventDefault()
      const box = el.getBoundingClientRect()
      fn(
        limit((e.clientX - box.left) / box.width, 0, 0.99999),
        limit((box.bottom - e.clientY) / box.height, 0, 0.99999),
        start,
        el,
      )
    }
  const strike = (el: HTMLElement, note: number, more: Patch = {}) => {
    const mark = limit(Math.round((now?.() ?? tick) * 12), 0, 24 * 16 * 12)
    el.dataset.note = String(note)
    el.dataset.mark = String(mark)
    change({ ...more, strike: note, mark })
  }
  const lift = (e: Event) => {
    const el = e.currentTarget as HTMLElement
    if (el.dataset.note) {
      const expected = { strike: Number(el.dataset.note), mark: Number(el.dataset.mark) }
      delete el.dataset.note
      change({ strike: 0, mark: 0 }, expected)
    }
  }
  const playKey = (note: number) => (e: KeyboardEvent) => {
    if (![' ', 'Enter', 'q', 'Q'].includes(e.key) || e.altKey || e.ctrlKey || e.metaKey) return
    e.preventDefault()
    e.stopPropagation()
    if (e.type === 'keyup') lift(e)
    else if (!e.repeat) strike(e.currentTarget as HTMLElement, e.key.toLowerCase() === 'q' ? 60 : note)
  }
  const wave = pointer((x, y, start, el) => {
    const edit = { zone: Math.floor(16 * x), size: Math.floor(lengths.length * y) }
    if (start) strike(el, 60, edit)
    else if (p.zone !== edit.zone || p.size !== edit.size) change(edit)
  })
  const picking = pointer((x, y, start, el) => {
    const offset = Math.floor(x * 16),
      selected = Math.floor(y * 16) + 1
    if (start) el.dataset.select = String(p.selected)
    if (selected !== p.selected || offset !== p.offset) change({ offset, selected })
  })
  const unpin = (e: Event) => {
    const el = e.currentTarget as HTMLElement
    if (el.dataset.select !== undefined && !p.latch) change({ selected: Number(el.dataset.select) })
    delete el.dataset.select
  }
  const arrows = (x: string, y: string) => (e: KeyboardEvent) => {
    const key = ['ArrowLeft', 'ArrowRight'].includes(e.key) ? x : y
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return
    const f = dials.find(a => a.key === key)!
    e.preventDefault()
    e.stopPropagation()
    change({ [key]: limit(value(key) + (['ArrowUp', 'ArrowRight'].includes(e.key) ? 1 : -1), f.min, f.max) })
  }
  const filter = pointer((x, y) => change({ hp: Math.round(10 * 300 ** x), lp: Math.round(150 * 120 ** y) }))
  const lane = (f: Dial) => {
    const k = f.key
    const n = value(k + 'Count')
    const playing = index(p, k, time)
    const brush = pointer((x, y) => {
      const name = k + Math.floor(x * n)
      const next = Math.round(f.min + (f.max - f.min) * y)
      if (next !== value(name)) change({ [name]: next })
    })
    return html`<div class="bdrow">
      <div class="bdlegend"><b>${f.label}</b>${select(k + 'Count')}${select(k + 'Rate')}</div>
      <div class="bdbars" role="group" aria-label=${f.label} @pointerdown=${brush} @pointermove=${brush}>
        ${list(n).map(i => {
          const name = k + i
          const v = value(name)
          const title = f.label + ' ' + (i + 1) + ' · ' + (f.choices?.[v] ?? v + ' st')
          const h = (v - f.min) / (f.max - f.min)
          const number = k === 'accent' ? ['–', 'L', 'M', 'H'][v] : (f.choices?.[v] ?? v)
          return html`<div class="bdcell"><input type="range" title=${title} aria-label=${title} min=${f.min} max=${f.max}
            .value=${String(v)} @input=${input(name)} ?data-live=${playing === i}
            style=${'--fill:' + (4 + 96 * h) + '%'} /><span>${number}</span></div>`
        })}
      </div>
    </div>`
  }
  const width = sizes[p.size!]!
  const from = wrap((p.zone! + p.offset! + p.fine! / 100) * 12 + p.direction! * (12 - width), 192)
  // Show the two channel gain commands. These are independent of the
  // sample contents and do not claim to read peaks from the audio thread.
  const note = notes.findLast(n => tick >= n.at && tick < Math.ceil(n.at + n.length - 1e-8))
  const age = (wrap(tick * 12, clock[p.accentRate!]!) * 1250) / tempo
  const velocity = p.strike
    ? 1
    : note
      ? note.velocity / 127
      : [0, 0.43, p.mid! / 100, p.high! / 100][cell(p, 'accent', time)]! * Math.exp(-age / p.release!)
  const pan = p.pan ? (Math.sin((tau * tick * 12) / clock[p.cycle!]!) * p.width!) / 100 : 0
  const meters = [-1, 1].map(side => {
    const factor = 1 + (p.mix! / 100) * (Math.sqrt(1 + pan * side) - 1)
    const gain = (velocity * factor * p.level!) / 100
    return html`<span style=${'--gain:' + Math.min(100, 80 * gain) + '%'}>${side < 0 ? 'L' : 'R'}</span>`
  })
  const cursor = wrap((cell(p, 'cue', time) + p.offset! + p.fine! / 100) * 12, 192)
  const tab = (name: string) => (e: Event) => {
    const button = e.currentTarget as HTMLElement
    const rack = button.closest('.bdpanel')!
    rack.setAttribute('data-view', name)
    for (const item of rack.querySelectorAll('.bdtabs button'))
      item.setAttribute('aria-pressed', String(item === button))
  }
  return html`
    <style>
.bdpanel {
  container-type:inline-size;
  color:#fff1ce;
  border:1px solid #0b0c0d;
  border-radius:8px;
  background:repeating-linear-gradient(#fff1 0 1px,transparent 1px 3px),
    linear-gradient(125deg,#494b4c,#2b2e31 48%,#393c3d);
  padding:clamp(6px,1.4cqi,13px);
  box-shadow:inset 1px 1px #ffffff58,inset -1px -2px #111a,0 4px 8px #0708095c;
  font:700 12px/1.2 Arial,sans-serif;
  --spark:#ff984c;
}
.bdpanel button,.bdpanel :is(select, music-dropdown) {
  font:700 12px Arial,sans-serif;
  min-width:0;
  padding:3px 5px;
  min-height:32px;
  border:1px solid #131417;
  border-radius:4px;
  color:#fff2da;
  background:linear-gradient(#5e6063,#393b3e);
  box-shadow:inset 0 1px #fff4,0 2px 2px #0009;
  user-select:none;
}
.bdpanel button[aria-pressed=true],.bdpanel button:active {
  background:linear-gradient(#ffb66d,#fc8539);
  color:#251707;
  box-shadow:inset 1px 2px 2px #8530097d,0 0 7px #ff793334;
}
.bdpanel button:hover,.bdpanel :is(select, music-dropdown):hover {border-color:var(--spark)}
.bdpanel :focus-visible {outline:2px solid #a3fff9;outline-offset:1px}
.bdpanel :is(select, music-dropdown) {
  --drop-focus:#a3fff9;
  color:#241d14;
  background:#e8d9bb;
  box-shadow:inset 0 2px 2px #46382688,0 1px #fff3;
  font:700 12px monospace;
  flex:0 1 auto;
  max-width:100%;
  padding-inline:3px 0;
}
.bdrail,.bdread,.bdpick,.bdtabs,.bdlegend {
  display:flex;
  align-items:center;
  gap:6px;
}
.bdrail {padding:0 1px 8px}
.bdrail b {
  color:#fff0cc;
  font:italic 1000 24px/1 Arial,sans-serif;
  white-space:nowrap;
  letter-spacing:-2px;
  margin-right:auto;
  text-shadow:0 2px #181818;
}
.bdrail b em {color:var(--spark)}
.bdrail span {font:700 10px monospace;letter-spacing:.2em;margin-right:auto}
.bdmeter {display:grid;gap:2px;flex:1 1 auto;max-width:220px;margin-inline:4px}
.bdmeter span {display:flex;align-items:center;font:10px monospace;width:100%;gap:3px}
.bdmeter span:after {
  content:"";flex:1;height:7px;
  background:repeating-linear-gradient(90deg,transparent 0 6px,#19191a 6px 8px),
    linear-gradient(90deg,#ffda89,#f47428) left/var(--gain) 100% no-repeat,#19191a;
  box-shadow:inset 0 1px #0007,0 1px #fff3;
}
.bdrail i {
  flex:none;
  width:12px;
  height:12px;
  border-radius:50%;
  border:1px solid #1d1f20;
  box-shadow:0 1px #fff5,inset 0 1px 2px #000c;
  background:linear-gradient(125deg,#828282 40%,#222 43% 52%,#aaa 54%,#353535);
}
.bdheads {display:grid;grid-template-columns:minmax(0,3fr) minmax(160px,1fr);gap:8px}
.bdglass,.bdpicker,.bdsteps,.bdcontrols {
  display:grid;
  gap:5px;
  padding:6px;
  border:1px solid #141413;
  border-radius:5px;
  background:#181b1d;
  box-shadow:inset 0 2px 4px #000c,0 1px #fff4;
  min-width:0;
}
.bdglass,.bdpicker {grid-template-rows:auto 1fr auto}
.bdread {
  font:700 11px/1.5 monospace;
  letter-spacing:.05em;
  color:#ffb26f;
  justify-content:space-between;
}
.bdpanel .bdwave,.bdpanel .bdxy,.bdpanel .bdwave:active,.bdpanel .bdxy:active {
  width:100%;
  min-height:104px;
  padding:0;
  cursor:crosshair;
  position:relative;
  touch-action:none;
  overflow:hidden;
  box-shadow:inset 1px 2px 4px #000,0 1px #fff3;
  background:linear-gradient(175deg,#0c161bb8,#160f06a3),var(--cascade) center 54%/cover,#151719;
}
.bdwave svg {display:block;width:100%;height:clamp(104px,18cqi,142px)}
.bdpanel .bdxy,.bdpanel .bdxy:active {
  background:
    radial-gradient(circle at var(--x) var(--y),#fff4ce 0 3px,#ff8232 4px 6px,transparent 7px),
    linear-gradient(90deg,#ffab55 1px,transparent 1px) var(--x) center/1px 100% no-repeat,
    linear-gradient(#ffab55 1px,transparent 1px) center var(--y)/100% 1px no-repeat,
    linear-gradient(#9fbaba36 1px,transparent 1px) 0 0/100% 12.5%,
    linear-gradient(90deg,#9fbaba36 1px,transparent 1px) 0 0/12.5% 100%,
    linear-gradient(#17252b,#29373a);
}
.bdpads {display:grid;grid-template-columns:1fr 1fr 1.85fr 1fr 1fr 1fr;gap:4px}
.bdpads button,.bdpick button {min-height:37px;padding-inline:1px;touch-action:none;flex:1}
.bdpads button {
  border-radius:5px 5px 8px 8px;
  background:linear-gradient(#fff3cf,#d3bd97);
  color:#26201b;
  box-shadow:inset 0 -4px #816f58,inset 0 1px #fff,0 2px #000;
}
.bdpads button:nth-child(3) {background:linear-gradient(#ffa664,#fd712a);box-shadow:inset 0 -4px #983b0c}
.bdpads button[aria-pressed=true] {box-shadow:inset 0 0 4px #fff,0 0 9px #ff8325;background:#ffd191}
.bdtabs {gap:3px;margin:9px 0 5px}
.bdtabs button {flex:1;letter-spacing:.04em}
.bdsteps {background:#cfbea1;gap:4px}
.bdrow {display:grid;grid-template-columns:185px 1fr;align-items:center;gap:6px;min-width:0}
.bdlegend {color:#2c251d;min-width:0;gap:4px}
.bdlegend b {flex:1}
.bdlegend :is(select, music-dropdown) {background:#f5e7cd;border-color:#6f6352;min-height:30px}
.bdbars {
  min-width:0;
  display:flex;
  gap:2px;
  border:2px solid #211e18;
  background:#101719;
  height:38px;
  box-shadow:0 1px #fff8;
  touch-action:none;
  cursor:crosshair;
}
.bdcell {flex:1 1 0;min-width:0;position:relative}
.bdcell span {
  pointer-events:none;position:absolute;inset:50% auto auto 50%;transform:translate(-50%,-50%);
  color:#fff9dc;background:#171515bf;border-radius:2px;
  font:700 11px/1.35 monospace;padding:1px 3px;white-space:nowrap;
}
.bdpanel .bdbars input {
  appearance:none;
  min-width:0;
  width:100%;
  height:100%;
  border:0;
  padding:0;
  margin:0;
  border-radius:0;
  cursor:crosshair;
  touch-action:none;
  background:linear-gradient(#ffcb76 2px,#ff8c39 2px,#ba4c14) bottom / 100% var(--fill) no-repeat,#293035;
}
.bdpanel .bdbars input::-webkit-slider-thumb {appearance:none;width:0;height:0}
.bdpanel .bdbars input::-moz-range-thumb {border:0;height:0;width:0}
.bdpanel .bdbars input[data-live] {
  background:linear-gradient(#ffffdd 2px,#ebd19c 2px,#a59474) bottom / 100% var(--fill) no-repeat,#63574a;
  box-shadow:inset 0 0 0 1px #fff1c2;
}
.bdpanel .bdbars input:hover {filter:brightness(1.4)}
.bdcontrols {grid-template-columns:repeat(auto-fit,minmax(min(146px,100%),1fr));gap:7px;padding:8px}
.bdcontrols label {
  display:flex;
  align-items:center;
  gap:4px;
  justify-content:space-between;
  flex-wrap:wrap;
  min-width:0;
  background:#393b3d;
  padding:6px;
  border-radius:4px;
}
.bdcontrols input {margin:0;width:100%;min-width:0;accent-color:var(--spark)}
.bdcontrols input[type=range] {
  appearance:none;
  height:20px;
  background:linear-gradient(#08090b,#171717) center/100% 5px no-repeat,
    repeating-linear-gradient(90deg,#fff6 0 1px,transparent 1px 10%) center/100% 11px no-repeat;
}
.bdcontrols input::-webkit-slider-thumb {
  appearance:none;width:15px;height:21px;border:1px solid #171515;border-radius:3px;
  box-shadow:inset 0 1px #fff,1px 2px 3px #1119;
  background:linear-gradient(90deg,#e8d8be 42%,#c24d18 42% 58%,#c8bca4 58%);
}
.bdcontrols output {color:#ffd091;font:700 11px monospace}
.bdcontrols .bdxy {grid-row:span 2}
.bdpanel button i {display:inline-block;width:6px;height:6px;border-radius:50%;background:#292830;margin-right:5px}
.bdpanel button[aria-pressed=true] i {background:#fff6d4;box-shadow:0 0 6px #fff}
.bdpanel:not([data-view=Patterns]) .bdsteps,.bdpanel:not([data-view=Tone]) .bdtone,.bdpanel:not([data-view=Space]) .bdspace {display:none}
@container (width < 700px) {
  .bdcell span {font-size:10px;letter-spacing:-.06em;padding:1px 0}
}
@container (width < 530px) {
  .bdrail span,.bdmeter {display:none}
  .bdheads,.bdrow {grid-template-columns:minmax(0,1fr);gap:4px}
  .bdpicker {grid-template-columns:1fr 1.1fr;grid-template-rows:auto 1fr;align-items:center}
  .bdpicker .bdxy {grid-area:1/2/3/3;min-height:70px}
  .bdpicker .bdread {flex-wrap:wrap;gap:3px;letter-spacing:0}
  .bdlegend b {margin-left:4px}
  .bdsteps {gap:7px}
  .bdbars {height:32px}
  .bdlegend :is(select, music-dropdown) {min-height:28px}
}
@container (width < 360px) {
  .bdcell span {font-size:9px;letter-spacing:-1px;padding:1px 0}
  .bdbars {gap:1px}
}
@container (width < 330px) {
  .bdrail i {display:none}
  .bdrail b {font-size:20px;letter-spacing:-1px}
  .bdrail,.bdpick,.bdpads,.bdread {gap:2px}
  .bdread {letter-spacing:0}
  .bdpads button,.bdpick button {font-size:11px}
  .bdcontrols {grid-template-columns:1fr 1fr}
}
</style>
    <div class="bdpanel" data-view="Patterns">
      <div class="bdrail"><i></i><b>BD <em>16</em></b><span>LOOP CUTTER</span><div class="bdmeter" title="Trigger gain and pan">${meters}</div>
        ${select('bank')}${select('direction')}<i></i></div>
      <div class="bdheads">
        <div class="bdglass">
          <div class="bdread"><span>${['REEL ' + slots[current], 'PAD ' + slots[current], breakNames[current]!.toUpperCase()][p.bank!]}</span>
            <span>START ${slots[p.zone!]}</span><span>LEN ${lengths[p.size!]}</span></div>
          <button type="button" class="bdwave" aria-label="Break start and length. Hold Q to play"
            title="X · Start   Y · Length   Q · Break" @pointerdown=${wave} @pointermove=${wave}
            @pointerup=${lift} @lostpointercapture=${lift} @pointercancel=${lift} @blur=${lift}
            @keydown=${(e: KeyboardEvent) => {
              arrows('zone', 'size')(e)
              playKey(60)(e)
            }}
            @keyup=${playKey(60)}>
            <svg viewBox="0 0 192 90" preserveAspectRatio="none" aria-hidden="true">
              ${list(16).map(
                i => svg`<path d=${'M' + (i * 12) + ' 0V90'} stroke="#fff5d8"
                opacity=${i % 4 ? 0.17 : 0.54} stroke-width=".32"/>`,
              )}
              ${
                p.bank === 1
                  ? list(16).map(
                      i => svg`<path d=${'M' + (i * 12) + ' 32v21h8'} fill="none" stroke="#fff8ca"/>`,
                    )
                  : [4, 3, 2, 1, 0].map(
                      i => svg`<path transform=${'translate(0 ' + (34 + 11 * i) + ') scale(1 ' + (1 - i * 0.13) + ')'}
                  d=${p.bank === 2 ? waveform(current) : traces[current]} opacity=${1 - 0.18 * i} stroke=${i ? '#ff9843' : '#fff2c2'} stroke-width=".79"/>`,
                    )
              }
              ${[from, from - 192].map(
                x => svg`<rect x=${x} width=${width} y="2" height="86"
                fill="#ff761b" fill-opacity=".31" stroke="#ff8e45" stroke-width="1.2"/>`,
              )}
              <path d=${'M' + cursor + ' 0V90'} stroke="#a5fff6" stroke-width=".9"/>
            </svg>
          </button>
          <div class="bdpads">${keys.map(
            (note, i) => html`<button type="button"
            aria-label=${'Hold break at note ' + note} aria-pressed=${p.strike === note}
            @pointerdown=${pointer((_x, _y, _start, el) => strike(el, note))}
            @keydown=${playKey(note)} @keyup=${playKey(note)}
            @pointerup=${lift} @lostpointercapture=${lift} @pointercancel=${lift} @blur=${lift}>${labels[i]}</button>`,
          )}</div>
        </div>
        <div class="bdpicker">
          <div class="bdread"><span>SHIFT ${p.offset}</span><span>SRC ${slots[current]}</span></div>
          <button type="button" class="bdxy" aria-label="Offset and source" title="X · Shift   Y · Source"
            style=${'--x:' + (p.offset! + 0.5) * 6.25 + '%;--y:' + (15.5 - current) * 6.25 + '%'}
            @pointerdown=${picking} @pointermove=${picking} @lostpointercapture=${unpin} @pointercancel=${unpin}
            @pointerup=${unpin} @keydown=${arrows('offset', 'selected')}></button>
          <div class="bdpick">${adjustment('latch')}<button type="button" aria-pressed=${!p.selected}
            @click=${() => change({ selected: 0, offset: 0, fine: 0 })}>Track</button></div>
        </div>
      </div>
      <div class="bdtabs">
        ${['Patterns', 'Tone', 'Space'].map(
          (name, i) => html`<button type="button" aria-pressed=${i === 0}
          @click=${tab(name)}>${name}</button>`,
        )}
      </div>
      <div class="bdsteps">${lanes.map(lane)}</div>
      <div class="bdcontrols bdtone">
        <button type="button" class="bdxy" aria-label="High pass and low pass" title="X · High pass   Y · Low pass"
          style=${'--x:' + (Math.log(p.hp! / 10) / Math.log(300)) * 100 + '%;--y:' + (1 - Math.log(p.lp! / 150) / Math.log(120)) * 100 + '%'}
          @pointerdown=${filter} @pointermove=${filter} @keydown=${arrows('hp', 'lp')}></button>
        ${[
          'filter',
          'hp',
          'lp',
          'follow',
          'attack',
          'fall',
          'shape',
          'pre',
          'post',
          'color',
          'high',
          'mid',
          'release',
          'fine',
        ].map(adjustment)}
      </div>
      <div class="bdcontrols bdspace">
        ${[
          'pan',
          'cycle',
          'width',
          'sync',
          p.sync ? 'tapL' : 'timeL',
          p.sync ? 'tapR' : 'timeR',
          'feedback',
          'echo',
          'space',
          'tail',
          'damp',
          'comp',
          'threshold',
          'ratio',
          'recovery',
        ].map(adjustment)}
      </div>
    </div>`
}

export const device: Device = {
  id: 'breakdeck',
  workerBank: patch => (patch.bank === 2 ? 'breakTakes' : undefined),
  title: 'Break Deck',
  kind: 'instrument',
  continuous: () => true,
  whole: () => true,
  accent: '#ff9c54',
  surface: '#292c2e',
  help: 'Draw five patterns over a bar of drums, a built-in pad or a recorded break. Hold Q on the waveform or play a note for a pitched roll. Release to drop back into the running beat.',
  dials,
  presets,
  face: state => face({ ...state, patch: settings(state.patch) }),
  render(patch, frame) {
    const p = settings(patch)
    play(p, frame)
    effects(p, frame)
    endLoop(frame)
  },
}
