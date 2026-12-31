import { choiceMenu } from '@waterfallmusic/sdk/choice'
import { recording, readTake } from '@waterfallmusic/sdk/devices/tape'
import {
  createDeck,
  loadPattern,
  loadSnapshot,
  loadSounds,
  type LoopLibrary,
} from '@waterfallmusic/sdk/devices/octaslice'
import type { Device, Face, Patch, Source } from '@waterfallmusic/sdk/devices/types'

const families = ['Piston', 'Snare', 'Alloy', 'Beam', 'Hide', 'Wire', 'Diode', 'Relay']
const alloys = ['Brass', 'Slate', 'Nickel', 'Amber', 'Chalk', 'Quartz', 'Oxide', 'Flint']
const shapes = [
  'Core',
  'Twin',
  'Lattice',
  'Fault',
  'Grain',
  'Pin',
  'Cone',
  'Split',
  'Curve',
  'Sheet',
  'Ring',
  'Fuse',
  'Chisel',
  'Fork',
  'Fibre',
  'Spark',
]
const programs = [
  'Deep bore',
  'Bright seam',
  'Static raft',
  'Double fault',
  'Hot iron',
  'Frost line',
  'Molten wire',
  'Arc flash',
]
const lanes = families.map((_, i) => i)
const slots = shapes.map((_, i) => i)
const address = (n: number) => String(n + 1).padStart(3, '0')
const caption = (n: number) => alloys[n >> 4] + ' ' + shapes[n & 15]
const label = (n: number) => families[n >> 4] + ' ' + shapes[n & 15]

// Each row is a family of related rhythms, anchored by the first two drums.
// Sound combinations walk a separate set of permutations through the library.
const phrases = [
  [0x4241, 0x1010, 0x5555, 0x0804, 0x2080, 0x0402, 0x0120, 0x8008],
  [0x1111, 0x4040, 0xaaaa, 0x0824, 0x4002, 0x0880, 0x0180, 0x0260],
  [0x2489, 0x4100, 0x8214, 0x08c2, 0x3040, 0x8020, 0x0822, 0xc004],
  [0x0841, 0x5010, 0x4415, 0x2020, 0x8640, 0x0824, 0x0188, 0xa006],
  [0x1041, 0x0410, 0xaaaa, 0x4190, 0x8884, 0x2028, 0x0083, 0x4004],
  [0x4209, 0x1080, 0x0294, 0x2902, 0x0104, 0x4520, 0x0802, 0x8008],
  [0x2021, 0x1010, 0x4242, 0x0804, 0x0290, 0x8484, 0x5555, 0x0818],
  [0x0291, 0x4820, 0x1014, 0x8010, 0x0102, 0x2420, 0x08a8, 0xc44a],
]
const turn = (mask: number, n: number) => ((mask << n) | (mask >>> (16 - n))) & 65535
function start(snapshot: number, lane: number) {
  const group = snapshot >> 4,
    take = snapshot & 15
  const variant = ((2 * lane + 1) * take + group * lane + [0, 3, 6, 2, 11, 7, 4, 1][lane]!) & 15
  const mask = phrases[group]![lane]!
  // Make displacement audible without losing the intended kick and backbeat.
  const shift = (take * (lane * 2 + 1)) & 15
  let gates = lane < 2 ? mask : turn(mask, shift)
  if (take && lane < 2) gates |= 1 << (lane ? (take + 5) % 16 : take)
  if (take && lane === 6) gates ^= 1 << ((take + group) & 15)
  if (group === 7 && lane === 7) gates |= 1 << (15 - (take & 3))
  return { loop: lane * 16 + variant, gates }
}

const rate = 44100
const stride = 5292
const size = stride * 16
const tau = 2 * Math.PI
const cache = new Map<number, Source>()

// One independent noise stream per impact keeps synthesis stable on cache misses.
function noise(seed: number) {
  let x = Math.imul(seed + 76543, 0x7feb352d)
  return () => {
    x = (Math.imul(x, 1664525) + 1013904223) | 0
    return x / 2147483648
  }
}

type Exciter = () => number

