import { noteLimit } from '@waterfallmusic/sdk/devices/types'
import { captureNames, captures } from '@waterfallmusic/sdk/devices/cycles'
import type { AudioFrame, Device, Dial, Face, Hit, Patch, Score } from '@waterfallmusic/sdk/devices/types'
import { choiceMenu } from '@waterfallmusic/sdk/choice'

const tau = 2 * Math.PI
const clamp = (x: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x))
const wrap = (x: number) => x - Math.floor(x)
const percentage = (x: number) => x / 100
const lin = (a: number, b: number, u: number) => a + u * (b - a)
const banks = ['Silk', 'Hollow', 'Vowel', 'Crystal', 'Brass', 'Flute', ...captureNames]
const divisions = [0.5, 1, 1.5, 2, 3, 4, 6, 8]
const divisionNames = ['1/32', '1/16', '3/32', '1/8', '3/16', '1/4', '3/8', '1/2']
const lattices = [
  [0, 2, 3, 7, 10],
  [0, 2, 4, 7, 9],
  [0, 1, 5, 7, 8],
  [0, 5, 7],
]

function dial(key: string, label: string, value: number, min = 0, max = 100, unit = '%', step = 1): Dial {
  return { key, label, value, min, max, step, unit, advanced: true }
}
function choose(key: string, label: string, value: number, choices: string[]): Dial {
  return { ...dial(key, label, value, 0, choices.length - 1, ''), choices }
}
function lane(id: string, name: string, index: number, wave: number, coarse: number, fine: number): Dial[] {
  return [
    choose('bank' + id, name + ' table', index, banks),
    dial('wave' + id, name + ' wave', wave),
    dial('level' + id, name + ' level', id === 'A' ? 78 : 52),
    dial('coarse' + id, name + ' coarse', coarse, -24, 24, 'st'),
    dial('fine' + id, name + ' fine', fine, -100, 100, 'ct'),
    dial('bright' + id, name + ' brilliance', id === 'A' ? 72 : 57),
    dial('fm' + id, name + ' FM', id === 'A' ? 5 : 12),
    dial('scan' + id, name + ' sweep', id === 'A' ? 38 : -27, -100),
  ]
}
function movement(id: string, label: string, rate: number): Dial[] {
  return [
    dial(id + 'Rate', label + ' speed', rate, 0, 5, 'Hz', 0.01),
    choose(id + 'Hold', label + ' freeze', 0, ['Run', 'Hold']),
    dial(id + 'Phase', label + ' phase', 0, 0, 1, 'cyc', 0.0001),
  ]
}

const dials: Dial[] = [
  ...lane('A', 'Azure', 8, 42, 0, -4),
  ...lane('B', 'Iris', 9, 61, 12, 6),
  dial('stringA', 'Silk string', 68),
  dial('stringB', 'Wire string', 58),
  dial('wireTune', 'Wire pitch', 7, -24, 24, 'st'),
  dial('damping', 'Damping', 41),
  dial('strike', 'Strike', 63),
  dial('bloom', 'Bloom', 53),
  dial('spread', 'Stereo width', 67),
  dial('attack', 'Body rise', 34, 1, 1700, 'ms'),
  dial('tail', 'Release', 740, 10, 5000, 'ms'),
  dial('cutoff', 'Cutoff', 4200, 60, 18500, 'Hz'),
  dial('resonance', 'Resonance', 27),
  dial('filterFm', 'Filter FM', 9),
  choose('mode', 'Filter', 0, ['Low pass', 'Band pass', 'High pass', 'Notch']),
  dial('contour', 'Filter sweep', 29, -100),
  choose('mute', 'Sound', 0, ['On', 'Mute']),
  dial('low', 'Lowest note', 0, 0, 127, ''),
  dial('high', 'Highest note', 127, 0, 127, ''),
  choose('priority', 'Priority', 0, ['High', 'Low', 'Last']),
  choose('legato', 'Overlap', 1, ['Retrigger', 'Legato']),
  dial('glide', 'Glide', 85, 0, 1200, 'ms'),
  dial('bendRange', 'Bend range', 2, 0, 24, 'st'),
  choose('play', 'Empty channel', 1, ['Silent', 'Stream', 'Sustain']),
  choose('override', 'MIDI override', 0, ['Any key', 'In range']),
  dial('keyNote', 'Start note', 52, 0, 127, ''),
  choose('scale', 'Pitch set', 0, ['Minor five', 'Major five', 'Suspended', 'Fourths']),
  choose('step', 'Step', 4, divisionNames),
  dial('chance', 'Density', 78),
  dial('reach', 'Range', 5, 0, 14, 'steps'),
  dial('gate', 'Gate', 113, 5, 175, '%'),
  dial('seed', 'Seed', 187, 1, 65535, ''),
  ...movement('wave', 'Table', 0.54),
  ...movement('echo', 'Delay', 0.03),
  ...movement('room', 'Hall', 0.06),
  dial('drift', 'Delay drift', 8, 0, 90, 'ms'),
  dial('diffuse', 'Hall drift', 42),
  choose('sync', 'Delay clock', 0, ['Time', 'Beat', 'Gate']),
  dial('time', 'Delay time', 210, 8, 1500, 'ms'),
  choose('beat', 'Beat', 3, divisionNames),
  choose('grain', 'Head', 0, ['Slide', 'Grain']),
  choose('pong', 'Stereo', 1, ['Dual', 'Pong']),
  dial('feedback', 'Feedback', 44, 0, 93),
  dial('highpass', 'Echo HP', 160, 15, 4000, 'Hz'),
  dial('lowpass', 'Echo LP', 5600, 200, 19500, 'Hz'),
  dial('echo', 'Echo mix', 24),
  dial('size', 'Hall size', 60),
  dial('decay', 'Decay', 3.8, 0.2, 16, 's', 0.1),
  dial('shade', 'Absorption', 39),
  dial('animate', 'Table to hall', 16, -100),
  dial('room', 'Hall mix', 29),
]
const fields = new Map(dials.map(d => [d.key, d]))

// A patch is enough to reproduce both the note walk and the two excitations.
// The walk has its own stream, independent of how many samples a string uses.
function random(seed: number) {
  let state = (seed ^ 0x7a06b149) >>> 0
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
}

