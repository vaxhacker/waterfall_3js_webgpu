import { choiceMenu, keyButton } from '@waterfallmusic/sdk/choice'
import { soundBars, soundRun } from '@waterfallmusic/sdk/devices/types'
import {
  between,
  fitGrain,
  mostGrains,
  releaseEnd,
  sceneClock,
  showWhen,
  tail,
  travelPath,
} from '@waterfallmusic/sdk/devices/driftbank'
import type { AudioFrame, Device, Dial, Face, Patch, Score } from '@waterfallmusic/sdk/devices/types'
import { holdPointer } from '@waterfallsim/sdk/input/pointer'

const slots = [1, 2, 3, 4, 5, 6, 7, 8]
const divisions = [0.25, 0.5, 1, 2, 4]
const white = [0, 2, 4, 5, 7, 9, 11, 12]
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value))
const maxMs = 400
// The original's memory reads up to four seconds back, and its longest grain is
// a quarter of that.
const farthest = 4
const longestGrain = 1

function field(
  key: string,
  label: string,
  min: number,
  max: number,
  value: number,
  unit = '',
  step = 1,
): Dial {
  return { key, label, min, max, value, step, unit, advanced: true }
}

function options(key: string, label: string, choices: string[], value = 0): Dial {
  return { ...field(key, label, 0, choices.length - 1, value), choices }
}

const switches = ['Off', 'On']
// Step rounds the place in memory, counted from its oldest sound, so the sound
// comes back between the beats. Beat rounds the delay to whole sixteenths.
const snaps = ['Off', 'Step', 'Beat']
const names = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']
// Each stop stores an independent read head, window, motion and return. Position
// and Grain are for Delay, and Window is the length of a grain for Share.
function stop(
  slot: number,
  position: number,
  share: number,
  size: number,
  dwell: number,
  transpose: number,
  smear: number,
  level: number,
  feedback: number,
): Dial[] {
  return [
    field('position', 'Position', 0, 100, position, '%', 0.1),
    field('size', 'Window', 8, maxMs, size, 'ms'),
    field('dwell', 'Dwell', 1, 64, dwell, 'steps'),
    field('level', 'Level', 0, 125, level, '%'),
    field('shift', 'Pitch shift', -12, 12, 0, 'st', 0.01),
    field('transpose', 'Transpose', -24, 24, transpose, 'st'),
    field('jitter', 'Pitch jitter', 0, 12, 0.07, 'st', 0.01),
    field('feedback', 'Return', 0, 100, feedback, '%'),
    field('smear', 'Overlap', 1, 8, smear, 'grains'),
    field('glide', 'Read glide', 0, 800, 32, 'ms'),
    field('slew', 'Level glide', 0, 800, 18, 'ms'),
    options('snap', 'Grid snap', snaps, 2),
    options('reverse', 'Reverse', switches),
    // For Delay. The grain lasts this share of a quarter of the delay.
    field('window', 'Grain', 2, 100, share, '%'),
    // The spacing as a share of the grain. It scatters the length and the
    // spacing by as much again. 20 % overlaps five grains, and 0 is the even
    // spacing of Overlap.
    field('spread', 'Smear', 0, 100, 20, '%'),
    // For Travel: how slowly the cloud moves to this scene, and its pitch.
    field('drift', 'Glide', 0, 100, 50, '%'),
    field('bend', 'Pitch glide', 0, 100, 0, '%'),
  ].map(d => ({ ...d, key: d.key + slot, label: `${slot} · ${d.label}` }))
}

const dials = [
  field('mix', 'Wet', 0, 100, 68, '%'),
  field('scene', 'Edit scene', 1, 8, 1),
  options('mode', 'Scene play', ['Cycle', 'Hold', 'Manual', 'Morph']),
  // The place of Morph. 2.5 is halfway between the second and third scene.
  field('morph', 'Morph', 1, 8, 1, '', 0.1),
  // Separate glides position and level each in its own time. Travel glides the
  // number of the scene, and every value with it.
  options('travel', 'Scene glide', ['Separate', 'Travel'], 1),
  // Share takes Position as a share of what is recorded so far, 0 the oldest.
  // Delay takes it as a time ago, 0 the newest and 100 % four seconds.
  options('read', 'Read', ['Share', 'Delay'], 1),
  field('reach', 'Delay range', 1, 100, 100, '%'),
  // The read point stands still for up to four seconds and then jumps on.
  field('steady', 'Stand still', 0, 100, 0, '%'),
  field('count', 'Scenes', 1, 8, 4),
  options('division', 'Step', ['1/64', '1/32', '1/16', '1/8', '1/4'], 2),
  field('holdAt', 'Hold at', 0, 384, 0, '× 1/16', 1 / 64),
  options('freeze', 'Freeze', switches),
  field('latch', 'Freeze at', 0, 384, 4, '× 1/16', 1 / 64),
  field('history', 'Memory', 0.1, 60, 8, 's', 0.1),
  field('attack', 'Attack', 1, 50, 36, '%'),
  field('decay', 'Decay', 1, 50, 48, '%'),
  // Off, because it would blur delays that sit on the beat.
  field('scatter', 'Scatter', 0, 100, 0, '%'),
  field('pan', 'Pan jitter', 0, 100, 24, '%'),
  field('move', 'Read ramp', -100, 100, 0, '%'),
  field('period', 'Ramp cycle', 1, 64, 8, '× 1/16'),
  field('seed', 'Seed', 1, 9999, 7591),
  options('filter', 'Cut filters', switches, 1),
  field('highpass', 'Low cut', 20, 12000, 62, 'Hz'),
  field('lowpass', 'High cut', 80, 20000, 11500, 'Hz'),
  field('resonance', 'Resonance', 0, 100, 21, '%'),
  field('echo', 'Echo mix', 0, 100, 16, '%'),
  field('lowSteps', 'Bass time', 1, 16, 3, '× 1/16'),
  field('highSteps', 'Treble time', 1, 16, 2, '× 1/16'),
  field('lowReturn', 'Bass return', 0, 100, 25, '%'),
  field('highReturn', 'High return', 0, 100, 38, '%'),
  field('splitHz', 'Crossover', 80, 12000, 1170, 'Hz'),
  field('splitRes', 'Split peak', 0, 100, 14, '%'),
  field('sweep', 'Split depth', 0, 4, 0.75, 'oct', 0.01),
  field('cycle', 'Split cycle', 1, 64, 16, '× 1/16'),
  field('pulse', 'Peak depth', 0, 100, 0, '%'),
  field('pulseCycle', 'Peak cycle', 1, 64, 12, '× 1/16'),
  options('keyFreeze', 'Key freeze', switches),
  options('keyScene', 'Key scenes', switches),
  field('split', 'First key', 0, 115, 48, 'MIDI'),
  options('keyPitch', 'Key pitch', switches),
  // The key that leaves the pitch alone. Choice 61 is note 60, so that First key
  // moves the scene keys alone.
  options(
    'centre',
    'Pitch root',
    ['First key + 12', ...Array.from({ length: 128 }, (_, n) => names[n % 12]! + (Math.floor(n / 12) - 1))],
    61,
  ),
  options('keyGate', 'Key trigger', switches),
  // Two bars. Four take up to half a second to render, which is felt on an edit.
  { ...soundRun, value: 2 },
  // The delays are 3, 8, 6, 12, 4, 16, 24 and 10 sixteenths at 120 BPM and stay
  // on the beat at any other tempo.
  ...stop(1, 9.4, 60, 68, 4, 0, 4, 92, 16),
  ...stop(2, 25, 50, 138, 2, 12, 5, 74, 8),
  ...stop(3, 18.8, 40, 44, 2, 7, 3, 80, 12),
  ...stop(4, 37.5, 70, 210, 8, -12, 6, 96, 19),
  ...stop(5, 12.5, 60, 102, 2, -5, 4, 88, 32),
  ...stop(6, 50, 40, 24, 3, 19, 2, 63, 14),
  ...stop(7, 75, 80, 322, 4, 0, 8, 84, 47),
  ...stop(8, 31.3, 50, 86, 1, 5, 3, 79, 8),
]
const moving = (p: Patch) => p.mode !== 3 && (p.mode !== 2 || !!p.keyScene)
showWhen(dials, 'travel', moving)
showWhen(dials, 'morph', p => p.mode === 3)
showWhen(dials, 'reach steady', p => !!p.read)
showWhen(dials, 'latch', p => !!p.freeze)
showWhen(dials, 'holdAt', p => p.mode === 1)
showWhen(dials, 'period', p => !!p.move)
showWhen(dials, 'count', p => p.mode! < 2)
showWhen(dials, 'division', p => p.mode! < 2 || slots.some(n => p['snap' + n] === 1))
showWhen(dials, 'highpass lowpass resonance', p => !!p.filter)
showWhen(dials, 'lowSteps highSteps lowReturn highReturn splitHz splitRes sweep pulse', p => !!p.echo)
showWhen(dials, 'cycle', p => !!p.echo && !!p.sweep)
showWhen(dials, 'pulseCycle', p => !!p.echo && !!p.pulse)
showWhen(dials, 'split', p => !!p.keyScene || (!!p.keyPitch && !p.centre))
showWhen(dials, 'centre', p => !!p.keyPitch)
for (const n of slots) {
  showWhen(dials, 'dwell' + n, p => p.mode! < 2)
  showWhen(dials, 'size' + n, p => !p.read)
  showWhen(dials, 'window' + n, p => !!p.read)
  showWhen(dials, 'smear' + n, p => !p['spread' + n])
  showWhen(dials, 'glide' + n, p => moving(p) && !p.travel)
  showWhen(dials, 'slew' + n, p => p.mode !== 3 && !p.travel && (moving(p) || !!p.keyGate))
  showWhen(dials, 'drift' + n + ' bend' + n, p => moving(p) && !!p.travel)
}

