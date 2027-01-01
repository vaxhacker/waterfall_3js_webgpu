import type { Control, Device, Hit, Patch, Score } from '@waterfallmusic/sdk/devices/types'

import { controlLimit, inputNotes, noteLimit } from '@waterfallmusic/sdk/devices/types'

const axes = ['bend', 'timbre', 'pressure'] as const
const labels = ['Pitch', 'Slide', 'Pressure']
const shapes = ['Sine', 'Square', 'Triangle', 'Random']
type Axis = (typeof axes)[number]
type Gesture = Hit & { curves?: Partial<Record<Axis, number[]>> }
const clip = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v))
const phase = (t: number) => t - Math.floor(t)

function random(seed: number, cell: number) {
  let x = Math.imul(cell + 1, 0x13579bdf) ^ Math.imul(seed, 0x2bc7325b)
  x = Math.imul(x ^ (x >>> 16), 0x21f0aaad)
  x = Math.imul(x ^ (x >>> 15), 0x735a2d97)
  return ((x ^ (x >>> 15)) >>> 0) / 2147483648 - 1
}

function wave(p: Patch, time: number) {
  const duty = 0.5 + 0.0045 * p.shape!
  const t = phase(time)
  const skew = t < duty ? (0.5 * t) / duty : 0.5 + (0.5 * (t - duty)) / (1 - duty)
  switch (Math.round(p.wave!)) {
    case 0:
      return Math.sin(Math.PI * 2 * skew)
    case 1:
      return t < duty ? 1 : -1
    case 2:
      return 1 - 4 * Math.abs(skew - 0.5)
    default: {
      const cell = Math.floor(time)
      const a = random(p.seed!, cell)
      const b = random(p.seed!, cell + 1)
      const fade = clip(t / Math.max(0.001, 0.5 + 0.005 * p.shape!))
      return a + (b - a) * fade * fade * (3 - 2 * fade)
    }
  }
}

function envelope(p: Patch, length: number) {
  const axis = axes[Math.round(p.target!)]!
  const high = axis === 'bend' ? p.range! : 127
  const low = axis === 'bend' ? -high : 0
  const base = (p.base! * high) / 100
  const amount = (p.amount! * high * (axis === 'bend' ? 2 : 1)) / 100
  const cycles = (length * 2 ** Math.round(p.speed!)) / 16
  const attack = p.attack! / 100
  const decay = Math.min(1 - attack, p.decay! / 100)
  const shift = p.shift! / 100
  const at = (u: number) => {
    const rising = attack > 0 ? clip(u / attack) : 1
    const falling = decay > 0 ? clip((1 - u) / decay) : 1
    const t = u * cycles - shift
    const sample = t < 0 ? 0 : wave(p, t) * Math.min(rising, falling)
    return clip(base + amount * sample, low, high)
  }
  return { at, axis, base, amount, attack, decay, cycles, low, high }
}

