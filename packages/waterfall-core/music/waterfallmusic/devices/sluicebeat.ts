import { recording, readTake } from '@waterfallmusic/sdk/devices/tape'
import type { AudioFrame, Device, Dial, Face, Hit, Patch } from '@waterfallmusic/sdk/devices/types'

const tau = 2 * Math.PI
const hatNote = 46
const baseNote = 32
const pitchLabels = ['Rest', 'Repeat', ...Array.from({ length: 13 }, (_, i) => '+' + i)]
const modes = ['Strike', 'Slide', 'Tie', 'Hold']
const waves = ['pitch', 'mix', 'hat']
const contours = [2, 1, 9, 5, 2, 0, 14, 1]

function dial(key: string, label: string, min: number, max: number, value: number, unit = ''): Dial {
  return { key, label, min, max, value, step: 1, unit }
}
function choice(key: string, label: string, choices: string[], value: number): Dial {
  return { ...dial(key, label, 0, choices.length - 1, value), choices }
}
const dials: Dial[] = [
  dial('drumGap', 'Drum interval', 1, 16, 3, 'steps'),
  dial('hatGap', 'Hat interval', 1, 16, 2, 'steps'),
  dial('shift', 'Hat offset', 0, 31, 0, 'steps'),
  dial('weave', 'Alternate hat gap', 0, 8, 0, 'steps'),
  dial('reset', 'Restart every', 0, 24, 0, 'steps'),
  dial('chance', 'Hat chance', 0, 100, 87, '%'),
  dial('collision', 'Impact transfer', 0, 100, 62, '%'),
  dial('seed', 'Seed', 0, 255, 17),
  dial('span', 'Pitch span', 1, 8, 5),
  choice('travel', 'Travel', ['Forward', 'Reverse', 'Bounce', 'Double ends', 'Wander', 'Scatter'], 0),
  dial('gate', 'Drum gate', 1, 100, 80, '%'),
  choice('gateSource', 'Gate length', ['Internal', 'Follow input'], 0),
  dial('glide', 'Pitch glide', 0, 150, 8, 'ms'),
  dial('fall', 'Pitch drop', 0, 36, 18, 'st'),
  dial('body', 'Body decay', 20, 480, 185, 'ms'),
  dial('overtone', 'Overtone', 0, 100, 27, '%'),
  dial('toneA', 'Body A', -48, 24, 0, 'st'),
  dial('toneB', 'Body B', -48, 24, 12, 'st'),
  dial('pitchDepth', 'Pitch motion', 0, 1200, 9, 'ct'),
  dial('mixDepth', 'Blend motion', 0, 100, 12, '%'),
  dial('grit', 'Noise blend', 0, 100, 15, '%'),
  dial('spray', 'Noise decay', 2, 110, 16, 'ms'),
  dial('edge', 'Hat tone', 0, 100, 65, '%'),
  dial('hatCut', 'Hat cutoff', 200, 20000, 14500, 'Hz'),
  dial('hatBlend', 'Hat noise', 0, 100, 65, '%'),
  dial('hatTail', 'Hat decay', 8, 300, 93, 'ms'),
  dial('motion', 'Hat motion', 0, 100, 53, '%'),
  ...waves.flatMap((key, i) => {
    const name = ['Pitch', 'Blend', 'Hat'][i]!
    return [
      { ...dial(key + 'Rate', name + ' rate', 0.01, 150, [8.25, 100, 12.7][i]!, 'Hz'), step: 0.01 },
      dial(key + 'Hold', name + ' hold (0 runs)', 0, 360, 0, '°'),
    ]
  }),
  dial('drumLevel', 'Drum level', 0, 100, 90, '%'),
  dial('hatLevel', 'Hat level', 0, 100, 90, '%'),
  dial('spread', 'Stereo width', 0, 100, 47, '%'),
  ...contours.map((v, i) => ({
    ...choice('pitch' + (i + 1), 'Drum pitch ' + (i + 1), pitchLabels, v),
    advanced: true,
  })),
  ...contours.map((_, i) => ({
    ...choice('play' + (i + 1), 'Drum mode ' + (i + 1), modes, 1),
    advanced: true,
  })),
]