function accepts(p: Patch, h: Hit) {
  return h.note >= p.low! && h.note <= p.high! && h.velocity > 0 && h.length > 0
}
function midiInput(p: Patch, s: Score) {
  const accepted = s.notes.slice(0, noteLimit(s)).filter(h => accepts(p, h))
  return (p.override ? accepted.length : s.notes.length) || !p.play ? accepted : undefined
}
function keys(p: Patch, s: Score, midi: Hit[] | undefined): Hit[] {
  if (p.mute) return []
  if (midi) return midi
  const lead = { at: 0, note: p.keyNote!, length: s.length, velocity: 101 }
  if (p.play === 2) return accepts(p, lead) ? [lead] : []
  const scale = lattices[p.scale!]!
  const rnd = random(p.seed!)
  const step = divisions[p.step!]!
  const hits: Hit[] = []
  let degree = 0
  for (let at = 0; at < s.length && hits.length < noteLimit(s); at += step) {
    if (at && rnd() >= percentage(p.chance!)) continue
    const octave = Math.floor(degree / scale.length)
    const note = clamp(p.keyNote! + octave * 12 + scale[degree - octave * scale.length]!, 0, 127)
    const length = Math.min(s.length - at, step * percentage(p.gate!))
    const hit = { at, length, note, velocity: Math.round(73 + 41 * rnd()) }
    if (accepts(p, hit)) hits.push(hit)
    const next = degree + (rnd() < 0.5 ? -1 : 1) * (1 + Math.floor(3 * rnd()))
    degree = Math.abs(next) > p.reach! ? 0 : next
  }
  return hits
}

// Resolve ties once at each boundary. Releasing the leading key restores the
// still-held key and its own expression curves, even on the same MIDI pitch.
function priority(held: Hit[], mode: number) {
  let winner: Hit | undefined
  for (const h of held) {
    if (!winner || mode === 2 || (mode ? h.note <= winner.note : h.note >= winner.note)) winner = h
  }
  return winner
}
function expression(h: Hit, axis: 'bend' | 'timbre' | 'pressure', tick: number) {
  const values = h.curves?.[axis]
  if (!values?.length) return h[axis] ?? (axis === 'timbre' ? 64 : 0)
  const point = clamp((tick - h.at) / h.length) * (values.length - 1)
  const i = Math.floor(point)
  return lin(values[i]!, values[i + 1] ?? values[i]!, point - i)
}

function phase(p: Patch, id: string, seconds: number) {
  return wrap(p[id + 'Phase']! + (p[id + 'Hold'] ? 0 : seconds * p[id + 'Rate']!))
}
function lfo(p: Patch, id: string, rate: number) {
  const start = p[id + 'Phase']!
  const speed = p[id + 'Hold'] ? 0 : p[id + 'Rate']! / rate
  return (i: number) => wrap(start + i * speed)
}
function triangle(u: number) {
  return 1 - 4 * Math.abs(wrap(u + 0.25) - 0.5)
}
function scan(p: Patch, id: string, modulation: number, slide: number) {
  return clamp(percentage(p['wave' + id]! + p['scan' + id]! * modulation) + slide)
}

// Thirteen authored spectral positions per family. Brilliance changes the
// spectral slope before mip levels are made, never the oscillator period.
const slices = 12
const period = 256
function partial(bank: number, wave: number, n: number, amount: number) {
  if (n === 1) return 0.86
  const bell = (center: number, width: number) => Math.exp(-(((n - center) / width) ** 2))
  const roll = n ** (-1.9 + 1.38 * amount)
  switch (bank) {
    case 0:
      return roll * Math.cos(n * wave * 2) * (0.1 + 1.2 * wave)
    case 1:
      return roll * (n % 2 ? 1.3 : 0.58 * wave) * Math.sin(n * (0.2 + 0.9 * wave))
    case 2:
      return roll * (0.09 + 2.1 * bell(2 + 7 * wave, 1.45) + 2.6 * bell(13 - 6 * wave, 2.5))
    case 3:
      return roll * (n % 3 === 1 ? 1.7 : 0.17) * Math.cos((n - 1) * (wave + 0.14))
    case 4:
      return roll * Math.sin(n * (0.09 + 1.3 * wave)) * 1.4
    default:
      return roll * (0.05 + bell(2 + 3 * wave, 1) * (1 + 0.3 * Math.cos(n)))
  }
}

function makeTable(bank: number, amount: number) {
  // The first six tables are computed. The captured ones after them use both
  // phase and amplitude from the same take at each scan position.
  const captured = captures[bank - 6]
  const length = (period + 1) * (slices + 1)
  const data = new Float32Array(length * 6)
  const cycle = Float64Array.from({ length: period }, (_, j) => Math.sin((tau * j) / period))
  for (let i = 0; i <= slices; i++) {
    const start = i * (period + 1)
    let harmonic = 1
    const trace = new Float32Array(period)
    let norm = 0
    for (let octave = 0; octave < 6; octave++) {
      while (harmonic <= 2 ** octave) {
        const at = 2 * (i * 32 + harmonic - 1)
        const tilt = harmonic ** (0.86 * (amount - 0.65))
        const weight = captured ? captured[at + 1]! * tilt : partial(bank, i / slices, harmonic, amount)
        const cosine = captured ? captured[at]! * tilt : 0
        norm += weight * weight + cosine * cosine
        for (let j = 0; j < period; j++)
          trace[j] =
            trace[j]! + weight * cycle[(j * harmonic) & 255]! + cosine * cycle[(j * harmonic + 64) & 255]!
        harmonic++
      }
      const gain = 0.76 / Math.sqrt(norm)
      const offset = start + octave * length
      for (let j = 0; j <= period; j++) data[offset + j] = trace[j & 255]! * gain
    }
  }
  function look(offset: number, u: number, v: number) {
    const next = offset + period + 1
    return lin(lin(data[offset]!, data[offset + 1]!, u), lin(data[next]!, data[next + 1]!, u), v)
  }
  return (position: number, wave: number, budget: number) => {
    const x = position * period
    const y = wave * slices
    const row = Math.min(slices - 1, Math.floor(y))
    const index = row * (period + 1) + Math.floor(x)
    const u = x - Math.floor(x),
      v = y - row
    const level = clamp(Math.log2(budget), 0, 6)
    if (level <= 1) return clamp((budget - 1) * 4) * look(index, u, v)
    const band = Math.floor(level) - 1
    const base = index + band * length
    const lower = look(base, u, v)
    if (band === 5) return lower
    return lin(lower, look(base + length, u, v), level - band - 1)
  }
}