function select(score: Score, p: Patch) {
  const valid = inputNotes(score)
    .filter(
      n =>
        n.at >= 0 &&
        n.at < score.length &&
        n.length > 0 &&
        Number.isFinite(n.length) &&
        Number.isInteger(n.note) &&
        n.note >= 0 &&
        n.note <= 127 &&
        Number.isInteger(n.velocity) &&
        n.velocity > 0 &&
        n.velocity <= 127,
    )
    .map(n => ({ ...n, length: Math.min(n.length, (score.until ?? score.length) - n.at) }))
    .sort((a, b) => a.at - b.at || a.note - b.note)
  return valid.map((n, i) => ({
    n: n as Gesture,
    active: !p.part || (p.part === 1 ? valid[i + 1]?.at !== n.at : valid[i - 1]?.at !== n.at),
  }))
}
// When a stepped note replaces an axis, keep other curves at their original
// speed. A child receives only the portion of the gesture that it occupies.
function segment(h: Gesture, axis: Axis, index: number, count: number) {
  const child: Gesture = { ...h }
  if (!h.curves) return child
  const curves: NonNullable<Hit['curves']> = {}
  for (const a of axes) {
    const values = h.curves[a]
    if (a === axis || !values?.length) continue
    const last = values.length - 1
    const intervals = Math.max(1, Math.ceil(last / count))
    const part = Array.from({ length: intervals + 1 }, (_, i) => {
      const t = Math.min(last, ((index + i / intervals) * last) / count)
      const lo = Math.floor(t)
      return values[lo]! + (values[Math.ceil(t)]! - values[lo]!) * (t - lo)
    })
    curves[a] = part
    const mean = (part.reduce((sum, v) => sum + v, 0) - 0.5 * (part[0]! + part[intervals]!)) / intervals
    child[a] = a === 'bend' ? mean : Math.round(mean)
  }
  if (Object.keys(curves).length) child.curves = curves
  else delete child.curves
  return child
}
function process(p: Patch, s: Score) {
  const notes: Gesture[] = []
  const input = select(s, p)
  const slides: Gesture[] = []
  let room = noteLimit(s) - input.length
  const limit = controlLimit(s)
  const controls: Control[] = s.controls.slice(0, limit).map(c => ({ ...c }))
  for (const { n, active } of input) {
    if (!active) {
      notes.push(n)
      continue
    }
    const env = envelope(p, n.length)
    // A curve spans the entire hit. Keep unaffected expression data when
    // stacking this transform after a different axis.
    const count = Math.min(1536, Math.max(32, Math.ceil(env.cycles * 8)))
    const samples = Array.from({ length: count + 1 }, (_, i) => env.at(i / count))
    const mean = (samples.reduce((a, v) => a + v, 0) - 0.5 * (samples[0]! + samples[count]!)) / count
    const hit: Gesture = {
      ...n,
      [env.axis]: env.axis === 'bend' ? mean : Math.round(mean),
      curves: { ...n.curves, [env.axis]: samples },
    }
    if (!p.delivery) {
      notes.push(hit)
      continue
    }
    // The stepped mode can play through ordinary note receivers.
    // Slide is explicitly channel-wide in this mode. No other CC is touched.
    if (env.axis === 'timbre') {
      notes.push(hit)
      slides.push(hit)
      continue
    }
    const steps = Math.min(room + 1, 32, Math.max(2, Math.ceil(8 * env.cycles)))
    room -= steps - 1
    for (let i = 0; i < steps; i++) {
      const value = env.at((i + 0.5) / steps)
      const at = n.at + (n.length * i) / steps
      const length = Math.min(n.at + (n.length * (i + 1)) / steps - at, s.length - at)
      if (length <= 0) continue
      const child = segment(n, env.axis, i, steps)
      if (env.axis === 'bend') {
        const rounded = Math.round(value)
        notes.push({ ...child, at, length, note: clip(n.note + rounded, 0, 127), bend: value - rounded })
      } else {
        const pressure = Math.round(value)
        notes.push({
          ...child,
          at,
          length,
          pressure,
          velocity: clip(Math.round((n.velocity * pressure) / 64), 1, 127),
        })
      }
    }
  }
  // A MIDI channel has one slide lane. The most recent key takes it,
  // yielding to an older held key on release and to neutral at rest.
  // Reserve room for every start and end before sampling the curves.
  const budget = Math.floor((limit - controls.length) / slides.length)
  if (slides.length && budget >= 2) {
    const times = new Set<number>()
    for (const h of slides) {
      h.channelSlide = true
      const samples = h.curves!.timbre!
      const count = Math.min(budget - 1, samples.length - 1)
      for (let j = 0; j < count; j++) times.add(h.at + (h.length * j) / count)
      times.add(h.at + h.length)
    }
    let previous: number | undefined
    const down: Gesture[] = []
    let next = 0
    for (const at of [...times].sort((a, b) => a - b)) {
      while (next < slides.length && slides[next]!.at <= at) down.push(slides[next++]!)
      while (down.length && down.at(-1)!.at + down.at(-1)!.length <= at) down.pop()
      const h = down.at(-1)
      let value = 64
      if (h) {
        const samples = h.curves!.timbre!
        const last = samples.length - 1
        const i = Math.min(last, ((at - h.at) * last) / h.length)
        const lo = Math.floor(i)
        value = Math.round(samples[lo]! + (samples[Math.ceil(i)]! - samples[lo]!) * (i - lo))
      }
      if (value !== previous && at <= s.length)
        controls.push({ at: Math.min(at, s.length - 1e-7), value, cc: 74 })
      previous = value
    }
  }
  notes.sort((a, b) => a.at - b.at)
  return p.delivery && Math.round(p.target!) === 1
    ? { notes, controls: controls.sort((a, b) => a.at - b.at) }
    : { notes }
}