// An impact drives damped modes of a stretched membrane or a free bar.
// First-order damping of the striker softens the higher bending modes.
function material(beam: boolean, hz: number, ring: number, color: number, random: Exciter) {
  const ratios = beam ? [1, 2.756, 5.404, 8.933, 13.34] : [1, 1.594, 2.136, 2.296, 2.653]
  const modes = ratios.map((ratio, j) => {
    const k = Math.exp(-(1 + j * (0.15 + color * 0.27)) / (rate * ring))
    const w = (tau * hz * ratio * (1 + j * 0.006 * color)) / rate
    return {
      p: 0,
      q: 0,
      c: 2 * k * Math.cos(w),
      d: k * k,
      force: (Math.sin(w) * Math.cos((j + 1) * (0.18 + color * 0.32))) / (1 + j * 0.65),
    }
  })
  const damping = Math.exp(-1 / (rate * (0.00055 + color * 0.0026)))
  let hit = 1,
    edge = 0
  return () => {
    const kick = random() * hit
    edge += (0.6 - 0.46 * color) * (kick - edge)
    hit *= damping
    let sum = 0
    for (const m of modes) {
      const move = edge * m.force + m.c * m.p - m.d * m.q
      m.q = m.p
      m.p = move
      sum += move
    }
    return sum * 0.235 + kick * 0.29
  }
}

// A plucked string with a fractional delay and frequency-dependent loss.
function string(hz: number, ring: number, color: number, random: Exciter) {
  const delay = rate / hz - 0.5
  const length = Math.floor(delay)
  const fraction = delay - length
  const line = new Float32Array(length)
  const loss = Math.exp(-1 / (ring * hz))
  let bridge = 0,
    prev = 0,
    index = 0
  for (let i = 0; i < length; i++) {
    const v = random()
    line[i] = v - 0.44 * prev
    prev = v
  }
  return () => {
    const v = line[index]!
    const delayed = v + fraction * (prev - v)
    bridge += (0.4 + 0.56 * color) * (delayed - bridge)
    line[index] = loss * 0.5 * (prev + bridge)
    prev = v
    index = (index + 1) % length
    return bridge
  }
}

function circuit(family: number, hz: number, ring: number, color: number, random: Exciter) {
  const frequency = (tau * hz) / rate
  const release = Math.exp(-1 / (rate * ring))
  const snap = Math.exp(-1 / (rate * (0.002 + 0.017 * color)))
  const air = Math.exp(-1 / (rate * 0.003))
  let phase = 0,
    env = 1,
    impulse = 1,
    hit = 1,
    lp = 0
  if (family === 0) {
    return () => {
      phase += frequency * (1 + impulse * (1.7 + color * 4))
      const tone = Math.sin(phase) + 0.09 * Math.sin(phase * 2.001)
      const v = Math.tanh(tone * (1.1 + color * 1.5)) * env + hit * 0.24 * random()
      env *= release
      impulse *= snap
      hit *= air
      return v
    }
  }
  if (family === 1) {
    const skin = material(false, hz, ring * 0.46, color, random)
    const wires = 0.07 + color * 0.47
    let low = 0
    return () => {
      const dust = random()
      lp += wires * (dust - lp)
      low += 0.078 * (lp - low)
      const v = (lp - low + 0.33 * (dust - lp)) * env
      env *= release
      return 0.65 * skin() + v * 1.45
    }
  }
  if (family === 2) {
    // Six detuned rails feed a high-pass stage. The noise floor rattles
    // against the hard-switched edges but decays faster than the metal.
    const rates = [1, 1.342, 1.795, 2.913, 3.656, 4.104].map(r => (r * frequency) / tau)
    const phases = rates.map(() => random())
    return () => {
      let switches = 0
      for (let i = 0; i < rates.length; i++) {
        const v = phases[i]! + rates[i]!
        phases[i] = v - Math.floor(v)
        switches += phases[i]! < 0.48 ? 1 : -1
      }
      const mix = 0.12 * switches + random() * (0.16 + impulse * 0.55)
      lp += (0.29 + 0.47 * color) * (mix - lp)
      const v = (mix - lp) * env
      env *= release
      impulse *= snap
      return v
    }
  }
  if (family === 3 || family === 4) return material(family === 3, hz, ring, color, random)
  if (family === 5) return string(hz, ring, color, random)
  if (family === 6) {
    // A descending pair of offset saws into a resonant two-pole low-pass.
    let bp = 0,
      second = 0
    return () => {
      const pitch = (frequency * (1 + impulse * 1.7)) / tau
      phase = (phase + pitch) % 1
      second = (second + pitch * (1.005 + 0.49 * color)) % 1
      const saw = phase + second - 1
      const g = 0.055 + env * (0.1 + color * 0.47)
      lp += bp * g
      bp += (saw - lp - 0.27 * bp) * g
      const v = Math.tanh(lp * 1.7) * env
      env *= release
      impulse *= snap
      return v
    }
  }
  const interval = 1 + Math.floor(color * 11)
  const cells = new Float32Array(9 + Math.round(65 * color))
  let cursor = 0,
    sample = 0
  return () => {
    phase += frequency * (2.1 * env + 0.04 + 0.7 * hit)
    if (cursor % interval === 0) sample = Math.round((Math.sin(phase) + random() * 0.6) * 5) / 5
    const at = cursor++ % cells.length
    const v = sample - cells[at]! * 0.58
    cells[at] = v
    hit *= air
    env *= release
    return v * env
  }
}