// One cycle of windowed excitation, then a fractional delay loop. Subtract
// the low-pass group delay from the read distance to track pitch as it bends.
function stringVoice(rate: number, damping: number, strike: number, seed: number) {
  const ring = new Float32Array(Math.ceil(rate / 4) + 4)
  const rnd = random(seed)
  const pole = 0.1 + damping * 0.39
  const loss = 2.2 + 25 * damping ** 2
  let cursor = 0,
    phase = 0,
    last = 0,
    prevNoise = 0
  return (hz: number) => {
    const pitch = clamp(hz, 4, rate * 0.43)
    const samples = rate / pitch
    let read = cursor - samples + pole
    if (read < 0) read += ring.length
    const i = Math.floor(read)
    const tap = lin(ring[i]!, ring[(i + 1) % ring.length]!, read - i)
    let sample = lin(tap, last, pole) * Math.exp(-loss / pitch)
    last = tap
    if (phase < 1) {
      const noise = rnd() * 2 - 1
      prevNoise = lin(prevNoise, noise, 0.24 + strike * 0.72)
      sample +=
        Math.sin(tau * phase) * 0.66 +
        (prevNoise * 1.4 + 0.3 * Math.sin(3 * tau * phase)) * strike * Math.sin(Math.PI * phase)
      phase += 1 / samples
    }
    ring[cursor] = sample
    if (++cursor === ring.length) cursor = 0
    return sample
  }
}

function filter(mode: number, damping: number) {
  let s1 = 0,
    s2 = 0
  return (input: number, g: number) => {
    const band = (s1 + g * (input - s2)) / (1 + g * (damping + g))
    const low = s2 + g * band
    s1 = 2 * band - s1
    s2 = 2 * low - s2
    const high = input - damping * band - low
    return mode === 0 ? low : mode === 1 ? band : mode === 2 ? high : low + high
  }
}

function gates(hits: Hit[], priorityMode: number, framesPerStep: number) {
  const times = [...new Set(hits.flatMap(h => [h.at, h.at + h.length]))].sort((a, b) => a - b)
  const events: { sample: number; key: Hit | undefined; joined: boolean }[] = []
  let previous: Hit | undefined
  for (const at of times) {
    const key = priority(
      hits.filter(h => h.at <= at && h.at + h.length > at),
      priorityMode,
    )
    if (key === previous) continue
    const joined = !!previous && !!key && key.at < previous.at + previous.length
    events.push({ sample: Math.round(at * framesPerStep), key, joined })
    previous = key
  }
  return events
}

function render(p: Patch, f: AudioFrame) {
  const hits = keys(p, f, midiInput(p, f)).sort((a, b) => a.at - b.at)
  if (!f.opening) return synth(p, f, hits)
  // Keep the voice, delay and hall running across the first downbeat.
  const n = f.left.length
  const left = new Float32Array(2 * n)
  const right = new Float32Array(2 * n)
  const next = hits.map(h => ({ ...h, at: h.at + f.length }))
  synth(p, { ...f, left, right }, hits.concat(next))
  const fade = Math.min(n, Math.round(f.rate * 0.008))
  for (const [side, data] of [
    ['left', left],
    ['right', right],
  ] as const) {
    f.opening[side].set(data.subarray(0, n))
    const pass = f[side]
    pass.set(data.subarray(n))
    // Revisit the first pass's outgoing waveform at the subsequent wrap.
    for (let i = n - fade; i < n; i++) {
      const u = (n - i - 1) / fade
      pass[i] = lin(data[i]!, pass[i]!, u * u * (3 - 2 * u))
    }
  }
}

function synth(p: Patch, f: AudioFrame, hits: Hit[]) {
  const { left, right, root, rate, tempo } = f
  left.fill(0)
  right.fill(0)
  const frameStep = (15 * rate) / tempo
  if (!hits.length) return
  const wavePhase = lfo(p, 'wave', rate)
  const events = gates(hits, p.priority!, frameStep)
  const a = makeTable(p.bankA!, percentage(p.brightA!))
  const b = makeTable(p.bankB!, percentage(p.brightB!))
  const tuneA = 2 ** ((p.coarseA! + p.fineA! / 100) / 12)
  const tuneB = 2 ** ((p.coarseB! + p.fineB! / 100) / 12)
  const wire = 2 ** (p.wireTune! / 12)
  const amountA = 0.79 * percentage(p.fmA!),
    amountB = 0.79 * percentage(p.fmB!)
  const weightA = percentage(p.levelA!),
    weightB = percentage(p.levelB!)
  const silkLevel = percentage(p.stringA!),
    wireLevel = percentage(p.stringB!)
  const spread = 0.46 * percentage(p.spread!)
  const damping = 1.92 - 1.79 * percentage(p.resonance!)
  const leftFilter = filter(p.mode!, damping),
    rightFilter = filter(p.mode!, damping)
  const fm = percentage(p.filterFm!) * 2.4
  const bloom = percentage(p.bloom!)
  const rise = 1 - Math.exp(-3000 / (rate * p.attack!))
  const fall = Math.exp(-6900 / (rate * p.tail!))
  const glide = p.glide ? 1 - Math.exp(-4600 / (p.glide * rate)) : 1
  const smooth = 1 - Math.exp(-730 / rate)
  const follow = 1 - Math.exp(-65 / rate)
  const fade = 1 - Math.exp(-1450 / rate)
  let cursor = 0,
    master = 0,
    energy = 0,
    maximum = 0,
    body = 0
  let positionA = 0,
    positionB = 0,
    carrierA = 0,
    carrierB = 0
  let tone = 0,
    velocity = 0,
    pitch = 0,
    bend = 0,
    slide = 0,
    breath = 0
  let enter = 1,
    la = 0,
    ra = 0,
    outL = 0,
    outR = 0
  let silk: ReturnType<typeof stringVoice> | undefined
  let steel: ReturnType<typeof stringVoice> | undefined
  let held: Hit | undefined
  for (let i = 0; i < left.length; i++) {
    while (cursor < events.length && events[cursor]!.sample <= i) {
      const event = events[cursor++]!
      held = event.key
      if (!held) continue
      if (!event.joined || !p.legato) {
        const seed = (p.seed! * 197 + Math.round(held.at * 8573) + held.note * 811) | 0
        silk = stringVoice(rate, percentage(p.damping!), percentage(p.strike!), seed)
        steel = stringVoice(rate, percentage(p.damping!) * 0.76, percentage(p.strike!), seed ^ 0x4c19)
        enter = master = energy = maximum = body = 0
        la = outL
        ra = outR
        velocity = held.velocity / 127
        if (!event.joined) pitch = held.note
      }
      bend = expression(held, 'bend', i / frameStep)
      slide = (expression(held, 'timbre', i / frameStep) - 64) / 180
      breath = expression(held, 'pressure', i / frameStep) / 127
    }
    if (!silk || !steel || (!held && master < 0.000005)) continue
    if (held) {
      pitch += (held.note - pitch) * glide
      velocity += (held.velocity / 127 - velocity) * smooth
      if ((i & 7) === 0) {
        bend = expression(held, 'bend', i / frameStep)
        slide = (expression(held, 'timbre', i / frameStep) - 64) / 180
        breath = expression(held, 'pressure', i / frameStep) / 127
      }
      master += (1 - master) * fade
      body += (1 - body) * rise
    } else {
      master *= fall
    }
    // Note priority uses the raw key. Glide and bend affect only sounding pitch.
    const hz = root * 2 ** ((pitch + (clamp(bend, -2, 2) * p.bendRange!) / 2 - 69) / 12)
    const s = silk(hz) * silkLevel * clamp((0.46 - hz / rate) * 14)
    const w = steel(hz * wire) * wireLevel * clamp((0.46 - (hz * wire) / rate) * 14)
    energy += (s * s + w * w - energy) * follow
    maximum = Math.max(energy, maximum)
    const bodyLevel = body * (1 - bloom * Math.sqrt(energy / (maximum + 1e-8)))
    const wave = triangle(wavePhase(i))
    const da = (hz * tuneA) / rate,
      db = (hz * tuneB) / rate
    const modA = Math.sin(tau * carrierA),
      modB = Math.sin(tau * carrierB) * clamp((0.46 - db) * 14)
    const fmA = amountA * clamp((0.45 - db - da) * 5)
    const fmB = amountB * clamp((0.45 - da - db) * 5)
    const azure = a(positionA, scan(p, 'A', wave, slide), 0.47 / (da * (1 + fmA))) * weightA
    const iris = b(positionB, scan(p, 'B', wave, slide), 0.47 / (db * (1 + fmB))) * weightB
    carrierA = wrap(carrierA + da)
    carrierB = wrap(carrierB + db)
    positionA = wrap(positionA + da * (1 + modB * fmA))
    positionB = wrap(positionB + db * (1 + modA * fmB))
    const east = azure * bodyLevel + 1.25 * w,
      west = iris * bodyLevel + 1.25 * s
    const mid = (east + west) * 0.5,
      side = (east - west) * spread
    const cutoff = p.cutoff! * 2 ** (fm * modB + 2.5 * percentage(p.contour!) * wave + breath)
    tone = lin(tone, clamp(cutoff, 30, rate * 0.42), smooth)
    const g = Math.tan((Math.PI * tone) / rate)
    const amp = master * velocity * (0.61 + 0.16 * breath)
    enter += (1 - enter) * fade
    outL = lin(la, (mid + side) * amp, enter)
    outR = lin(ra, (mid - side) * amp, enter)
    left[i] = leftFilter(outL, g)
    right[i] = rightFilter(outR, g)
  }
  if (p.echo) delay(p, f, events, frameStep)
  if (p.room) hall(p, f)
  for (let i = 0; i < left.length; i++) {
    left[i] = Math.tanh(left[i]!)
    right[i] = Math.tanh(right[i]!)
  }
}