const fields = new Map(dials.map(d => [d.key, d]))
const defaults: Patch = Object.fromEntries(dials.map(d => [d.key, d.value]))

function sequence(p: Patch) {
  const times = slots.slice(0, p.count!).map(s => p['dwell' + s]! * divisions[p.division!]!)
  const total = times.reduce((a, b) => a + b, 0)
  function at(tick: number) {
    if (p.mode === 2) return p.scene!
    if (p.mode === 3) return Math.round(p.morph!)
    let t = (p.mode === 1 ? Math.min(tick, p.holdAt!) : tick) % total
    for (let k = 0; k < times.length; k++) {
      t -= times[k]!
      if (t < 0) return k + 1
    }
    return 1
  }
  function travel(score: Score) {
    if (!p.travel || p.mode === 3) return
    const auto = [{ at: 0, scene: at(0) - 1 }]
    if (p.mode! < 2) {
      for (let i = 0, t = times[0]!; t < score.length; t += times[++i % times.length]!) {
        if (p.mode === 1 && t > p.holdAt!) break
        auto.push({ at: t, scene: at(t) - 1 })
      }
    }
    const keys = p.keyScene
      ? score.notes
          .map(h => ({ at: h.at, scene: white.indexOf(h.note - p.split!) }))
          .filter(h => h.scene >= 0)
          .sort((a, b) => a.at - b.at)
      : []
    return travelPath(auto, keys, 15 / score.tempo, n => ({
      glide: p['drift' + (n + 1)]!,
      bend: p['bend' + (n + 1)]!,
    }))
  }
  return { at, times, total, travel }
}

/** The key that leaves the pitch alone. */
const root = (p: Patch) => (p.centre ? p.centre - 1 : p.split! + 12)

// For coincident keys, release first, then use the last attack. Releasing
// a top note uncovers a still-held lower voice. Scene keys latch separately.
function remotes(p: Patch, score: Score) {
  const edges: { time: number; id: number; note: number; down: boolean }[] = []
  if (p.keyFreeze || p.keyScene || p.keyPitch || p.keyGate) {
    score.notes.forEach(({ at, note, length }, id) => {
      edges.push({ time: at, id, note, down: true }, { time: at + length, id, note, down: false })
    })
    if (p.keyFreeze) {
      for (const c of score.controls) {
        if (c.cc === 64) edges.push({ time: c.at, id: -1, note: 0, down: c.value >= 64 })
      }
    }
    edges.sort((a, b) => a.time - b.time || Number(a.down) - Number(b.down))
  }
  const held = new Map<number, number>()
  let index = 0,
    pedal = false
  const state = { scene: 0, pitch: 0, on: !p.keyGate, frozen: false }
  function advance(tick: number) {
    if (index >= edges.length || edges[index]!.time > tick) return false
    const priorPitch = state.pitch,
      priorScene = state.scene,
      wasOn = state.on
    let trigger = false
    while (index < edges.length && edges[index]!.time <= tick) {
      const { id, note, down } = edges[index++]!
      if (id < 0) pedal = down
      else if (!down) held.delete(id)
      else {
        held.set(id, note)
        if (p.keyGate) trigger = true
        const button = white.indexOf(note - p.split!)
        if (button >= 0 && p.keyScene) state.scene = button + 1
      }
    }
    state.pitch = 0
    if (p.keyPitch) for (const note of held.values()) state.pitch = note - root(p)
    state.on = !p.keyGate || held.size > 0
    state.frozen = !!p.keyFreeze && (held.size > 0 || pedal)
    return trigger || state.pitch !== priorPitch || state.scene !== priorScene || state.on !== wasOn
  }
  return { advance, state }
}

// Topology-preserving state variable section. The two channels share
// coefficients while each integrator keeps its own history.
function section(rate: number, frequency: number, peak: number, high = false) {
  const a = [0, 0],
    b = [0, 0]
  let g = 0,
    k = 0,
    norm = 0
  function tune(hz: number, resonance: number) {
    g = Math.tan(Math.PI * clamp(hz / rate, 0.0001, 0.44))
    k = 1.55 - 1.3 * clamp(resonance / 100, 0, 1)
    norm = 1 / (1 + g * (g + k))
  }
  tune(frequency, peak)
  function run(x: number, side: number) {
    const band = norm * (a[side]! + g * (x - b[side]!))
    const low = b[side]! + g * band
    a[side] = 2 * band - a[side]!
    b[side] = 2 * low - b[side]!
    return high ? x - k * band - low : low
  }
  return { tune, run }
}

function delay(frames: number, step: number, max: number, feedback: number) {
  const size = Math.min(max, Math.max(1, Math.round(frames * step)))
  const pair = [new Float32Array(size), new Float32Array(size)]
  return (x: number, i: number, side: number) => {
    const tape = pair[side]!,
      head = i % size,
      sample = tape[head]!
    tape[head] = Math.tanh(x + sample * feedback * 0.01)
    return sample
  }
}

