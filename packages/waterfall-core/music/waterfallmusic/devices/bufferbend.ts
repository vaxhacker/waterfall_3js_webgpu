import { recording, readTake } from '@waterfallmusic/sdk/devices/tape'
import type { AudioFrame, Device, Dial, Face, Patch, Score } from '@waterfallmusic/sdk/devices/types'
import { choiceMenu } from '@waterfallmusic/sdk/choice'
import { holdPointer } from '@waterfallsim/sdk/input/pointer'

const blocks = ['Stretch', 'Brake', 'Stutter', 'Fracture', 'Scrub', 'Grain loop']
const keys = [60, 62, 64, 65, 67, 69]
const divisions = [0.25, 0.5, 2 / 3, 1, 4 / 3, 2, 3, 4, 8, 16]
const marks = ['1/64', '1/32', '1/24', '1/16', '1/12', '1/8', '3/16', '1/4', '1/2', '1 bar']
const clocked = ['Off', ...marks]
const bits = ['Off', 'On']
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v))
const wrap = (v: number, period: number) => v - Math.floor(v / period) * period
const range = (n: number) => Array.from({ length: n }, (_, i) => i)
const gatePatterns = [0x000f, 0x0c0c, 0x00f0, 0x0300, 0x3000, 0xe000]

function field(
  key: string,
  label: string,
  min: number,
  max: number,
  value: number,
  unit = '',
  step = 1,
): Dial {
  return { key, label, min, max, value, unit, step, advanced: true }
}
function menu(key: string, label: string, choices: string[], value = 0): Dial {
  return { ...field(key, label, 0, choices.length - 1, value), choices }
}

const blend = (id: number, value: number) => field('blend' + id, 'Mix', 0, 100, value, '%')
const knobs = [
  [
    field('stretch', 'Hold', 0, 100, 91, '%'),
    field('grain', 'Grain', 8, 250, 74, 'ms'),
    field('pitch', 'Pitch', -24, 24, 0, 'st'),
    blend(0, 82),
  ],
  [field('time', 'Ramp', 0.25, 16, 2, 'steps', 0.25), field('bend', 'Bend', 0, 100, 85, '%'), blend(1, 93)],
  [
    field('slice', 'Length', 0.125, 8, 0.5, 'steps', 0.125),
    field('shift', 'Shift', 0, 15, 0, 'steps'),
    field('speed', 'Speed', 0, 200, 100, '%'),
    blend(2, 92),
  ],
  [
    field('fragment', 'Piece', 0.125, 4, 0.25, 'steps', 0.125),
    field('space', 'Space', 1, 16, 4, 'steps'),
    field('slide', 'Slide', 0, 100, 24, '%'),
    blend(3, 83),
  ],
  [
    field('region', 'Region', 0.125, 8, 0.75, 'steps', 0.125),
    field('scrub', 'Speed', 0, 400, 143, '%'),
    blend(4, 88),
  ],
  [
    field('width', 'Grain', 8, 250, 56, 'ms'),
    field('tune', 'Shift', -24, 24, 7, 'st'),
    field('feed', 'Return', 0, 94, 46, '%'),
    blend(5, 61),
  ],
]

// Eight 0–60 motion values per safe integer keep an entire 64-cell curve
// exact across song serialization, including halves and quarter turns.
const radix = 61
const places = range(8).map(i => radix ** i)
const bankKey = (key: string, i: number) => key + 'Steps' + Math.floor(i / 8)
function readCell(p: Patch, key: string, i: number) {
  return Math.floor(p[bankKey(key, i)]! / places[i % 8]!) % radix
}
function draw(p: Patch, key: string, i: number, value: number) {
  return p[bankKey(key, i)]! + (clamp(Math.round(value), 0, 60) - readCell(p, key, i)) * places[i % 8]!
}
function line(key: string, values: number[]): Patch {
  const result: Patch = {}
  for (let i = 0; i < 64; i++) {
    const bank = bankKey(key, i)
    result[bank] = (result[bank] ?? 0) + clamp(Math.round(values[i % values.length]!), 0, 60) * places[i % 8]!
  }
  return result
}

const dials = [
  menu('source', 'Source', ['Live', 'Drum follower', 'Pad']),
  field('pad', 'Source pad', 1, 16, 1),
  field('start', 'Loop start', 0, 15, 0, 'steps'),
  field('length', 'Loop length', 1, 16, 16, 'steps'),
  menu('correction', 'Source rate', ['Half', 'Normal', 'Double'], 1),
  menu('mode', 'Output', ['Mix', 'Gate']),
  field('amount', 'Output mix', 0, 100, 86, '%'),
  menu('tap', 'Listen', ['Main', ...blocks]),
  menu('sync', 'Trigger grid', clocked),
  menu('steps', 'Gate score', bits, 1),
  menu('midi', 'MIDI keys', bits, 1),
  field('transpose', 'Key offset', -60, 58, 0, 'st'),
  field('bars', 'Gate length', 1, 16, 16, 'steps'),
  menu('stepRate', 'Gate step', marks, 3),
  menu('edit', 'Edit effect', blocks, 2),
  field('lane', 'Lane', 0, 3, 2),
  menu('record', 'Write motion', bits),
  menu('all', 'Mutate block', bits),
  field('slot', 'Effect memory', 1, 64, 49),
  field('seed', 'Mutation seed', 1, 99999, 3271),
  menu('up', 'Ramp direction', ['Down', 'Up']),
  menu('grainSync', 'Clocked grain', bits),
  ...blocks.flatMap((name, id) => [
    field('pattern' + id, name + ' gates', 0, 65535, gatePatterns[id]!),
    field('hold' + id, name + ' priority', 0, 6, 0),
    field('from' + id, name + ' entry', 0, 24 * 16, 0, 'steps', 1 / 64),
    menu('motion' + id, name + ' motion', bits, 1),
    menu('reverse' + id, name + ' reverse', bits),
    menu('retrig' + id, name + ' recapture', clocked),
    ...knobs[id]!.flatMap(knob => {
      const k = knob.key,
        n = name + ' ' + knob.label
      const steps = line(k, [(60 * (knob.value - knob.min)) / (knob.max - knob.min)])
      return [
        { ...knob, label: n },
        field(k + 'Length', n + ' length', 1, 64, 8),
        menu(k + 'Rate', n + ' step', marks, 3),
        menu(k + 'On', n + ' active', bits),
        menu(k + 'Loop', n + ' loop', bits, 1),
        menu(k + 'Smooth', n + ' glide', bits),
        ...Object.entries(steps).map(([key, v], i) =>
          field(key, n + ' data ' + (i + 1), 0, radix ** 8 - 1, v),
        ),
      ]
    }),
  ]),
]
const defaults: Patch = Object.fromEntries(dials.map(d => [d.key, d.value]))
const controls = new Map(dials.map(d => [d.key, d]))