function strike(
  index: number,
  step: number,
  repeat: number,
  count: number,
  left: Float32Array,
  right: Float32Array,
) {
  const family = index >> 4,
    variation = index & 15
  const random = noise(1237 * index + 91 * step + repeat)
  const color = ((variation * 5) & 15) / 16 + 0.03
  const scale = 0.79 + variation * 0.029
  const snap = (step * 3 + variation) % 7
  const roll = repeat / count
  const hz =
    [56, 186, 2470, 384, 128, 219, 91, 640][family]! *
    scale *
    (1 + snap * (family === 0 ? 0.004 : 0.034)) *
    (1 + (variation & 1 ? 1 : -0.6) * roll * 0.64)
  const long = [0.092, 0.051, 0.038, 0.095, 0.075, 0.106, 0.072, 0.035][family]!
  const decay = (long * (0.55 + color * 0.85)) / (1 + 0.25 * (count - 1))
  const excite = circuit(family, hz, decay, color, random)
  const take = recording([4, 5, 6, 9, 8, 1, 11, 15][family]!)
  const speed = (take.rate / rate) * scale * (1 + roll * 0.35)
  const pan = random() * (family === 0 ? 0.03 : family === 1 ? 0.14 : 0.45)
  const location = Math.floor(stride * roll)
  const offset = step * stride + location
  const body = Math.round(count > 1 ? stride / count : stride * (family === 0 ? 1.83 : 1.42))
  const velocity = (1 - (repeat * 0.58) / count) * (0.57 + 0.43 * (snap / 6)) * (step % 4 ? 0.9 : 1)
  const gainL = velocity * Math.sqrt(1 - pan)
  const gainR = velocity * Math.sqrt(1 + pan)
  const distance = Math.round(15 * Math.abs(pan))
  const attack = family === 0 ? 30 : 11
  const release = Math.min(222, body / 5)
  for (let i = 0; i < body; i++) {
    const v =
      (readTake(take, i * speed) + excite() * 0.48) * Math.min(1, i / attack, (body - 1 - i) / release)
    const head = (offset + i) % size
    const ear = (head + distance) % size
    const l = pan > 0 ? ear : head,
      r = pan > 0 ? head : ear
    left[l] = left[l]! + v * gainL
    right[r] = right[r]! + v * gainR
  }
}

function loop(index: number): Source {
  if (!Number.isInteger(index) || index < 0 || index >= 128)
    throw new RangeError('Unknown Crackle Bank source')
  const ready = cache.get(index)
  if (ready) {
    cache.delete(index)
    cache.set(index, ready)
    return ready
  }
  const family = index >> 4
  const left = new Float32Array(size),
    right = new Float32Array(size)
  const threshold = [1, 3, 5, 2, 3, 2, 4, 11][family]!
  for (const step of slots) {
    const shape = (index * 13 + step * 11) & 15
    const count = shape < threshold ? 2 + ((step * 7 + index) % (family === 7 ? 12 : 3)) : 1
    for (let n = 0; n < count; n++) strike(index, step, n, count, left, right)
  }
  // One linked gain preserves stereo balance and transient contrast.
  let peak = 0.001
  for (let i = 0; i < size; i++) peak = Math.max(peak, Math.abs(left[i]!), Math.abs(right[i]!))
  const level = [0.76, 0.71, 0.39, 0.59, 0.61, 0.58, 0.51, 0.44][family]! / peak
  for (const channel of [left, right]) {
    for (let i = 0; i < size; i++) channel[i] = Math.round(channel[i]! * level * 32768) / 32768
  }
  const clip = { id: 'cracklebank-' + address(index), rate, left, right }
  cache.set(index, clip)
  if (cache.size > 20) cache.delete(cache.keys().next().value!)
  return clip
}