function activeScenes(p: Patch) {
  if (p.keyScene) return slots
  if (p.mode === 2) return [p.scene!]
  if (p.mode === 3) return [Math.floor(p.morph!), Math.ceil(p.morph!)]
  let tick = 0
  return slots.slice(0, p.count).filter(n => {
    const reached = p.mode !== 1 || tick <= p.holdAt!
    tick += p['dwell' + n]! * divisions[p.division!]!
    return reached
  })
}

const panelClock = sceneClock('stillroom')
/** The longest delay and the echo after it, with all their returns or just the
 * first ones. A Share of the history sounds from the start, as it is taken from
 * what has been recorded by then. */
function wait(p: Patch, { tempo }: Score, all: boolean) {
  const step = 15 / tempo
  if (!p.mix) return 0
  const echo = Math.max(
    tail(p.lowSteps! * step, all ? p.lowReturn! : 0, p.echo!),
    tail(p.highSteps! * step, all ? p.highReturn! : 0, p.echo!),
  )
  if (!all && !p.read) return echo
  const limit = Math.min(p.history!, p.freeze ? p.latch! * step : Infinity)
  const stand = ((farthest * p.steady!) / 100) * (2 - p.reach! / 100)
  const ramp = Math.abs(p.move!) / 200
  const longest = activeScenes(p).map(n => {
    const pos = p['position' + n]! / 100
    const back = p.read
      ? Math.min(limit, ((pos + ramp) * farthest * p.reach!) / 100)
      : limit * (1 - pos + ramp)
    const snap = p['snap' + n]!
    const grid = snap === 2 ? step : snap ? step * divisions[p.division!]! : 0
    const size = p.read ? (back * p['window' + n]!) / 400 : p['size' + n]! / 1000
    // Half a grid is the largest rounding error. A fixed delay can
    // never round above twice its value.
    const rounded = p.read ? Math.min(back * 2, back + grid / 2) : back + grid / 2
    const delay = Math.min(limit, rounded + (p.read ? stand : 0) + (size * p.scatter!) / 100)
    return tail(delay, p.freeze || !all ? 0 : p['feedback' + n]!, p.mix!)
  })
  return Math.max(...longest) + echo
}