interface Gate {
  start: number
  end: number
  id: number
  order: number
}

function gates(p: Patch, score: Score) {
  const result: Gate[] = []
  const step = divisions[p.stepRate!]!,
    len = p.bars!
  const sync = divisions[p.sync! - 1] ?? 0
  function enter(id: number, at: number, duration: number, order: number) {
    const start = sync ? Math.ceil(at / sync - 1e-8) * sync : at
    if (start >= score.length || duration <= 0) return
    result.push({ id, start, end: Math.min(start + duration, score.length), order })
  }
  for (let id = 0; id < blocks.length; id++) {
    const rank = p['hold' + id]!
    if (rank) enter(id, p['from' + id]!, score.length, rank)
    if (!p.steps || rank) continue
    const mask = p['pattern' + id]!
    const on = (i: number) => mask & (1 << (i % len))
    for (let i = 0; i * step < score.length; ) {
      if (!on(i)) {
        i++
        continue
      }
      const start = i++
      while (i * step < score.length && on(i)) i++
      enter(id, start * step, (i - start) * step, id + 10)
    }
  }
  if (p.midi)
    score.notes.forEach((n, i) => {
      if (!(n.velocity > 0)) return
      const id = keys.indexOf(n.note - p.transpose!)
      if (id >= 0) enter(id, n.at, n.length, 20 + i)
    })
  return result.sort((a, b) => a.start - b.start || a.order - b.order)
}

function arm(stack: Gate[], event: Gate) {
  const index = stack.findIndex(e => e.id === event.id)
  if (index >= 0) {
    event.end = Math.max(event.end, stack[index]!.end)
    stack.splice(index, 1)
  }
  stack.push(event)
}

// The internal drum rhythm has no dependence on external media. Rate correction
// changes the boundaries of source cells. Within each cell pitch stays fixed.
function player(p: Patch, frame: AudioFrame, beat: number) {
  const { left, right, rate, sources } = frame
  // Source IDs can have gaps. Keep positional access for SDK sources without pad IDs.
  const src =
    p.source !== 2
      ? undefined
      : sources.some(clip => /^pad-\d+$/.test(clip.id))
        ? sources.find(clip => clip.id === `pad-${p.pad}`)
        : sources[p.pad! - 1]
  const frames = src ? Math.min(src.left.length, src.right.length) : 0
  const cell = beat * (src ? src.rate / rate : 1) * 2 ** (1 - p.correction!)
  const ratio = src ? src.rate / rate : 1
  // Music renders each bus after its receiver has applied velocity, volume,
  // expression and pan. Follow each side independently, starting from rest.
  // An unscheduled SDK pad preview still reads the supplied source directly.
  const decay = Math.exp(-1 / (rate * 0.175))
  let levelL = 0,
    levelR = 0
  const preview = p.source === 2 && !frame.scheduled
  const drums = p.source === 1 ? { kick: recording(4), snare: recording(5), hat: recording(6) } : undefined
  return (i: number) => {
    const step = (Math.floor(i / beat) % p.length!) + p.start!
    const pos = step * cell + (((i % beat) * ratio) % cell)
    levelL = preview ? 1 : Math.max(Math.abs(left[i]!), levelL * decay)
    levelR = preview ? 1 : Math.max(Math.abs(right[i]!), levelR * decay)
    if (!drums) {
      if (!src || !frames || !(src.rate > 0) || !Number.isFinite(src.rate)) {
        left[i] = right[i] = 0
        return
      }
      const index = Math.floor(pos) % frames,
        next = (index + 1) % frames
      const f = pos % 1
      left[i] = (src.left[index]! * (1 - f) + src.left[next]! * f) * levelL
      right[i] = (src.right[index]! * (1 - f) + src.right[next]! * f) * levelR
      return
    }
    const { kick, snare, hat } = drums
    const hit = Math.floor(pos / beat) % 16,
      t = (pos % beat) / rate
    const low = hit % 4 === 0 || hit === 11 ? readTake(kick, t * kick.rate) : 0
    const wire = hit === 4 || hit === 12 ? readTake(snare, t * snare.rate) * 0.72 : 0
    const metal = (hit % 2 ? 0.28 : 0.6) * readTake(hat, t * hat.rate)
    const driveL = Math.min(1, 2.8 * levelL),
      driveR = Math.min(1, 2.8 * levelR)
    left[i] = 0.24 * Math.tanh(left[i]!) + driveL * (low + wire + metal * (hit % 3 === 0 ? 1 : 0.45))
    right[i] = 0.24 * Math.tanh(right[i]!) + driveR * (low + wire + metal * (hit % 3 === 0 ? 0.45 : 1))
  }
}

function lane(p: Patch, d: Dial, id: number) {
  const k = d.key
  const size = p[k + 'Length']!,
    period = divisions[p[k + 'Rate']!]!
  const loop = p[k + 'Loop']!,
    smooth = p[k + 'Smooth']!
  const enabled = p['motion' + id] && p[k + 'On']
  const cells = range(size).map(i => d.min + ((d.max - d.min) * readCell(p, k, i)) / 60)
  const discrete = k === 'shift'
  return (age: number) => {
    if (!enabled) return p[k]!
    const phase = Math.max(0, age) / period
    const position = loop ? phase % size : Math.min(size - 1, phase)
    const i = Math.floor(position),
      next = loop ? (i + 1) % size : Math.min(i + 1, size - 1)
    const value = cells[i]! + (cells[next]! - cells[i]!) * (smooth ? position - i : 0)
    return discrete ? Math.round(value) : value
  }
}

