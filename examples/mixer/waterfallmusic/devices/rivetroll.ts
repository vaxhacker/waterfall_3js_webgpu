import { recording, readTake } from '@waterfallmusic/sdk/devices/tape'
import { inputNotes, noteLimit, padSource } from '@waterfallmusic/sdk/devices/types'
import type { Device, Dial, Hit, Patch, Score } from '@waterfallmusic/sdk/devices/types'

const drums = [
  { name: 'Kick', note: 36, color: '#ff885a', ratio: 0.128, noise: 0.085, pan: 0 },
  { name: 'Hat', note: 42, color: '#71decf', ratio: 2.55, noise: 0.84, pan: -0.37 },
  { name: 'Snap', note: 38, color: '#ffcc74', ratio: 0.43, noise: 0.61, pan: 0.12 },
  { name: 'Tom', note: 45, color: '#afbcff', ratio: 0.263, noise: 0.14, pan: 0.33 },
  { name: 'Bell', note: 56, color: '#f09cc8', ratio: 1.32, noise: 0.24, pan: -0.2 },
]
const spacing = [3, 4, 6, 8, 12, 16, 24, 36, 48]
const ticks = 24 // subdivisions per score step, exact for both triplet and straight rolls
const steps = ['⅛', '⅙', '¼', '⅓', '½', '⅔', '1', '1½', '2']

function dial(key: string, label: string, value: number, min = 0, max = 100, unit = '%'): Dial {
  return { key, label, value, min, max, unit, step: 1 }
}
function select(key: string, label: string, value: number, choices: string[]): Dial {
  return {
    ...dial(key, label, value, 0, choices.length - 1, ''),
    choices,
    advanced: ['trigger', 'first', 'motion'].includes(key),
  }
}

const triggers = ['Loop', 'Once', 'Sync', 'Keys', 'Gated', 'Kill']
const dials = [
  select('trigger', 'Trigger', 0, triggers),
  dial('cycle', 'Roll every', 4, 1, 24, ' steps'),
  dial('hits', 'Strikes', 4, 1, 12, ''),
  select(
    'spacing',
    'Spacing',
    4,
    steps.map(n => n + (n === '2' || n === '1½' ? ' steps' : ' step')),
  ),
  dial('reply', 'Reply delay', 3, 0, 16, ' × ⅛ step'),
  dial('width', 'Gate width', 76, 5),
  select('motion', 'Travel', 1, ['Restart', 'Carry']),
  select(
    'first',
    'First drum',
    0,
    drums.map(d => d.name),
  ),
  dial('divert', 'Divert', 32),
  select('route', 'Path', 0, ['Each hit', 'Hold roll', 'Alternate', 'Key latch', 'Toggle rolls']),
  select('target', 'Divert to', 0, ['Two ahead', ...drums.map(d => d.name)]),
  dial('accent', 'Divert accent', 7, -48, 48, ''),
  select('tap', 'Send', 0, [
    'All hits',
    'First',
    'Repeats',
    'Last regular',
    'Reply',
    'Direct',
    'Diverted',
    'Hold path',
  ]),
  dial('seed', 'Variation', 47, 1, 999, ''),
  dial('tail', 'Body decay', 185, 15, 600, ' ms'),
  select('curve', 'Decay shape', 0, ['Exponential', 'Linear', 'Rounded']),
  dial('fall', 'Pitch drop', 53),
  dial('dropTime', 'Pitch decay', 34, 3, 170, ' ms'),
  select('fmMode', 'Modulation', 0, ['Linear', 'Exponential', 'Through zero']),
  dial('fm', 'FM amount', 28),
  dial('blend', 'Noise mix', 44),
  select('grain', 'Noise source', 0, ['Kit', 'Register', 'Pad 1', 'White']),
  dial('noiseTime', 'Noise decay', 98, 8, 400, ' ms'),
  select('filter', 'Noise filter', 1, ['Low pass', 'Band pass', 'High pass']),
  dial('color', 'Cutoff', 61),
  dial('ring', 'Resonance', 36),
  dial('sweep', 'Filter fall', 54),
]
function patch(values: Patch): Patch {
  const result: Patch = {}
  for (const d of dials) {
    const n = values[d.key]!
    result[d.key] = Number.isFinite(n) ? Math.max(d.min, Math.min(d.max, Math.round(n))) : d.value
  }
  return result
}