const defaults: Patch = Object.fromEntries(dials.map(d => [d.key, d.value]))

// Modulation can place a stepped control between detents. Quantize only the
// discrete addresses so fractional automation cannot create invalid MIDI keys.
function detents(p: Patch) {
  const patch = { ...defaults, ...p }
  for (const key of ['drumGap', 'hatGap', 'shift', 'weave', 'reset', 'seed', 'span', 'travel', 'gateSource'])
    patch[key] = Math.round(patch[key]!)
  for (let i = 1; i <= 8; i++) {
    patch['pitch' + i] = Math.round(patch['pitch' + i]!)
    patch['play' + i] = Math.round(patch['play' + i]!)
  }
  return patch
}

// A decision depends on its lane and index. Muting one lane cannot shift later draws.
function roll(seed: number, index: number) {
  let x = Math.imul(index + 1, 0x9e3779b1) ^ Math.imul(seed + 1, 0x85ebca6b)
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d)
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b)
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296
}

function position(mode: number, index: number, span: number, previous: number, chance: number) {
  if (span === 1) return 0
  switch (mode) {
    case 1:
      return span - 1 - (index % span)
    case 2:
      return span - 1 - Math.abs((index % (2 * span - 2)) - (span - 1))
    case 3: {
      const pos = index % (2 * span)
      return Math.min(pos, 2 * span - 1 - pos)
    }
    case 4:
      return index === 0 ? 0 : (previous + span + (chance < 0.5 ? -1 : 1)) % span
    case 5:
      return Math.floor(chance * span)
    default:
      return index % span
  }
}

interface DrumHit extends Hit {
  rotorStep?: number
  // Relative offsets keep a tied contour intact across transposition and shifts.
  links?: { offset: number; delta: number }[]
}

interface Pulse {
  held?: boolean
  slot: number
  drum?: DrumHit
  hat?: DrumHit
  contact: boolean
}

// Both rotors start together. Moving the hat changes only its phase.
// A tie changes the sounding pitch without another attack. A hold only
// extends the gate. Repeat recalls the last pitch even after a rest.
function pulses(p: Patch, length: number, input: readonly Hit[] = []) {
  let active: DrumHit | undefined
  const cells: Pulse[] = []
  let pitch = baseNote
  let slot = 0
  const cycle = p.reset! || length
  const gap = p.hatGap!
  const skew = Math.min(gap - 1, p.weave!)
  const shift = p.shift! % (gap * 2)
  for (let at = 0; at < length; at++) {
    const step = at % cycle
    const until = Math.min(cycle - step, length - at)
    if (step === 0) {
      active = undefined
      pitch = baseNote
      slot = 0
    }
    const strike = step % p.drumGap! === 0
    if (strike) {
      const index = step / p.drumGap!
      slot = position(p.travel!, index, p.span!, slot, roll(p.seed! + 431, index))
    }
    const cell: Pulse = { slot, contact: false }
    const key = p['pitch' + (slot + 1)]!
    const mode = p['play' + (slot + 1)]!
    const drum = strike && key !== 0 && mode < 2
    if (strike && key === 0) active = undefined
    const phase = (step - shift + gap * 2) % (gap * 2)
    const hat = (phase === 0 || phase === gap + skew) && roll(p.seed!, step) < p.chance! / 100
    cell.contact = drum && hat
    const transfer = cell.contact ? p.collision! / 100 : 0
    if (strike && key !== 0) {
      if (mode !== 3 && key >= 2) pitch = baseNote + key - 2
      const distance = Math.min(p.drumGap!, cycle - step)
      const gate = p.gateSource
        ? input.find(n => Math.abs(n.at - at) < 1e-7 && n.length > 0)?.length
        : undefined
      const duration = Math.min(until, distance, gate ?? (distance * p.gate!) / 100)
      if (drum) {
        active = {
          at,
          rotorStep: step,
          note: pitch,
          length: duration,
          lane: 0,
          articulation: mode === 1 ? 'slide' : 'strike',
          velocity: Math.round(92 + (slot === 0 ? 7 : 0) + 28 * transfer),
        }
        cell.drum = active
      } else if (active) {
        cell.held = true
        active.length = at - active.at + duration
        const links: NonNullable<DrumHit['links']> = active.links ?? []
        active.links = links
        links.push({ offset: at - active.at, delta: pitch - active.note })
      }
    }
    if (hat && transfer < 1) {
      cell.hat = {
        at,
        rotorStep: step,
        note: hatNote,
        lane: 1,
        length: Math.min(until, 0.65),
        velocity: Math.max(1, Math.round((phase === 0 ? 74 : 94) * (1 - transfer))),
      }
    }
    cells.push(cell)
  }
  return cells
}