function readLine(line: Float32Array, cursor: number, delay: number) {
  const x = cursor - delay
  const point = x < 0 ? x + line.length : x
  const base = Math.floor(point)
  return lin(line[base]!, line[(base + 1) % line.length]!, point - base)
}

function returnFilter(p: Patch, rate: number) {
  const low = 1 - Math.exp((-tau * p.lowpass!) / rate)
  const high = 1 - Math.exp((-tau * p.highpass!) / rate)
  let bass = 0,
    top = 0
  return (v: number) => {
    bass += high * (v - bass)
    top += low * (v - bass - top)
    return top
  }
}

function delay(p: Patch, f: AudioFrame, events: ReturnType<typeof gates>, frameStep: number) {
  const { rate, left, right } = f
  const capacity = p.sync === 2 ? left.length : Math.ceil(Math.max(1.6 * rate, 8 * frameStep + 0.1 * rate))
  const length = Math.min(left.length, capacity) + 4
  const l = new Float32Array(length),
    r = new Float32Array(length)
  const filterL = returnFilter(p, rate),
    filterR = returnFilter(p, rate)
  const mix = percentage(p.echo!),
    feedback = percentage(p.feedback!)
  const echoPhase = lfo(p, 'echo', rate)
  const drift = (p.drift! * rate) / 1000
  const hop = Math.max(8, Math.round(rate * 0.022))
  const slew = 1 - Math.exp(-48 / rate)
  let time = p.sync === 1 ? frameStep * divisions[p.beat!]! : (rate * p.time!) / 1000
  let position = 0,
    slide = 0,
    old = 0,
    next = 0,
    event = 0
  for (let i = 0; i < left.length; i++) {
    while (p.sync === 2 && event < events.length && events[event]!.sample <= i) {
      const key = events[event++]!.key
      if (key) time = key.length * frameStep
    }
    const target = clamp(time + drift * Math.sin(tau * echoPhase(i)), 2, length - 2)
    if (i === 0) slide = old = next = target
    // The moving head bends pitch. Grain uses two fixed-distance heads
    // and complementary Hann windows so neither reader changes speed.
    let dl: number, dr: number
    if (p.grain) {
      if (i % hop === 0) {
        old = next
        next = target
      }
      const u = (1 - Math.cos(Math.PI * ((i % hop) / hop))) / 2
      dl = lin(readLine(l, position, old), readLine(l, position, next), u)
      dr = lin(readLine(r, position, old), readLine(r, position, next), u)
    } else {
      slide += (target - slide) * slew
      dl = readLine(l, position, slide)
      dr = readLine(r, position, slide)
    }
    const wetL = filterL(dl),
      wetR = filterR(dr)
    const dryL = left[i]!,
      dryR = right[i]!
    l[position] = p.pong ? (dryL + dryR) * 0.5 + feedback * wetR : dryL + feedback * wetL
    r[position] = p.pong ? feedback * wetL : dryR + feedback * wetR
    left[i] = lin(dryL, wetL, mix)
    right[i] = lin(dryR, wetR, mix)
    if (++position === length) position = 0
  }
}