function render(p: Patch, frame: AudioFrame) {
  panelClock.record(p, frame)
  const { rate, tempo, left, right } = frame
  const length = left.length
  if (!length || !p.mix) return
  const frames = (rate * 15) / tempo
  const clock = sequence(p)
  const keys = remotes(p, frame)
  const cut = p.freeze ? Math.round(p.latch! * frames) : Infinity
  const walk = clock.travel(frame)
  const history = Math.max(1, Math.round(rate * p.history!))
  const memory = Math.min(length, history)
  const tapeL = new Float32Array(memory),
    tapeR = new Float32Array(memory)
  const delayed = p.read === 1
  const loose = delayed || activeScenes(p).some(s => p['spread' + s] || p['snap' + s] === 2)
  const span = Math.ceil(rate * (loose ? longestGrain : maxMs / 1000)) + 1
  const cloudL = new Float32Array(span),
    cloudR = new Float32Array(span)
  const hp = section(rate, p.highpass!, p.resonance!, true)
  const lp = section(rate, p.lowpass!, p.resonance!)
  const split = section(rate, p.splitHz!, p.splitRes!)
  const bass = delay(frames, p.lowSteps!, p.echo ? length : 1, p.lowReturn!)
  const treble = delay(frames, p.highSteps!, p.echo ? length : 1, p.highReturn!)
  const scenes = slots.map(s => {
    const read = (key: string) => p[key + s]!
    const slew = (ms: number) => (ms ? -Math.expm1(-1000 / (rate * ms)) : 1)
    return {
      window: read('window') * 0.01,
      spread: read('spread') * 0.01,
      shift: read('shift'),
      transpose: read('transpose'),
      pos: read('position') * 0.01,
      gain: read('level') * 0.01,
      duration: Math.round((read('size') * rate) / 1000),
      reverse: read('reverse'),
      jitter: read('jitter'),
      snap: read('snap'),
      density: read('smear'),
      feedback: read('feedback') * 0.01,
      glide: slew(read('glide')),
      slew: slew(read('slew')),
    }
  })
  const attack = p.attack! / 100,
    decay = p.decay! / 100
  const mix = p.mix! / 100,
    echo = p.echo! / 100
  let seed = p.seed!
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 2147483648 - 1
  }

  let written = 0,
    next = 0,
    active = 0,
    pos = 0,
    level = 0
  let scene = scenes[0]!
  // Travel and Morph read every value at a place between the scenes, counted
  // from 0. Pitch has a place of its own. Reverse and Grid snap cannot be in
  // between and follow the nearest scene.
  const morphing = p.mode === 3
  const mixed = !!p.travel || morphing
  let place = morphing ? p.morph! - 1 : 0
  function blended(at: number, tick: number) {
    const near = scenes[Math.round(at)]!
    return {
      ...between(scenes, at),
      transpose: walk ? between(scenes, walk.pitch(tick)).transpose : between(scenes, at).transpose,
      reverse: near.reverse,
      snap: near.snap,
    }
  }
  // Frames for which the read point stands still. Four seconds at most, or
  // eight with a small range, so that both together never exceed eight.
  const standing = delayed ? Math.round(p.steady! * 0.01 * farthest * (2 - p.reach! * 0.01) * rate) : 0
  // A gate of a mixed scene opens and closes in 2 ms.
  const quick = -Math.expm1(-1000 / (rate * 2))
  // Where a freeze ends, old and new sound meet in the memory. A run that plays
  // on comes past there in every pass, so 4 ms lead from one to the other.
  const seam = frame.open ? Math.round(0.004 * rate) : 0
  let meeting = seam,
    stopped = false,
    edgeL = 0,
    edgeR = 0
  // Scatter entire windowed grains into a short stereo overlap buffer
  // at launch. They read only the history already written at this instant.
  let direct = false,
    tap = 0,
    frozenAt = 0
  const fade = Math.max(1, Math.round(rate * 0.004))
  function launch(i: number, tick: number, frozen: boolean) {
    direct = false
    if (delayed || scene.snap === 2 || scene.spread) return launchBack(i, tick, frozen)
    const available = Math.min(memory, written)
    const duration = Math.max(2, Math.min(scene.duration, Math.max(rate * 0.004, available) | 0))
    const ramp = ((((tick / p.period!) % 1) - 0.5) * p.move!) / 100
    const center = (pos + ramp) * (available - 1)
    const grid = frames * divisions[p.division!]!
    const anchor = scene.snap ? Math.round(center / grid) * grid : center
    const scatter = random() * p.scatter! * 0.01 * duration
    const pitch = scene.shift + scene.transpose + keys.state.pitch + scene.jitter * random()
    const speed = (scene.reverse ? -1 : 1) * 2 ** (clamp(pitch, -48, 48) / 12)
    // Reflect at the ends of the snapshot so either edge can be the
    // center of an audible grain without leaking across to the other end.
    const last = available - 1
    const target = clamp(anchor + scatter, 0, last)
    let cursor = target - Math.floor(duration / 2) * speed
    const balance = random() * p.pan! * 0.01
    const gain = 0.8 / (scene.density * (1 - (attack + decay) * 0.5))
    const l = gain * Math.sqrt(1 - balance),
      r = gain * Math.sqrt(1 + balance)
    const base = written - available
    for (let j = 0; j < duration && i + j < length; j++, cursor += speed) {
      const phaseRead = last ? Math.abs(cursor) % (2 * last) : 0
      const x = phaseRead > last ? 2 * last - phaseRead : phaseRead
      const floor = Math.floor(x),
        f = x - floor
      const u = (base + floor) % memory
      const v = floor < last ? (u + 1) % memory : u
      const phase = j / (duration - 1)
      const edge = Math.min(1, phase / attack, (1 - phase) / decay)
      const env = edge * edge * (3 - 2 * edge)
      const k = (i + j) % span
      cloudL[k] = cloudL[k]! + (tapeL[u]! * (1 - f) + tapeL[v]! * f) * env * l
      cloudR[k] = cloudR[k]! + (tapeR[u]! * (1 - f) + tapeR[v]! * f) * env * r
    }
    next = i + Math.max(1, Math.round(duration / scene.density))
  }
  /** The same for a grain that counts its place back from now, in frames. */
  function launchBack(i: number, tick: number, frozen: boolean) {
    const available = Math.min(memory, written)
    const horizon = frozen ? available : memory
    const ramp = ((((tick / p.period!) % 1) - 0.5) * p.move!) / 100
    let back = delayed
      ? Math.min(horizon, clamp(pos - ramp, 0, 1) * farthest * p.reach! * 0.01 * rate)
      : (1 - clamp(pos + ramp, 0, 1)) * Math.max(0, available - 1)
    // Derive the grain from the unsnapped, attainable delay. Snap the tap alone.
    const size = delayed ? Math.min((scene.window * back) / 4, longestGrain * rate) : scene.duration
    const grid = scene.snap === 2 ? frames : scene.snap ? frames * divisions[p.division!]! : 0
    if (grid) back = Math.round(back / grid) * grid
    if (delayed && standing) back += i % standing
    if (!frozen && back < 2) {
      direct = true
      next = i + Math.max(1, Math.round(rate * 0.001))
      return
    }
    // When a live tap freezes, its next sample is the start of the
    // captured loop. Give the transition the same short window as its fade.
    const capturedTap = frozen && back < 2
    if (capturedTap) back = horizon
    const pitch = scene.shift + scene.transpose + keys.state.pitch + scene.jitter * random()
    const speed = (scene.reverse ? -1 : 1) * 2 ** (clamp(pitch, -48, 48) / 12)
    const grain = fitGrain(
      horizon,
      written,
      Math.min(horizon, back),
      capturedTap ? Math.max(fade, size) : size,
      speed,
      scene.spread,
      scene.density,
      p.scatter! * 0.01 * size,
      random,
      rate,
    )
    if (!grain) return
    const { duration, offset, hop } = grain
    // Once the tape stops, advance through the captured piece. Replaying
    // the same fraction of a millisecond on every launch would hold DC.
    const loop = capturedTap || (delayed && frozen && !standing)
    let cursor = available + offset
    if (loop) cursor = (cursor + i - frozenAt) % available
    const balance = random() * p.pan! * 0.01
    // Grains of one delay play the same sound at the same time and add up. When
    // the read point stands still they do not, and only their power does.
    const overlap = scene.spread ? Math.min(mostGrains, 1 / scene.spread) : scene.density
    const gain = 0.8 / Math.max(1, overlap ** (delayed && standing ? 0.5 : 1) * (1 - (attack + decay) * 0.5))
    const l = gain * Math.sqrt(1 - balance),
      r = gain * Math.sqrt(1 + balance)
    const last = available - 1
    if (last >= 1) {
      // Several long grains sound at once, so the two rings are wrapped by hand,
      // which is much quicker than a remainder for every frame of each.
      const oldest = (written - available) % memory
      const end = Math.min(duration, length - i)
      const taper = loop ? Math.min(available / 4, fade) : fade
      const rise = 1 / ((duration - 1) * attack),
        fall = 1 / ((duration - 1) * decay)
      for (let j = 0, k = i % span; j < end; j++, k++, cursor += speed) {
        if (k === span) k = 0
        // Before the first sound the tape is empty.
        if (loop) {
          if (cursor >= available) cursor -= available
          if (cursor < 0) cursor += available
        }
        if (cursor < 0 || cursor > last) continue
        const floor = Math.min(last - 1, Math.floor(cursor)),
          f = cursor - floor
        let u = oldest + floor
        if (u >= memory) u -= memory
        const v = u + 1 === memory ? 0 : u + 1
        const edge = Math.min(1, j * rise, (duration - 1 - j) * fall)
        // A window may meet the first sample partway through its attack.
        // Fade the blank edge, keeping all samples of a frozen snapshot.
        const u0 = loop ? Math.min(cursor, last - cursor) : written - available + cursor
        const riseIn = u0 < taper ? u0 / taper : 1
        const env = edge * edge * (3 - 2 * edge) * riseIn * riseIn * (3 - 2 * riseIn)
        cloudL[k] = cloudL[k]! + (tapeL[u]! * (1 - f) + tapeL[v]! * f) * env * l
        cloudR[k] = cloudR[k]! + (tapeR[u]! * (1 - f) + tapeR[v]! * f) * env * r
      }
    }
    next = i + hop
  }

  for (let i = 0; i < length; i++) {
    const tick = (i + 0.5) / frames
    const changed = keys.advance(tick)
    if (changed || i === 0 || Math.floor(tick * 4) !== Math.floor(((i - 0.5) / frames) * 4)) {
      const slot = keys.state.scene || clock.at(tick)
      if (slot !== active || changed) {
        scene = scenes[slot - 1]!
        if (!active) {
          level = scene.gain
          pos = scene.pos
        }
        // A glide needs no fresh grain at the change. A key does.
        if (!mixed || !active || changed) next = i
        active = slot
      }
    }
    let feedback = scene.feedback
    if (mixed) {
      // Manual Morph is immediate. A latched scene key takes precedence.
      place = walk ? walk.place(tick) : keys.state.scene ? keys.state.scene - 1 : p.morph! - 1
      // Only level and feedback need interpolation between grains.
      const floor = Math.floor(place),
        fraction = place - floor
      const from = scenes[floor]!,
        to = scenes[Math.min(7, floor + 1)]!
      const target = from.gain + (to.gain - from.gain) * fraction
      feedback = from.feedback + (to.feedback - from.feedback) * fraction
      level += ((keys.state.on ? target : 0) - level) * quick
    } else {
      pos += (scene.pos - pos) * scene.glide
      level += ((keys.state.on ? scene.gain : 0) - level) * scene.slew
    }
    const frozen = i >= cut || keys.state.frozen
    if ((delayed || direct || scene.snap === 2) && frozen !== stopped) {
      next = i
      frozenAt = i
    }
    if (frozen && !stopped && written) {
      stopped = true
      const w = (written - 1) % memory
      edgeL = tapeL[w]!
      edgeR = tapeR[w]!
    }
    if (
      keys.state.on &&
      i >= next &&
      (delayed || scene.snap === 2 || (written && (written >= 0.004 * rate || frozen)))
    ) {
      if (mixed) {
        scene = blended(place, tick)
        pos = scene.pos
      }
      if (delayed || scene.snap === 2 || scene.spread || written) launch(i, tick, frozen)
    }

    const k = i % span
    let l = cloudL[k]! * level,
      r = cloudR[k]! * level
    cloudL[k] = cloudR[k] = 0
    if (direct || tap) {
      tap = clamp(tap + (direct && !frozen ? 1 : -1), 0, fade)
      const u = tap / fade
      const gain = u * u * (3 - 2 * u) * level * 0.8
      l += (frozen ? edgeL : Math.tanh(left[i]!)) * gain
      r += (frozen ? edgeR : Math.tanh(right[i]!)) * gain
    }
    if (p.filter) {
      l = lp.run(hp.run(l, 0), 0)
      r = lp.run(hp.run(r, 1), 1)
    }
    if (!frozen) {
      const w = written++ % memory
      tapeL[w] = Math.tanh(left[i]! + l * feedback)
      tapeR[w] = Math.tanh(right[i]! + r * feedback)
      if (stopped) {
        stopped = false
        meeting = 0
      }
      if (meeting < seam) {
        const x = ++meeting / seam,
          fresh = x * x * (3 - 2 * x)
        tapeL[w] = edgeL + (tapeL[w]! - edgeL) * fresh
        tapeR[w] = edgeR + (tapeR[w]! - edgeR) * fresh
      }
    }
    if (echo) {
      if (!(i % 16)) {
        const hz = p.splitHz! * 2 ** (p.sweep! * Math.sin((2 * Math.PI * tick) / p.cycle!))
        const peak = p.splitRes! + p.pulse! * Math.sin((2 * Math.PI * tick) / p.pulseCycle!)
        split.tune(hz, peak)
      }
      const a = split.run(l, 0),
        b = split.run(r, 1)
      l += echo * (bass(a, i, 0) + treble(l - a, i, 0) - l)
      r += echo * (bass(b, i, 1) + treble(r - b, i, 1) - r)
    }
    left[i] = left[i]! * (1 - mix) + Math.tanh(l) * mix
    right[i] = right[i]! * (1 - mix) + Math.tanh(r) * mix
  }
  releaseEnd(frame)
}