// The pass is finite. A pair of linear history buffers per engaged stage
// keeps long freezes addressable even after other stages have been released.
function stage(p: Patch, frame: AudioFrame, id: number, beat: number) {
  const { rate } = frame
  const l = new Float32Array(frame.left.length),
    r = new Float32Array(frame.right.length)
  const curves = knobs[id]!.map(d => lane(p, d, id))
  const backwards = !!p['reverse' + id]
  const recapture = divisions[p['retrig' + id]! - 1] ?? 0
  let origin = 0,
    trigger = 0,
    cycle = 0,
    cursor = 0,
    prev = 0,
    head = 0
  let target = 0,
    fragment = -1
  let outL = 0,
    outR = 0,
    latest = 0
  let a = 0,
    b = 0,
    c = 0,
    blend = 0
  let seed = p.seed!
  function read(position: number, weight = 1) {
    const x = clamp(position, 0, latest)
    const lo = Math.floor(x),
      hi = Math.min(latest, lo + 1),
      f = x - lo
    outL += (l[lo]! + f * (l[hi]! - l[lo]!)) * weight
    outR += (r[lo]! + f * (r[hi]! - r[lo]!)) * weight
  }
  function reset(i: number) {
    origin = i
    cursor = 0
    head = target = prev = i
    fragment = -1
  }
  function enter(i: number) {
    reset(i)
    trigger = i
    cycle = 0
    seed = (p.seed! + i) >>> 0
  }
  function input(i: number, x: number, y: number) {
    l[i] = x
    r[i] = y
  }
  const data = { left: 0, right: 0, enter, input, process }
  function process(i: number, x: number, y: number, fade: number) {
    const age = (i - trigger) / beat
    if (recapture && age >= (cycle + 1) * recapture) {
      cycle++
      reset(i)
    }
    if ((i - trigger) % 8 === 0) {
      a = curves[0]!(age)
      b = curves[1]!(age)
      c = curves[2]!(age)
      blend = curves.length === 3 ? c : curves[3]!(age)
    }
    input(i, x, y)
    latest = i
    outL = outR = 0
    const elapsed = i - origin
    if (id === 0 || id === 5) {
      // Two complementary overlap windows. Hold controls movement of
      // grain origins. Pitch independently sets the in-window increment.
      const duration =
        id === 0 && p.grainSync
          ? beat * divisions[Math.round(((b - 8) * 5) / 242)]!
          : (rate * (id === 0 ? b : a)) / 1000
      const size = Math.max(4, Math.round(duration / 2) * 2)
      const step = size / 2,
        phase = elapsed % step
      const speed = 2 ** ((id === 0 ? c : b) / 12)
      const wt = 0.5 - 0.5 * Math.cos((Math.PI * phase) / step)
      const motion = id === 0 ? 1 - a * 0.01 : 1
      // Reserve a full pitched read in history so an open window never wraps.
      const span = size * Math.max(1, speed)
      if (elapsed < span) {
        if (id === 0) read(i)
      } else {
        // At unity the grain delay reads the attack exactly once, at span.
        const delay = id === 5 && speed === 1 && !backwards
        const wet = delay ? 1 : Math.min(1, (elapsed - span) / step)
        if (id === 0 && wet < 1) read(i, 1 - wet)
        for (let offset = 0; offset <= step; offset += step) {
          const within = phase + offset
          const start = (elapsed - within - span) * motion
          const base = id === 0 ? Math.max(0, start) : start
          const position = within * speed
          const index = base + (backwards ? span - 1 - position : position)
          if (index >= 0) read(origin + index, wet * (offset ? 1 - wt : wt))
        }
      }
      if (id === 5) {
        l[i] = Math.tanh(x + (outL * c) / 100)
        r[i] = Math.tanh(y + (outR * c) / 100)
      }
    } else if (id === 1) {
      const t = clamp(elapsed / (a * beat), 0, 1)
      const depth = b / 100
      const speed = 1 - depth * (p.up ? (1 - t) ** 2 : t * t)
      if (backwards) {
        const span = Math.max(1, Math.round(a * beat))
        const top = Math.max(origin, Math.round(beat * 0.25))
        if (i < top) read(i)
        else {
          read(top - 1 - wrap(cursor, Math.min(top, span)))
          cursor += speed
        }
      } else {
        read(origin + cursor)
        cursor += speed
      }
    } else if (id === 2) {
      const length = Math.max(1, Math.round(a * beat))
      const start = Math.floor((origin + 0.5) / (16 * beat)) * 16 * beat + b * beat
      // Prefer the previous bar when the requested grid cell is still ahead.
      let anchor = Math.round(start)
      if (anchor > i && anchor >= 16 * beat) anchor -= Math.round(16 * beat)
      const pos = wrap(cursor, length)
      if (i < anchor) read(i)
      else {
        const available = Math.min(length, i - anchor + 1)
        const index = pos % available
        if (backwards && available < length) read(i)
        else read(anchor + (backwards ? available - 1 - index : index))
        cursor += c / 100
      }
    } else if (id === 3) {
      const width = Math.max(1, Math.round(a * beat))
      const slice = Math.floor(elapsed / width)
      if (fragment !== slice) {
        fragment = slice
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
        const choices = Math.max(1, Math.floor(Math.min(i, b * beat) / width))
        target = Math.max(0, i - width * (1 + (seed % choices)))
        prev = head
      }
      const position = elapsed % width
      const point = target + (backwards ? width - 1 - position : position)
      const ramp = c ? Math.min(1, position / ((width * c) / 100)) : 1
      head = prev + (point - prev) * ramp
      read(head)
    } else {
      const span = Math.max(2, Math.round(a * beat))
      const phase = 0.5 - 0.5 * Math.cos(cursor * 2 * Math.PI)
      read(origin + (backwards ? 1 - phase : phase) * Math.min(elapsed, span - 1))
      cursor = (cursor + b / 100 / span) % 1
    }
    const ratio = blend * 0.01 * fade
    data.left = x + (outL - x) * ratio
    data.right = y + (outR - y) * ratio
  }
  return data
}