// A keyed decision keeps routing separate from the noise stream and frame rate.
function dice(seed: number, index: number) {
  let x = Math.imul(index + 17, 0x9e3779b1) ^ Math.imul(seed, 0xb5297a4d)
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d)
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b)
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296
}

interface Strike extends Hit {
  lane: number
  head: boolean
  reply: boolean
  diverted: boolean
}
interface Roll {
  at: number
  stop: number
  velocity: number
}

function starts(p: Patch, inputs: Hit[], end: number) {
  const rolls: Roll[] = []
  if (p.trigger === 5) return rolls
  if (p.trigger === 3 || p.trigger === 4) {
    // A chord is one trigger. Its strongest note sets the accent and gate.
    for (const h of inputs) {
      const last = rolls.at(-1)
      if (last?.at === h.at) continue
      if (last) last.stop = Math.min(last.stop, h.at)
      rolls.push({
        at: h.at,
        stop: p.trigger === 4 ? Math.min(end, h.at + h.length) : end,
        velocity: h.velocity,
      })
    }
  } else {
    const resets = p.trigger === 2 ? inputs.map(n => n.at) : []
    let at = 0
    let next = 0
    while (at < end) {
      while (next < resets.length && resets[next]! <= at) next++
      const stop = Math.min(end, at + p.cycle!, resets[next] ?? end)
      rolls.push({ at, stop, velocity: 127 })
      if (p.trigger === 1) break
      at = stop
    }
  }
  return rolls
}

function plan(p: Patch, score: Score) {
  const end = score.length
  const limit = noteLimit(score)
  const inputs = inputNotes(score)
    .filter(h => h.at >= 0 && h.at < end && h.length > 0 && h.velocity > 0)
    .sort((a, b) => a.at - b.at || b.velocity - a.velocity)
  const rolls = starts(p, inputs, end)
  const gap = spacing[p.spacing!]!
  const strikes: Strike[] = []
  let clipped = 0
  let cursor = p.first!
  let gateEnd = score.held?.reduce((end, h) => Math.max(end, h.at + h.length), 0) ?? 0
  let input = 0
  for (const [group, { at: base, stop, velocity }] of rolls.entries()) {
    if (strikes.length >= limit) break
    if (!p.motion) cursor = p.first!
    // Read the key state only on the rising edge, even for overlapping keys.
    while (input < inputs.length && inputs[input]!.at <= base) {
      const key = inputs[input++]!
      gateEnd = Math.max(gateEnd, key.at + key.length)
    }
    const latched =
      p.route === 3
        ? gateEnd > base
        : p.route === 4
          ? group % 2 === 1
          : dice(p.seed!, group * 16) < p.divert! / 100
    const hits = p.hits!
    const count = hits + Number(p.reply! > 0)
    const train: Strike[] = []
    for (let j = 0; j < count; j++) {
      const reply = j === hits
      const offset = reply ? (hits - 1) * gap + 3 * p.reply! : j * gap
      const at = base + offset / ticks
      if (at >= stop) {
        clipped += count - j
        break
      }
      const head = j === 0
      const diverted =
        !head &&
        (p.route === 0
          ? dice(p.seed!, group * 16 + j) < p.divert! / 100
          : latched && (p.route !== 2 || j % 2 === 1))
      const lane = diverted ? (p.target ? p.target - 1 : (cursor + 2) % drums.length) : cursor
      const interval = j === hits - 1 && p.reply ? 3 * p.reply : gap
      const level = head ? 117 : reply ? 53 : 99 - j * 5
      const accent = diverted ? p.accent! : 0
      train.push({
        at,
        length: Math.min(stop - at, (interval * p.width!) / (100 * ticks)),
        note: drums[lane]!.note,
        velocity: Math.min(127, Math.max(1, Math.round((velocity * (level + accent)) / 127))),
        lane,
        head,
        reply,
        diverted,
      })
      if (!reply) cursor = (cursor + 1) % drums.length
    }
    // Selecting an output never changes the travel of the other drums.
    const last = train.findLast(s => !s.reply)
    for (const s of train) {
      if (strikes.length >= limit) break
      if (p.tap === 7) {
        const prior = strikes.at(-1)
        const held = prior && prior.diverted === s.diverted && (!s.head || p.trigger! < 3)
        if (held) prior.length = stop - prior.at
        else {
          if (prior) prior.length = Math.min(prior.length, s.at - prior.at)
          strikes.push({ ...s, length: stop - s.at })
        }
      } else if (
        !p.tap ||
        (p.tap === 1 && s.head) ||
        (p.tap === 2 && !s.head && !s.reply) ||
        (p.tap === 3 && s === last) ||
        (p.tap === 4 && s.reply) ||
        (p.tap === 5 && !s.diverted) ||
        (p.tap === 6 && s.diverted)
      )
        strikes.push(s)
    }
  }
  return { strikes, clipped, rolls }
}