function process(patch: Patch, score: { length: number; notes: readonly Hit[] }) {
  const p = detents(patch)
  const notes: Hit[] = []
  for (const cell of pulses(p, score.length, score.notes)) {
    if (cell.drum) notes.push(cell.drum)
    if (cell.hat) notes.push({ ...cell.hat, articulation: 'hat' })
  }
  return { notes }
}

function oscillator(p: Patch, key: string, rate: number) {
  const hold = p[key + 'Hold']!
  const delta = (tau * p[key + 'Rate']!) / rate
  const fixed = Math.sin((tau * hold) / 360)
  return hold > 0 ? (_i: number) => fixed : (i: number) => Math.sin(delta * i)
}

function render(patch: Patch, f: AudioFrame) {
  const p = detents(patch)
  const { left, right, rate } = f
  left.fill(0)
  right.fill(0)
  const size = Math.min(left.length, right.length)
  const frames = (rate * 15) / f.tempo
  const hz = (n: number) => f.root * 2 ** ((n - 69) / 12)
  const vibrato = oscillator(p, 'pitch', rate)
  const blend = oscillator(p, 'mix', rate)
  const shimmer = oscillator(p, 'hat', rate)
  const ratioA = 2 ** (p.toneA! / 12)
  const ratioB = 2 ** (p.toneB! / 12)
  const cutoff = 1 - Math.exp((-tau * Math.min(rate * 0.45, p.hatCut!)) / rate)
  let last = hz(baseNote)
  for (const hit of f.scheduled ? f.notes : process(p, f).notes) {
    const start = Math.round(hit.at * frames)
    const hat =
      hit.articulation === 'hat' ||
      hit.lane === 1 ||
      (hit.lane === undefined && !hit.articulation && hit.note === hatNote)
    const velocity = ((hit.velocity / 127) * (hat ? p.hatLevel! : p.drumLevel!)) / 100
    const { links, curves, rotorStep } = hit as DrumHit
    const curve = curves?.bend
    let link = 0
    // Each pulse has its own noise stream. Filter decay never leaks into another hit.
    let noise = (roll(p.seed! + 97, hit.at + (hat ? 31 : 0)) * 4294967296) | 1
    let previous = 0
    const endOfGate = Math.round((hit.at + hit.length) * frames)
    const bodyTime = links?.length ? Math.max(p.body!, (hit.length * frames * 1000) / rate) : p.body!
    const tail = hat ? p.hatTail! : Math.max(bodyTime, p.spray!)
    const end = Math.min(size, start + Math.ceil((tail * rate) / 1000), hat ? size : endOfGate)
    const release = Math.max(1, 0.003 * rate)
    const fadeIn = rate * (hat ? 0.0004 : 0.00085)
    // Removing a coincident hat must leave later hats on their own sides.
    const bar = f.length / (f.bars ?? 1)
    const step = rotorStep ?? (hit.at % bar) % (p.reset! || bar)
    const side = (step - p.shift!) % (2 * p.hatGap!) === 0 ? 1 : -1
    const pan = hat ? ((side * p.spread!) / 100) * 0.78 : 0
    const gainL = Math.sqrt(1 - pan) * velocity
    const gainR = Math.sqrt(1 + pan) * velocity
    let tone = hz(hit.note)
    const from = step === 0 ? hz(baseNote) : last
    if (!hat) last = hz(hit.note + (links?.at(-1)?.delta ?? 0))
    const grit = p.grit! / 100
    const overtone = p.overtone! / 100
    const ringHz = 1700 + p.edge! * 29
    const hatMix = p.hatBlend! / 100
    const take = recording(hat ? 6 : 4)
    const speed = ((take.rate / rate) * f.root) / 440
    let filtered = 0
    let phaseB = 0
    const thump = 2 ** (p.fall! / 12) - 1
    let phase = 0
    let bend = thump
    let slide = p.glide! === 0 || hit.articulation === 'strike' ? 0 : from - tone
    const decayBend = Math.exp(-1 / (rate * 0.018))
    const decaySlide = p.glide! === 0 ? 0 : Math.exp(-3000 / (rate * p.glide!))
    const decay = Math.exp(-5500 / (rate * (hat ? p.hatTail! : bodyTime)))
    const decayNoise = Math.exp(-5500 / (rate * p.spray!))
    let envelope = 1
    let burst = 1
    for (let i = start; i < end; i++) {
      noise ^= noise << 13
      noise ^= noise >>> 17
      noise ^= noise << 5
      const white = noise / 2147483648
      const crack = (white - previous) * 0.5
      previous = white
      let sample: number
      if (hat) {
        const ring = Math.min(rate * 0.195, ringHz * (1 + p.motion! * 0.0018 * shimmer(i)))
        phase += (tau * ring) / rate
        const metal = Math.sin(phase) * Math.sin(phase * 1.47)
        filtered += cutoff * (hatMix * crack + (1 - hatMix) * metal - filtered)
        sample = 0.55 * envelope * filtered
      } else {
        const next = links?.[link]
        if (next && i >= Math.round((hit.at + next.offset) * frames)) {
          const target = hz(hit.note + next.delta)
          slide = p.glide! ? tone + slide - target : 0
          tone = target
          link++
        }
        let semitones = hit.bend ?? 0
        if (curve?.length) {
          const pos = ((i - start) * (curve.length - 1)) / (endOfGate - start)
          const idx = Math.floor(pos)
          const a = curve[idx]!
          semitones = a + ((curve[idx + 1] ?? a) - a) * (pos - idx)
        }
        const pitch =
          (tone + slide) * (1 + bend) * 2 ** ((semitones + (p.pitchDepth! * vibrato(i)) / 100) / 12)
        phase += (tau * Math.min(rate * 0.45, pitch * ratioA)) / rate
        phaseB += (tau * Math.min(rate * 0.45, pitch * ratioB)) / rate
        bend *= decayBend
        slide *= decaySlide
        const mix = Math.max(0, Math.min(1, overtone + (p.mixDepth! * blend(i)) / 100))
        const body = (1 - mix) * Math.sin(phase) + mix * Math.sin(phaseB)
        sample = 0.8 * ((1 - grit) * body * envelope + grit * crack * burst)
      }
      const weight = hat ? hatMix : grit
      sample =
        sample * (1 - 0.62 * weight) + weight * readTake(take, (i - start) * speed) * (hat ? envelope : burst)
      const gain = Math.min(1, (i - start) / fadeIn, (end - 1 - i) / release)
      left[i] = left[i]! + sample * gain * gainL
      right[i] = right[i]! + sample * gain * gainR
      envelope *= decay
      burst *= decayNoise
    }
  }
  // Smooth peak ceiling for overlapping metal tails.
  for (let i = 0; i < size; i++) {
    left[i] = left[i]! / Math.sqrt(1 + left[i]! ** 2)
    right[i] = right[i]! / Math.sqrt(1 + right[i]! ** 2)
  }
}