function render(patch: Patch, frame: AudioFrame) {
  const p = { ...defaults, ...patch }
  const { left, right, rate, tempo } = frame
  const beat = (15 * rate) / tempo
  const mix = p.amount! / 100
  if (!mix) {
    if (p.mode) {
      left.fill(0)
      right.fill(0)
    }
    return
  }
  const play = p.source ? player(p, frame, beat) : undefined
  const size = Math.min(left.length, right.length)
  left.fill(0, size)
  right.fill(0, size)
  const events = gates(p, frame)
  const stages = blocks.map((_, id) =>
    events.some(e => e.id === id) ? stage(p, frame, id, beat) : undefined,
  )
  const active: Gate[] = []
  const edge = Math.max(1, Math.round(0.002 * rate))
  let next = 0
  for (let i = 0; i < size; i++) {
    const tick = (i + 0.5) / beat
    for (let j = active.length - 1; j >= 0; j--) if (active[j]!.end <= tick) active.splice(j, 1)
    while (next < events.length && events[next]!.start <= tick) {
      const event = events[next++]!
      arm(active, event)
      stages[event.id]!.enter(i)
    }
    // Keep the actual strip as the dry side of Mix, even for an internal source.
    const dryL = left[i]!,
      dryR = right[i]!
    play?.(i)
    const l = left[i]!,
      r = right[i]!
    // Stutter and Fracture can reach back into the input before their gate.
    if (p.reverse1) stages[1]?.input(i, l, r)
    stages[2]?.input(i, l, r)
    stages[3]?.input(i, l, r)
    let x = l,
      y = r,
      gate = 0,
      tapL = 0,
      tapR = 0
    for (let j = 0; j < active.length; j++) {
      const e = active[j]!
      const fx = stages[e.id]!
      const fade = clamp((Math.min(tick - e.start, e.end - tick) * beat) / edge, 0, 1)
      fx.process(i, x, y, fade)
      x = fx.left
      y = fx.right
      if (p.tap === e.id + 1) {
        tapL = x
        tapR = y
      }
      gate = Math.max(gate, fade)
    }
    if (p.tap) {
      x = tapL
      y = tapR
    }
    left[i] = p.mode ? x * mix * gate : dryL + (x - dryL) * mix
    right[i] = p.mode ? y * mix * gate : dryR + (y - dryR) * mix
  }
}

function mutation(p: Patch, id: number, selected: Dial) {
  const result: Patch = { ['motion' + id]: 1 }
  let state = p.seed!
  for (const d of knobs[id]!) {
    if (!p.all && d.key !== selected.key) continue
    Object.assign(
      result,
      line(
        d.key,
        range(64).map(() => {
          state = (Math.imul(state, 1664525) + 1013904223) >>> 0
          return state % 61
        }),
      ),
    )
    result[d.key + 'On'] = 1
  }
  result.seed = 1 + (state % 99999)
  return result
}

function blockPatch(p: Patch, id: number) {
  const group: Patch = {}
  const keys = ['motion' + id, 'reverse' + id, 'retrig' + id]
  if (id === 0) keys.push('grainSync')
  if (id === 1) keys.push('up')
  for (const d of knobs[id]!) {
    keys.push(d.key, ...['On', 'Rate', 'Loop', 'Smooth', 'Length'].map(s => d.key + s))
    for (let n = 0; n < 8; n++) keys.push(bankKey(d.key, n * 8))
  }
  for (const key of keys) group[key] = p[key]!
  return group
}

const shapes = [
  [60, 48, 36, 24, 12, 0],
  [0, 12, 24, 36, 48, 60],
  [9, 55, 12, 32, 60],
  [60, 30, 15, 30],
  [0, 60],
  [10, 14, 44, 60, 30, 16, 24],
  [30, 60, 15, 45, 0],
  [6, 42, 50, 12, 60, 14, 30, 30],
]
function blockProgram(id: number, slot: number) {
  const block = blockPatch(defaults, id)
  const family = Math.floor((slot - 1) / 8)
  const cells = shapes[(slot - 1) % 8]!
  const d = knobs[id]![family % (knobs[id]!.length - 1)]!
  return {
    ...block,
    ...line(d.key, cells),
    [d.key + 'Length']: cells.length,
    [d.key + 'On']: 1,
    [d.key + 'Smooth']: family % 2,
    [d.key + 'Rate']: [1, 3, 0, 5, 2, 4][family]!,
    ['reverse' + id]: family >= 4 ? 1 : 0,
    ['retrig' + id]: family === 2 || family === 4 ? 6 : 0,
  }
}

type Store = HTMLElement & { shelves?: Map<string, Patch> }