function face(state: Face) {
  const { patch, html, svg, tick, now, change, steps, ...score } = panelClock.view(state)
  const p = { ...defaults, ...patch }
  const clock = sequence(p)
  const keys = remotes(p, score)
  keys.advance(tick)
  const walk = clock.travel(score)
  const selected = p.scene!,
    current = walk ? Math.round(walk.place(tick)) + 1 : keys.state.scene || clock.at(tick)
  // The height of the map is the length of a grain: its share of the delay, or
  // milliseconds.
  const delayed = p.read === 1
  const tall = fields.get((delayed ? 'window' : 'size') + 1)!
  const heightKey = delayed ? 'window' : 'size'
  const heightOf = (s: number) => (p[heightKey + s]! - tall.min) / (tall.max - tall.min)
  const x = p['position' + selected]!,
    grain = p[heightKey + selected]!
  const y = heightOf(selected)
  const recorded = p.freeze ? (p.latch! * 15) / score.tempo : Infinity
  const back = Math.min(x * farthest * 10 * p.reach! * 0.01, 1000 * Math.min(recorded, p.history!))
  // What a grain lasts, in milliseconds, for the drawing.
  const ms = delayed ? Math.min((grain * 0.01 * back) / 4, 1000 * longestGrain) : grain
  const freeze = !!p.freeze
  const held = keys.state.frozen || (freeze && tick >= p.latch!)
  const stopped = (now?.() ?? tick) < 0
  const latchTime = (fallback: number) => {
    const t = now?.() ?? tick
    return t < 0
      ? fallback
      : clamp(Math.round((t > steps ? t % steps : t) * 64) / 64, 0, Math.min(384, steps))
  }
  const display = (v: number) => Number(v.toFixed(3))
  const slotName = (s: number) => `Scene ${s} · ${p['dwell' + s]} steps`
  const padName = `Scene ${selected} position ${x}% and window ${grain} ${tall.unit}. Use the arrow keys.`
  function point(event: PointerEvent) {
    const pad = event.currentTarget as HTMLElement
    if (!holdPointer(event, { anyFinger: true })) return
    const bounds = pad.getBoundingClientRect()
    const u = clamp((event.clientX - bounds.left) / bounds.width, 0, 1)
    const v = clamp((bounds.bottom - event.clientY) / bounds.height, 0, 1)
    change({
      ['position' + selected]: Math.round(u * 1000) / 10,
      [heightKey + selected]: Math.round(tall.min + v * (tall.max - tall.min)),
    })
  }
  function arrows(event: KeyboardEvent) {
    const dx = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
    const dy = event.key === 'ArrowUp' ? 1 : event.key === 'ArrowDown' ? -1 : 0
    if (dx || dy) {
      event.preventDefault()
      const distance = event.shiftKey ? 10 : 1
      change({
        ['position' + selected]: clamp(x + dx * distance, 0, 100),
        [heightKey + selected]: clamp(grain + dy * distance, tall.min, tall.max),
      })
    }
  }
  function pick(event: Event, key: string) {
    change({ [key]: Number((event.currentTarget as HTMLInputElement).value) })
  }
  function control(key: string) {
    const d = fields.get(key)!,
      value = p[key]!
    if (d.shown && !d.shown(p)) return null
    const name = 'Still Room ' + d.label,
      short = d.label.replace(/^\d · /, '')
    if (d.choices === switches) {
      return keyButton(
        html,
        { label: name, class: 'sr-switch', pressed: !!value },
        html`<i></i>${short}`,
        () => change({ [key]: value ? 0 : 1 }),
      )
    }
    if (d.choices || key === 'count') {
      return html`<label class="sr-menu">${short}
        ${choiceMenu(html, { ...d, label: name, choices: d.choices ?? slots.map(String) }, value, n =>
          change({ [key]: n }),
        )}</label>`
    }
    const ratio = (100 * (value - d.min)) / (d.max - d.min)
    return html`<label class="sr-strip" title=${name}>
      <span>${short}</span><output>${display(value)} ${d.unit}</output>
      <input aria-label=${name} type="range" min=${d.min} max=${d.max} step=${d.step}
        .value=${String(value)} style=${`--sr-fill:${ratio}%`}
        @input=${(e: Event) => pick(e, key)}>
    </label>`
  }
  const pages: [string, string[]][] = [
    [
      'Scene',
      [
        'shift',
        'transpose',
        'jitter',
        'feedback',
        'spread',
        'smear',
        'glide',
        'slew',
        'drift',
        'bend',
        'snap',
        'reverse',
      ].map(k => k + selected),
    ],
    [
      'Cloud',
      ['attack', 'decay', 'scatter', 'pan', 'move', 'period', ...(delayed ? ['steady'] : []), 'seed'],
    ],
    [
      'Memory',
      ['read', ...(delayed ? ['reach'] : []), 'history', 'travel', 'count', 'division', 'latch', 'holdAt'],
    ],
    [
      'Filters',
      [
        'filter',
        'highpass',
        'lowpass',
        'resonance',
        'splitHz',
        'splitRes',
        'sweep',
        'cycle',
        'pulse',
        'pulseCycle',
      ],
    ],
    ['Echo', ['echo', 'lowSteps', 'highSteps', 'lowReturn', 'highReturn']],
    ['MIDI', ['keyFreeze', 'keyScene', 'split', 'keyPitch', 'centre', 'keyGate']],
  ]
  // Keep the editor page local to this instrument face, outside saved sound settings.
  function page(event: Event, index: number) {
    const editor = (event.currentTarget as HTMLElement).closest('.sr-editor')!
    editor.querySelectorAll('.sr-tabs :is(button, music-key)').forEach((b, i) => {
      b.setAttribute('aria-pressed', String(index === i))
    })
    editor.querySelectorAll<HTMLElement>('.sr-bank').forEach((b, i) => {
      b.hidden = index !== i
    })
  }
  const etched = slots.map(s => {
    const px = p['position' + s]! * 6,
      py = 150 * (1 - heightOf(s))
    const bright = s === selected || s === current
    const tint = s === current ? '#a3fff1' : '#99d1ec'
    return svg`<g opacity=${bright ? 1 : s <= p.count! ? 0.65 : 0.24}>
      <path d=${`M${px} 150V${py}`} stroke=${tint} stroke-dasharray="3 3" />
      <path d=${`M${px - 5} ${py}l5 -5 5 5 -5 5Z`} fill=${tint} stroke="#193240"/>
    </g>`
  })
  const shards = Array.from({ length: 64 }, (_, i) => {
    const pos = x * 6,
      height = 150 * (1 - y)
    const spread = 16 + ms * 0.33 + p.scatter! * 0.56
    const t = (i * 0.61803399 + p.seed! * 0.007) % 1
    const offset = (t * 2 - 1) * spread
    const pt =
      height +
      Math.sin(i * 43.21 + p.seed!) *
        (4 +
          1.8 *
            (p['spread' + selected] ? Math.min(8, 100 / p['spread' + selected]!) : p['smear' + selected]!))
    const amplitude = (3 + p['level' + selected]! * 0.31) * (1 - Math.abs(t - 0.5) * 1.6)
    const slope = p['reverse' + selected] ? -1 : 1
    const trace = `M${pos + offset} ${pt + amplitude} q${4 * slope} ${-amplitude} ${12 * slope} ${-amplitude * 1.8}`
    return svg`<path d=${trace} stroke=${['#beacff', '#53e2ff', '#7afdc6', '#fff6ad'][i % 4]}
      stroke-width=${i % 3 ? 1.5 : 3.5} opacity=${0.25 + 0.7 * t} stroke-linecap="round"/>`
  })
  const headX = x * 6,
    headY = 150 * (1 - y)
  const playTick = p.mode === 1 ? Math.min(p.holdAt!, tick) : tick
  const spanSteps = clock.total / divisions[p.division!]!
  const readout =
    freeze && p.latch === 0
      ? 'EMPTY'
      : held
        ? 'FROZEN'
        : freeze && p.latch! >= score.length
          ? 'AFTER PASS'
          : freeze
            ? 'ARMED'
            : stopped
              ? 'STANDBY'
              : 'WRITING'
  const ramp = (((tick / p.period!) % 1) - 0.5) * p.move!
  const rampX = clamp(p['position' + current]! + (delayed ? -ramp : ramp), 0, 100) * 6
  const rampY = 150 * (1 - heightOf(current))
  return html`<style>
    .sr-metal {
      position:relative; padding:clamp(8px,1.65cqi,17px); min-width:0;
      border:1px solid #292f34; border-radius:9px; color:#28333a;
      background:repeating-linear-gradient(0deg,#ffffff11 0 1px,#312c2612 1px 2px,transparent 2px 5px),
        linear-gradient(105deg,#afa894,#eae2ce 22%,#c2bda9 55%,#ebe4d7 86%,#b7b09c);
      box-shadow:inset 0 2px 1px #fff9ed,inset 0 -3px 2px #625e56,0 3px 5px #0007;
      font:700 12px/1.25 Arial,sans-serif;
    }
    .sr-metal * {box-sizing:border-box;min-width:0}
    .sr-metal :is(button, music-key) {font:700 12px/1.1 Arial,sans-serif; padding:6px;min-height:34px;
      color:#f4f1e8;border:1px solid #2a3036;border-radius:4px;
      background:linear-gradient(#576269,#303d45 53%,#344148);
      box-shadow:inset 0 1px #ffffff54,inset 0 -2px #101a24,0 1px 1px #fff9}
    .sr-metal :is(button, music-key)[aria-pressed=true] {color:#182b35;border-color:#473d2f;
      background:linear-gradient(#fff8cb,#ffcd75 56%,#e8a556);box-shadow:inset 0 2px 3px #85532d77,0 1px 1px #fff9}
    .sr-metal :is(button, music-key):hover {border-color:#02728c;filter:brightness(1.13)}
    .sr-metal :is(:focus-visible, [data-ring]) {outline:3px solid #006185; outline-offset:2px}
    .sr-top,.sr-row,.sr-lcdline,.sr-loop,.sr-tabs {display:flex;gap:5px;align-items:center}
    .sr-top {flex-wrap:wrap;margin-bottom:9px}
    .sr-brand {display:flex;align-items:center;gap:9px;margin-right:auto;letter-spacing:.14em;
      text-shadow:0 1px #fff9; font-size:11px}
    .sr-brand b {font:italic 900 22px/1 Arial,sans-serif;letter-spacing:-.08em;color:#374852}
    .sr-brand::before,.sr-brand::after {content:"";display:block;flex:0 0 10px;height:10px;border-radius:50%;
      box-shadow:0 1px #fff,0 -1px #3c3933;
      background:linear-gradient(132deg,transparent 42%,#313634 43% 52%,transparent 53%),radial-gradient(ellipse at 30% 20%,#ecdfca,#736d5e)}
    .sr-top .sr-row {flex-wrap:wrap}
    .sr-row :is(button, music-key),.sr-tabs :is(button, music-key) {flex:1 0 auto}
    .sr-metal i {width:8px;height:8px;display:inline-block;border-radius:50%;margin-right:5px;
      border:1px solid #1d3035;background:#253235;box-shadow:0 1px #ffffff55,inset 0 2px 2px #0006}
    .sr-metal [aria-pressed=true] i,.sr-metal [data-playing] i {
      background:#acfffa;box-shadow:0 0 6px 1px #43e5e4,inset 0 -1px #1baaba}
    .sr-main {display:grid;gap:9px;grid-template-columns:minmax(0,1.55fr) minmax(270px,1fr)}
    .sr-lcd {display:grid;grid-template-rows:auto 1fr auto;border-radius:6px;overflow:hidden;
      background:#0a212c;color:#cbfbff;border:3px solid #28363d;
      box-shadow:0 -1px 2px #151b1b,0 1px 1px 1px #fff7; font:700 12px/1.25 monospace}
    .sr-lcdline {padding:6px 8px;justify-content:space-between;flex-wrap:wrap}
    .sr-lcdline b {color:#ffdc8c}
    .sr-map {position:relative;min-height:126px;touch-action:none;cursor:crosshair;isolation:isolate;overflow:hidden;
      background:linear-gradient(180deg,#041f32,#096582 67%,#14364d)}
    .sr-map::before {content:"";position:absolute;inset:0;z-index:-1;
      background:linear-gradient(110deg,#092536a1,#04263b38 50%,#0f324a92),var(--cascade) center 46%/cover;
      filter:grayscale(1) contrast(1.35);mix-blend-mode:luminosity;opacity:.63}
    .sr-map::after {content:"";position:absolute;inset:0;pointer-events:none;
      background:repeating-linear-gradient(0deg,#06192426 0 1px,transparent 1px 3px);
      box-shadow:inset 0 0 22px 1px #06172795}
    .sr-map:focus-visible {outline:2px solid #ffcf73;outline-offset:-3px}
    .sr-map svg {position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
    .sr-grid,.sr-bank,.sr-pads {display:grid;gap:6px}
    .sr-grid {grid-template-columns:repeat(2,minmax(0,1fr));align-content:center}
    .sr-grid .sr-strip:last-child {grid-column:1/-1}
    .sr-strip {display:grid;align-content:center;grid-template-columns:1fr auto;align-items:center;
      gap:3px; padding:5px 7px 1px;border:1px solid #524f443d;
      background:linear-gradient(#fdf7e651,#fffbe333);box-shadow:inset 0 1px #ffffff85;border-radius:4px}
    .sr-strip span,.sr-menu {text-shadow:0 1px #fff8}
    .sr-strip output {font:700 11px/1.3 monospace; color:#0b4250;text-align:right}
    .sr-strip input {grid-column:1/-1;width:100%;height:26px;border:0;margin:0;cursor:pointer;
      appearance:none; background:repeating-linear-gradient(to right,#40443d69 0 1px,transparent 1px 10%) 0 50%/100% 11px no-repeat}
    .sr-strip input::-webkit-slider-runnable-track {height:6px;border:1px solid #303635;border-radius:3px;
      background:linear-gradient(90deg,#3dbfc0,#67fff8 var(--sr-fill),#1a333a var(--sr-fill));box-shadow:0 1px #fff9,inset 0 1px 2px #0005}
    .sr-strip input::-webkit-slider-thumb {appearance:none;width:16px;height:21px;margin-top:-8px;border:1px solid #454440;
      background:linear-gradient(90deg,#706e66,#f3ede0 16%,#b4afa3 42%,#37424a 43% 56%,#e7e1d2 57%,#928d84);
      box-shadow:0 2px 3px #0007,inset 0 2px #fffc,inset 0 -2px #6d695f;border-radius:3px}
    .sr-strip input::-moz-range-track {height:5px;background:#15313a}
    .sr-strip input::-moz-range-thumb {height:20px;width:15px;background:#eae2ce;border:1px solid #32322f}
    .sr-loop {margin:9px 0 5px;justify-content:space-between;flex-wrap:wrap}
    .sr-loop strong {font:bold 11px/1.3 monospace;letter-spacing:.03em}
    .sr-tape {position:relative;display:flex;gap:2px;flex:1 1 115px;background:#1f3139;padding:2px;
      border-radius:3px;box-shadow:0 1px #fff9}
    .sr-tape span {display:block;height:8px;background:#718995}
    .sr-tape span[data-sounding] {background:#61fcec;box-shadow:0 0 5px #6df7ff99}
    .sr-tape b {position:absolute;top:0;bottom:0;width:2px;background:#fff9dc;box-shadow:0 0 3px #000}
    .sr-pads {grid-template-columns:repeat(8,minmax(0,1fr));margin-bottom:10px}
    .sr-metal .sr-pads :is(button, music-key) {display:flex;align-items:center;justify-content:space-evenly;gap:2px;min-height:43px;
      padding:5px 3px;flex-wrap:wrap;font-size:15px}
    .sr-metal .sr-pads :is(button, music-key)[data-out]:not([aria-pressed=true]) {background:#626562}
    .sr-pads span {font:700 11px/1.2 monospace}
    .sr-tabs {display:grid;grid-template-columns:repeat(6,minmax(0,1fr));margin-bottom:6px}
    .sr-bank:not([hidden]) {grid-template-columns:repeat(auto-fit,minmax(min(144px,100%),1fr));align-items:stretch}
    .sr-bank[hidden] {display:none}
    .sr-menu {display:flex;align-items:center;justify-content:space-between;gap:5px;padding:5px}
    .sr-menu :is(select, music-dropdown) {--drop-focus:#006185;flex:1;background:#253943;color:#c7ffff;min-height:32px}
    .sr-metal .sr-switch {min-height:43px}
    @container (width < 690px) {
      .sr-main {grid-template-columns:1fr}
      .sr-grid {grid-template-columns:repeat(3,minmax(0,1fr))}
      .sr-grid .sr-strip:last-child {grid-column:2/-1}
      .sr-pads {grid-template-columns:repeat(4,minmax(0,1fr))}
      .sr-bank:not([hidden]) {grid-template-columns:repeat(3,minmax(0,1fr))}
    }
    @container (width < 490px) {
      .sr-grid,.sr-bank:not([hidden]) {grid-template-columns:repeat(2,minmax(0,1fr))}
      .sr-grid .sr-strip:last-child {grid-column:1/-1}
      .sr-tabs {grid-template-columns:repeat(3,minmax(0,1fr))}
      .sr-top .sr-row {width:100%}
      .sr-strip {grid-template-columns:auto;gap:1px;padding:5px 6px 1px}
      .sr-strip output {text-align:left}
      .sr-brand {margin:2px auto 4px}
      .sr-menu {flex-wrap:wrap}
      .sr-menu :is(select, music-dropdown) {flex:1 0 100%}
      .sr-lcdline {font-size:11px}
    }
    @container (width < 320px) {
      .sr-top .sr-row {display:grid;grid-template-columns:repeat(2,1fr)}
      .sr-metal .sr-tabs :is(button, music-key) {font-size:11px;padding:5px 2px}
    }
  </style>
  <section class="sr-metal" aria-label="Still Room granular editor">
    <div class="sr-top">
      <div class="sr-brand"><b>SR8</b> STEREO MEMORY</div>
      <div class="sr-row">
        ${keyButton(html, { label: 'Freeze', pressed: freeze }, html`<i></i>Freeze`, () =>
          change(freeze ? { freeze: 0 } : { freeze: 1, latch: latchTime(p.latch!) }),
        )}
        ${fields
          .get('mode')!
          .choices!.map((label, mode) =>
            keyButton(html, { label, pressed: p.mode === mode }, label, () =>
              change(
                mode === 1
                  ? { mode, holdAt: latchTime(p.holdAt!) }
                  : mode === 3
                    ? { mode, morph: selected }
                    : { mode },
              ),
            ),
          )}
      </div>
    </div>
    <div class="sr-main">
      <div class="sr-lcd">
        <div class="sr-lcdline"><b>${readout}</b><span>${freeze ? `AT ${display(p.latch!)} × 1/16` : `${delayed ? display(Math.min(p.history!, farthest * p.reach! * 0.01)) : p.history} s MAX`}</span><span>${score.tempo} BPM</span></div>
        <div class="sr-map" role="group" aria-label=${padName} tabindex="0"
          @pointerdown=${point} @pointermove=${point} @keydown=${arrows}>
          <svg viewBox="0 0 600 150" preserveAspectRatio="none" fill="none" aria-hidden="true">
            ${Array.from({ length: 15 }, (_, i) => svg`<path stroke="#c6faff" opacity=${i % 4 === 3 ? 0.45 : 0.18} d=${`M${(i + 1) * 37.5} 0v150`}/>`)}
            ${[30, 60, 90, 120].map(v => svg`<path stroke="#bbfaff" opacity=".23" d=${`M0 ${v}h600`}/>`)}
            ${etched}
            <g>${shards}</g>
            <path d=${`M${rampX} 0v150`} stroke="#99fff2" stroke-dasharray="5 3" stroke-width="1.5"/>
            <circle cx=${rampX} cy=${rampY} r="5" fill="#90ffee" stroke="#123e48" stroke-width="2"/>
            <path stroke="#ffe5a5" stroke-width="1.5" d=${`M${headX} 0v150M0 ${headY}h600`}/>
            <circle cx=${headX} cy=${headY} r="10" stroke="#0a202e" stroke-width="5"/>
            <circle cx=${headX} cy=${headY} r="10" stroke="#ffdc93" stroke-width="3"/>
          </svg>
        </div>
        <div class="sr-lcdline"><b>EDIT ${selected}</b><span>${delayed ? `${Math.round(back)} ms ago / ${Math.round(ms)} ms` : `${display(x)}% / ${ms} ms`}</span><span>PLAY ${current}</span></div>
      </div>
      <div class="sr-grid">${['position', heightKey, 'dwell', 'level'].map(key => control(key + selected))}${p.mode === 3 ? control('morph') : null}${control('mix')}</div>
    </div>
    <div class="sr-loop">
      <strong>${p.count} SCENES</strong>
      <div class="sr-tape" aria-hidden="true">
        ${clock.times.map((duration, i) => html`<span style=${`flex:${duration}`} ?data-sounding=${current === i + 1}></span>`)}
        ${!keys.state.scene && p.mode! < 2 ? html`<b style=${`left:${100 * ((playTick % clock.total) / clock.total)}%`}></b>` : null}
      </div>
      <strong>${spanSteps} × ${fields.get('division')!.choices![p.division!]}</strong>
    </div>
    <div class="sr-pads">
      ${slots.map(s =>
        keyButton(
          html,
          {
            label: slotName(s),
            hint: slotName(s),
            pressed: s === selected,
            data: { playing: s === current, out: s > p.count! },
          },
          html`<b><i></i>${s}</b><span>×${p['dwell' + s]}</span>`,
          () => change({ scene: s }),
        ),
      )}
    </div>
    <div class="sr-editor">
      <div class="sr-tabs">${pages.map(([label], i) =>
        keyButton(html, { label: String(label), pressed: i === 0 }, label, e => page(e, i)),
      )}</div>
      ${pages.map(
        ([, list], i) => html`<div class="sr-bank" ?hidden=${i !== 0}>
        ${list.map(control)}
      </div>`,
      )}
    </div>
  </section>`
}

