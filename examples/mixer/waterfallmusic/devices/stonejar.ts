import { recording, readTake } from '@waterfallmusic/sdk/devices/tape'
import type { AudioFrame, Device, Dial, Face, Hit, Patch, Score } from '@waterfallmusic/sdk/devices/types'

// Each struck body has three inharmonic partials above its fundamental.
// The rest of the shape comes from contact noise and mode-specific damping.
const bodies = [
  { name: 'Slate', ink: '#89d9cb', note: 49, ratios: [1.53, 2.83, 4.41], dust: 0.32, ring: 0.57 },
  { name: 'Maple', ink: '#ffc27b', note: 58, ratios: [2.74, 5.3, 7.63], dust: 0.18, ring: 0.36 },
  { name: 'Glass', ink: '#bfe7fc', note: 76, ratios: [1.48, 2.14, 3.63], dust: 0.1, ring: 1.18 },
  { name: 'Hide', ink: '#ed9376', note: 36, ratios: [1.59, 2.13, 2.65], dust: 0.23, ring: 0.74 },
  { name: 'Clay', ink: '#f3c3cb', note: 63, ratios: [1.36, 2.17, 3.42], dust: 0.48, ring: 0.49 },
  { name: 'Bronze', ink: '#ffe49e', note: 69, ratios: [1.87, 2.32, 5.61], dust: 0.64, ring: 1.05 },
]
const shiftKeys = ['slateShift', 'mapleShift', 'glassShift', 'hideShift', 'clayShift', 'bronzeShift']
const filters = ['Low pass', 'High pass', 'Band pass', 'Notch']
const intervals = [0.5, 1, 2, 4]
const traceKeys = ['start', 'rise', 'turn', 'end']
const knob = (key: string, label: string, min: number, max: number, value: number, unit = ''): Dial => ({
  key,
  label,
  min,
  max,
  value,
  unit,
  step: 1,
})
const choice = (key: string, label: string, choices: string[], value = 0): Dial => ({
  key,
  label,
  min: 0,
  max: choices.length - 1,
  choices,
  value,
  step: 1,
})
const dials = [
  choice(
    'material',
    'Material',
    bodies.map(b => b.name),
  ),
  knob('scatter', 'Scatter', 0, 5, 4),
  knob('seed', 'Seed', 1, 999, 117),
  knob('pitch', 'Transpose', -24, 24, 0, 'st'),
  knob('steps', 'Cycle', 1, 16, 16),
  choice('division', 'Pulse', ['1/32', '1/16', '1/8', '1/4'], 1),
  choice('direction', 'Travel', ['Forward', 'Reverse', 'Bounce']),
  knob('offset', 'Rotate', 0, 15, 0),
  { ...knob('strikes', 'Strike bits', 0, 65535, 0xb56d), advanced: true },
  { ...knob('anchors', 'Anchor bits', 0, 65535, 0x0101), advanced: true },
  choice('placement', 'Shift pulses', ['All', 'Odd', 'Even']),
  ...shiftKeys.map((key, i) => knob(key, bodies[i]!.name + ' shift', -20, 20, 0, '%')),
  knob('attack', 'Attack', 0, 80, 1, 'ms'),
  knob('decay', 'Decay', 10, 800, 164, 'ms'),
  knob('sustain', 'Sustain', 0, 100, 21, '%'),
  knob('release', 'Release', 5, 900, 146, 'ms'),
  knob('grain', 'Contact', 1, 90, 24, 'ms'),
  knob('granules', 'Granules', 0, 100, 0, '%'),
  knob('soften', 'Soften', 0, 100, 31, '%'),
  choice('target', 'Contour', ['Decay', 'Pitch', 'Drive']),
  choice('shape', 'Curve', ['Stepped', 'Linear'], 1),
  knob('start', 'Point A', 0, 100, 70, '%'),
  knob('rise', 'Point B', 0, 100, 12, '%'),
  knob('turn', 'Point C', 0, 100, 92, '%'),
  knob('end', 'Point D', 0, 100, 39, '%'),
  choice('filter', 'Filter', filters),
  knob('cutoff', 'Cutoff', 100, 16000, 9200, 'Hz'),
  knob('repeat', 'Repeat', 0, 80, 18, '%'),
  choice('spacing', 'Echo time', ['1/64', '1/32', '1/16', '3/16', '1/8'], 2),
  knob('space', 'Room', 0, 75, 22, '%'),
  knob('size', 'Size', 1, 100, 43, '%'),
  knob('pan', 'Pan', -100, 100, 0, '%'),
  knob('compress', 'Compress', 0, 100, 24, '%'),
]
const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x))
// Resolve in one place for partial or modulated patches.
function settings(values: Patch): Patch {
  const p: Patch = {}
  for (const d of dials) {
    const x = values[d.key]
    p[d.key] = x !== undefined && Number.isFinite(x) ? clamp(Math.round(x), d.min, d.max) : d.value
  }
  return p
}
function draw(seed: number, step: number) {
  let x = Math.imul(step + 13, 0x7feb352d) ^ Math.imul(seed, 0x9e3779b9)
  x = Math.imul(x ^ (x >>> 16), 0x21f0aaad)
  x = Math.imul(x ^ (x >>> 15), 0x735a2d97)
  return ((x ^ (x >>> 15)) >>> 0) / 4294967296
}
function position(p: Patch, index: number) {
  const n = p.steps!,
    walk = index % Math.max(1, n * 2 - 2)
  const i =
    p.direction === 1
      ? n - 1 - (index % n)
      : p.direction === 2 && walk >= n
        ? 2 * n - 2 - walk
        : p.direction === 2
          ? walk
          : index
  return (i + p.offset!) % n
}
function contour(p: Patch, cell: number) {
  const phase = (4 * cell) / p.steps!,
    a = Math.floor(phase)
  const from = p[traceKeys[a]!]!,
    to = p[traceKeys[(a + 1) % 4]!]!
  return (from + (to - from) * (p.shape ? phase - a : 0)) / 100
}
function material(p: Patch, cell: number, ordinal: number) {
  // Anchors and a zero spread consume no random decisions. Removing a
  // different hit therefore never changes the selection at this time.
  const delta = p.anchors! & (1 << cell) ? 0 : Math.floor(draw(p.seed!, ordinal) * (p.scatter! + 1))
  return (p.material! + delta) % bodies.length
}
// Move individual materials within their host pulse. Pulse numbers on the
// panel start at one. A fifth of a pulse keeps every hit closest to its cell.
function onset(p: Patch, k: number, slot = material(p, position(p, k), k)) {
  const move = !p.placement || p.placement === 1 + (k % 2)
  const offset = move ? p[shiftKeys[slot]!]! * 0.01 : 0
  return Math.max(0, k + offset) * intervals[p.division!]!
}
// Carry the actual cell through timing edits and through joined bars.
type Stone = Hit & { pulse?: number }
function hits(p: Patch, score: Score): Stone[] {
  const notes: Stone[] = []
  const interval = intervals[p.division!]!
  for (let k = 0; k < 48 && k * interval < score.length; k++) {
    const cell = position(p, k)
    if (!(p.strikes! & (1 << cell))) continue
    const slot = material(p, cell, k)
    const at = onset(p, k, slot)
    if (at >= score.length) continue
    const follows = (k + 1) * interval < score.length && p.strikes! & (1 << position(p, k + 1))
    const next = follows ? Math.min(score.length, onset(p, k + 1)) : score.length
    const amount = contour(p, cell)
    const shift = p.target === 1 ? Math.round(24 * amount) - 12 : 0
    const velocity = p.anchors! & (1 << cell) ? 118 : 77 + (cell % 4 === 0 ? 16 : cell % 2 === 0 ? 8 : 0)
    notes.push({
      at,
      length: Math.min(next - at, interval * 0.76),
      note: bodies[slot]!.note + p.pitch! + shift,
      velocity,
      lane: slot,
      pulse: k,
      timbre: slot,
    })
  }
  return notes
}