function decay(position: number, curve: number) {
  if (position >= 1) return 0
  if (curve === 1) return 1 - position
  if (curve === 2) return (1 - position) * (1 + position)
  return Math.exp(-5 * position) * (1 - position)
}

const render: NonNullable<Device['render']> = (values, frame) => {
  const p = patch(values)
  const { rate, root, left, right } = frame
  left.fill(0)
  right.fill(0)
  const size = Math.min(left.length, right.length)
  const framesPerStep = (rate * 15) / frame.tempo
  const tau = 2 * Math.PI
  const damp = 1.95 - (1.82 * p.ring!) / 100
  const bendCoeff = Math.exp(-5 / (rate * p.dropTime! * 0.001))
  const fm = p.fm! / 100
  const pad = p.grain === 2 ? padSource(frame.sources ?? [], 1) : undefined
  const padSample = (i: number) => (pad ? ((pad.left[i] ?? 0) + (pad.right[i] ?? 0)) * 0.5 : 0)
  const strikes = frame.scheduled
    ? frame.notes.map(h => ({
        ...h,
        lane: (h.lane ?? 0) % drums.length,
        diverted: h.articulation === 'diverted',
      }))
    : plan(p, frame).strikes
  for (const s of strikes) {
    const drum = drums[s.lane]!
    const take = recording([4, 6, 14, 8, 9][s.lane]!)
    const speed = (take.rate / rate) * (root / 440) * 2 ** ((s.note - drum.note) / 12)
    const start = Math.round(s.at * framesPerStep)
    const gate = s.length * framesPerStep
    const body = rate * p.tail! * 0.001 * (s.lane === 1 ? 0.35 : 1)
    const air = rate * p.noiseTime! * 0.001
    const release = Math.max(1, Math.round(rate * 0.006))
    const frames = Math.min(
      size - start,
      Math.ceil(Math.max(body, air)),
      p.trigger === 4 ? Math.round((s.at + s.length) * framesPerStep) - start : Math.ceil(gate) + release,
    )
    const tone = root * drum.ratio * 2 ** ((s.note - drum.note) / 12)
    const noiseWeight = drum.noise * p.blend!
    const mix = noiseWeight / (noiseWeight + (1 - drum.noise) * (100 - p.blend!))
    const gain = (0.53 * s.velocity) / 127
    const pan = drum.pan + (s.diverted ? 0.11 : 0)
    const l = gain * Math.sqrt(1 - pan)
    const r = gain * Math.sqrt(1 + pan)
    let noise = Math.floor(dice(p.seed!, Math.round(s.at * ticks)) * 2147483647) | 1
    let phase = 0
    let mod = 0
    let bend = p.fall! * (s.lane === 0 ? 0.046 : 0.013)
    let low = 0
    let band = 0
    const modStep = (tau * Math.min(rate * 0.38, tone * (s.lane === 4 ? 2.712 : 1.513))) / rate
    for (let i = 0; i < frames; i++) {
      const noiseEnv = decay(i / air, p.curve!)
      const bodyEnv = decay(i / body, p.curve!)
      const attack = Math.min(1, i / (rate * 0.0006))
      const fade = Math.min(1, (frames - i - 1) / release)
      const deviation = Math.sin(mod) * fm * bodyEnv
      const ratio = p.fmMode === 0 ? 1 + deviation : p.fmMode === 1 ? 2 ** (deviation * 2) : 1 + deviation * 3
      const hz = Math.min(rate * 0.44, Math.max(-rate * 0.44, tone * (1 + bend) * ratio))
      phase += (tau * hz) / rate
      mod += modStep
      bend *= bendCoeff
      const drumTone = Math.sin(phase) * bodyEnv
      let raw: number
      if (p.grain === 0 || (p.grain === 2 && !pad?.left.length)) raw = readTake(take, i * speed)
      else if (p.grain === 1) {
        noise = (noise >>> 1) ^ (-(noise & 1) & 0x80200003)
        raw = noise & 1 ? 0.8 : -0.8
      } else if (p.grain === 2 && pad?.left.length) {
        const pos = (i * pad.rate) / rate
        const j = Math.floor(pos)
        raw = padSample(j) * (1 - (pos - j)) + padSample(j + 1) * (pos - j)
      } else {
        noise ^= noise << 13
        noise ^= noise >>> 17
        noise ^= noise << 5
        raw = noise / 2147483648
      }
      // Topology-preserving state variable filter, reset separately for each strike.
      const cutoff = 130 * 2 ** (p.color! * 0.054 + noiseEnv * p.sweep! * 0.02)
      const g = Math.tan(Math.PI * Math.min(0.43, cutoff / rate))
      const bp = (band + g * (raw - low)) / (1 + g * (g + damp))
      const lp = low + g * bp
      band = 2 * bp - band
      low = 2 * lp - low
      const filtered = p.filter === 0 ? lp : p.filter === 1 ? bp : raw - lp - damp * bp
      const sample = (drumTone * (1 - mix) + filtered * noiseEnv * mix) * attack * fade
      left[start + i] = left[start + i]! + sample * l
      right[start + i] = right[start + i]! + sample * r
    }
  }
  for (let i = 0; i < size; i++) {
    left[i] = Math.tanh(left[i]!)
    right[i] = Math.tanh(right[i]!)
  }
}