/** The same settings in all eight scenes. */
const everywhere = (patch: Patch): Patch =>
  Object.fromEntries(slots.flatMap(s => Object.entries(patch).map(([key, value]) => [key + s, value])))
// For programs that float free of the beat: places spread over the whole memory
// and scattered grains. Glide 44 % takes 32 ms, as long as Read glide.
const adrift: Patch = {
  scatter: 18,
  ...everywhere({ snap: 0, drift: 44, window: 40 }),
  ...Object.fromEntries(
    [93, 28, 62, 15, 74, 41, 5, 86].map((position, i) => ['position' + (i + 1), position]),
  ),
}

export const device: Device = {
  panelClock: (p, score, frames) => panelClock.show({ ...defaults, ...p }, score, frames),
  id: 'stillroom',
  title: 'Still Room',
  kind: 'effect',
  help: 'Feed stereo audio into the memory. Drag across the waterfall for position and up for longer grains. Manual plays the selected scene. Freeze remembers a point in the pass, so it needs the original input on replay.',
  accent: '#96e7e9',
  surface: '#243641',
  dials,
  presets: [
    { name: 'Pale Current', patch: {} },
    {
      name: 'Prism Lock',
      patch: {
        ...adrift,
        // Keep the positions spread across the captured piece.
        read: 0,
        [soundRun.key]: 1,
        history: 0.2,
        freeze: 1,
        latch: 2,
        count: 8,
        division: 1,
        mix: 86,
        echo: 33,
        lowSteps: 5,
        highSteps: 3,
        reverse2: 1,
        reverse4: 1,
        reverse7: 1,
        shift3: -0.14,
        jitter6: 0.82,
        // As many grains at once as Overlap has in each scene.
        spread1: 25,
        spread3: 33,
        spread4: 17,
        spread5: 17,
        spread6: 50,
        spread7: 13,
        spread8: 33,
        level1: 105,
        level2: 85,
        level3: 92,
        level4: 110,
        level5: 101,
        level6: 72,
        level7: 97,
        level8: 91,
        highpass: 195,
        lowpass: 8700,
        splitHz: 780,
        sweep: 1.5,
        pulse: 30,
        pan: 60,
      },
    },
    {
      name: 'Blue Hour',
      patch: {
        ...adrift,
        read: 1,
        count: 2,
        dwell1: 6,
        dwell2: 10,
        position1: 22,
        position2: 69,
        window1: 100,
        window2: 55,
        spread1: 14,
        spread2: 13,
        drift1: 81,
        drift2: 87,
        jitter1: 0.17,
        jitter2: 0.27,
        shift1: -0.08,
        transpose2: -5,
        feedback1: 45,
        feedback2: 52,
        reverse2: 1,
        move: 43,
        period: 16,
        echo: 43,
        lowSteps: 6,
        highSteps: 4,
        lowpass: 3800,
        resonance: 48,
        lowReturn: 58,
        mix: 79,
      },
    },
    {
      name: 'Ice Letters',
      patch: {
        ...adrift,
        read: 1,
        reach: 13,
        count: 6,
        // A third more, because the uneven grains overlap less often.
        level1: 122,
        level2: 98,
        level3: 106,
        level4: 125,
        level5: 117,
        level6: 84,
        position1: 16,
        position2: 61,
        position3: 38,
        position4: 85,
        position5: 26,
        position6: 59,
        window1: 87,
        window2: 81,
        window3: 57,
        window4: 33,
        window5: 38,
        window6: 70,
        dwell1: 1,
        dwell2: 2,
        dwell3: 1,
        dwell4: 1,
        dwell5: 2,
        dwell6: 1,
        spread1: 80,
        spread2: 50,
        spread3: 80,
        spread4: 50,
        spread5: 80,
        spread6: 50,
        reverse3: 1,
        reverse5: 1,
        snap1: 2,
        snap2: 2,
        transpose1: 12,
        transpose2: 0,
        transpose4: 19,
        transpose6: 7,
        attack: 4,
        decay: 36,
        pan: 80,
        echo: 24,
        lowSteps: 1,
        highSteps: 4,
        mix: 82,
      },
    },
    {
      name: 'Submerged',
      patch: {
        ...adrift,
        read: 1,
        reach: 50,
        count: 1,
        window1: 70,
        level1: 104,
        transpose1: -12,
        shift1: -0.1,
        position1: 54,
        spread1: 17,
        move: -63,
        period: 12,
        feedback1: 57,
        lowpass: 1950,
        highpass: 44,
        resonance: 54,
        sweep: 2.5,
        cycle: 8,
        pulse: 43,
        pulseCycle: 6,
        splitHz: 415,
        echo: 64,
        lowReturn: 71,
        highReturn: 47,
        lowSteps: 3,
        highSteps: 5,
        mix: 74,
      },
    },
  ],
  cycle: soundBars,
  settles: (p, s) => wait(p, s, true),
  due: (p, s) => wait(p, s, false),
  keeps: p => (p.freeze ? p.latch! : 0),
  // The same input runs through both passes, so only the grains and the echoes
  // still differ at the end. It ends on the downbeat, before the next attack.
  carries: p => (p[soundRun.key] ? 0.1 : 0),
  render(p, frame) {
    render({ ...defaults, ...p }, frame)
  },
  face,
}