// Eight incommensurate paths with an orthogonal Householder reflection.
// A signed second bus changes the absorption, independent of delay drift.
function hall(p: Patch, f: AudioFrame) {
  const { rate, left, right } = f
  const scale = (rate * (0.45 + 1.35 * percentage(p.size!))) / 1000
  const periods = [19.9, 23.3, 29.9, 31.3, 37.9, 41.9, 43.7, 47.3].map(n => n * scale)
  const length = Math.ceil(48 * scale + 0.003 * rate) + 4
  const paths = periods.map(() => new Float32Array(length))
  // Even paths take the left input and odd ones the right. The first four go to
  // the left ear and the last four to the right, so each ear hears both inputs.
  // Two paths take the input upside down, which keeps one resonance from standing out.
  const inputs = periods.map((_, j) => ((j & 3) === 1 ? -0.39 : 0.39))
  const gain = periods.map(n => 10 ** ((-3 * n) / (rate * p.decay!)))
  const memory = new Float64Array(8)
  const wet = percentage(p.room!),
    drift = 0.0026 * rate * percentage(p.diffuse!)
  const taps = new Float64Array(8)
  const deltas = new Float64Array(8)
  const roomPhase = lfo(p, 'room', rate)
  const wavePhase = lfo(p, 'wave', rate)
  let position = 0,
    tone = 0
  for (let i = 0; i < left.length; i++) {
    if (!(i & 15)) {
      const mod = roomPhase(i + 16) * tau
      const cross = triangle(wavePhase(i)) * percentage(p.animate!)
      tone = clamp(0.96 - 0.86 * percentage(p.shade!) + 0.4 * cross, 0.06, 1)
      for (let j = 0; j < 8; j++) {
        if (!i) taps[j] = periods[j]! + drift * Math.sin(tau * roomPhase(0) + j * 2.4)
        const next = periods[j]! + drift * Math.sin(mod + j * 2.4)
        deltas[j] = (next - taps[j]!) / 16
      }
    }
    let sum = 0,
      l = 0,
      r = 0
    for (let j = 0; j < 8; j++) {
      const v = readLine(paths[j]!, position, taps[j]!)
      taps[j] = taps[j]! + deltas[j]!
      const filtered = lin(memory[j]!, v, tone)
      memory[j] = filtered
      sum += filtered
      if (j & 4) r += v
      else l += v
    }
    for (let j = 0; j < 8; j++) {
      const dry = j & 1 ? right[i]! : left[i]!
      paths[j]![position] = dry * inputs[j]! + (memory[j]! - sum / 4) * gain[j]!
    }
    left[i] = lin(left[i]!, l * 0.54, wet)
    right[i] = lin(right[i]!, r * 0.54, wet)
    if (++position === length) position = 0
  }
}

const pages: [string, string[]][] = [
  ['Mixer', ['levelA', 'levelB', 'stringA', 'stringB', 'bloom', 'spread', 'echo', 'room']],
  ['Tables', ['coarseA', 'fineA', 'brightA', 'fmA', 'scanA', 'coarseB', 'fineB', 'brightB', 'fmB', 'scanB']],
  ['Strings', ['strike', 'damping', 'wireTune', 'attack', 'tail', 'glide']],
  ['Filter', ['mode', 'cutoff', 'resonance', 'filterFm', 'contour']],
  ['Notes', ['mute', 'low', 'high', 'priority', 'legato', 'bendRange']],
  ['Stream', ['play', 'override', 'keyNote', 'scale', 'step', 'chance', 'reach', 'gate', 'seed']],
  ['Motion', ['waveRate', 'wavePhase', 'echoRate', 'echoPhase', 'roomRate', 'roomPhase']],
  ['Echo', ['sync', 'time', 'beat', 'grain', 'pong', 'drift', 'feedback', 'highpass', 'lowpass']],
  ['Hall', ['size', 'decay', 'shade', 'diffuse', 'animate']],
]

function selectPage(e: Event) {
  const tab = e.currentTarget as HTMLButtonElement
  const face = tab.closest('.sv-panel')
  if (!face) return
  for (const t of face.querySelectorAll('.sv-tabs button')) t.setAttribute('aria-pressed', String(t === tab))
  for (const page of face.querySelectorAll<HTMLElement>('.sv-page'))
    page.hidden = tab.dataset.sv !== page.dataset.sv
}

function rotary({ html, patch: p, change, illustratedDial }: Face, key: string) {
  const d = fields.get(key)!
  const v = p[key]!
  const name = 'Spectra Veil ' + d.label
  const update = (e: Event) => change({ [key]: Number((e.currentTarget as HTMLInputElement).value) })
  const color = key.endsWith('B') || key.startsWith('room') || key === 'diffuse' ? '#e2bfff' : '#8effe5'
  const percent = clamp((v - d.min) / (d.max - d.min))
  const text = String(Number(v.toFixed(4))) + (d.unit || '')
  return html`<label class="sv-dial" style=${`--sv-color:${color};--sv-angle:${percent * 270 - 135}deg`}>
    <span>${d.label}</span>
    ${
      d.choices
        ? (illustratedDial?.(d, v, n => change({ [key]: n }), name) ??
          choiceMenu(html, { ...d, label: name }, v, n => change({ [key]: n })))
        : html`<span class="sv-cap"><i></i></span><output>${text}</output>
      <input type="range" aria-label=${name} aria-valuetext=${text} data-response="dial" data-knob-unit=${d.unit ?? ''} min=${d.min} max=${d.max}
        step=${d.step} .value=${String(v)} @input=${update}>`
    }
  </label>`
}