function face({ patch, html, svg, change, tick, length, notes, tempo }: Face) {
  const p = detents(patch)
  const grid = pulses(p, length, notes)
  const here = tick < 0 ? -1 : Math.floor(tick) % length
  const count = grid.filter(x => x.contact).length
  const drum = grid.filter(x => x.drum).length
  const hats = grid.filter(x => x.hat).length
  const spin = (step: number) => {
    const gap = p.hatGap!
    const span = gap * 2
    change({ shift: (p.shift! + step + span) % span })
  }
  const positionPad = (step: number, row: number) =>
    '--sb-x:' + ((step % 4) + 2) + ';--sb-y:' + (2 * Math.floor(step / 4) + row) + ';--sb-wide:' + (step + 2)
  return html`
  <style>
    .sluicebeat {
      container-type:inline-size;
      color:#112b46;
      padding:clamp(7px,1.3cqi,13px);
      border:1px solid #a0b9d2;
      border-radius:5px 22px 7px 22px;
      background:repeating-linear-gradient(0deg,#fff1 0 1px,#072c5010 1px 2px,transparent 2px 4px),
        linear-gradient(125deg,#fbfeff,#a0afc0 33%,#d7e1e5 68%,#728399);
      box-shadow:inset 0 2px #fff,inset -1px -4px #485a70,0 4px 8px #0008;
      font:700 12px/1.25 Arial,sans-serif;
      font-variant-numeric:tabular-nums;
    }
    .sluicebeat .sluicebeat-stage {
      display:grid;grid-template-columns:minmax(188px,32%) minmax(0,1fr);
      gap:clamp(8px,1.6cqi,16px);
    }
    .sluicebeat .sb-drive {
      display:grid;place-items:center;min-width:0;align-content:center;
      padding:10px;
      background:linear-gradient(115deg,#00164199,transparent 44%,#05234c8a),
        var(--cascade) center 44% / cover,#122747;
      border-radius:4px 18px 4px 18px;
      box-shadow:inset 0 3px 7px #020e2bdb,0 1px #fff;
    }
    .sluicebeat .sluicebeat-disc {
      width:min(100%,268px);height:auto;display:block;aspect-ratio:1;border-radius:50%;
      box-shadow:0 4px 12px #040721cf, inset 1px 2px #fff;
      background:radial-gradient(circle,transparent 0 66%,#051d4080 67% 68%,transparent 69%),
        conic-gradient(from 50deg,#d6ebff,#485b75,#f8ffff,#8198ae,#f0f8ff,#304266,#a4bbcd,#d6ebff);
    }
    .sluicebeat .sluicebeat-cards {
      display:grid;gap:9px;align-content:center;min-width:0;padding-block:4px;
    }
    .sluicebeat .sb-count {
      display:flex;gap:8px;justify-content:center;flex-wrap:wrap;align-items:center;
      font:700 12px/1.2 monospace;
      background:#031734e3;border:1px solid #95bad5;padding:6px 8px;border-radius:14px;
      box-shadow:0 2px 3px #0006;max-width:100%;margin-top:10px;
    }
    .sluicebeat .sb-count span {white-space:nowrap}
    .sluicebeat .sluicebeat-tools {
      display:grid;grid-template-columns:48px 1fr 48px;align-items:center;
      background:linear-gradient(#102044,#072e56);
      padding:4px 5px;gap:6px;border-radius:6px 17px 5px 6px;
      box-shadow:inset 1px 2px 3px #0008,0 1px #fff;min-width:0;
    }
    .sluicebeat .sluicebeat-tools output {
      text-align:center;color:#97fffc;font:700 13px/1.2 monospace;
      text-shadow:0 0 6px #16c9e659;
    }
    .sluicebeat .sb-matrix {
      display:grid;
      grid-template-columns:54px repeat(4,minmax(0,1fr));
      grid-template-rows:repeat(2,46px 44px);
      gap:4px;
      padding:6px;
      border-radius:8px;
      background:linear-gradient(#122541,#193457);
      box-shadow:inset 1px 2px 3px #050e1f,0 1px #fff;
    }
    .sluicebeat .sb-matrix button {grid-column:var(--sb-x);grid-row:var(--sb-y)}
    .sluicebeat .sb-group {align-self:center;grid-column:1;text-align:center;color:#cdedff;font-size:12px}
    .sluicebeat .sb-group small {display:block;font:700 10px/1.3 monospace;color:#92cadf}
    .sluicebeat .sb-group.play {color:#ffcb8c}
    .sluicebeat button {
      color:#e7faff;display:grid;
      border:1px solid #112538;border-radius:6px;
      place-items:center;cursor:pointer;
      padding:2px;margin:0;min-width:0;
      font:700 12px/1 Arial,sans-serif;touch-action:manipulation;
      background:linear-gradient(155deg,#235db5,#183979);
      box-shadow:inset 0 1px #b5dfff9c,inset 0 -4px #091b48,0 2px 3px #0008;
    }
    .sluicebeat .sb-matrix button span {font:700 11px/1 monospace;letter-spacing:.04em;opacity:.91}
    .sluicebeat button:focus-visible {outline:2px solid #fff;outline-offset:1px}
    .sluicebeat button:hover {border-color:#fff;filter:brightness(1.12)}
    .sluicebeat button:active {transform:translateY(2px)}
    .sluicebeat .sb-mode {background:linear-gradient(165deg,#305474,#192c49);color:#ffcf93}
    .sluicebeat button[data-step=now] {
      color:#1c2743;background:linear-gradient(#ffe8b1,#ffa247);
      box-shadow:inset 0 2px #fff, inset 0 -3px #a45c18,0 0 7px #fcae59aa
    }
    .sluicebeat button[data-step=rest] {background:#0a1b39;color:#e1eafb}
    .sluicebeat button[data-step=parked] {
      color:#c8d2e1;background:linear-gradient(#273348,#1d2535);
      border:1px dashed #65748a;box-shadow:inset 0 -3px #10182b
    }
    .sluicebeat .sluicebeat-tools button {
      min-height:44px;color:#00274f;font:900 23px Arial,sans-serif;
      background:linear-gradient(#e3feff,#5dd7f2);
      box-shadow:inset 0 1px #f8ffff,inset 0 -4px #2e7c9a;
    }
    .sluicebeat .sluicebeat-tools button:last-child {border-radius:5px 14px 5px 5px}
    .sluicebeat .sb-hold {display:grid;grid-template-columns:auto repeat(3,minmax(0,1fr));gap:5px;align-items:center}
    .sluicebeat .sb-hold b {padding-left:5px;text-transform:uppercase;font:900 11px Arial,sans-serif;letter-spacing:.08em}
    .sluicebeat .sb-hold button {
      display:flex;align-items:center;justify-content:center;gap:8px;min-height:46px;
      background:linear-gradient(#305475,#162b4b);color:#d1fbff;
    }
    .sluicebeat .sb-hold button[aria-pressed=true] {color:#112e49;background:linear-gradient(#cdfff9,#48ddf9);box-shadow:inset 0 -3px #3184a5}
    .sluicebeat .sb-hold svg {width:32px;height:32px}
    .sluicebeat .sb-hold small {display:block;font:700 11px monospace;margin-top:3px}
    @container (min-width:875px) {
      .sluicebeat .sb-matrix {grid-template-columns:58px repeat(8,minmax(0,1fr));grid-template-rows:56px 50px}
      .sluicebeat .sb-matrix button {grid-column:var(--sb-wide);grid-row:1}
      .sluicebeat .sb-matrix button.sb-mode {grid-row:2}
      .sluicebeat .sb-matrix .sb-last {display:none}
    }
    @container (max-width:625px) {
      .sluicebeat .sluicebeat-stage {grid-template-columns:1fr}
      .sluicebeat .sb-drive {grid-template-columns:minmax(0,200px) minmax(75px,112px);gap:10px;justify-content:center}
      .sluicebeat .sb-count {flex-direction:column;gap:9px;padding:10px 6px;margin:0;border-radius:8px}
      .sluicebeat .sluicebeat-cards {padding-top:0}
    }
    @container (max-width:500px) {
      .sluicebeat .sb-hold {grid-template-columns:repeat(3,minmax(0,1fr))}
      .sluicebeat .sb-hold b {grid-column:1/-1;padding:0}
    }
    @container (max-width:390px) {
      .sluicebeat .sb-matrix {grid-template-columns:40px repeat(4,minmax(0,1fr));gap:3px;padding:4px}
      .sluicebeat .sb-group {font-size:11px}
      .sluicebeat .sb-hold svg {width:23px;height:23px}
      .sluicebeat .sb-hold button {gap:3px}
      .sluicebeat .sluicebeat-tools {grid-template-columns:46px 1fr 46px}
    }
    @container (max-width:284px) {
      .sluicebeat .sb-drive {padding:5px;gap:4px;grid-template-columns:minmax(0,1fr) 75px}
      .sluicebeat .sb-count {font-size:11px;padding:8px 3px}
      .sluicebeat .sb-matrix button {font-size:11px;letter-spacing:-.02em}
      .sluicebeat .sb-hold svg {width:18px;height:18px}
      .sluicebeat .sb-hold button {font-size:11px}
    }
  </style>
  <div class="sluicebeat">
    <div class="sluicebeat-stage">
      <div class="sb-drive">
        <svg class="sluicebeat-disc" viewBox="0 0 220 220" role="img"
          aria-label=${drum + ' drum hits, ' + hats + ' hat hits and ' + count + ' contacts in ' + length + ' steps'}>
          <circle cx="110" cy="110" r="104" fill="#152348" stroke="#1a2536" stroke-width="2"/>
          <circle cx="110" cy="110" r="85" stroke="#214580" stroke-width="20" fill="none"/>
          <circle cx="110" cy="110" r="62" stroke="#091a34" stroke-width="16" fill="none"/>
          ${grid.map(
            (cell, i) => svg`
            <g transform=${'rotate(' + ((360 * i) / length) + ' 110 110)'}>
              <path d="M110 9v6" stroke=${here === i ? '#fff' : '#94afcd'} stroke-width=${here === i ? 4 : 1.4}/>
              <path d="M107 65 Q95 66 95 79 L104 78 Q102 71 112 70 Z" fill=${here === i ? '#fff' : '#6389b9'} stroke="#17355d"/>
              ${cell.contact ? svg`<path d="M110 24V48" stroke="#ffbc56" stroke-width="6"/><path d="M110 24V48" stroke="#fffbcf" stroke-width="2"/>` : null}
              <path d="M110 16l7 8-7 8-7-8z" fill=${cell.hat ? '#5bfff3' : '#142a4b'} stroke=${cell.hat ? '#e9ffff' : '#597eaa'}/>
              <circle cx="110" cy="48" r=${cell.drum ? cell.drum.velocity / 18 : 3} fill=${cell.drum ? '#ffaf52' : cell.held ? '#ffe4ae' : '#526b84'}/>
              ${here === i ? svg`<path d="M105 64L110 57L115 64Z" fill="#fff"/>` : null}
            </g>`,
          )}
          <circle cx="110" cy="110" r="35" fill="#071c34" stroke="#b8d8f2" stroke-width="2"/>
          <text x="110" y="101" text-anchor="middle" font-size="10.5" fill="#a2e3fa">CONTACT</text>
          <text x="110" y="128" text-anchor="middle" font-size="27" font-family="monospace" fill="#fffbc8">${String(count).padStart(2, '0')}</text>
        </svg>
        <div class="sb-count">
          <span style="color:#ffbf75">● Drum ${drum}</span>
          <span style="color:#70ffeb">◆ Hat ${hats}</span>
        </div>
      </div>
      <div class="sluicebeat-cards">
        <div class="sluicebeat-tools">
          <button type="button" aria-label="Move hats one step earlier" @click=${() => spin(-1)}>−</button>
          <output>Hat shift +${p.shift}</output>
          <button type="button" aria-label="Move hats one step later" @click=${() => spin(1)}>+</button>
        </div>
        <div class="sb-matrix">
          <div class="sb-group">Pitch<small>st</small></div>
          <div class="sb-group play">Attack</div>
          <div class="sb-group sb-last">Pitch<small>st</small></div>
          <div class="sb-group play sb-last">Attack</div>
          ${contours.map((_, i) => {
            const key = 'pitch' + (i + 1)
            const value = p[key]!
            const label = pitchLabels[value]!
            const edit = (direction: number) =>
              change({ [key]: (value + direction + pitchLabels.length) % pitchLabels.length })
            const state =
              i >= p.span! ? 'parked' : grid[here]?.slot === i ? 'now' : value === 0 ? 'rest' : 'active'
            return html`<button type="button" style=${positionPad(i, 1)} data-step=${state}
          aria-label=${'Cycle drum step ' + (i + 1) + ', ' + label + (state === 'parked' ? ', outside pitch span' : '')}
          title=${'Drum ' + (i + 1) + ' · ' + label + ' · Shift-click to lower'}
          @click=${(e: MouseEvent) => edit(e.shiftKey ? -1 : 1)}
          @keydown=${(e: KeyboardEvent) => {
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              e.preventDefault()
              e.stopPropagation()
              edit(e.key === 'ArrowDown' ? -1 : 1)
            }
          }}>
            <span>${i + 1}</span><strong>${label}</strong>
          </button>`
          })}
        ${contours.map((_, i) => {
          const key = 'play' + (i + 1)
          const mode = p[key]!
          const label = modes[mode]!
          return html`<button type="button" class="sb-mode" style=${positionPad(i, 2)} data-step=${i >= p.span! ? 'parked' : grid[here]?.slot === i ? 'now' : 'active'}
            title=${['New attack', 'New attack with glide', 'Glide without attack', 'Sustain without retuning'][mode]}
            aria-label=${'Cycle mode for step ' + (i + 1) + ', ' + label}
            @click=${() => change({ [key]: (mode + 1) % modes.length })}><span>${i + 1}</span><strong>${label}</strong></button>`
        })}</div>
        <div class="sb-hold"><b>Freeze</b>${waves.map((key, i) => {
          const hold = key + 'Hold'
          const phase = ((Math.max(0, tick) * 15) / tempo) * p[key + 'Rate']!
          const angle = p[hold]! || (phase % 1) * 360
          const name = ['Pitch', 'Blend', 'Hat'][i]
          return html`<button type="button" aria-label=${name + ' modulation hold'} aria-pressed=${p[hold]! > 0 ? 'true' : 'false'}
            title=${name + ' · ' + Math.round(angle) + '°'}
            @click=${() => change({ [hold]: p[hold] ? 0 : Math.round((phase % 1) * 360) || 360 })}>
            <svg viewBox="0 0 30 30" aria-hidden="true">
              <circle cx="15" cy="15" r="13" stroke="currentColor" fill="#071a34"/>
              <path d="M4 15q6 -12 11 0t11 0" stroke="#8cf2ff" fill="none" stroke-width="1.5"/>
              <g transform=${'rotate(' + angle + ' 15 15)'}><circle cx="15" cy="5" r="2.6" fill="#ffbe6c"/></g>
            </svg><span>${name}<small>${p[hold] ? 'Held' : 'Run'}</small></span></button>`
        })}</div>
      </div>
    </div>
  </div>`
}