// A redraw during a recording keeps the in-progress turn on the captured knob.
const sweeps = new WeakMap<HTMLElement, (e: PointerEvent) => number | undefined>()
function face({ patch, html, svg, tick, now, change, knobTurn, knobKey, ...score }: Face) {
  const p = { ...defaults, ...patch }
  const id = p.edit!,
    name = blocks[id]!,
    row = knobs[id]!
  const selected = row[Math.min(row.length - 1, p.lane!)]!,
    k = selected.key
  const playing = (time: number) => {
    const stack: Gate[] = []
    for (const gate of gates(p, score)) {
      if (gate.start > time) break
      arm(stack, gate)
    }
    return stack.filter(e => e.end > time)
  }
  const active = playing(tick)
  const time = () => Math.max(0, now?.() ?? tick)
  const gateStep = tick < 0 ? -1 : Math.floor(tick / divisions[p.stepRate!]!) % p.bars!
  const clock = (key: string, at: number) => {
    const current = playing(at).find(e => e.id === id)
    const step = Math.floor((at - (current?.start ?? 0)) / divisions[p[key + 'Rate']!]!)
    const count = p[key + 'Length']!
    return p[key + 'Loop'] ? step % count : Math.min(count - 1, step)
  }
  const playIndex = clock(k, Math.max(0, tick))
  function toggle(key: string, caption: string) {
    return html`<button type="button" aria-pressed=${!!p[key]} @click=${() => change({ [key]: p[key] ? 0 : 1 })}>${caption}</button>`
  }
  function select(key: string, caption: string) {
    const d = controls.get(key)!
    const list = d.choices ?? range(d.max - d.min + 1).map(n => String(n + d.min))
    return html`<label class="bb-select">${caption}${choiceMenu(
      html,
      { ...d, label: 'Buffer Bend ' + d.label, choices: list },
      p[key]!,
      n => change({ [key]: n }),
    )}</label>`
  }
  function hold(block: number) {
    const held = range(blocks.length)
      .filter(i => i !== block && p['hold' + i])
      .sort((a, b) => p['hold' + a]! - p['hold' + b]!)
    const on = !p['hold' + block]
    const values: Patch = {
      ['hold' + block]: on ? held.length + 1 : 0,
      ['from' + block]: on ? clamp(Math.round(time() * 64) / 64, 0, 24 * 16) : 0,
    }
    held.forEach((s, n) => {
      values['hold' + s] = n + 1
    })
    change(values)
  }
  function record(d: Dial, value: number) {
    const v = clamp(Math.round(value / d.step) * d.step, d.min, d.max)
    const values: Patch = { [d.key]: v, lane: row.indexOf(d) }
    if (p.record) {
      const pos = clock(d.key, time())
      values[bankKey(d.key, pos)] = draw(p, d.key, pos, (60 * (v - d.min)) / (d.max - d.min))
      values[d.key + 'On'] = 1
      values['motion' + id] = 1
    }
    change(values)
  }
  function dial(d: Dial, index: number) {
    const value = p[d.key]!
    const turn = (value - d.min) / (d.max - d.min)
    const readout =
      d.key === 'grain' && p.grainSync ? marks[Math.round(((value - 8) * 5) / 242)] : value + ' ' + d.unit
    function rotate(e: PointerEvent) {
      const cap = e.currentTarget as HTMLElement
      if (!holdPointer(e, { anyFinger: true })) return
      if (e.type === 'pointerdown') {
        const sweep = knobTurn?.(cap, e, value, d)
        if (sweep) sweeps.set(cap, sweep)
        else sweeps.delete(cap)
        cap.dataset.start = String(e.clientY - e.clientX)
        cap.dataset.value = String(value)
        change({ lane: index })
      } else {
        const distance = Number(cap.dataset.start) - e.clientY + e.clientX
        const sweep = sweeps.get(cap)
        const next = sweep ? sweep(e) : Number(cap.dataset.value) + (distance * (d.max - d.min)) / 155
        if (next !== undefined) record(d, next)
      }
    }
    function keyboard(e: KeyboardEvent) {
      if (knobKey?.(e.currentTarget as HTMLElement, e, value, d, n => record(d, n))) return
      const v =
        e.key === 'ArrowUp' || e.key === 'ArrowRight'
          ? value + d.step
          : e.key === 'ArrowDown' || e.key === 'ArrowLeft'
            ? value - d.step
            : e.key === 'Home'
              ? d.min
              : e.key === 'End'
                ? d.max
                : null
      if (v === null) return
      e.preventDefault()
      record(d, v)
    }
    return html`<div class="bb-rotary" data-hot=${d.key === k}>
      <button type="button" aria-pressed=${d.key === k} @click=${() => change({ lane: index })}>${d.label}</button>
      <div class="bb-dial" role="slider" tabindex="0" aria-label=${name + ' ' + d.label}
        aria-valuenow=${value} aria-valuetext=${readout} aria-valuemin=${d.min} aria-valuemax=${d.max}
        @pointerdown=${rotate} @pointermove=${rotate} @keydown=${keyboard} style=${`--turn:${turn * 270 - 135}deg`}>
        <span></span>
      </div><output>${readout}</output>
    </div>`
  }
  const cells = p[k + 'Length']!
  function editCell(index: number, value: number) {
    change({ [bankKey(k, index)]: draw(p, k, index, value), [k + 'On']: 1, ['motion' + id]: 1 })
  }
  function paint(e: PointerEvent) {
    const canvas = e.currentTarget as HTMLElement
    if (!holdPointer(e, { anyFinger: true })) return
    const rect = canvas.getBoundingClientRect()
    const i = clamp(Math.floor((cells * (e.clientX - rect.left)) / rect.width), 0, cells - 1)
    editCell(i, (60 * (rect.bottom - e.clientY)) / rect.height)
  }
  function keyCell(e: KeyboardEvent) {
    const el = e.currentTarget as HTMLElement
    const n = clamp(Number(el.dataset.cell ?? playIndex), 0, cells - 1)
    const v = readCell(p, k, n)
    const cursor = clamp(n + (e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0), 0, cells - 1)
    if (!e.key.startsWith('Arrow')) return
    e.preventDefault()
    el.dataset.cell = String(cursor)
    el.style.setProperty('--marker', ((cursor + 0.5) / cells) * 100 + '%')
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown')
      editCell(n, v + (e.key === 'ArrowUp' ? 1 : -1) * (e.shiftKey ? 10 : 1))
    el.setAttribute('aria-label', selected.label + ' step ' + (cursor + 1) + ' of ' + cells)
  }
  function memory(e: Event, save: boolean) {
    const shelf = (e.currentTarget as HTMLElement).closest('.bb-shelf') as Store
    const status = shelf.querySelector('output')!
    const key = [score.channel, id, p.slot].join('-')
    shelf.shelves ??= new Map()
    const slots = shelf.shelves
    if (save) slots.set(key, blockPatch(p, id))
    const item = p.slot! <= 48 ? blockProgram(id, p.slot!) : slots.get(key)
    if (!save && item) change(item)
    status.textContent = name + ' ' + p.slot + ' · ' + (save ? 'stored' : item ? 'loaded' : 'empty')
  }
  const grid = p['pattern' + id]!
  const title = name + ' / ' + selected.label
  return html`<style>
    .bb-case {min-width:0;color:#fff5ea;font:700 12px/1.28 Arial,sans-serif;
      box-shadow:inset 0 2px #f19da6,inset 0 4px #95243b,inset 0 -4px 2px #41081a,0 3px 6px #0008;
      background:linear-gradient(120deg,#410e20,#991a39 32%,#751027 50%,#520e24 92%);
      border:1px solid #280516;border-radius:12px;padding:clamp(8px,1.6cqi,16px)}
    .bb-case * {box-sizing:border-box;min-width:0}
    .bb-case :focus-visible {outline:3px solid #ffbc2c;outline-offset:2px}
    .bb-case button,.bb-case :is(select, music-dropdown) {min-height:32px;padding:4px 8px;font:700 12px/1.15 Arial,sans-serif;
      color:#fff5ed;background:linear-gradient(#573a40,#2e2027 55%,#21181b);border:1px solid #290b17;border-radius:4px;
      box-shadow:inset 0 1px #ffffff45,0 1px #ffdddf62,inset 0 -2px #09080b}
    .bb-case button:hover {border-color:#ffcf5c;filter:brightness(1.09)}
    .bb-case button[aria-pressed=true] {color:#401123;background:linear-gradient(#fffdf5,#ffba8f);
      box-shadow:inset 0 2px 3px #9e534756,0 0 5px #ffb59977;border-color:#7a2a32}
    .bb-case :is(select, music-dropdown) {--drop-focus:#ffbc2c;padding:3px;min-width:44px;max-width:100%;color:#ffe0c4;color-scheme:dark}
    .bb-row,.bb-label,.bb-select,.bb-mix,.bb-shelf,.bb-motion {display:flex;align-items:center;flex-wrap:wrap;gap:5px}
    .bb-row {margin:6px 0}
    .bb-row>* {flex:1 0 auto}
    .bb-select {gap:4px;flex-wrap:wrap}
    .bb-select :is(select, music-dropdown) {flex:1}
    .bb-case .bb-brand {font:italic 900 21px/1.1 Arial;letter-spacing:-.06em;text-shadow:0 2px #400016;flex:1 1 auto}
    .bb-case .bb-brand span {font:700 11px/1.15 monospace;letter-spacing:.05em;color:#ffc8be}
    .bb-mix {flex:1 1 152px;font:700 11px monospace}
    .bb-mix input {width:70px;flex:1;accent-color:#ffbc8b;min-height:29px;margin:0}
    .bb-keys,.bb-switches,.bb-knobs,.bb-beats {display:grid;gap:5px}
    .bb-keys {grid-template-columns:repeat(6,minmax(0,1fr));padding:6px;
      background:#270717;border:1px solid #430619;box-shadow:0 1px #d57b82,inset 0 3px 4px #0b0105;border-radius:7px}
    .bb-keys>div {display:grid;gap:4px}
    .bb-case .bb-key {position:relative;min-height:53px;color:#390c1c;background:linear-gradient(#fffcf2,#e4dcd2 85%,#c9bdb3 86%);
      box-shadow:inset 1px 2px #fff,inset -1px -2px #a79d9b,0 2px #000;border-color:#261219;border-radius:6px}
    .bb-case .bb-key[aria-pressed=true] {box-shadow:inset 0 3px 5px #88495464,0 0 8px #ff483caa;
      color:#fff;background:linear-gradient(#fd6859,#c20a32 68%,#9f072d);border-color:#ffab97;text-shadow:0 1px 1px #770020}
    .bb-key small {display:block;font:700 11px/1.5 monospace;letter-spacing:.04em}
    .bb-key i {display:inline-block;vertical-align:middle;margin-right:6px;width:9px;height:9px;border:1px solid #33101e;
      border-radius:50%;background:#351523;box-shadow:0 1px #fffc}
    .bb-key[data-live] i {background:#fff8b3;box-shadow:0 0 7px #ffd435,inset 0 -1px #ff7410}
    .bb-label {justify-content:space-between;color:#ffe0db;margin:9px 0 5px;font:700 12px monospace}
    .bb-label b {color:#ffe4ab}
    .bb-beats {grid-template-columns:repeat(16,minmax(0,1fr));gap:3px}
    .bb-case .bb-beats button {padding:5px 1px;min-height:29px;font:700 11px monospace}
    .bb-case .bb-beats button[aria-pressed=true] {color:#fffeef;background:linear-gradient(#fc6471,#b9072f);
      border-color:#ff8e96;box-shadow:0 0 6px #d82942,inset 0 -3px #990432}
    .bb-case .bb-beats button[data-now] {box-shadow:inset 0 -4px #ffef8f;border-color:#ffeb83}
    .bb-beats button:disabled {opacity:.45}
    .bb-console {display:grid;grid-template-columns:minmax(252px,1fr) minmax(0,1.45fr);gap:9px;padding:9px;
      margin:9px 0;border:1px solid #371322;border-radius:8px;color:#441628;
      background:linear-gradient(115deg,#bfbbb1,#fffcf4 17%,#d6cfc8 57%,#eee8dc);
      box-shadow:inset 0 2px #fff9f5,inset 0 -2px #97908a,0 2px #4e0e25}
    .bb-knobs {grid-template-columns:repeat(2,minmax(0,1fr));align-content:center}
    .bb-rotary {text-align:center;border-radius:6px;display:grid;justify-items:center;padding:2px;gap:3px}
    .bb-rotary[data-hot=true] {background:#8c003014;box-shadow:inset 0 0 0 1px #98063437}
    .bb-case .bb-rotary button {padding:2px 7px;min-height:27px;background:none;color:#562236;border:0;box-shadow:none}
    .bb-case .bb-rotary button[aria-pressed=true] {background:#850e34;border-radius:14px;color:#fff8ec}
    .bb-rotary output {font:700 11px/1.25 monospace;color:#601f33}
    .bb-dial {position:relative;cursor:ns-resize;touch-action:none;width:60px;height:60px;border-radius:50%;
      background:conic-gradient(from 225deg,#a52742 calc(135deg + var(--turn)),#9a918b 0 270deg,transparent 270deg)}
    .bb-dial::before {content:"";position:absolute;inset:3px;border-radius:50%;background:repeating-conic-gradient(#26131a 0deg 4deg,#543a3c 4deg 8deg);
      box-shadow:1px 3px 3px #2b23229c}
    .bb-dial span {position:absolute;inset:8px;border-radius:50%;
      background:radial-gradient(ellipse at 38% 26%,#fffdf7,#d6cdc4 70%,#897c78);box-shadow:inset 0 1px 2px #fff,0 1px 2px #000}
    .bb-dial span::before {content:"";position:absolute;left:calc(50% - 2px);top:1px;width:4px;height:16px;
      transform-origin:2px 21px;transform:rotate(var(--turn));background:#9d0030;border-radius:3px}
    .bb-reader {display:grid;gap:5px;align-content:center}
    .bb-motion {justify-content:space-between;margin-top:3px}
    .bb-motion>* {flex:1 0 auto}
    .bb-screen {padding:5px;border-radius:5px;background:#230c19;
      box-shadow:0 1px #fff,0 -1px #68605d,inset 0 2px #150311;overflow:hidden}
    .bb-screen .bb-label {margin:1px 4px 5px;color:#ffdfca;letter-spacing:.02em}
    .bb-image {height:121px;position:relative;cursor:crosshair;touch-action:none;isolation:isolate;overflow:hidden;
      background:#83103e;box-shadow:inset 0 0 12px 3px #260717}
    .bb-image::before {content:"";position:absolute;inset:0;background:linear-gradient(100deg,#3d061da3,#9c326740,#480e28b8),var(--cascade) 50% 45% / cover;
      filter:grayscale(1) contrast(1.4);mix-blend-mode:luminosity;opacity:.76;z-index:-1}
    .bb-image svg {display:block;width:100%;height:100%;pointer-events:none}
    .bb-image::after {content:"";position:absolute;inset:0;pointer-events:none;
      background:repeating-linear-gradient(to bottom,#1e071735 0 1px,transparent 1px 4px)}
    .bb-image:focus-visible::after {inset:0 auto 0 var(--marker,50%);width:2px;background:white}
    .bb-switches {grid-template-columns:repeat(4,minmax(0,1fr));gap:4px}
    .bb-shelf {margin:5px 0 2px;gap:6px}
    .bb-shelf output {font:700 11px monospace;color:#ffe4ba}
    .bb-shelf span {font:600 11px/1.4 system-ui;color:#fff0e8}
    @container (width < 710px) {
      .bb-console {grid-template-columns:1fr}
      .bb-knobs {grid-template-columns:repeat(4,minmax(0,1fr))}
      .bb-keys {grid-template-columns:repeat(3,minmax(0,1fr))}
      .bb-beats {grid-template-columns:repeat(8,minmax(0,1fr))}
    }
    @container (width < 385px) {
      .bb-knobs,.bb-switches {grid-template-columns:repeat(2,minmax(0,1fr))}
      .bb-case .bb-key {padding:4px 1px;font-size:11px}
      .bb-case button {padding:4px 5px}
      .bb-row .bb-brand {flex-basis:100%}
      .bb-console {padding:6px}
    }
  </style>
  <section class="bb-case" aria-label="Buffer Bend stereo effects">
    <div class="bb-row">
      <div class="bb-brand">B/B <span>${score.tempo} BPM</span></div>
      ${select('source', 'Input')}${select('mode', 'Out')}${select('tap', 'Tap')}
      <label class="bb-mix">${p.mode ? 'Trim' : 'Mix'} ${p.amount}%
        <input aria-label="Output amount" type="range" min="0" max="100" .value=${String(p.amount)}
          @input=${(e: Event) => change({ amount: (e.currentTarget as HTMLInputElement).valueAsNumber })}>
      </label>
    </div>
    ${
      p.source
        ? html`<div class="bb-row">
      ${p.source === 2 ? select('pad', 'Pad') : null}${select('start', 'Start')}${select('length', 'Length')}${select('correction', 'Cell rate')}
    </div>`
        : null
    }
    <div class="bb-label"><span>CASCADE</span><b>${active.map(e => blocks[e.id]).join(' › ') || (p.mode ? 'Gate closed' : 'Direct')}</b></div>
    <div class="bb-keys">
      ${blocks.map(
        (n, i) => html`<div>
        <button type="button" class="bb-key" aria-label=${'Edit ' + n} ?data-live=${active.some(e => e.id === i)}
          aria-pressed=${id === i} @click=${() => change({ edit: i, lane: 0 })}>
          <small><i></i>${keys[i]! + p.transpose!}</small>${n}</button>
        <button type="button" aria-label=${'Hold ' + n} aria-pressed=${!!p['hold' + i]} @click=${() => hold(i)}>
          Hold ${p['hold' + i] || ''}</button>
      </div>`,
      )}
    </div>
    <div class="bb-row">${toggle('steps', 'Gates')}${select('bars', 'Length')}${select('stepRate', 'Step')}
      ${toggle('midi', 'Keys')}${select('sync', 'Trigger grid')}</div>
    <div class="bb-beats">
      ${range(16).map(
        i => html`<button type="button" aria-label=${name + ' gate ' + (i + 1)}
        aria-pressed=${!!(grid & (1 << i))} ?disabled=${i >= p.bars!} ?data-now=${i === gateStep}
        @click=${() => change({ ['pattern' + id]: grid ^ (1 << i), steps: 1 })}>${i + 1}</button>`,
      )}
    </div>
    <div class="bb-console">
      <div>
        <div class="bb-knobs">${row.map(dial)}</div>
        <div class="bb-row">
          ${toggle('reverse' + id, 'Reverse')}
          ${id === 0 ? toggle('grainSync', 'Sync grain') : id === 1 ? select('up', 'Ramp') : null}
          ${select('retrig' + id, 'Recapture')}
        </div>
      </div>
      <div class="bb-reader">
        <div class="bb-screen">
          <div class="bb-label"><span>${title}</span><b>${playIndex + 1} / ${cells}</b></div>
          <div class="bb-image" role="group" tabindex="0"
            aria-label=${title + ' motion. Left and right select a step, up and down adjust its height.'}
            @pointerdown=${paint} @pointermove=${paint} @keydown=${keyCell}>
            <svg viewBox="0 0 640 120" preserveAspectRatio="none" aria-hidden="true">
              ${[30, 60, 90].map(y => svg`<path d=${`M0 ${y}h640`} stroke="#ffd5be" stroke-opacity=".36"/>`)}
              ${range(cells).map(i => {
                const w = 640 / cells,
                  h = readCell(p, k, i) * 1.9
                return svg`<rect x=${i * w + 1} y=${116 - h} width=${w - 2} height=${h + 3}
                  fill=${i === playIndex ? '#ffd48e' : '#ffbba8'} opacity=${p[k + 'On'] ? 0.66 : 0.32}/>
                  <path d=${`M${i * w + 1} ${116 - h}h${w - 2}`} stroke=${i === playIndex ? '#fff7ab' : '#fff'} stroke-width="3"/>`
              })}
              ${
                p[k + 'Smooth']
                  ? svg`<polyline fill="none" stroke="#ffeda6" stroke-width="2"
                points=${range(cells)
                  .map(i => `${(i * 640) / cells},${116 - 1.9 * readCell(p, k, i)}`)
                  .join(' ')}/>`
                  : null
              }
            </svg>
          </div>
        </div>
        <div class="bb-motion">${select(k + 'Length', 'Cells')}${select(k + 'Rate', 'Rate')}${toggle('motion' + id, 'Block motion')}</div>
        <div class="bb-switches">
          ${toggle(k + 'On', 'Lane')}${toggle(k + 'Loop', 'Loop')}${toggle(k + 'Smooth', 'Glide')}${toggle('record', 'Write')}
          ${toggle('all', 'All lanes')}
          <button type="button" @click=${() => change(mutation(p, id, selected))}>Mutate</button>
          <button type="button" @click=${() =>
            change({
              ...line(
                k,
                range(16).map(i => 4 * i),
              ),
              [k + 'On']: 1,
              ['motion' + id]: 1,
            })}>Rise</button>
          <button type="button" @click=${() => change({ ...line(k, [60, 15, 30, 15]), [k + 'On']: 1, ['motion' + id]: 1 })}>Pulse</button>
        </div>
      </div>
    </div>
    <div class="bb-shelf">${select('slot', name + ' slot')}
      <button type="button" @click=${(e: Event) => memory(e, false)}>Load</button>
      <button type="button" ?disabled=${p.slot! < 49} @click=${(e: Event) => memory(e, true)}>Store</button>
      <output aria-live="polite"></output>
      <span>Slots 49–64 last while this panel is open. The song keeps the loaded settings.</span>
    </div>
  </section>`
}