function terrain(state: Face, id: string, modulation: number, slide: number) {
  const { html, svg, patch: p, change } = state
  const bank = p['bank' + id]!
  const wave = scan(p, id, modulation, slide)
  const lane = id === 'A' ? 'Azure' : 'Iris'
  const points = 80
  // Reconstruct the same 13 frames as the oscillator, at full bandwidth.
  const table = makeTable(bank, percentage(p['bright' + id]!))
  function trace(depth: number) {
    const x = 100 - depth * 87
    const y = 38 + depth * 96
    return Array.from({ length: points + 1 }, (_, j) => {
      const v = table(wrap(j / points), depth, 64)
      return [x + (268 * j) / points, y - 24 * clamp(v, -1.45, 1.45)] as const
    })
  }
  const path = (line: ReturnType<typeof trace>) =>
    line.map(([x, y], i) => (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1)).join('')
  const live = trace(wave)
  const surface = Array.from({ length: slices + 1 }, (_, i) => trace(i / slices))
  const pick = (e: MouseEvent) => {
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
    const pointer = (e.clientY - rect.top) / rect.height
    const offset = p['scan' + id]! * modulation + slide * 100
    change({ ['wave' + id]: Math.round(clamp(((pointer * 186 - 38) * 100) / 96 - offset, 0, 100)) })
  }
  return html`<div class=${`sv-tank sv-${id}`}>
    <div class="sv-bank"><strong>${lane}</strong>
      ${choiceMenu(html, { label: lane + ' table', choices: banks }, bank, n => change({ ['bank' + id]: n }))}
      <output>${(wave * 100).toFixed(1)}%</output>
    </div>
    <div class="sv-screen" @click=${pick}>
      <svg role="img" aria-label=${lane + ' live wave in ' + banks[bank]} viewBox="0 0 380 186" preserveAspectRatio="none">
        <g stroke="currentColor" fill="none" stroke-width="0.6" opacity="0.47">
          ${Array.from({ length: 9 }, (_, j) => svg`<path d=${`M ${100 + j * 33.5} 38l-87 96v46`}/>`)}
        </g>
        <g fill="none" stroke="currentColor">
          ${surface.map((line, i) => {
            const edge = path(line)
            return svg`<path d=${edge + 'v18h-268Z'} fill="#04172a" fill-opacity=".42" stroke="none"/>
              <path stroke-width=${0.8 + i / 24} stroke-opacity=${0.45 + i / 23} d=${edge}/>`
          })}
        </g>
        <path d=${surface[slices]!.map(([x, y], j) => `M${x.toFixed(1)} ${y.toFixed(1)}V${168 + ((j * 81) % 19)}`).join('')}
          stroke="currentColor" stroke-width="1.5" opacity=".38"/>
        <path d=${path(live)} class="sv-glint" stroke="#f2ffff" stroke-width="2.6" fill="none" stroke-linecap="round" />
        <circle cx=${live[0]![0]} cy=${live[0]![1]} r="4.3" fill="white"/>
        <path d="M8 24V8H24M355 8H372V24M8 162v16h16M355 178H372V162" fill="none" stroke="currentColor"/>
      </svg>
    </div>
    <label class="sv-rail">Wave
      <input type="range" min="0" max="100" step="1" aria-label=${lane + ' wave'} .value=${String(p['wave' + id]!)}
        @input=${(e: Event) => change({ ['wave' + id]: Number((e.currentTarget as HTMLInputElement).value) })}>
      <output>${p['wave' + id]}%</output>
    </label>
  </div>`
}

function freeze({ patch: p, html, change, tick, tempo, now }: Face, id: string, label: string) {
  const held = !!p[id + 'Hold']
  const u = phase(p, id, (tick * 15) / tempo)
  const amount = id === 'wave' ? triangle(u) : Math.sin(tau * u)
  const toggle = () => {
    const seconds = (Math.max(0, now?.() ?? tick) * 15) / tempo
    const next = held ? wrap(p[id + 'Phase']! - seconds * p[id + 'Rate']!) : phase(p, id, seconds)
    change({ [id + 'Hold']: Number(!held), [id + 'Phase']: Number(next.toFixed(4)) })
  }
  return html`<button type="button" aria-pressed=${String(held)} @click=${toggle} aria-label=${'Hold ' + label + ' modulation'}>
    <span>${label} ${held ? 'held' : 'hold'}</span>
    <i style=${`--sv-led:${(amount + 1) * 49}%`}></i>
  </button>`
}