// A damped modal bank. Recurrences keep expensive functions outside the
// sample loop. Every voice is finite and has its own noise sequence.
function strike(p: Patch, f: AudioFrame, hit: Stone) {
  const { rate, root, left, right } = f
  const interval = intervals[p.division!]!,
    ordinal = hit.pulse ?? Math.round((hit.at % (f.length / (f.bars ?? 1))) / interval),
    cell = position(p, ordinal)
  const slot = hit.lane !== undefined && bodies[hit.lane] ? hit.lane : material(p, cell, ordinal),
    body = bodies[slot]!
  const point = contour(p, cell),
    scale = p.target === 0 ? 0.25 + point * 1.65 : 1
  const hz = root * 2 ** ((hit.note - 69) / 12)
  const start = Math.round((hit.at * rate * 15) / f.tempo)
  const attack = Math.max(1, (p.attack! * rate) / 1000)
  const gate = Math.round((hit.length * rate * 15) / f.tempo)
  const release = Math.round(((p.release! * rate) / 1000) * scale)
  const count = Math.min(left.length - start, gate + release)
  if (count <= 0) return
  const decay = Math.exp(-4 / (rate * 0.001 * p.decay! * scale)),
    sustain = p.sustain! * 0.01
  const drive = p.target === 2 ? 1 + point * 9 : 0
  const modes = [1, ...body.ratios].map((ratio, j) => {
    const phase = (2 * Math.PI * hz * ratio) / rate
    const r = Math.exp(-(3 + j * 1.3) / (rate * 0.001 * p.decay! * scale * body.ring))
    // Suppress modes approaching Nyquist instead of folding them back.
    const amp = clamp((0.96 - phase / Math.PI) * 8, 0, 1) / (1 + j * 0.78)
    return { a: 2 * r * Math.cos(phase), b: r * r, x: 0, y: (-amp * Math.sin(phase)) / r }
  })
  // Only unanchored choices with spread may drift in the stereo field.
  const spread = p.anchors! & (1 << cell) ? 0 : (draw(p.seed! + 19, ordinal) - 0.5) * p.scatter! * 0.15
  const angle =
    (clamp(p.pan! * 0.01 + spread * (1 - Math.abs(p.pan!) * 0.01), -1, 1) * Math.PI) / 4 + Math.PI / 4
  const gain = (0.38 * hit.velocity) / 127,
    l = gain * Math.cos(angle),
    r = gain * Math.sin(angle)
  const contactSound = recording([8, 1, 12, 4, 14, 9][slot]!)
  let noise = 0x43df1 + slot * 917,
    burst = body.dust,
    hold = 1,
    damp = 1,
    prev = 0
  const loss = Math.exp(-5 / (rate * p.grain! * 0.001))
  // Hold the first contact before the voice envelope. Each half window
  // starts a new grain. The outgoing grain finishes its other half in
  // parallel, so neither head jumps at an audible level.
  const capture = Math.max(4, Math.round(rate * p.grain! * 0.001))
  const contact = p.granules && count > capture ? new Float32Array(capture) : null
  const hop = Math.floor(capture / 4)
  const send = p.granules! * 0.0075
  let outgoing = 0,
    incoming = 0
  const smooth = 1 - Math.exp(-2 * Math.PI * Math.min(0.42, (15000 * 2 ** (-p.soften! * 0.065)) / rate))
  const off = Math.exp(-7 / Math.max(1, release))
  for (let i = 0; i < count; i++) {
    noise ^= noise << 13
    noise ^= noise >>> 17
    noise ^= noise << 5
    const raw = readTake(contactSound, (i * contactSound.rate) / rate) + 0.24 * (noise / 2147483648)
    prev += smooth * (raw - prev)
    let sample = prev * burst
    burst *= loss
    for (let m = 0; m < modes.length; m++) {
      const v = modes[m]!
      const next = v.a * v.x - v.b * v.y
      v.y = v.x
      v.x = next
      sample += next
    }
    if (contact) {
      if (i < capture) contact[i] = sample
      else {
        const age = i - capture,
          t = age % hop
        if (t === 0) {
          outgoing = incoming + hop
          incoming = Math.floor(draw(slot + 31, age / hop) * (capture - 2 * hop + 1))
        }
        const u = t / hop,
          blend = u * u * (3 - 2 * u)
        const last = age < hop ? 0 : contact[outgoing + t]!
        sample += send * (last + (contact[incoming + t]! - last) * blend)
      }
    }
    if (i >= attack && i < gate) hold *= decay
    if (i >= gate) damp *= off
    const envelope = Math.min(1, (i + 1) / attack) * (sustain + (1 - sustain) * hold) * damp
    const out = (drive ? Math.tanh(drive * sample) : sample) * envelope
    left[start + i] = left[start + i]! + l * out
    right[start + i] = right[start + i]! + r * out
  }
}