export const device: Device = {
  id: 'bufferbend',
  title: 'Buffer Bend',
  kind: 'effect',
  accent: '#ffaba7',
  surface: '#481226',
  help: 'Gates and held keys build a chain in trigger order. The input level drives the pad and drums. Choose an effect to edit its gates. Turn a knob to select its motion lane, then draw over the waterfall. Write captures knob movement.',
  dials,
  presets: [
    { name: 'Redline', patch: {} },
    {
      name: 'Suspended gears',
      patch: {
        ...line(
          'stretch',
          range(32).map(i => 60 - i * 1.75),
        ),
        stretchOn: 1,
        stretchLength: 32,
        stretchRate: 0,
        stretchSmooth: 1,
        ...line('bend', [10, 50, 60, 40, 28, 36, 8]),
        bendOn: 1,
        bendLength: 7,
        bendRate: 3,
        up: 1,
        time: 6,
        pattern0: 65535,
        pattern1: 65535,
        pattern2: 0,
        pattern3: 0,
        pattern4: 0,
        pattern5: 0,
        retrig1: 7,
        edit: 0,
        lane: 0,
      },
    },
    {
      name: 'Skipping stone',
      patch: {
        pattern0: 0,
        pattern1: 0,
        pattern2: 65535,
        pattern3: 0,
        pattern4: 0,
        pattern5: 0,
        ...line('speed', [15, 60, 15, 30]),
        speedOn: 1,
        speedLength: 4,
        speedRate: 1,
        ...line('blend2', [15, 56, 30, 55, 45]),
        blend2On: 1,
        blend2Length: 5,
        blend2Smooth: 1,
        shift: 1,
        slice: 1,
      },
    },
    {
      name: 'Mirror cuts',
      patch: {
        pattern0: 0,
        pattern1: 0,
        pattern2: 0,
        pattern3: 0x7777,
        pattern4: 0xcccc,
        pattern5: 0xf0f0,
        reverse3: 1,
        reverse5: 1,
        fragment: 0.125,
        space: 2,
        slide: 73,
        tune: -7,
        feed: 65,
        width: 42,
        region: 0.5,
        ...line('scrub', [7, 42, 15, 59, 12]),
        scrubOn: 1,
        scrubSmooth: 1,
        scrubRate: 1,
        scrubLength: 5,
        edit: 4,
        lane: 1,
      },
    },
    {
      name: 'Hands only',
      patch: {
        steps: 0,
        mode: 1,
        amount: 100,
        stretch: 100,
        pitch: 7,
        grain: 105,
        slice: 0.25,
        edit: 0,
        lane: 0,
      },
    },
    {
      name: 'Copper relay',
      patch: {
        source: 1,
        mode: 1,
        amount: 91,
        pattern0: 0x0303,
        pattern1: 0x80c0,
        pattern2: 0x3c3c,
        pattern3: 0x0f00,
        pattern4: 0x0070,
        pattern5: 0xfffc,
        blend5: 48,
        width: 87,
        feed: 59,
        reverse5: 1,
        retrig0: 3,
        shift: 2,
        reverse2: 1,
        edit: 5,
        lane: 2,
      },
    },
  ],
  render,
  face,
}