function face(state: Face) {
  const { html, svg, patch: p, tick, tempo, length, change } = state
  const midi = midiInput(p, state)
  const pool = keys(p, state, midi).sort((a, b) => a.at - b.at)
  const note = priority(
    pool.filter(h => h.at <= tick && h.at + h.length > tick),
    p.priority!,
  )
  const modulation = triangle(phase(p, 'wave', (tick * 15) / tempo))
  const slide = note ? (expression(note, 'timbre', tick) - 64) / 180 : 0
  const activity = p.mute ? 'MUTE' : midi ? 'MIDI' : ['MIDI', 'STREAM', 'HOLD'][p.play!]
  const pitch = note
    ? ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'][note.note % 12]! +
      String(Math.floor(note.note / 12) - 1)
    : '––'
  const center = pool.length ? pool[0]!.note : 64
  return html`<style>
    .sv-panel {
      --sv-color:#86ffea;
      container-type:inline-size;
      padding:clamp(5px,1cqi,12px);
      background:
        linear-gradient(100deg,#36d8d92b,transparent 35%,#0002 47%,#ad76ff25),
        repeating-linear-gradient(#fff1 0 1px,transparent 1px 3px),
        linear-gradient(#607582 0%,#142630 9%,#1b263b 85%,#0b1120 99%);
      border:1px solid #719499;
      border-radius:16px;
      box-shadow:inset 0 2px 1px #dcffff63,inset 0 -3px 3px #000b,0 4px 9px #0007;
      color:#ebffff;
      font:600 12px/1.2 system-ui,sans-serif;
    }
    .sv-panel * {box-sizing:border-box;min-width:0}
    .sv-panel output {font:600 12px/1.2 ui-monospace,monospace;color:var(--sv-color);font-variant-numeric:tabular-nums}
    .sv-panel button,.sv-panel :is(select, music-dropdown) {
      padding:4px 6px;
      border:1px solid #060c1b;
      min-height:33px;
      color:#f4ffff;
      border-radius:6px;
      box-shadow:inset 0 1px 1px #fff5,inset 0 -2px 2px #0006,0 1px 1px #c6eaff33;
      background:linear-gradient(180deg,#52667b 0%,#334256 47%,#182238 51%,#293345 95%);
      font:600 12px/1.2 system-ui,sans-serif
    }
    .sv-panel option {background:#0b1b29}
    .sv-panel button[aria-pressed=true] {
      color:#f1fffc;border-color:#7eead1;
      background:linear-gradient(180deg,#36a7a9,#1e656d 47%,#0a454d 50%,#145865);
      text-shadow:0 1px 2px #00141f;
      box-shadow:0 0 7px #54f1ff66,inset 0 1px 1px #faffff66
    }
    .sv-panel button:hover,.sv-panel :is(select, music-dropdown):hover {border-color:#b3fff0}
    .sv-glass {display:grid;grid-template-columns:1fr 1fr;gap:8px}
    .sv-tank {
      border-radius:12px;overflow:hidden;border:1px solid #060b19;
      box-shadow:0 1px 1px #cfffff66,0 -1px 2px #030818;
      background:#081622;
    }
    .sv-B {--sv-color:#deb4ff}
    .sv-bank,.sv-rail {display:grid;align-items:center;gap:6px;grid-template-columns:auto 1fr 6ch;padding:4px 8px}
    .sv-bank {
      background:linear-gradient(180deg,#c2f9ff25,#c3ffff08 49%,#010f1f4f 50%,#acffff15);
      border-bottom:1px solid #111a27;
    }
    .sv-bank strong {
      color:var(--sv-color);font:italic 900 16px Arial,sans-serif;
      text-transform:uppercase;letter-spacing:.03em;text-shadow:0 0 7px color-mix(in srgb,var(--sv-color),transparent 50%)
    }
    .sv-bank output,.sv-rail output {text-align:right}
    .sv-bank :is(select, music-dropdown) {background:#041222;border-color:#436272;color:var(--sv-color)}
    .sv-screen {
      position:relative;cursor:crosshair;isolation:isolate;
      background:linear-gradient(180deg,#0715238c,#071424ba),var(--cascade) center 43% / cover;
      box-shadow:inset 0 0 17px #000a;
      color:var(--sv-color);
    }
    .sv-screen::before,.sv-screen::after {
      content:"";position:absolute;inset:0;pointer-events:none;
      background:linear-gradient(116deg,#ffffff38,transparent 35% 67%,#ffffff0e 67.5% 79%,transparent 79.5%),
        repeating-linear-gradient(0deg,#0002 0 1px,transparent 1px 3px);
    }
    .sv-screen::before {
      background:radial-gradient(ellipse at 58% 12%,color-mix(in srgb,var(--sv-color),transparent 63%),#01162238 76%);
      mix-blend-mode:screen
    }
    .sv-screen svg {display:block;position:relative;width:100%;height:clamp(124px,23cqi,222px)}
    .sv-glint {filter:drop-shadow(0 0 2px currentColor) drop-shadow(0 0 5px currentColor)}
    .sv-rail {grid-template-columns:auto 1fr 4.5ch;padding-block:1px;border-top:1px solid #6b93ba6b}
    .sv-rail input {cursor:ew-resize;width:100%;margin:0;appearance:none;height:33px;background:none}
    .sv-rail input::-webkit-slider-runnable-track {height:6px;background:linear-gradient(#010408,#284154);border-radius:6px;box-shadow:0 1px #7895a9}
    .sv-rail input::-webkit-slider-thumb {
      appearance:none;width:24px;height:20px;margin-top:-7px;border:1px solid #121924;border-radius:4px;
      background:linear-gradient(90deg,#445461,#c2dbe0 35%,#203c4a 42%,var(--sv-color) 47% 53%,#193843 58%,#d0e6ed 66%,#4e5a68);
      box-shadow:0 2px 4px black,0 0 6px color-mix(in srgb,var(--sv-color),transparent 64%)
    }
    .sv-latch {display:grid;grid-template-columns:repeat(3,1fr);gap:5px}
    .sv-latch button {font-size:11px;min-height:40px;padding-inline:1px}
    .sv-latch i {
      display:block;height:5px;margin:5px 6px 0;position:relative;
      border-radius:4px;background:repeating-linear-gradient(90deg,#000c 0 1px,#172734 1px 6px)
    }
    .sv-latch i::before {content:"";position:absolute;inset:0 auto 0 var(--sv-led);background:#9dfff2;width:4px;box-shadow:0 0 6px #56edff}
    .sv-latch [aria-pressed=true] i::before {background:#ffebae;box-shadow:0 0 6px #ff9f37}
    .sv-link {display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-block:8px}
    .sv-keys {
      display:grid;grid-template-columns:auto 1fr auto;gap:5px;align-items:center;
      color:#d2efff;padding:2px 4px 2px 8px;background:#040e1b;
      border-radius:6px;box-shadow:inset 0 2px 2px #000,0 1px #b3efff66;
    }
    .sv-keys output {font-size:11px}
    .sv-keys svg {width:100%;height:32px}
    .sv-keys button {font-size:11px}
    .sv-tabs {display:grid;grid-template-columns:repeat(9,1fr);gap:2px}
    .sv-tabs button {padding:5px 1px;font-size:11px}
    .sv-page {
      display:grid;grid-template-columns:repeat(var(--sv-cols),minmax(0,1fr));gap:4px;
      margin-top:6px;padding:6px;
      background:linear-gradient(#111c2e,#162330 73%,#0b111a);
      border:1px solid #010a14;border-radius:10px;box-shadow:inset 0 2px 4px #000a,0 1px #ffffff33
    }
    .sv-page[hidden] {display:none}
    .sv-dial {
      position:relative;display:grid;grid-template-rows:auto 1fr auto;place-items:center;
      font-size:11px;text-align:center;gap:4px;padding:4px 2px;
      background:linear-gradient(transparent,#677e9926);border-radius:6px
    }
    .sv-dial > span:first-child {min-height:2.4em;display:grid;align-items:center}
    .sv-dial :is(select, music-dropdown) {align-self:center;width:100%;grid-row:2/4;padding-inline:2px;font-size:11px}
    .sv-dial input {cursor:ew-resize;position:absolute;inset:0;opacity:0;width:100%;height:100%;margin:0}
    .sv-dial:focus-within {outline:2px solid #fcdf97}
    .sv-cap {
      display:grid;place-items:center;position:relative;margin:1px;
      width:50px;aspect-ratio:1;border-radius:50%;
      background:repeating-conic-gradient(from -135deg,#0b1821 0 2deg,transparent 2deg 15deg),
        conic-gradient(from -135deg,var(--sv-color) calc(var(--sv-angle) + 135deg),#455060 0 270deg,transparent 271deg);
      box-shadow:inset 0 1px 2px #0007
    }
    .sv-cap::before {
      content:"";position:absolute;inset:4px;border-radius:50%;border:2px solid #050b16;
      background:radial-gradient(circle at 39% 22%,#d4f4ff75,transparent 58%),conic-gradient(#526d7b,#1d3646,#47556b,#131b2d,#23374b,#849bad,#526d7b);
      box-shadow:inset 0 2px 1px #fff8,inset 0 -2px 2px #000a,1px 3px 6px #000c
    }
    .sv-cap i {
      display:block;position:absolute;inset:8px;border-radius:50%;transform:rotate(var(--sv-angle));
      background:radial-gradient(#32435b 5%,#192434 66%,#42566c 71%);
      box-shadow:0 0 0 1px #0006
    }
    .sv-cap i::before {content:"";position:absolute;inset:0 46% 61%;border-radius:3px;background:var(--sv-color);box-shadow:0 0 5px var(--sv-color)}
    .sv-dial output {font-size:11px;padding:2px 0;width:100%;background:#050e1a;border-radius:3px;box-shadow:inset 0 1px 2px #0008}
    @container (width < 720px) {
      .sv-page {grid-template-columns:repeat(auto-fit,minmax(81px,1fr))}
    }
    @container (width < 545px) {
      .sv-glass,.sv-link {grid-template-columns:1fr}
      .sv-screen svg {height:clamp(116px,41cqi,168px)}
      .sv-tabs {grid-template-columns:repeat(3,1fr)}
      .sv-page {grid-template-columns:repeat(3,1fr);padding:4px;gap:3px}
      .sv-dial > span:first-child {font-size:11px}
    }
    @container (width < 226px) {
      .sv-page {grid-template-columns:repeat(2,1fr)}
      .sv-latch button {font-size:10px}
      .sv-bank strong {font-size:12px}
    }
  </style>
  <div class="sv-panel">
    <div class="sv-glass">${terrain(state, 'A', modulation, slide)}${terrain(state, 'B', modulation, slide)}</div>
    <div class="sv-link">
      <div class="sv-keys">
        <output>${activity}<br>${pitch} · ${note?.velocity ?? 0}</output>
        <svg viewBox="0 0 200 36" preserveAspectRatio="none" role="img" aria-label="Notes and play position">
          ${pool.map(
            h => svg`<rect x=${(200 * h.at) / length} y=${clamp(16 - (h.note - center), 2, 30)}
            width=${Math.max(1, (h.length * 200) / length - 1)} height="4" rx="1"
            fill=${h === note ? '#adffec' : '#cebaff'} opacity=${0.35 + h.velocity / 200}/>`,
          )}
          <line x1=${(200 * tick) / length} x2=${(200 * tick) / length} y1="0" y2="36" stroke="#ffffff"/>
        </svg>
        <button type="button" aria-label="New pattern and excitation seed"
          @click=${() => change({ seed: 1 + ((p.seed! * 73 + 2791) % 65535) })}>Reseed</button>
      </div>
      <div class="sv-latch">${freeze(state, 'wave', 'Wave')}${freeze(state, 'echo', 'Echo')}${freeze(state, 'room', 'Hall')}</div>
    </div>
    <div class="sv-tabs" role="group" aria-label="Edit section">
      ${pages.map(
        ([name], i) => html`<button type="button" aria-pressed=${String(i === 0)}
        data-sv=${name} @click=${selectPage}>${name}</button>`,
      )}
    </div>
    ${pages.map(
      ([name, keys], i) => html`<div class="sv-page" data-sv=${name}
      ?hidden=${i !== 0} style=${`--sv-cols:${keys.length === 10 ? 5 : keys.length}`}>
        ${keys.map(key => rotary(state, key))}
      </div>`,
    )}
  </div>`
}