// Keep the gentle one-pole rolloff for low pass. The other responses
// share a pair of trapezoidal integrators, with independent stereo state.
function makeFilter(p: Patch, rate: number) {
  const frequency = Math.min(0.46, p.cutoff! / rate)
  let low = 0
  if (!p.filter) {
    const amount = 1 - Math.exp(-2 * Math.PI * frequency)
    return (x: number) => {
      low += amount * (x - low)
      return low
    }
  }
  const g = Math.tan(Math.PI * frequency),
    k = Math.SQRT2
  const a = 1 / (1 + g * (g + k))
  let band = 0
  return (x: number) => {
    const bp = a * (band + g * (x - low))
    const lp = low + g * bp
    low = 2 * lp - low
    band = 2 * bp - band
    if (p.filter === 2) return k * bp
    const notch = x - k * bp
    return p.filter === 1 ? notch - lp : notch
  }
}

// Four short, unequal reflection paths feed one another through an
// energy-preserving scattering matrix with less than unity feedback.
function finish(p: Patch, f: AudioFrame) {
  const { left, right, rate } = f
  const filterLeft = makeFilter(p, rate),
    filterRight = makeFilter(p, rate)
  const gap = Math.max(1, Math.round(((rate * 15) / f.tempo) * [0.25, 0.5, 1, 3, 2][p.spacing!]!))
  const echo = p.repeat! * 0.01
  const size = 0.45 + p.size! * 0.012
  const room = p.space! * 0.01
  const [a, b, c, d] = [0.0193, 0.0231, 0.0297, 0.0337].map(
    t => new Float32Array(Math.max(2, Math.round(rate * t * size))),
  ) as [Float32Array, Float32Array, Float32Array, Float32Array]
  const reflect = 0.38 + p.size! * 0.0042
  const squeeze = p.compress! * 0.01
  const recovery = Math.exp(-1 / (0.055 * rate))
  let peak = 0
  // Filter and echo are computed first. The room never feeds the repeats.
  for (let i = 0; i < left.length; i++) {
    const l = filterLeft(left[i]!),
      r = filterRight(right[i]!)
    left[i] = l + (i >= gap ? right[i - gap]! * echo : 0)
    right[i] = r + (i >= gap ? left[i - gap]! * echo : 0)
  }
  for (let i = 0; i < left.length; i++) {
    let l = left[i]!,
      r = right[i]!
    if (room) {
      const ia = i % a.length,
        ib = i % b.length,
        ic = i % c.length,
        id = i % d.length
      const u = a[ia]!,
        v = b[ib]!,
        w = c[ic]!,
        z = d[id]!
      const sum = (u + v + w + z) * 0.5
      a[ia] = l + (u - sum) * reflect
      b[ib] = r + (v - sum) * reflect
      c[ic] = r + (w - sum) * reflect
      d[id] = -l + (z - sum) * reflect
      l += (u + w) * 0.43 * room
      r += (v - z) * 0.43 * room
    }
    peak = Math.max(peak * recovery, Math.abs(l), Math.abs(r))
    const gain = 1 / (1 + squeeze * Math.max(0, peak - 0.12) * 4)
    const fade = Math.min(1, (left.length - 1 - i) / Math.max(1, rate * 0.002))
    left[i] = 0.94 * Math.tanh(l * gain) * fade
    right[i] = 0.94 * Math.tanh(r * gain) * fade
  }
}