// Match both halves of the active bank independently. A hand edit on one
// side must not mislabel the other after a partial recall or scene change.
const indexes = Array.from({ length: 128 }, (_, i) => i)
const banks = indexes.map(i => lanes.map(lane => start(i, lane)))
function identify(p: Patch, key: 'loop' | 'gates') {
  const match = banks.findIndex(rows => rows.every((row, i) => row[key] === p[key + i]))
  return match < 0 ? '–––' : address(match)
}
const modes = ['Both', 'Sounds', 'Pattern']
const segmentBits = [63, 6, 91, 79, 102, 109, 125, 7, 127, 111]
const filaments = ['M4 2h10', 'M16 4v10', 'M16 18v10', 'M4 30h10', 'M2 18v10', 'M2 4v10', 'M4 16h10']

function panel(s: Face) {
  const { html, svg, patch: p, change } = s
  const index = p.snapshot!,
    bank = index >> 4
  const load = (n: number) => {
    const get = p.bankMode === 1 ? loadSounds : p.bankMode === 2 ? loadPattern : loadSnapshot
    change(get(library, n))
  }
  const lamps = [...address(index)].map(
    (digit, i) => svg`<g transform=${'translate(' + (i * 26 + 5) + ' 1) skewX(-5)'}>
    ${filaments.map(
      (d, j) => svg`<path d=${d} stroke=${segmentBits[Number(digit)]! & (1 << j) ? '#ffbe5d' : '#49261b'}
      stroke-linecap="square" stroke-width="2.6"/>`,
    )}
  </g>`,
  )
  return html`
    <style>
      .cbk{
        --amber:#ffb65f;
        --ink:#190f09;
        --cap:#322a25;
        padding:clamp(6px,1.1cqi,12px);
        background:
          repeating-linear-gradient(0deg,#fff1 0 1px,#0000 1px 3px),
          linear-gradient(175deg,#f7eacf,#c4b7a0 47%,#988a76);
        color:var(--ink);
        box-shadow:inset 0 1px #fff,inset 1px -3px 2px #5b5043,0 3px 5px #10090099;
        border:1px solid #1c160d;
        border-radius:6px;
        margin-bottom:9px;
        font:bold 12px/1.2 Arial,sans-serif;
        text-shadow:0 1px 1px #fff6;
        display:grid;
        grid-template-columns:minmax(0,1fr);
        gap:7px;
      }
      .cbk *{box-sizing:border-box;min-width:0}
      .cbk .cbk-console{
        display:grid;
        grid-template-columns:minmax(118px,20%) minmax(0,1fr) minmax(92px,17%);
        gap:7px;
      }
      .cbk button,.cbk :is(select, music-dropdown){
        background:linear-gradient(#605549,#3a332e 51%,#292420 52%,#342a24);
        border-radius:3px;
        border:1px solid #19120b;
        box-shadow:inset 0 1px #b9a9996b,inset 0 -1px #0008,0 2px 2px #0005;
        cursor:pointer;
        color:#fff7e3;
        font:bold 12px/1.18 Arial,sans-serif;
        padding:4px;
        min-height:32px;
        text-shadow:0 1px 1px #150b03;
      }
      .cbk button[aria-pressed=true]{
        color:#20170d;
        text-shadow:0 1px #fff8;
        background:linear-gradient(#ffdf92,#ffb64b 53%,#f79331 54%,#db722b);
        box-shadow:inset 0 1px #fff9,inset 0 -1px #951f1640,0 0 5px #f5843a80;
      }
      .cbk button:hover,.cbk :is(select, music-dropdown):hover{filter:brightness(1.13)}
      .cbk button:active{transform:translateY(1px)}
      .cbk :is(button,select, music-dropdown):focus-visible{outline:2px solid #244ffe;outline-offset:1px;z-index:1}
      .cbk .cbk-screen{
        color:var(--amber);
        background:
          repeating-linear-gradient(0deg,#0a030240 0 1px,transparent 1px 3px),
          linear-gradient(148deg,#4b2c20 0%,#281510 39%,#130f0e 40%,#341910);
        border:3px solid #28211d;
        border-radius:6px;
        box-shadow:inset 0 2px 6px #0a0505,0 1px 1px #fff8;
        padding:5px;
        display:grid;
        grid-template-rows:1fr auto;
        align-items:center;
        text-shadow:0 0 5px #ff762688;
      }
      .cbk .cbk-screen svg{display:block;max-width:100%;height:38px;margin:auto;filter:drop-shadow(0 0 3px #ff6b12)}
      .cbk .cbk-screen b{font:700 11px/1.3 monospace;text-align:center;letter-spacing:.05em}
      .cbk .cbk-panel{display:grid;grid-template-columns:minmax(0,1fr);gap:5px}
      .cbk .cbk-strip{display:flex;align-items:center;gap:4px}
      .cbk .cbk-strip button{flex:1}
      .cbk .cbk-strip span{font-weight:900;text-transform:uppercase;letter-spacing:.1em;padding-right:4px}
      .cbk .cbk-strip :is(select, music-dropdown){--drop-focus:#244ffe;
        color:#ffdc8e;
        background:#241914;
        flex:1 1 65%;
        font:bold 12px monospace;
        box-shadow:inset 0 2px 4px #080403df,0 1px #fff8;
      }
      .cbk .cbk-strip:first-child button{flex:0 0 46px}
      .cbk button.cbk-fall{
        display:flex;
        flex-direction:column;
        justify-content:flex-end;
        border:2px solid #1c1009;
        background:
          repeating-linear-gradient(0deg,#38190618 0 1px,#0000 1px 3px),
          linear-gradient(128deg,#ff782168,#300d0022),
          var(--cascade) center / cover;
        padding:0;
        overflow:hidden;
        box-shadow:inset 0 1px 4px #000b,0 1px #fff8;
      }
      .cbk .cbk-fall b{
        display:block;
        background:#241914;
        width:100%;
        padding:4px 0;
        color:#ffca75;
        border-top:2px solid #ff9030;
        font:italic 900 12px Arial,sans-serif;
        letter-spacing:.09em;
      }
      .cbk .cbk-families,.cbk .cbk-keys{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:3px}
      .cbk .cbk-families button {
        text-transform:uppercase;
        font-size:11px;
        letter-spacing:.04em;
      }
      .cbk .cbk-keys{
        grid-template-columns:repeat(16,minmax(0,1fr));
        padding:4px;
        gap:3px;
        border-radius:4px;
        background:#211d18;
        box-shadow:inset 0 2px 4px #000a,0 1px #fff6;
      }
      .cbk .cbk-keys button {
        display:grid;
        justify-items:center;
        align-content:center;
        gap:3px;
        font:bold 12px monospace;
        color:#2d2116;
        background:linear-gradient(#fff3dc,#e0d4bb 61%,#bdb19e 62%,#ddd0b6);
        text-shadow:0 1px #fffc;
        padding:3px 1px 5px;
        box-shadow:inset 0 1px #fff,inset 0 -2px 1px #82715e,0 1px 2px #000b;
      }
      .cbk .cbk-keys svg{width:94%;height:12px;background:#34251e;border-radius:2px}
      .cbk .cbk-keys button[aria-pressed=true]{
        background:linear-gradient(#ffe394,#f58a2a);
        box-shadow:inset 0 0 4px #ffb044,0 0 8px #ff773b;
      }
      .cbk .cbk-keys button[aria-pressed=true] svg{background:#35160b;filter:brightness(1.5)}
      .unit[data-model="cracklebank"] .octaslice{
        border-color:#231713;
        background:repeating-linear-gradient(0deg,#fff1 0 1px,#0000 1px 4px),linear-gradient(160deg,#473831,#251f1a 70%);
      }
      .unit[data-model="cracklebank"] .octaslice .octa-head{
        background:linear-gradient(125deg,#20120f,#442319);
        color:#ffd087;
        border-color:#100c09;
      }
      .unit[data-model="cracklebank"] .octaslice .octa-line strong{color:#ffd49c}
      @container(width < 600px) {
        .cbk .cbk-console{grid-template-columns:106px minmax(0,1fr)}
        .cbk button.cbk-fall{grid-column:1/-1;min-height:36px;align-items:flex-end}
        .cbk button.cbk-fall b{width:auto;padding:5px 9px;border-top:0;border-left:2px solid #ff9030}
        .cbk .cbk-families{grid-template-columns:repeat(4,minmax(0,1fr))}
        .cbk .cbk-keys{grid-template-columns:repeat(8,minmax(0,1fr))}
        .cbk .cbk-strip span{display:none}
      }
      @container(width < 405px) {
        .cbk .cbk-console{grid-template-columns:1fr 1fr}
        .cbk .cbk-panel{grid-row:2;grid-column:1/-1}
        .cbk button.cbk-fall{grid-column:2}
        .cbk .cbk-families button{padding:3px 1px;font-size:10px}
        .cbk .cbk-strip:first-child button{flex-basis:40px}
        .cbk .cbk-keys{gap:3px 2px}
      }
    </style>
    <section class="cbk" aria-label="Crackle Bank library">
      <div class="cbk-console">
        <div class="cbk-screen">
          <svg role="img" aria-label=${'Snapshot ' + address(index)} viewBox="0 0 80 34">${lamps}</svg>
          <b title="Sounds and pattern matches">S ${identify(p, 'loop')} · P ${identify(p, 'gates')}</b>
        </div>
        <div class="cbk-panel">
          <div class="cbk-strip">
            <button type="button" aria-label="Previous snapshot" @click=${() => load(index - 1)}>Prev</button>
            ${choiceMenu(
              html,
              { label: 'Choose snapshot', choices: indexes.map(i => address(i) + ' ' + caption(i)) },
              index,
              load,
            )}
            <button type="button" aria-label="Next snapshot" @click=${() => load(index + 1)}>Next</button>
          </div>
          <div class="cbk-strip" role="group" aria-label="Load selection">
            <span>Load</span>
            ${modes.map(
              (name, i) => html`<button type="button" aria-label=${'Load ' + name.toLowerCase()}
              aria-pressed=${p.bankMode === i} @click=${() => change({ bankMode: i })}>${name}</button>`,
            )}
          </div>
        </div>
        <button type="button" class="cbk-fall" aria-label="Jump to a different snapshot"
         @click=${() => load(index + 53)}><b>SHUFFLE</b></button>
      </div>
      <div class="cbk-families">
        ${alloys.map(
          (name, i) => html`<button type="button" aria-label=${name + ' bank'} aria-pressed=${bank === i}
         @click=${() => load(i * 16 + (index & 15))}>${name}</button>`,
        )}
      </div>
      <div class="cbk-keys">
        ${slots.map(slot => {
          const i = bank * 16 + slot
          const levels = slots.map(step => banks[i]!.reduce((n, row) => n + ((row.gates >>> step) & 1), 0))
          const trace = levels.map((v, k) => 'M' + (1 + 2 * k) + ' 11v-' + (v ? 2 + v : 0)).join('')
          return html`<button type="button" title=${caption(i)} aria-label=${address(i) + ' ' + caption(i)}
            aria-pressed=${index === i} @click=${() => load(i)}>
            <svg viewBox="0 0 32 12" preserveAspectRatio="none" aria-hidden="true">
              <path d=${trace} stroke="#ffab50" stroke-width="1.5" />
            </svg>${String(slot + 1).padStart(2, '0')}
          </button>`
        })}
      </div>
    </section>`
}

export const library: LoopLibrary = {
  id: 'cracklebank',
  title: 'Crackle Bank',
  accent: '#ffb454',
  surface: '#372a26',
  help: '128 snapshots combine modeled drums, strings and rapid electronic rolls. Load Sounds to keep the beat, Pattern to keep the drums, or Both. The key lights show rhythmic density.',
  snapshots: 128,
  loop,
  label,
  start,
  panel,
}
const deck = createDeck(library)
export const device: Device = {
  ...deck,
  dials: [
    ...deck.dials,
    {
      key: 'bankMode',
      label: 'Bank recall',
      choices: modes,
      value: 0,
      min: 0,
      max: 2,
      step: 1,
      advanced: true,
    },
  ],
  presets: deck.presets.map(({ patch }, i) => ({ name: programs[i] ?? caption(patch.snapshot!), patch })),
}