const face: Device['face'] = state => {
  const { html, svg, patch: values, change, length, tick, tempo } = state
  const p = patch(values)
  const { strikes, clipped, rolls } = plan(p, state)
  const x = (at: number) => 11 + (at * 458) / length
  const y = (lane: number) => 16 + lane * 21
  const now = tick >= 0 && tick < length
  const ms = Math.round(((spacing[p.spacing!]! / ticks) * 15000) / tempo)
  const travel = p.motion === 1
  const live = strikes.filter(s => now && tick >= s.at && tick < s.at + s.length)
  const triggerHelp = [
    'Repeat throughout the loop',
    'One roll per loop',
    'Restart the pulse on a note',
    'One complete roll per note',
    'Stop the roll at note release',
    'Silence the rolls',
  ]
  return html`
 <section class="rivetroll-plate" aria-label="Rivet Roll drum track">
  <style>
   .rivetroll-plate {
     container-type:inline-size;
     color:#f9edcf;
     border-radius:6px;
     border:1px solid #1b0a0b;
     padding:clamp(7px,1.3cqi,14px);
     background:linear-gradient(90deg,#1e0d0e50,transparent 20% 70%,#18050870),
       repeating-linear-gradient(0deg,#1a040911 0 1px,#ffedc20d 1px 2px,transparent 2px 3px),
       linear-gradient(#993f3b,#632827 59%,#592527);
     font:700 12px/1.25 Arial,sans-serif;
     box-shadow:inset 0 2px #ef957d,inset 0 -4px #3c1415,inset 1px 0 #dc8d6f,0 4px 9px #0007;
   }
   .rivetroll-plate .rr-head,.rivetroll-plate .rr-strip,.rivetroll-plate .rr-foot {
     display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap
   }
   .rivetroll-plate .rr-head {
     padding:3px 2px 10px;
     color:#fff1c9;
     text-shadow:0 1px #311014;
   }
   .rivetroll-plate .rr-stamp {
     display:flex;align-items:center;gap:7px;
     text-transform:uppercase;letter-spacing:.02em;
     font:italic 1000 clamp(15px,3.2cqi,21px)/1 Arial,sans-serif;
   }
   .rivetroll-plate .rr-stamp svg {width:25px;flex:none}
   .rivetroll-plate .rr-stamp:after {
     content:"";height:12px;width:clamp(15px,9cqi,90px);
     background:repeating-linear-gradient(-62deg,#ffe1a6 0 4px,transparent 4px 8px)
   }
   .rivetroll-plate .rr-counters {
     padding:4px 9px;
     background:linear-gradient(#21171a,#322123);
     box-shadow:inset 1px 2px 3px #000c,0 1px #dd8b72;
     border-radius:3px;
     font:700 13px/1.4 monospace;color:#ffcc85;
     text-shadow:0 0 6px #ff6a4594;letter-spacing:.025em;
   }
   .rivetroll-plate .rr-triggers {
     display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:6px;
     background:linear-gradient(#341719,#622021);
     border-radius:7px;padding:5px;
     box-shadow:inset 0 2px 4px #170708,0 1px #e69572;
   }
   .rivetroll-plate button.rr-key {
     --rr:#ffdaa4;
     appearance:none;
     min-height:44px;
     min-width:0;
     padding:5px 2px;
     border:1px solid #141213;
     border-radius:5px;
     display:flex;
     align-items:center;
     justify-content:center;
     gap:6px;
     font:800 13px/1 Arial,sans-serif;
     cursor:pointer;
     color:#fff3cf;
     background:linear-gradient(#5b5148,#322c27);
     box-shadow:inset 0 1px #ffeec860,inset 0 -4px #1c1613,0 2px 3px #0009;
     touch-action:manipulation;
   }
   .rivetroll-plate .rr-triggers .rr-key {
     flex-direction:column;
     text-transform:uppercase;
     letter-spacing:.04em;
     font-size:12px;
     color:#302117;
     background:linear-gradient(#faedcc,#cfbe9e);
     box-shadow:inset 0 1px #fff,inset 0 -4px #87765b,0 2px 3px #0009;
   }
   .rivetroll-plate .rr-triggers button:last-child {color:#ffe7c6;background:linear-gradient(#db5847,#9e3029);box-shadow:inset 0 1px #ffe0c68a,inset 0 -4px #5d1a1d,0 2px 3px #0009}
   .rivetroll-plate .rr-key i {
     width:20px;height:5px;
     background:#2e2220;box-shadow:inset 0 1px 2px #000,0 1px #fff6;border-radius:2px;
   }
   .rivetroll-plate .rr-key[aria-pressed=true] {
     color:#201818;
     background:linear-gradient(#ffe285,#f69743);
     box-shadow:inset 0 2px 3px #4f160f88,0 1px #daa385;
   }
   .rivetroll-plate .rr-key[aria-pressed=true] i {
     background:#fffbc2;box-shadow:0 0 0 1px #d8793e,0 0 7px #fff1ab;
   }
   .rivetroll-plate .rr-key:hover {border-color:#fff2b3;filter:brightness(1.12)}
   .rivetroll-plate .rr-key:focus-visible {outline:2px solid white;outline-offset:1px}
   .rivetroll-plate .rr-key:active {transform:translateY(1px)}
   .rivetroll-plate .rr-strip {padding:10px 2px 5px}
   .rivetroll-plate .rr-strip strong,.rivetroll-plate .rr-foot strong {
     letter-spacing:.08em;text-transform:uppercase;font-size:11px;
   }
   .rivetroll-plate .rr-meter {font:700 12px monospace;color:#ffedbb}
   .rivetroll-plate .rr-chamber {
     display:grid;grid-template-columns:clamp(72px,15cqi,120px) minmax(0,1fr);gap:6px;
     padding:6px;
     border:1px solid #160b0b;
     background:linear-gradient(#413637,#281d1f 50%,#382a28);
     box-shadow:inset 2px 3px 5px #10070a,0 1px #d79173;
     border-radius:6px;
   }
   .rivetroll-plate .rr-lanes {
     display:grid;
     height:266px;
     grid-template-rows:repeat(5,minmax(0,1fr));
     gap:4px;
     padding:10px 0;
   }
   .rivetroll-plate .rr-lanes .rr-key {
     position:relative;
     padding:2px 10px 3px 3px;
     border-radius:5px 2px 2px 5px;
     box-shadow:inset 0 1px #fff3,inset 0 -3px #090a0b,0 1px 2px #0a0708;
     color:var(--rr);
     background:linear-gradient(#383a43,#26252d);
   }
   .rivetroll-plate .rr-lanes svg {width:31px;height:16px;max-width:45%}
   .rivetroll-plate .rr-lanes .rr-key:after {
     position:absolute;content:"";height:70%;width:4px;right:3px;top:15%;
     background:var(--rr);border-radius:1px;opacity:.45;
   }
   .rivetroll-plate .rr-lanes .rr-key[data-fire]:after {
     opacity:1;background:#fff6d8;box-shadow:0 0 8px 2px var(--rr);
   }
   .rivetroll-plate .rr-lanes .rr-key[aria-pressed=true] {
     background:linear-gradient(#ffffff52,transparent 65%),var(--rr);
     box-shadow:inset 0 1px #fff7,inset 0 -3px #0005; color:#1c1c23;
   }
   .rivetroll-plate .rr-screen {
     position:relative;
     min-width:0;
     border-radius:3px;
     background:
       linear-gradient(110deg,#12131bd9,#11121a9e 42%,#130d177f 63%,#171120dc),
       var(--cascade) center 53%/cover,#170c13;
     box-shadow:inset 0 3px 7px #000,0 1px #a67155;
   }
   .rivetroll-plate .rr-grid {
     position:absolute;top:0;left:0;
     width:100%;height:100%;display:block;
   }
   .rivetroll-plate .rr-strike {
     position:absolute;left:var(--x);top:var(--y);
     transform:translate(-50%,-50%);
     width:clamp(6px,1.6cqi,13px);aspect-ratio:1;
     border-radius:50%;background:var(--rr);border:1.5px solid var(--rr);
     box-shadow:0 1px 2px #000c;
   }
   .rivetroll-plate .rr-strike[data-first] {width:clamp(9px,2cqi,17px)}
   .rivetroll-plate .rr-strike[data-first]:after {
     position:absolute;content:"";inset:27%;border-radius:50%;background:#261823
   }
   .rivetroll-plate .rr-strike[data-echo] {background:#17121b;outline:1px solid #100c0e}
   .rivetroll-plate .rr-strike[data-alt]:before {
     position:absolute;content:"";top:-7px;left:-1px;right:-1px;height:2px;
     background:#fff;box-shadow:0 1px 2px #0009;
   }
   .rivetroll-plate .rr-strike[data-fire] {border-color:#fff;box-shadow:0 0 9px 3px var(--rr)}
   .rivetroll-plate .rr-strike[data-fire]:not([data-echo]) {background:#fff}
   .rivetroll-plate .rr-foot {margin-top:9px;gap:8px}
   .rivetroll-plate .rr-track {display:flex;align-items:center;gap:5px;flex:auto;max-width:260px}
   .rivetroll-plate .rr-track .rr-key {flex:1}
   .rivetroll-plate .rr-legend {
      display:flex;gap:12px;flex-wrap:wrap;align-items:center;color:#fbe9cc;font-size:12px
   }
   @container(max-width:620px) {
     .rivetroll-plate .rr-lanes .rr-key {flex-direction:column;gap:1px;font-size:12px}
     .rivetroll-plate .rr-foot {justify-content:center}
     .rivetroll-plate .rr-chamber {grid-template-columns:58px minmax(0,1fr);gap:4px;padding:4px}
     .rivetroll-plate .rr-legend {width:100%;justify-content:center}
   }
   @container(max-width:430px) {
     .rivetroll-plate .rr-triggers {grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}
     .rivetroll-plate .rr-stamp:after {display:none}
     .rivetroll-plate .rr-counters {font-size:12px;padding:4px}
     .rivetroll-plate .rr-key i {width:14px}
     .rivetroll-plate .rr-track {max-width:none}
   }
   @container(max-width:310px) {
     .rivetroll-plate .rr-counters {font-size:11px}
     .rivetroll-plate .rr-strip {gap:5px}
     .rivetroll-plate .rr-chamber {grid-template-columns:46px minmax(0,1fr)}
     .rivetroll-plate .rr-lanes .rr-key {font-size:11px}
     .rivetroll-plate .rr-lanes .rr-key:after {right:2px;width:3px}
     .rivetroll-plate .rr-legend {font-size:11px;gap:7px}
     .rivetroll-plate .rr-track {width:100%}
   }
  </style>
  <div class="rr-head">
    <strong class="rr-stamp"><svg width="28" height="18" viewBox="0 0 28 18" aria-hidden="true">
      <path fill="currentColor" d="m0 17 7-16h5L5 17zm8 0L15 1h5l-7 16zm8 0 7-16h5l-7 16z"/>
    </svg>Roll division</strong>
    <span class="rr-counters" title="Gap in steps and milliseconds">${steps[p.spacing!]} ${p.spacing! > 6 ? 'steps' : 'step'} · ${ms} ms</span>
  </div>
  <div class="rr-triggers" role="group" aria-label="Trigger mode">
    ${triggers.map(
      (name, i) => html`<button type="button" class="rr-key" title=${triggerHelp[i]}
      aria-pressed=${String(p.trigger === i)} @click=${() => change({ trigger: i })}><i></i>${name}</button>`,
    )}
  </div>
  <div class="rr-strip">
    <strong>First drum</strong>
    <span class="rr-meter">${p.trigger === 5 ? 'Stopped' : !rolls.length ? 'Waiting for notes' : clipped ? `${clipped} clipped` : `${rolls.length} rolls · ${strikes.length} hits`}</span>
  </div>
  <div class="rr-chamber">
    <div class="rr-lanes" role="group" aria-label="First drum">
      ${drums.map(
        (d, i) => html`<button type="button" class="rr-key" style=${'--rr:' + d.color}
        aria-pressed=${String(p.first === i)} ?data-fire=${live.some(s => s.lane === i)}
        aria-label=${'Start with ' + d.name} @click=${() => change({ first: i })}>
        <svg viewBox="0 0 36 16" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.8"
          d=${['M2 8q4-13 8 0t8 0 8 0 8 0', 'M2 3h32M2 7h32M18 3v11M12 14h12', 'M2 8h5l3-6 4 12 4-11 4 10 3-8 3 3h6', 'M5 3h26l-4 10H9zM5 6h26', 'M6 12q4-1 5-6c2-6 12-6 14 0q1 5 5 6zM16 15h4'][i]}/></svg>
        ${d.name}</button>`,
      )}
    </div>
    <div class="rr-screen" role="img"
        aria-label=${`${length} steps, ${strikes.length} hits, ${clipped} clipped. First drum ${drums[p.first!]!.name}.`}>
      <svg class="rr-grid" viewBox="0 0 480 116" preserveAspectRatio="none" aria-hidden="true">
        ${Array.from({ length: length + 1 }, (_, i) => svg`<path d=${`M${x(i)} 5v106`} stroke="#d0ced5" opacity=".2" vector-effect="non-scaling-stroke"/>`)}
        <path d=${rolls.map(r => `M${x(r.at)} 5v106`).join(' ')} stroke="#fff4dd" opacity=".42" stroke-width="2" vector-effect="non-scaling-stroke"/>
        ${p.trigger === 4 ? svg`<path d=${rolls.map(r => `M${x(r.at)} 4H${x(r.stop)}`).join(' ')} stroke="#9ee5db" stroke-width="2"/>` : ''}
        ${drums.map(
          (d, i) => svg`
          <path d=${`M0 ${y(i)}h480`} stroke=${d.color} opacity=".07" stroke-width="17"/>
          <path d=${`M0 ${y(i)}h480`} stroke=${d.color} opacity=".45" stroke-dasharray="2 4" vector-effect="non-scaling-stroke"/>`,
        )}
        ${strikes.map(
          s => svg`<rect x=${x(s.at)} y=${y(s.lane) - 1.9} width=${Math.max(1, (s.length * 458) / length)}
          height="3.8" rx="1.4" fill=${drums[s.lane]!.color} opacity=".56"/>`,
        )}
        ${now ? svg`<path d=${`M${x(tick)} 3v110`} stroke="#fff8ce" stroke-width="1.6" vector-effect="non-scaling-stroke"/><path d=${`M${x(tick) - 5} 2h10l-5 5z`} fill="#fff8ce"/>` : ''}
      </svg>
      ${strikes.map(
        s => html`<i class="rr-strike" aria-hidden="true"
        style=${`--rr:${drums[s.lane]!.color};--x:${x(s.at) / 4.8}%;--y:${y(s.lane) / 1.16}%`}
        ?data-first=${s.head} ?data-fire=${live.includes(s)} ?data-alt=${s.diverted} ?data-echo=${s.reply}></i>`,
      )}
    </div>
  </div>
  <div class="rr-foot">
    <div class="rr-legend"><span>● Hit</span><span>○ Reply</span><span>━ Diverted</span></div>
    <strong>Between rolls</strong>
    <div role="group" aria-label="Between rolls" class="rr-track">
      ${['Restart', 'Carry'].map(
        (name, i) => html`<button class="rr-key" type="button" aria-pressed=${String(travel === (i === 1))}
        @click=${() => change({ motion: i })}>${name}</button>`,
      )}
    </div>
  </div>
 </section>`
}