function face({ patch, html, svg, change, tick, length }: Face) {
  const p = settings(patch)
  let ordinal = 0
  while (ordinal < 47 && (ordinal + 1) * intervals[p.division!]! < length && onset(p, ordinal + 1) <= tick)
    ordinal++
  const playing = tick >= onset(p, ordinal)
  const cursor = position(p, ordinal)
  const present = playing && Boolean(p.strikes! & (1 << cursor))
  const lane = present ? material(p, cursor, ordinal) : p.material!
  const active = bodies[lane]!
  const nudge = p[shiftKeys[lane]!]!
  const seed = (p.seed! % 999) + 1
  function toss() {
    // Keep dormant bits when editing a shorter cycle.
    let strikes = p.strikes!
    for (let i = 0; i < p.steps!; i++) {
      const bit = 1 << i
      if ((p.anchors! & bit) === 0) strikes = draw(seed + 1024, i) > 0.4 ? strikes | bit : strikes & ~bit
    }
    change({ strikes, seed })
  }
  const drawPath = (source: Patch) => {
    const pointY = (i: number) => 96 - 0.88 * source[traceKeys[i % 4]!]!
    let d = 'M0 ' + pointY(0)
    for (let i = 1; i <= 4; i++) {
      d += p.shape ? ' L' + 64 * i + ' ' + pointY(i) : ' H' + 64 * i + ' V' + pointY(i)
    }
    return d
  }
  const path = drawPath(p)
  // Preview a stroke locally. Commit the four points together on release.
  function paint(e: PointerEvent) {
    if (e.button !== 0 || !e.isPrimary) return
    const screen = e.currentTarget as SVGSVGElement
    const line = screen.querySelector('.sj-ink')
    const box = screen.getBoundingClientRect()
    if (!line || !box.width || !box.height) return
    const edits: Patch = {}
    const drag = (event: PointerEvent) => {
      if (event.pointerId !== e.pointerId) return
      const x = clamp(Math.floor((4 * (event.clientX - box.left)) / box.width), 0, 3)
      edits[traceKeys[x]!] = clamp(
        Math.round((96 - (104 * (event.clientY - box.top)) / box.height) / 0.88),
        0,
        100,
      )
      line.setAttribute('d', drawPath({ ...p, ...edits }))
    }
    const controller = new AbortController()
    const stop = (event: PointerEvent) => {
      if (event.pointerId !== e.pointerId) return
      line.removeAttribute('d')
      controller.abort()
      if (event.type === 'pointerup') change(edits)
    }
    screen.setPointerCapture(e.pointerId)
    const options = { signal: controller.signal }
    screen.addEventListener('pointermove', drag, options)
    screen.addEventListener('pointerup', stop, options)
    screen.addEventListener('pointercancel', stop, options)
    screen.addEventListener('lostpointercapture', stop, options)
    drag(e)
  }
  // Preview the first traversal of each cell even when rotated or reversed.
  const order = Array.from({ length: p.steps! }, (_, k) => position(p, k))
  const now = (cursor * 64 * 4) / p.steps!
  const target = ['Decay', 'Pitch', 'Drive'][p.target!]
  return html`<section class="stonejar" aria-label="Stone Jar percussion editor">
 <style>
 .stonejar{
   container-type:inline-size;position:relative;isolation:isolate;padding:clamp(9px,1.6cqi,16px);
   background:repeating-linear-gradient(93deg,#170b081a 0 1px,#f2c1860b 2px 4px,transparent 4px 6px),
    radial-gradient(ellipse at 38% 0%,#c4844b,#814427 46%,#4c291e);
   color:#fff5d8;font:700 12px/1.24 Arial,sans-serif;
   border-radius:12px 12px 18px 18px;border:1px solid #291308;
   box-shadow:inset 0 1px 2px #ffe8be,inset 0 -4px 1px #28150d,inset 0 -6px 2px #ecac753d,0 2px 3px #190c07;
   min-width:0
 }
 .stonejar:before{content:"";position:absolute;inset:6px;z-index:-1;border:1px solid #fed9a94f;border-radius:9px 9px 14px 14px;box-shadow:0 -1px #4b281f}
 .stonejar .sj-header{display:grid;grid-template-columns:minmax(108px,30%) minmax(0,1fr);align-items:stretch;
   gap:clamp(6px,1.5cqi,14px);padding:7px;border-radius:8px;
   background:linear-gradient(112deg,#4d382b,#332522 55%,#261c18);border:1px solid #2a170d;
   box-shadow:inset 0 2px 2px #0007,0 1px 1px #ffdab599}
 .stonejar .sj-scene{position:relative;display:grid;grid-template-rows:1fr auto;align-content:stretch;align-items:end;
   border-radius:38px 38px 5px 5px;overflow:hidden;
   background:linear-gradient(#173a3f16,#0217175e 50%,#06191ddb 82%),var(--cascade) center 47%/cover no-repeat,#0e1b18;
   box-shadow:inset 0 0 0 2px #d49960,inset 0 0 0 4px #21110a,inset 0 4px 14px 6px #0d100e}
 .stonejar .sj-vessel{display:block;width:100%;height:clamp(122px,23cqi,169px);filter:drop-shadow(0 2px 3px #031310ba)}
 .stonejar .sj-readout{font:italic 700 clamp(16px,3.9cqi,24px)/1.15 Georgia,serif;letter-spacing:.01em}
 .stonejar .sj-trace{touch-action:none;cursor:crosshair;display:block;width:100%;height:clamp(84px,14cqi,114px);
   border-radius:5px;overflow:hidden;
   background:repeating-linear-gradient(0deg,#f4dbc511 0 1px,transparent 1px 12px),
    repeating-linear-gradient(90deg,#08191755 0 1px,transparent 1px 10px),
    linear-gradient(171deg,#dfffee12 32%,transparent 33%),linear-gradient(#072429,#153736);
   box-shadow:inset 0 0 0 1px #bb8c63,inset 0 2px 6px 1px #001017,0 1px 1px #000}
 .stonejar .sj-heading{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:2px 5px;
   margin:3px 0 6px;font:700 11px/1.25 monospace;color:#e9dbca}
 .stonejar .sj-scene .sj-heading{justify-content:space-around;margin:0;padding:3px 4px 7px;line-height:1}
 .stonejar .sj-screen{align-self:center;min-width:0}
 .stonejar .sj-mark{color:#ffd294;font:700 11px/1.25 monospace;letter-spacing:.06em;text-transform:uppercase}
 .stonejar .sj-grid{display:grid;gap:6px;grid-template-columns:repeat(4,minmax(0,1fr));margin-top:8px;
   border-radius:8px;padding:6px;background:radial-gradient(#20100c 1px,#35241e 1.5px) 0 0/4px 4px;
   border:1px solid #28140d;box-shadow:inset 0 2px 3px #100806,0 1px #fbd39888}
 .stonejar button{box-sizing:border-box;min-height:45px;min-width:0;display:flex;align-items:center;justify-content:center;
   flex-wrap:wrap;gap:6px;border:1px solid #160f0d;border-radius:8px;
   background:linear-gradient(155deg,#634d41,#392c24);color:#ffe8d8;
   cursor:pointer;font:700 12px/1.25 Arial,sans-serif;
   box-shadow:inset 0 1px 1px #ffffff52,inset 0 -3px 1px #1e130d,0 2px 2px #180c08;
   padding:4px;touch-action:manipulation}
 .stonejar .sj-grid button{position:relative;font:700 13px/1 monospace;min-height:50px}
 .stonejar .sj-grid button[data-mode="hit"]{
   background:linear-gradient(175deg,#fff4d528,transparent 42%,#190d0926),color-mix(in srgb,var(--sj-stone) 18%,#392b24);
   box-shadow:inset 0 2px 2px #120b08,inset 0 -3px 0 var(--sj-stone),0 1px 1px #d9a17552;
   border-radius:16px 8px;color:#fff}
 .stonejar .sj-grid button[data-mode="anchor"]{
   color:#391907;background:linear-gradient(125deg,#bd7336,#ffdb8e 38%,#d38c41 66%,#edbd78);
   border-radius:5px;box-shadow:inset 0 1px 1px #fff8d185,inset 0 -3px 0 #7f4118,0 2px 1px #21130f}
 .stonejar .sj-grid button[data-active]{outline:2px solid #99ffe1;outline-offset:1px}
 .stonejar .sj-grid button[data-active]:after{content:"";position:absolute;top:3px;left:calc(50% - 5px);width:10px;height:3px;
   border-radius:4px;background:#c3ffec;box-shadow:0 0 6px #56ffd1}
 .stonejar .sj-grid button[data-parked]{opacity:.55}
 .stonejar button:hover{filter:brightness(1.14)}
 .stonejar button:focus-visible,.stonejar .sj-grid button:focus-visible{outline:3px solid #fff;outline-offset:1px}
 .stonejar .sj-glyph{width:23px;max-width:70%;height:23px;flex-shrink:0}
 .stonejar .sj-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:9px 2px 3px}
 .stonejar .sj-actions button{background:linear-gradient(#a67449,#69452e 48%,#583722 49%,#76503a);color:#fff5d7;
   border-radius:5px 5px 10px 10px;text-shadow:0 1px #1c0c06}
 .stonejar .sj-actions button:first-child{background:linear-gradient(#43776d,#215249 48%,#1a3936 49%,#365850)}
 .stonejar .sj-keys{display:flex;align-items:center;flex-wrap:wrap;gap:4px 12px;margin-top:7px;
   color:#fff1dd;font-size:12px;text-shadow:0 1px #20120f}
 .stonejar .sj-keys span:last-child{margin-left:auto}
 .stonejar .sj-legend{background:#251a15d4;padding:5px 8px;border-radius:4px;box-shadow:inset 0 1px 2px #0009,0 1px #ffd0a85c}
 .stonejar .sj-keys strong{color:#ffd08e}
 .stonejar .sj-points{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;margin:7px 0 2px}
 .stonejar .sj-points button{font:700 12px/1.15 monospace;padding:4px 1px;gap:3px 6px;color:#f6e6d1;
   background:linear-gradient(#645143,#352922);border-radius:6px}
 .stonejar .sj-points button span{color:#b0ffef}
 .stonejar .sj-points i{display:block;width:27px;height:27px;border-radius:50%;
   background:radial-gradient(circle,#211711 57%,transparent 59%),conic-gradient(from 210deg,#94ffdd var(--sj-arc),#1c1311 var(--sj-arc) 300deg,transparent 300deg);
   position:relative}
 .stonejar .sj-points i:before{content:"";position:absolute;inset:5px;border-radius:50%;
   background:conic-gradient(#a76441,#ffd797,#b86831,#fdd494,#995d37,#fcd794,#ae7144);box-shadow:0 2px 2px #090302}
 .stonejar .sj-points i:after{content:"";position:absolute;inset:5px 12px 14px;border-radius:2px;
   transform-origin:50% 8.5px;transform:rotate(calc(var(--sj-arc) - 150deg));background:#2d1508}
 @container (min-width:460px){.stonejar .sj-grid{grid-template-columns:repeat(8,minmax(0,1fr))}}
 @container (max-width:595px){
   .stonejar .sj-grid button{flex-direction:column;gap:2px;min-height:56px}
   .stonejar .sj-points button{flex-direction:column}
   .stonejar .sj-points button span{display:none}
   .stonejar .sj-keys{font-size:11px;gap:4px 8px}
 }
 @container (max-width:350px){
   .stonejar .sj-header{grid-template-columns:minmax(72px,27%) minmax(0,1fr);padding:5px}
   .stonejar .sj-scene .sj-heading{flex-direction:column}
   .stonejar .sj-scene{border-radius:19px 19px 6px 6px}
   .stonejar .sj-vessel{height:100%;min-height:112px}
   .stonejar .sj-keys span:last-child{margin-left:0}
   .stonejar .sj-mark{font-size:10px}
 }
 </style>
 <div class="sj-header">
 <div class="sj-scene">
 <svg aria-hidden="true" class="sj-vessel" viewBox="0 0 150 154" preserveAspectRatio="xMidYMax meet">
 <ellipse cx="75" cy="144" rx="57" ry="7" fill="#07100fa1"/>
 <path d="M31 57C0 42 -4 94 29 96M119 57C150 42 154 94 121 96" stroke="#522d18" stroke-width="10" fill="none"/>
 <path d="M31 55C1 42 -2 92 30 94M119 55C149 42 152 92 120 94" fill="none" stroke="#cd8354" stroke-width="6"/>
 <path d="M26 55Q7 50 9 73M122 55Q138 51 140 68" stroke="#ffdfa5" stroke-width="2.5" fill="none"/>
 <g transform="translate(0 15)">
 <path d="M42 13H108L102 28Q138 41 134 73L126 109Q124 127 104 127H46Q26 127 24 109L16 73Q12 41 48 28Z" stroke="#4e2012" stroke-width="3" fill="#794126"/>
 <path d="M44 15H106L100 29Q133 44 131 71L123 108Q121 122 103 124H43Q30 123 26 106L19 73Q15 43 50 29Z" fill="#c67a45"/>
 <path d="M46 16H93L87 31Q114 43 114 67L109 105Q108 121 93 125H44Q31 123 27 106L19 73Q15 43 50 29Z" fill="#e9a05d"/>
 <path d="M43 15H107L104 25H46Z" fill="#ffcb87"/>
 <ellipse cx="75" cy="14" rx="33" ry="7" fill="#7c3d25" stroke="#ffcf8b" stroke-width="3"/>
 <ellipse cx="75" cy="12" rx="27" ry="4.5" fill="#261b15"/>
 <path d="M44 16Q66 22 94 18M38 36Q25 42 23 56" fill="none" stroke="#fff4c3" stroke-width="3"/>
 <path d="M19 48Q74 42 131 48L129 91Q128 114 117 113H33Q24 111 22 91Z" fill="#15322f" stroke="#714328" stroke-width="2.5"/>
 <path d="M27 52Q76 47 120 52L116 101Q69 107 32 101Z" fill="#204441"/>
 <path d="M43 31L53 38L64 31L75 38L86 31L97 38L107 31 M29 112H121" fill="none" stroke="#8b431f" stroke-width="2"/>
 <path d="M43 33L53 40L64 33L75 40L86 33L97 40L107 33 M32 114H118" fill="none" stroke="#ffd698" stroke-width="1.7"/>
 ${bodies.map((body, i) => {
   const x = 43 + (i % 3) * 32,
     y = i < 3 ? 62 : 93
   const on = active === body
   const inPool = (i + bodies.length - p.material!) % bodies.length <= p.scatter!
   return svg`<g transform=${'translate(' + x + ' ' + y + ')'} opacity=${inPool ? 1 : 0.23}>
 ${on ? svg`<circle r="16" fill="none" stroke="#fff2d7" stroke-dasharray="2 2" stroke-width="2"/>` : null}
 <g transform=${'rotate(' + (i * 48 + 12) + ') scale(' + (on && present ? 1.15 : 0.91) + ')'}>
 <path d="M-11 -4Q-8 -12 2 -11L11 -5Q15 5 5 10L-6 10Q-14 6 -11 -4" fill=${body.ink}/>
 <path d="M-11 -4L-3 4L11 -5L5 10H-6Z" fill="#230e1440"/>
 <path d="M-8 -5L1 -9L-2 -3Z" fill="#fff8e8" opacity=".8"/>
 </g></g>`
 })}
 <path d="M41 120H109" stroke="#ad5929" stroke-width="3"/>
 </g>
 <path d="M57 0Q54 9 52 26Q68 33 93 26L91 0Z" fill="#92e7e7" opacity=".26"/>
 <path d="M62 1Q63 15 58 26M70 9V29M82 1L85 27M89 12L92 26" fill="none" stroke="#dcffff" stroke-width="2" opacity=".67"/>
 <ellipse cx="74" cy="28" rx="21" ry="3" fill="#e0ffff" opacity=".67"/>
 </svg>
 <div class="sj-heading"><span class="sj-readout" style=${'color:' + active.ink}>${active.name}</span><span class="sj-mark">${p.scatter! + 1} / 6</span></div>
 </div>
 <div class="sj-screen">
 <div class="sj-heading"><span class="sj-mark">${target}</span><span>${p.shape ? 'Linear' : 'Stepped'}</span></div>
 <svg class="sj-trace" @pointerdown=${paint} viewBox="0 0 256 104" preserveAspectRatio="none" role="img" aria-label=${target + ' contour with four editable points'}>
 ${[0, 64, 128, 192].map(x => svg`<path d=${'M' + x + ' 0V104'} stroke="#916650" stroke-dasharray="2 5"/>`)}
 <path d=${path + ' V104 H0Z'} fill="#d9945330"/>
 <path d=${path} fill="none" stroke="#ffc78d" stroke-width="2.8" vector-effect="non-scaling-stroke"/>
 <path class="sj-ink" fill="none" stroke="#8de4d2" stroke-width="3" vector-effect="non-scaling-stroke"/>
 ${playing ? svg`<path d=${'M' + now + ' 0V104'} stroke="#85ded1" stroke-width="2"/><circle cx=${now} cy=${96 - 88 * contour(p, cursor)} r="5" fill="#a8f3e9"/>` : null}
 </svg>
 <div class="sj-points">${traceKeys.map((key, i) => {
   const value = p[key]!,
     letter = 'ABCD'[i]!
   const edit = (delta: number) => change({ [key]: clamp(value + delta, 0, 100) })
   return html`<button type="button" aria-label=${target + ' point ' + letter + ', ' + value + ' percent. Cycle in tens, arrow keys for fine adjustment.'}
     title=${target + ' ' + letter + ' · 10% steps, arrows for 1%'}
     @click=${() => change({ [key]: value >= 100 ? 0 : Math.min(100, value + 10) })}
     @keydown=${(e: KeyboardEvent) => {
       if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
         e.stopPropagation()
         e.preventDefault()
         edit(e.key === 'ArrowDown' ? -1 : 1)
       }
     }}><i aria-hidden="true" style=${'--sj-arc:' + 3 * value + 'deg'}></i><span>${letter}</span>${value}</button>`
 })}</div>
 </div></div>
 <div class="sj-keys"><span>${active.name} ${nudge > 0 ? '+' : ''}${nudge}%</span><span>Granules ${p.granules}%</span><span>${filters[p.filter!]}</span></div>
 <div class="sj-keys sj-legend"><span>· Rest</span><span>● Strike</span><strong>◆ Anchor</strong><span>${p.steps} steps</span></div>
 <div class="sj-grid">${Array.from({ length: 16 }, (_, i) => {
   const bit = 1 << i
   const mode = !(p.strikes! & bit) ? 'rest' : p.anchors! & bit ? 'anchor' : 'hit'
   const activeStep = playing && cursor === i
   const slot = material(p, i, activeStep ? ordinal : Math.max(0, order.indexOf(i)))
   const next = mode === 'rest' ? 'strike' : mode === 'hit' ? 'anchor' : 'rest'
   const edit = () =>
     change({
       strikes: mode === 'anchor' ? p.strikes! & ~bit : p.strikes! | bit,
       anchors: mode === 'hit' ? p.anchors! | bit : p.anchors! & ~bit,
     })
   const hint =
     'Step ' + (i + 1) + ', ' + mode + (i >= p.steps! ? ', outside cycle' : '') + '. Set to ' + next
   return html`<button type="button" style=${'--sj-stone:' + bodies[slot]!.ink} data-mode=${mode} ?data-active=${activeStep} ?data-parked=${i >= p.steps!}
     title=${hint} aria-label=${hint} @click=${edit}>
     <svg class="sj-glyph" aria-hidden="true" viewBox="0 0 24 24">
      ${mode === 'rest' ? svg`<circle cx="12" cy="12" r="3" fill="#b69b90"/>` : mode === 'anchor' ? svg`<path d="M12 1L23 12L12 23L1 12Z" fill="#32180f"/><path d="M12 6L18 12L12 18L6 12Z" fill=${bodies[slot]!.ink}/><path d="M8 12L12 8L13 10" fill="#fff"/>` : svg`<circle cx="12" cy="12" r="9" fill=${bodies[slot]!.ink}/><path d="M6 11Q8 5 14 6" stroke="#fff9" fill="none" stroke-width="2"/>`}
     </svg>${i + 1}</button>`
 })}</div>
 <div class="sj-actions"><button type="button" @click=${toss}>Toss loose hits</button>
 <button type="button" @click=${() => change({ strikes: p.strikes! & p.anchors! })}>Keep anchors</button></div>
 </section>`
}
export const device: Device = {
  id: 'stonejar',
  title: 'Stone Jar',
  kind: 'generator',
  surface: '#241b1b',
  accent: '#ffbf77',
  help: 'Tap steps for rests, strikes or anchors. Anchors keep the chosen material. Scatter varies loose hits. Draw the contour to shape decay, pitch or drive.',
  dials,
  face,
  process: (values, score) => ({ notes: hits(settings(values), score) }),
  render(values, frame) {
    const p = settings(values)
    frame.left.fill(0)
    frame.right.fill(0)
    for (const note of frame.scheduled ? frame.notes : hits(p, frame)) strike(p, frame, note)
    finish(p, frame)
  },
  presets: [
    { name: 'River shelf', patch: {} },
    {
      name: 'Kiln dust',
      patch: {
        material: 4,
        scatter: 1,
        steps: 11,
        division: 0,
        direction: 2,
        strikes: 0x056d,
        anchors: 0x0101,
        seed: 348,
        pitch: -5,
        attack: 0,
        decay: 92,
        grain: 47,
        soften: 63,
        target: 2,
        shape: 0,
        repeat: 37,
        spacing: 1,
        space: 8,
        compress: 59,
      },
    },
    {
      name: 'Cistern',
      patch: {
        material: 2,
        scatter: 0,
        steps: 7,
        division: 2,
        direction: 1,
        strikes: 0x55,
        anchors: 0x40,
        pitch: -12,
        attack: 8,
        decay: 573,
        sustain: 41,
        release: 593,
        target: 1,
        start: 46,
        rise: 81,
        turn: 31,
        end: 62,
        repeat: 44,
        spacing: 3,
        space: 65,
        size: 85,
        cutoff: 5500,
      },
    },
    {
      name: 'Raked metal',
      patch: {
        material: 5,
        scatter: 3,
        steps: 12,
        strikes: 0xdab,
        anchors: 0x101,
        placement: 2,
        bronzeShift: 16,
        slateShift: -8,
        mapleShift: 12,
        glassShift: 20,
        grain: 39,
        granules: 72,
        soften: 20,
        sustain: 53,
        release: 240,
        filter: 2,
        cutoff: 1520,
        space: 37,
        repeat: 12,
        spacing: 1,
      },
    },
    {
      name: 'Taut skin',
      patch: {
        material: 3,
        scatter: 5,
        steps: 16,
        strikes: 0x59d9,
        anchors: 0x1111,
        seed: 83,
        pitch: -2,
        attack: 0,
        decay: 265,
        sustain: 16,
        release: 91,
        soften: 52,
        grain: 14,
        target: 0,
        start: 89,
        rise: 22,
        turn: 54,
        end: 18,
        space: 9,
        repeat: 0,
        compress: 45,
      },
    },
  ],
}