export const device: Device = {
  id: 'baylight',
  title: 'Bay Light',
  kind: 'transform',
  surface: '#101831',
  accent: '#8eeefe',
  help: 'Trace an expression curve on each note. Steps converts pitch to keys, pressure to velocity and slide to channel CC 74.',
  dials: [
    { key: 'target', advanced: true, label: 'Lane', min: 0, max: 2, step: 1, value: 0, choices: labels },
    {
      key: 'part',
      label: 'Voices',
      min: 0,
      max: 2,
      step: 1,
      value: 0,
      choices: ['All', 'Highest', 'Lowest'],
    },
    { key: 'wave', advanced: true, label: 'Waveform', min: 0, max: 3, step: 1, value: 0, choices: shapes },
    {
      key: 'speed',
      label: 'Cycle',
      min: 0,
      max: 7,
      step: 1,
      value: 3,
      choices: ['1', '1/2', '1/4', '1/8', '1/16', '1/32', '1/64', '1/128'],
    },
    { key: 'shape', label: 'Shape', min: -100, max: 100, step: 1, value: 22, unit: '%' },
    { key: 'shift', advanced: true, label: 'Time shift', min: -100, max: 100, step: 1, value: 8, unit: '%' },
    { key: 'attack', label: 'Rise', min: 0, max: 100, step: 1, value: 18, unit: '%' },
    { key: 'decay', label: 'Fall', min: 0, max: 100, step: 1, value: 27, unit: '%' },
    { key: 'amount', advanced: true, label: 'Amount', min: -100, max: 100, step: 1, value: 32, unit: '%' },
    { key: 'base', label: 'Base', min: -100, max: 100, step: 1, value: 0, unit: '%' },
    { key: 'range', label: 'Pitch limit', min: 1, max: 60, step: 1, value: 4, unit: 'st' },
    { key: 'seed', label: 'Random seed', min: 1, max: 999, step: 1, value: 93 },
    { key: 'delivery', label: 'Output', min: 0, max: 1, step: 1, value: 0, choices: ['Lane', 'Steps'] },
  ],
  presets: [
    { name: 'Beacon', patch: { wave: 0, target: 0 } },
    {
      name: 'Signal flags',
      patch: {
        wave: 1,
        target: 2,
        amount: 42,
        base: 55,
        delivery: 1,
        shape: -14,
        attack: 0,
        decay: 12,
        speed: 4,
      },
    },
    {
      name: 'Fog banks',
      patch: { wave: 3, target: 1, amount: 36, base: 54, speed: 2, part: 1, shape: 85, seed: 237 },
    },
    {
      name: 'Sea stairs',
      patch: { wave: 2, target: 0, range: 7, amount: 42, speed: 3, delivery: 1, shift: -25 },
    },
  ],
  process,
  whole: p => !!p.delivery,
  face(state) {
    const { html, svg, tick, patch: p, change } = state
    const chosen = select(state, p).filter(item => item.active)
    const hit = (chosen.find(({ n }) => n.at <= tick && n.at + n.length > tick) ?? chosen[0])?.n
    const env = envelope(p, hit?.length ?? 4)
    const phaseNow = hit ? clip((tick - hit.at) / hit.length) : 0
    const y = (v: number) => 113 - (96 * (v - env.low)) / (env.high - env.low)
    const steps = clip(Math.ceil(env.cycles * 8), 128, 1536)
    const line = Array.from(
      { length: steps + 1 },
      (_, j) => (12 + (336 * j) / steps).toFixed(2) + ',' + y(env.at(j / steps)).toFixed(2),
    ).join(' ')
    const width = 336 * env.attack
    const tail = 336 * env.decay
    const unit = env.axis === 'bend' ? ' st' : ''
    const arrow = (e: KeyboardEvent) => {
      const up = Number(e.key === 'ArrowUp') - Number(e.key === 'ArrowDown')
      const right = Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft')
      if (!up && !right) return
      e.stopPropagation()
      e.preventDefault()
      change({ amount: clip(p.amount! + up, -100, 100), shift: clip(p.shift! + right, -100, 100) })
    }
    const edit = (e: PointerEvent) => {
      const node = e.currentTarget as HTMLElement
      if (e.type === 'pointerdown') {
        if (!e.isPrimary || e.button !== 0) return
        node.setPointerCapture(e.pointerId)
      } else if (!node.hasPointerCapture(e.pointerId)) return
      const box = node.getBoundingClientRect()
      const x = (360 * (e.clientX - box.left)) / box.width
      const v = (130 * (e.clientY - box.top)) / box.height
      change({
        shift: Math.round(clip((x - 180) / 1.68, -100, 100)),
        amount: Math.round(clip((65 - v) / 0.48, -100, 100)),
      })
    }
    const lane = Math.round(p.target!)
    const shape = Math.round(p.wave!)
    const readout = p.delivery ? ['Stepped keys', 'Channel CC 74', 'Velocity pulses'][lane] : 'Per-note curve'
    return html`
      <style>
        .unit[data-model="baylight"] .baylight-scope {
          container-type:inline-size;
          padding:clamp(7px,1.7cqi,16px);
          color:#d9eeff;
          border-radius:19px 19px 10px 10px;
          background:linear-gradient(135deg,#4b5d9d,#283c72 23%,#111c4d 64%,#28407c 90%,#435899);
          border:1px solid #0e1632;
          box-shadow:inset 1px 2px #9eb0e1,inset 0 -4px #091737,0 3px 9px #0008;
          font:700 12px/1.3 Arial,sans-serif;
          font-variant-numeric:tabular-nums;
        }
        .baylight-scope .bl-route,.baylight-scope .bl-footer {
          display:flex;align-items:center;justify-content:space-between;gap:7px;flex-wrap:wrap;
        }
        .baylight-scope .bl-route {padding:3px 1px 10px}
        .baylight-scope .bl-air {
          display:flex;align-items:center;gap:9px;
          font:900 italic 17px/1 Arial,sans-serif;
          color:#e5faff;text-shadow:0 1px #061c3a;
        }
        .baylight-scope .bl-air svg {width:29px;height:25px;overflow:visible;color:var(--bl)}
        .baylight-scope .bl-axis {
          display:flex;gap:3px;flex:1 1 220px;max-width:490px;background:#091034;
          border-radius:26px;padding:4px;box-shadow:inset 0 2px 3px #030924,0 1px #7694d5;
        }
        .baylight-scope button {
          color:#d7eaff;
          background:linear-gradient(#4964a6,#1c2d5b);
          border:1px solid #0a1133;border-radius:6px;
          padding:5px;
          min-height:44px;min-width:0;
          font:700 13px/1.1 Arial,sans-serif;
          cursor:pointer;
          box-shadow:inset 0 1px #8daaf2,inset 0 -3px #0a133d,0 2px 4px #0006;
          touch-action:manipulation;
        }
        .baylight-scope .bl-axis button {flex:1;min-height:43px;border-radius:22px}
        .baylight-scope button[aria-pressed=true] {
          background:linear-gradient(#fff6,transparent 75%),var(--bl);
          color:#071e3c;
          border-color:#fff8;
          box-shadow:inset 0 -3px #141d6c4a,0 0 9px color-mix(in srgb,var(--bl) 45%,transparent);
        }
        .baylight-scope button:hover {border-color:#fff;filter:brightness(1.1)}
        .baylight-scope button:active {transform:translateY(2px)}
        .baylight-scope :focus-visible {outline:2px solid #ffeb9c;outline-offset:2px}
        .baylight-scope .bl-console {display:grid;grid-template-columns:minmax(0,1fr) clamp(123px,20cqi,197px);gap:10px}
        .baylight-scope .bl-screen {
          background:#040b21;
          min-width:0;
          padding:6px;
          border:1px solid #010519;
          box-shadow:0 1px #aac1ff7a,inset 1px 3px 4px #000;
          border-radius:12px;
          display:grid;
          grid-template-rows:1fr auto;
        }
        .baylight-scope .baylight-draw {
          position:relative;touch-action:none;
          cursor:crosshair;user-select:none;border-radius:8px 8px 2px 2px;
          min-height:193px;overflow:hidden;
          background:
            repeating-linear-gradient(0deg,#120c302b 0 1px,transparent 1px 3px),
            linear-gradient(145deg,#081a3bdd,#08326294 44%,#17205094 66%,#0c1539e6),
            var(--cascade) center 50%/cover,#081637;
          box-shadow:inset 0 2px 7px #000b;
        }
        .baylight-scope .baylight-draw svg {
          display:block;position:absolute;width:100%;height:100%;pointer-events:none;
        }
        .baylight-scope .bl-target {
          position:absolute;transform:translate(-50%,-50%);
          width:17px;height:17px;box-sizing:border-box;
          border-radius:50%;border:3px solid #ffe69c;
          box-shadow:0 0 0 1px #5f3e38,0 0 9px #ffda68,inset 0 0 2px #000;
          pointer-events:none;
        }
        .baylight-scope .bl-target:before {content:"";position:absolute;inset:4px;background:#fff7cc;border-radius:50%}
        .baylight-scope .bl-values {
          display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:2px;
          padding-top:5px;
        }
        .baylight-scope .bl-values span {
          display:flex;gap:4px 9px;align-items:center;justify-content:center;flex-wrap:wrap;
          font:700 11px/1.1 Arial,sans-serif;
          letter-spacing:.06em;text-transform:uppercase;
          background:#112047;color:#c9daf9;padding:6px 2px;
        }
        .baylight-scope .bl-values b {
          font:700 13px monospace;letter-spacing:0;color:var(--bl);
          text-transform:none;
        }
        .baylight-scope .bl-waves {
          display:grid;grid-template-rows:repeat(4,minmax(52px,1fr));gap:6px;
        }
        .baylight-scope .bl-waves button {display:flex;align-items:center;justify-content:center;gap:7px;flex-wrap:wrap}
        .baylight-scope .bl-waves svg {width:44px;height:20px;display:block}
        .baylight-scope .bl-waves small {display:block;width:49px;text-align:left;font-size:12px}
        .baylight-scope .bl-footer {margin:10px 3px 0;font:700 12px/1.3 monospace}
        .baylight-scope .bl-footer b {color:var(--bl);font-weight:700}
        .baylight-scope .bl-footer button {padding:4px 13px}
        @container(max-width:610px) {
          .baylight-scope .bl-console {grid-template-columns:minmax(0,1fr)}
          .baylight-scope .baylight-draw {min-height:154px}
          .baylight-scope .bl-waves {grid-template-rows:auto;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px}
          .baylight-scope .bl-waves button {flex-direction:column;padding:6px 1px;gap:3px}
          .baylight-scope .bl-waves small {width:auto;text-align:center}
          .baylight-scope .bl-waves svg {max-width:90%}
          .baylight-scope .bl-air {font-size:15px}
        }
        @container(max-width:425px) {
          .baylight-scope .bl-axis {flex-basis:100%}
          .baylight-scope .bl-air {font-size:14px;padding-left:5px}
          .baylight-scope .bl-values span {flex-direction:column;font-size:10px}
          .baylight-scope .bl-values b {font-size:11px}
          .baylight-scope .bl-footer {margin-inline:0;font-size:11px}
        }
        @container(max-width:290px) {
          .baylight-scope .bl-screen {padding:4px}
          .baylight-scope .bl-waves small,.baylight-scope .bl-axis button {font-size:11px}
          .baylight-scope .bl-values b {font-size:10px}
          .baylight-scope .bl-target {width:14px;height:14px}
        }
      </style>
      <div class="baylight-scope" style=${'--bl:' + ['#70fcff', '#f4b5ff', '#a4ffcd'][lane]}>
        <div class="bl-route">
          <strong class="bl-air"><svg viewBox="0 0 30 26" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path d="M12 10H5M11 6L6 3M18 10H25M19 6L24 3M13 5H17L20 21H10ZM11 14H19M12 9H18M1 23Q5 20 9 23T17 23T25 23T31 23"/>
          </svg>${hit ? 'Key ' + hit.note : 'Preview'}</strong>
          <div class="bl-axis" role="group" aria-label="Expression lane">
            ${labels.map((name, i) => html`<button type="button" aria-pressed=${lane === i} @click=${() => change({ target: i })}>${name}</button>`)}
          </div>
        </div>
        <div class="bl-console">
          <div class="bl-screen">
            <div class="baylight-draw" role="slider" tabindex="0" aria-label="Amount, left and right shift time"
              aria-valuemin="-100" aria-valuemax="100" aria-valuenow=${p.amount}
              aria-valuetext=${p.amount + ' percent, time shift ' + p.shift + ' percent'} @pointerdown=${edit} @pointermove=${edit} @keydown=${arrow}>
              <svg viewBox="0 0 360 130" preserveAspectRatio="none" aria-hidden="true">
                ${Array.from({ length: 17 }, (_, i) => svg`<path d=${'M' + (12 + 21 * i) + ' 8v114'} stroke="#98bbf9" opacity=${i % 4 ? 0.22 : 0.5} vector-effect="non-scaling-stroke"/>`)}
                ${[17, 41, 65, 89, 113].map(v => svg`<path d=${'M12 ' + v + 'h336'} stroke="#98bbf9" opacity=".31" vector-effect="non-scaling-stroke"/>`)}
                <path d=${'M12 113l' + width + ' -96H' + (348 - tail) + 'L348 113Z'} fill="#9372ff" opacity=".21"/>
                <path d=${'M12 113l' + width + ' -96H' + (348 - tail) + 'L348 113'} stroke="#e3b8ff" fill="none" stroke-width="1.6" stroke-dasharray="5 4" vector-effect="non-scaling-stroke"/>
                <path d=${'M12 ' + y(clip(env.base, env.low, env.high)) + 'h336'} stroke="#c9dfff" opacity=".65" vector-effect="non-scaling-stroke"/>
                <polyline points=${line} stroke="#041431" stroke-width="6" opacity=".68" fill="none" vector-effect="non-scaling-stroke"/>
                <polyline points=${line} stroke="var(--bl)" stroke-width="3" stroke-linejoin="round" fill="none" vector-effect="non-scaling-stroke"/>
                <path d=${'M' + (180 + p.shift! * 1.68) + ' 8v114 M12 ' + (65 - p.amount! * 0.48) + 'h336'}
                  stroke="#ffde90" opacity=".75" stroke-dasharray="4 4" vector-effect="non-scaling-stroke"/>
                ${phaseNow > 0 && phaseNow < 1 ? svg`<path d=${'M' + (12 + 336 * phaseNow) + ' 8V121'} stroke="#fff" opacity=".9" vector-effect="non-scaling-stroke"/>` : null}
              </svg>
              <i class="bl-target" style=${'left:' + (180 + p.shift! * 1.68) / 3.6 + '%;top:' + (65 - p.amount! * 0.48) / 1.3 + '%'}></i>
            </div>
            <div class="bl-values">
              <span>Depth<b>${env.amount.toFixed(1)}${unit}</b></span>
              <span>Base<b>${env.base.toFixed(1)}${unit}</b></span>
              <span>Shift<b>${p.shift}%</b></span>
            </div>
          </div>
          <div class="bl-waves" role="group" aria-label="Waveform">
            ${shapes.map((name, i) => {
              const patch = { ...p, wave: i }
              const path = Array.from(
                { length: 49 },
                (_, k) => k + ',' + (9 - 7 * wave(patch, k / 24)).toFixed(1),
              ).join(' ')
              return html`<button type="button" aria-pressed=${i === shape} @click=${() => change({ wave: i })}>
                <svg viewBox="0 0 48 18" aria-hidden="true"><polyline points=${path} stroke="currentColor" stroke-width="1.8" fill="none"/></svg>
                <small>${name}</small></button>`
            })}
          </div>
        </div>
        <div class="bl-footer"><span>Rise ${p.attack}% · Fall ${Math.round(env.decay * 100)}%</span>
          ${shape === 3 ? html`<button type="button" @click=${() => change({ seed: 1 + (p.seed! % 999) })}>Reseed · ${p.seed}</button>` : null}
          <b>${readout}</b>
        </div>
      </div>`
  },
}