export const device: Device = {
  id: 'rivetroll',
  // A triggered train continues at the phase of the original note, including
  // across internal bar lines. Clocked patterns still restart each bar.
  whole: p => p.trigger === 3 || p.trigger === 4,
  title: 'Rivet Roll',
  kind: 'generator',
  accent: '#ffbf79',
  surface: '#321c24',
  help: 'Choose a starting drum on the left. Keys plays a roll per note and Gated stops it at release. Carry continues the drum order between rolls.',
  dials,
  presets: [
    { name: 'Copper Run', patch: patch({}) },
    {
      name: 'Bell Foundry',
      patch: patch({
        cycle: 6,
        hits: 3,
        spacing: 6,
        reply: 10,
        first: 4,
        motion: 0,
        divert: 0,
        tail: 385,
        blend: 15,
        curve: 2,
        fmMode: 2,
        fm: 56,
        fall: 12,
        ring: 64,
      }),
    },
    {
      name: 'Side Street',
      patch: patch({
        cycle: 3,
        hits: 6,
        spacing: 2,
        reply: 4,
        width: 51,
        route: 1,
        first: 2,
        divert: 64,
        seed: 13,
        grain: 1,
        filter: 2,
        noiseTime: 43,
        color: 42,
        blend: 71,
        curve: 1,
        tail: 91,
      }),
    },
    {
      name: 'Twin Punch',
      patch: patch({
        cycle: 2,
        hits: 2,
        spacing: 4,
        reply: 8,
        width: 96,
        route: 2,
        motion: 0,
        divert: 100,
        grain: 1,
        filter: 0,
        fall: 86,
        dropTime: 62,
        fmMode: 1,
        tail: 299,
        blend: 25,
      }),
    },
  ],
  process(values, score) {
    return {
      notes: plan(patch(values), score).strikes.map(({ at, length, note, velocity, lane, diverted }) => ({
        lane,
        articulation: diverted ? 'diverted' : 'direct',
        at,
        length,
        note,
        velocity,
      })),
    }
  },
  render,
  face,
}