export const device: Device = {
  id: 'spectraveil',
  title: 'Spectra Veil',
  kind: 'instrument',
  rings: true,
  accent: '#85ffe3',
  surface: '#111c32',
  help: 'Two strings bloom into moving wavetables. Tap either landscape to scan it. Stream and Sustain fill an empty channel. Set MIDI override to In range to ignore keys outside the note limits.',
  dials,
  presets: [
    { name: 'Pale current', patch: {} },
    {
      name: 'Cathedral glass',
      patch: {
        play: 2,
        keyNote: 45,
        bankA: 9,
        bankB: 11,
        waveRate: 0.15,
        scanA: 49,
        scanB: -53,
        attack: 720,
        bloom: 87,
        room: 52,
        decay: 9.5,
        size: 92,
        animate: 69,
        diffuse: 92,
        wireTune: 12,
        fineB: -23,
        levelB: 71,
        contour: 51,
        filterFm: 2,
        cutoff: 2900,
      },
    },
    {
      name: 'Short circuit',
      patch: {
        bankA: 10,
        bankB: 7,
        coarseB: -12,
        fmA: 78,
        fmB: 32,
        brightA: 84,
        glide: 0,
        attack: 3,
        tail: 127,
        mode: 1,
        resonance: 56,
        cutoff: 1350,
        contour: 83,
        step: 1,
        chance: 74,
        seed: 1204,
        gate: 48,
        room: 8,
        sync: 1,
        beat: 2,
        echo: 29,
      },
    },
    {
      name: 'Copper frets',
      patch: {
        levelA: 10,
        levelB: 8,
        wireTune: 12,
        stringA: 87,
        stringB: 94,
        damping: 21,
        strike: 96,
        tail: 485,
        cutoff: 9800,
        gate: 78,
        step: 3,
        chance: 93,
        seed: 8151,
        keyNote: 58,
        scale: 1,
        grain: 1,
        sync: 2,
        feedback: 48,
        echo: 23,
        room: 19,
        decay: 2.5,
      },
    },
    {
      name: 'Ice core bass',
      patch: {
        bankA: 7,
        bankB: 10,
        coarseA: -12,
        coarseB: 0,
        fineB: 0,
        brightA: 98,
        waveB: 22,
        stringB: 0,
        stringA: 31,
        attack: 5,
        keyNote: 40,
        reach: 2,
        step: 3,
        gate: 139,
        priority: 1,
        glide: 135,
        cutoff: 480,
        resonance: 64,
        filterFm: 15,
        contour: 63,
        echo: 7,
        room: 3,
      },
    },
    {
      name: 'Night semaphore',
      patch: {
        bankA: 11,
        bankB: 9,
        waveA: 19,
        waveB: 42,
        coarseB: 19,
        fmB: 49,
        wireTune: -12,
        keyNote: 64,
        step: 4,
        chance: 57,
        gate: 33,
        seed: 310,
        scale: 3,
        tail: 830,
        echo: 49,
        sync: 1,
        beat: 4,
        feedback: 73,
        grain: 1,
        drift: 37,
        echoRate: 0.41,
        room: 22,
      },
    },
    {
      name: 'Pollen',
      patch: {
        bankA: 6,
        bankB: 11,
        coarseB: 7,
        fineA: -12,
        fineB: 15,
        attack: 231,
        glide: 215,
        stringA: 31,
        stringB: 35,
        mode: 3,
        resonance: 43,
        fmA: 2,
        fmB: 7,
        contour: 67,
        gate: 160,
        keyNote: 57,
        step: 5,
        scale: 1,
        room: 39,
        decay: 6.8,
        shade: 73,
        waveRate: 0.24,
      },
    },
    {
      name: 'Violet squall',
      patch: {
        bankA: 10,
        bankB: 8,
        levelA: 59,
        levelB: 86,
        coarseB: -5,
        fmA: 21,
        fmB: 83,
        keyNote: 48,
        reach: 9,
        seed: 2406,
        scale: 2,
        step: 2,
        gate: 59,
        legato: 0,
        contour: -55,
        filterFm: 37,
        waveRate: 2.69,
        echoRate: 1.27,
        roomRate: 0.59,
        drift: 17,
        feedback: 57,
        echo: 38,
        room: 27,
        sync: 1,
        beat: 1,
      },
    },
  ],
  continuous: p => !!p.play && !p.mute,
  render,
  face,
}