export const device: Device = {
  id: 'sluicebeat',
  title: 'Sluice Beat',
  kind: 'generator',
  accent: '#8fddff',
  surface: '#0d2343',
  help: 'Bright spokes mark drum and hat contacts. Tap a pitch to raise it or Shift-click to lower it. Strike and Slide attack again. Tie glides and Hold sustains. Freeze locks a modulation phase.',
  dials,
  process,
  render,
  face,
  presets: [
    { name: 'Copper lock', patch: {} },
    {
      name: 'Chain ferry',
      patch: {
        drumGap: 4,
        hatGap: 3,
        weave: 1,
        shift: 1,
        chance: 100,
        collision: 98,
        seed: 31,
        span: 4,
        travel: 2,
        pitch1: 2,
        pitch2: 2,
        pitch3: 1,
        pitch4: 6,
        body: 305,
        fall: 23,
        overtone: 12,
        grit: 6,
        hatTail: 65,
        edge: 84,
        motion: 76,
      },
    },
    {
      name: 'Salt glass',
      patch: {
        drumGap: 2,
        hatGap: 1,
        shift: 1,
        chance: 65,
        collision: 25,
        seed: 73,
        span: 8,
        travel: 5,
        pitch2: 11,
        pitch4: 0,
        pitch6: 6,
        pitch8: 13,
        gate: 55,
        glide: 27,
        fall: 7,
        body: 103,
        overtone: 74,
        grit: 34,
        spray: 26,
        edge: 90,
        hatTail: 42,
        motion: 88,
        spread: 92,
      },
    },
    {
      name: 'Deep reach',
      patch: {
        drumGap: 5,
        hatGap: 4,
        chance: 98,
        weave: 2,
        collision: 100,
        seed: 103,
        span: 3,
        travel: 3,
        pitch1: 2,
        pitch2: 3,
        pitch3: 1,
        fall: 11,
        glide: 40,
        play2: 2,
        pitchDepth: 58,
        mixDepth: 24,
        toneB: 19,
        body: 420,
        overtone: 8,
        grit: 9,
        edge: 21,
        hatTail: 218,
        motion: 18,
        spread: 34,
      },
    },
  ],
}
