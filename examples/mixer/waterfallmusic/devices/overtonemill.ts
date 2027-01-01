import { choiceMenu } from '@waterfallmusic/sdk/choice'
import type { Device, AudioFrame, Hit, Dial, Patch, Face, Source } from '@waterfallmusic/sdk/devices/types'
import { followPointer } from '@waterfallsim/sdk/input/pointer'

const clamp = (x: number, lo = 0, hi = 1) => Math.max(lo, Math.min(x, hi))
const groupOf = (k: number) => (k % 3 === 2 ? 2 : k % 2)
const knob = (
  key: string,
  label: string,
  min: number,
  max: number,
  value: number,
  step = 1,
  unit = '',
  advanced = true,
): Dial => ({ key, label, min, max, value, step, unit, advanced })
const menu = (key: string, label: string, choices: string[], value = 0): Dial => ({
  ...knob(key, label, 0, choices.length - 1, value),
  choices,
})

const millDials: Dial[] = [
  menu('engine', 'Engine', ['Pads', 'Sines']),
  knob('tail', 'Upper partials', 0, 100, 0, 1, '%'),
  knob('metal', 'Inharmonicity', 0, 100, 0, 1, '%'),
  knob('phase', 'Phase spread', 0, 100, 70, 1, '%'),
  {
    ...knob('source', 'Source pad', 1, 3, 1),
    choices: Array.from({ length: 3 }, (_, i) => 'Pad ' + (i + 1)),
  },
  knob('rootKey', 'Original key', 24, 96, 60),
  knob('start', 'Start', 0, 95, 0, 1, '%'),
  knob('span', 'Window', 5, 100, 100, 1, '%'),
  menu('loop', 'Playback', ['Once', 'Loop']),
  menu('reverse', 'Direction', ['Forward', 'Reverse']),
  knob('attack', 'Attack', 1, 300, 3, 1, 'ms', false),
  knob('release', 'Release', 5, 1800, 460, 1, 'ms', false),
  knob('level', 'Level', 0, 100, 82, 1, '%', false),
  knob('wet', 'Filter mix', 0, 100, 68, 1, '%'),
  knob('brightness', 'Brightness', 0, 100, 57, 1, '%'),
  knob('focus', 'Focus', 0, 100, 32, 1, '%'),
  knob('colour', 'Colour', 0, 100, 35, 1, '%'),
  knob('stretch', 'Stretch', -50, 50, 0, 1, '%'),
  knob('width', 'Stereo width', 0, 100, 76, 1, '%'),
  knob('motion', 'Motion', 0, 100, 46, 1, '%'),
  menu('shape', 'Profile', ['Flare', 'Hollow', 'Vowel', 'Skew', 'Glass']),
  knob('period', 'Motion length', 1, 32, 16, 1, 'steps'),
  menu('holdLow', 'Fundamental', ['Follow', 'Hold'], 1),
  ...Array.from({ length: 24 }, (_, i) =>
    knob('b' + i, 'Band ' + (i + 1), 0, 100, Math.round(100 / (1 + i * 0.094)), 1, '%'),
  ),
  ...Array.from({ length: 24 }, (_, i) => menu('pin' + i, 'Pin ' + (i + 1), ['Move', 'Pin'])),
  ...[26, 45, 66, 85, 77, 50, 33, 27, 85, 66, 42, 25, 17, 30, 49, 71, 23, 76, 47, 63, 25, 69, 45, 81].map(
    (value, i) => knob('m' + i, 'Motion ' + (i + 1), 0, 100, value, 1, '%'),
  ),
]

// Source IDs keep their physical pad number even when earlier slots are empty.
function readPad(p: Patch, f: AudioFrame): Source | undefined {
  const slot = p.source!
  if (!Number.isInteger(slot) || slot < 1 || slot > 16) return
  const id = 'pad-' + slot
  const source = f.sources?.find(item => item.id === id)
  if (source && Number.isFinite(source.rate) && source.rate > 0 && source.left.length && source.right.length)
    return source
}

// The band centres interpolate bends in semitones. Integrate the resulting
// exponential speed between knots so a bend never resets the read position.
function sourceDistance(h: Hit, speed: number, gate: number): (age: number) => number {
  const curve = h.curves?.bend
  const fixed = Number.isFinite(h.bend) ? h.bend! : 0
  const step = (bend: number) => speed * 2 ** (clamp(Number.isFinite(bend) ? bend : fixed, -120, 120) / 12)
  if (!curve?.length || curve.length === 1) {
    const stride = step(curve?.[0] ?? fixed)
    return age => age * stride
  }
  const width = gate / (curve.length - 1)
  const strides = Float64Array.from(curve, step)
  const starts = new Float64Array(curve.length)
  const slopes = new Float64Array(curve.length)
  const position = (i: number, frames: number) => {
    const slope = slopes[i]!
    return starts[i]! + strides[i]! * (slope ? Math.expm1(slope * frames) / slope : frames)
  }
  for (let i = 0; i + 1 < strides.length; i++) {
    slopes[i] = Math.log(strides[i + 1]! / strides[i]!) / width
    starts[i + 1] = position(i, width)
  }
  // The last knot has zero slope, so release continues at the final pitch.
  return age => {
    const i = Math.min(strides.length - 1, Math.floor(age / width))
    return position(i, age - i * width)
  }
}

function padReader(p: Patch, f: AudioFrame, s: Source, h: Hit): (age: number) => number {
  const frames = Math.min(s.left.length, s.right.length)
  const unit = (f.rate * 15) / f.tempo
  const onset = Math.round(h.at * unit)
  const stop = Math.min(f.left.length, f.right.length, Math.ceil(f.length * unit)) - onset
  const speed = (s.rate / f.rate) * (f.root / 440) * 2 ** ((h.note - p.rootKey!) / 12)
  if (!frames || !Number.isFinite(speed) || !(speed > 0) || !(stop > 0)) return () => 0
  const distance = sourceDistance(h, speed, Math.max(1, Math.round((h.at + h.length) * unit) - onset))
  const first = Math.floor((frames * p.start!) / 100)
  const size = Math.min(frames - first, Math.max(1, Math.round((frames * p.span!) / 100)))
  const direction = p.reverse ? -1 : 1
  const head = p.reverse ? first + size - 1 : first
  const loop = !!p.loop
  const fade = loop ? Math.min(Math.floor(size / 4), Math.round(s.rate * 0.008)) : 0
  const period = size - fade
  // Locate the first silent output frame once. Pitch bends can change the
  // read speed, but the distance along either playback direction only grows.
  let end = stop
  let taper = 0
  if (!loop && distance(stop - 1) >= size) {
    let low = 0
    while (end - low > 1) {
      const mid = Math.floor((low + end) / 2)
      if (distance(mid) >= size) end = mid
      else low = mid
    }
    taper = Math.min(Math.floor(end / 4), Math.round(f.rate * 0.003))
  }
  const mono = (i: number) => (s.left[i]! + s.right[i]!) * 0.5
  const sample = (x: number) => {
    const i = Math.floor(x)
    const index = head + direction * i
    const a = mono(index)
    const b = mono(i + 1 < size ? index + direction : loop && !fade ? head : index)
    const value = a + (b - a) * (x - i)
    return Number.isFinite(value) ? value : 0
  }
  return age => {
    if (!(age >= 0 && age < end)) return 0
    const travel = distance(age)
    if (!loop) {
      const value = sample(travel)
      if (!taper || age < end - taper) return value
      const t = (end - 1 - age) / taper
      return value * t * t * (3 - 2 * t)
    }
    // The overlap already played the beginning of the next pass. Resume
    // after it so that the incoming head advances uninterrupted at the seam.
    const x = travel < size ? travel : fade + ((travel - size) % period)
    const value = sample(x)
    if (!fade || x < period) return value
    const t = (x - period) / fade
    return value + (sample(x - period) - value) * t * t * (3 - 2 * t)
  }
}

const motionGroups = [
  { name: 'Odd', hue: '#65f4e5' },
  { name: 'Even', hue: '#ffd168' },
  { name: 'Inharmonic', hue: '#f6f4ff' },
]
const motionKeys = motionGroups.map((_, g) => Array.from({ length: 8 }, (_, i) => `m${8 * g + i}`))

// Period is one full revolution in host sixteenths. A note onset never
// resets it, so simultaneous and overlapping notes share a single phase.
function motionPhase(p: Patch, tick: number) {
  const cycles = tick / clamp(p.period!, 1, 32)
  return 8 * (cycles - Math.floor(cycles))
}

// Monotone Hermite tangents vanish at local extrema. The mean of adjacent
// slopes keeps a steady ramp moving through intermediate knots.
function motionTangent(a: number, b: number) {
  return a * b <= 0 ? 0 : (2 * a * b) / (a + b)
}

function motionAt(p: Patch, g: number, tick: number): number {
  const keys = motionKeys[g]!
  const phase = motionPhase(p, tick)
  const i = Math.floor(phase)
  const t = phase - i
  const a = p[keys[i & 7]!]!
  const b = p[keys[(i + 1) & 7]!]!
  const d = b - a
  const left = motionTangent(a - p[keys[(i + 7) & 7]!]!, d)
  const right = motionTangent(d, p[keys[(i + 2) & 7]!]! - b)
  return clamp((a + t * (left + t * (3 * d - 2 * left - right + t * (left + right - 2 * d)))) / 100)
}

// The same Hermite segments expressed as Béziers. Centre every knot in a
// touch column. Two halves of the wrap segment meet at the display edges.
function motionCurve(p: Patch, g: number) {
  const values = motionKeys[g]!.map(key => 100 - p[key]!)
  let path = `M-15 ${values[7]}`
  for (let n = -1; n < 8; n++) {
    const x = n * 30 + 15
    const a = values[n & 7]!
    const b = values[(n + 1) & 7]!
    const d = b - a
    const y1 = a + motionTangent(a - values[(n + 7) & 7]!, d) / 3
    const y2 = b - motionTangent(d, values[(n + 2) & 7]! - b) / 3
    path += ` C${x + 10} ${y1} ${x + 20} ${y2} ${x + 30} ${b}`
  }
  return path
}

function motionNudge(e: KeyboardEvent, state: Face, key: string) {
  const step = e.shiftKey ? 10 : 1
  const delta =
    e.key === 'ArrowUp' || e.key === 'ArrowRight'
      ? step
      : e.key === 'ArrowDown' || e.key === 'ArrowLeft'
        ? -step
        : e.key === 'PageUp'
          ? 10
          : e.key === 'PageDown'
            ? -10
            : 0
  if (!delta && e.key !== 'Home' && e.key !== 'End') return
  e.preventDefault()
  e.stopPropagation()
  const value = e.key === 'Home' ? 0 : e.key === 'End' ? 100 : clamp(state.patch[key]! + delta, 0, 100)
  state.change({ [key]: value })
}

function motionDraw(e: PointerEvent, state: Face, g: number) {
  const plot = e.currentTarget as HTMLElement
  const box = plot.getBoundingClientRect()
  if (!box.width || !box.height) return
  const keys = motionKeys[g]!
  const dots = plot.querySelectorAll<HTMLElement>('.mmv-dot')
  const line = plot.querySelector('.mmv-line')
  const fill = plot.querySelector('.mmv-fill')
  const patch: Patch = {}
  const expected: Patch = {}
  let last = -1
  let level = 0
  const display = (p: Patch) => {
    const path = motionCurve(p, g)
    line?.setAttribute('d', path)
    fill?.setAttribute('d', path + ' V113 H-15 Z')
    dots.forEach((dot, i) => {
      const value = p[keys[i]!]!
      dot.style.setProperty('--mmv-y', 90 - 0.8 * value + '%')
      dot.dataset.level = String(value)
    })
  }
  const move = (point: PointerEvent) => {
    const column = clamp(Math.floor((8 * (point.clientX - box.left)) / box.width), 0, 7)
    const value = Math.round(clamp(112.5 - (125 * (point.clientY - box.top)) / box.height, 0, 100))
    if (last === column && value === level) return
    const from = last < 0 ? column : last
    const distance = Math.max(1, Math.abs(column - from))
    for (let j = 1; j <= distance; j++) {
      const key = keys[from + Math.sign(column - from) * j]!
      expected[key] = state.patch[key]!
      patch[key] = Math.round(level + ((value - level) * j) / distance)
    }
    last = column
    level = value
    display({ ...state.patch, ...patch })
  }
  const finish = (point: PointerEvent, done: boolean) => {
    const commit = done && point.button === 0
    if (commit) move(point)
    display(state.patch)
    if (commit && Object.keys(patch).some(k => patch[k] !== expected[k])) state.change(patch, expected)
  }
  if (!followPointer(e, move, finish)) return
  e.preventDefault()
  move(e)
}

function millMotion(state: Face): ReturnType<Face['html']> {
  const { html, patch: p } = state
  const tick = state.now?.() ?? state.tick
  const progress = motionPhase(p, Math.max(0, tick))
  const head = ((progress + 0.5) % 8) * 12.5
  return html`<section class="mmv" aria-label="Band motion envelopes">
    <style>
      .mmv{container-type:inline-size;min-width:0;padding:8px;
        border-radius:7px;border:1px solid #080e12;color:#e7eff0;
        font:600 11px/1.3 Arial,sans-serif;box-shadow:inset 0 1px #819196,inset 0 -2px #12191c,0 2px 4px #0009;
        background:repeating-linear-gradient(0deg,#ffffff04 0 1px,#0001 1px 2px),linear-gradient(160deg,#445158,#222d32 50%,#29373a)}
      .mmv .mmv-label,.mmv .mmv-caption{display:flex;align-items:center;gap:4px 10px;justify-content:space-between;flex-wrap:wrap}
      .mmv .mmv-label{padding:1px 3px 8px;color:#d5e9e9;text-shadow:0 1px #071011}
      .mmv .mmv-label strong,.mmv .mmv-caption{font:700 11px/1.3 monospace;letter-spacing:.07em;text-transform:uppercase}
      .mmv .mmv-label strong{color:#fff0cf}
      .mmv .mmv-label b{font:700 11px/1.3 monospace;color:#b5fff1}
      .mmv .mmv-grid{display:grid;gap:7px;grid-template-columns:repeat(3,minmax(0,1fr))}
      .mmv .mmv-card{min-width:0;border-radius:5px;color:var(--mmv-ink);padding:6px 7px 23px;
        background:linear-gradient(180deg,#17282e,#071014 69%,#111e22);
        border:1px solid #03070a;box-shadow:inset 0 3px 6px #000c,0 1px #829194;isolation:isolate}
      .mmv .mmv-caption{padding:0 2px 4px}
      .mmv .mmv-caption b{display:flex;align-items:center;gap:7px}
      .mmv .mmv-caption b:before{content:"";width:6px;height:6px;border-radius:50%;
        background:radial-gradient(circle at 35% 20%,#fff,currentColor 56%,#0006);box-shadow:0 0 5px currentColor}
      .mmv .mmv-caption span{letter-spacing:0;font-variant-numeric:tabular-nums}
      .mmv .mmv-plot{height:clamp(98px,18cqi,134px);position:relative;touch-action:none;user-select:none;cursor:crosshair;
        box-shadow:inset 0 2px 5px #0009,0 1px #485457;border-radius:2px;
        background:linear-gradient(90deg,#9beeef32 1px,transparent 1px) center/12.5% 100%,
        linear-gradient(#c1e7ec21 1px,transparent 1px) center/100% 20%,
        linear-gradient(#070f10d9,#111f26bd),var(--cascade) var(--mmv-view) center/cover,#0d171b}
      .mmv .mmv-plot svg{display:block;position:absolute;inset:0;width:100%;height:100%;overflow:hidden;pointer-events:none}
      .mmv .mmv-line{filter:drop-shadow(0 0 2px currentColor)}
      .mmv .mmv-head{position:absolute;top:0;bottom:0;width:1px;background:#fff;box-shadow:0 0 4px #dfefff;pointer-events:none}
      .mmv .mmv-dot{position:absolute;top:0;bottom:0;width:12.5%;touch-action:none}
      .mmv .mmv-dot:before{content:"";position:absolute;left:50%;top:var(--mmv-y);width:10px;height:10px;
        transform:translate(-50%,-50%);border:1px solid #08171b;border-radius:50%;
        background:radial-gradient(circle at 34% 28%,white,currentColor 38%,#071116 91%);
        box-shadow:0 0 0 1px currentColor,0 2px 3px #000b}
      .mmv .mmv-dot:after{content:attr(data-level);position:absolute;top:100%;left:0;right:0;text-align:center;
        color:inherit;font:bold 11px/21px monospace;pointer-events:none}
      .mmv .mmv-dot:hover,.mmv .mmv-dot:focus-visible{background:#efffff15}
      .mmv .mmv-dot:focus-visible{outline:2px solid #ffd67e;outline-offset:-2px}
      .mmv .mmv-dot:focus-visible:before{outline:2px solid white;outline-offset:3px}
      @container (width < 777px){
        .mmv .mmv-grid{grid-template-columns:minmax(0,1fr)}
        .mmv .mmv-plot{height:clamp(94px,23cqi,129px)}
      }
      @container (width < 360px){
        .mmv .mmv-label b{order:1}
      }
    </style>
    <div class="mmv-label"><strong>Motion</strong>
      <b>${p.period} × 1/16</b>
    </div>
    <div class="mmv-grid">${motionGroups.map(({ name, hue }, g) => {
      const d = motionCurve(p, g)
      return html`<div class="mmv-card" style=${'--mmv-ink:' + hue + ';--mmv-view:' + (20 + 30 * g) + '%'}>
        <div class="mmv-caption"><b>${name}</b><span>${tick < 0 ? 'READY' : Math.round(100 * motionAt(p, g, tick)) + '%'}</span></div>
        <div class="mmv-plot" role="group" aria-label=${name + ' motion'} @pointerdown=${(e: PointerEvent) => motionDraw(e, state, g)}>
          <svg viewBox="0 -12.5 240 125" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 50H240" stroke="currentColor" opacity=".4" stroke-dasharray="2 3" vector-effect="non-scaling-stroke"/>
            <path class="mmv-fill" d=${d + ' V113 H-15 Z'} fill="currentColor" opacity=".18"/>
            <path class="mmv-line" d=${d} fill="none" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke"/>
          </svg>
          ${tick < 0 ? null : html`<i class="mmv-head" aria-hidden="true" style=${'left:' + head + '%'}></i>`}
          ${motionKeys[g]!.map(
            (key, i) => html`<div class="mmv-dot" role="slider" tabindex="0"
            aria-label=${name + ' point ' + (i + 1)} aria-orientation="vertical" aria-valuemin="0" aria-valuemax="100"
            aria-valuenow=${p[key]} aria-valuetext=${p[key] + '%'} data-level=${p[key]}
            style=${'left:' + i * 12.5 + '%;--mmv-y:' + (90 - 0.8 * p[key]!) + '%'}
            @keydown=${(e: KeyboardEvent) => motionNudge(e, state, key)}></div>`,
          )}
        </div>
      </div>`
    })}</div>
  </section>`
}

// A bell in log-frequency space. Width is the half-height distance in octaves.
function bankPeak(octaves: number, width: number) {
  const d = octaves / width
  return 1 / (1 + d * d)
}

// The patch is fixed for a render. Keep the band geometry local to that
// pass so a later edit (even on the same patch object) takes effect.
function millBank(p: Patch, rate: number, count = 24) {
  const colour = p.colour! * 0.01
  const bright = p.brightness! * 0.01
  const shape = p.shape!
  const engine = p.engine
  const bands = Array.from({ length: count }, (_, k) => {
    const g = groupOf(k)
    const low = k === 0 && !!p.holdLow
    const pinned = low || !!p[`pin${k}`]
    const position = Math.min(1, k / 23)
    // Odd and even teeth sit on integer ratios at rest. The third family
    // alternates above and below its harmonic, like unequal bars of metal.
    const offset = g === 2 ? (k % 6 === 2 ? 0.31 : -0.37) * (shape === 4 ? 1.35 : 1) : 0
    const partial = k + 1 + offset * (engine ? p.metal! / 100 : 1)
    const spread = Math.log2(k + 1) / Math.log2(24)
    const bend = k === 0 ? 0.25 : g === 2 ? 2.4 : g === 1 ? 1.1 : 0.7
    const stretch = spread * p.stretch! * 0.02
    const tilt = 2 ** ((bright - 0.5) * (3.8 * spread - 1.55))
    const height = k < 24 ? p[`b${k}`]! : p.tail! * (24 / (k + 1)) ** 2
    return { g, low, pinned, position, partial, logPartial: Math.log2(partial), bend, stretch, tilt, height }
  })
  // Each moving band follows one of three lanes at the same host tick.
  const sweeps = new Float64Array(3)
  function move(tick: number) {
    if (!p.motion) return
    for (let g = 0; g < sweeps.length; g++) sweeps[g] = (2 * motionAt(p, g, tick) - 1) * p.motion * 0.01
  }
  return {
    bands,
    sweeps,
    move,
    shape,
    engine,
    rate,
    ceiling: Math.min(engine ? 18000 : 12000, rate * 0.45),
    centre: 0.45 + 3.85 * colour,
    focus: (p.focus! * 0.01) ** 1.45,
    width: p.width! * 0.01,
    vowel1: Math.log2(310 + 490 * colour),
    vowel2: Math.log2(2350 - 1230 * colour),
    vowel3: Math.log2(2950 + 400 * colour),
  }
}

type MillBank = ReturnType<typeof millBank>

function bandAt(bank: MillBank, k: number, hz: number) {
  const { shape, engine, ceiling } = bank
  const { g, low, pinned, position, partial, logPartial, bend, stretch, tilt, height } = bank.bands[k]!
  const sweep = pinned ? 0 : bank.sweeps[g]!
  const octaves = stretch + (sweep * bend) / 12
  const requested = hz * partial * 2 ** octaves
  const freq = clamp(requested, 24, ceiling)
  // Fade the last sliver of bandwidth instead of stacking clipped resonances.
  const edge = engine
    ? clamp((1 - requested / ceiling) * 12)
    : k === 0
      ? 1
      : clamp(Math.min(requested / 24 - 1, 1 - requested / ceiling) * 10)
  const centre = bank.centre + 0.5 * sweep
  const distance = logPartial + octaves - centre
  let weight: number
  let sharpness: number
  switch (shape) {
    case 1: // Hollow: a travelling rejection band over a strong odd series.
      weight = (g === 0 ? 1 : g === 1 ? 0.25 : 0.47) * (1 - 0.87 * bankPeak(distance, 0.58))
      sharpness = 0.95
      break
    case 2: {
      // Vowel: resonances stay in vocal ranges as the played key changes.
      const formant = Math.log2(freq) - 0.28 * sweep
      const first = bankPeak(formant - bank.vowel1, 0.32)
      const second = bankPeak(formant - bank.vowel2, 0.25)
      const third = bankPeak(formant - bank.vowel3, 0.19)
      weight = 0.09 + 0.84 * first + 0.75 * second + 0.43 * third
      sharpness = 0.74
      break
    }
    case 3: // Skew: an asymmetric ramp with a steep lip and a long tail.
      weight = 0.13 + 0.87 * bankPeak(distance, distance < 0 ? 0.24 : 2.1)
      sharpness = 1.06
      break
    case 4: // Glass: bring the displaced bars through a sparse harmonic bed.
      weight = (g === 2 ? 1 : g === 1 ? 0.54 : 0.34) * (0.46 + 0.54 * bankPeak(distance, 0.85))
      sharpness = 1.36
      break
    default: // Flare: broad, overlapping harmonic shoulders.
      weight = 0.42 + 0.58 * bankPeak(distance, 1.18)
      sharpness = 0.86
  }
  const level = low ? 0.9 : clamp(weight * tilt * (0.84 + 0.28 * sweep))
  const gain = height * 0.01 * level * edge
  // Balance each family on both sides. A mono setting also closes the moving image.
  const side = k % 4 < 2 ? -1 : 1
  const pan = k === 0 ? 0 : bank.width * (side * (0.25 + position * 0.45) + 0.3 * sweep)
  const resonance = low ? 1 : sharpness * (0.88 + 0.24 * position + 0.18 * sweep)
  const q = 1 + 54 * clamp(bank.focus * resonance)
  return { freq, gain, pan, q }
}

// This renderer sees a complete transport pass. Fade a stolen voice just before
// its replacement starts, keeping even dense rolls within six live banks.
function enginePlan(f: AudioFrame, step: number, release: number, size: number) {
  const voices = f.notes
    .filter(h => h.velocity > 0 && h.length > 0 && Number.isFinite(h.note) && h.at >= 0 && h.at * step < size)
    .map(h => {
      const start = Math.round(h.at * step)
      const gate = Math.max(1, Math.round((h.at + h.length) * step) - start)
      return { h, start, gate, end: Math.min(size, start + gate + release) }
    })
    .sort((a, b) => a.start - b.start)
  let live: typeof voices = []
  for (const v of voices) {
    live = live.filter(old => old.end > v.start)
    if (live.length >= 6) {
      // Spend the oldest released tail before taking a bank from a held key.
      const tail = live.findIndex(old => old.start + old.gate <= v.start)
      live.splice(Math.max(0, tail), 1)[0]!.end = v.start
    }
    live.push(v)
  }
  return voices
}

function engineBend(h: Hit, phase: number) {
  const curve = h.curves?.bend
  const fixed = Number.isFinite(h.bend) ? h.bend! : 0
  if (!curve?.length) return fixed
  const at = clamp(phase) * (curve.length - 1)
  const a = Math.floor(at)
  const bend = curve[a]! + (curve[Math.ceil(at)]! - curve[a]!) * (at - a)
  return Number.isFinite(bend) ? bend : fixed
}

// A trapezoidal state-variable bandpass keeps its two integrator memories
// through pitch and Q changes. Compensate some of the bandwidth lost at high Q.
function engineCoefficients(bank: MillBank, hz: number, tick: number, row: Float64Array) {
  const { rate } = bank
  bank.move(tick)
  for (let k = 0; k < 24; k++) {
    if (!bank.bands[k]!.height) continue
    const { freq, pan, gain, q } = bandAt(bank, k, hz)
    const g = Math.tan((Math.PI * clamp(freq, 24, Math.min(12000, rate * 0.45))) / rate)
    const a = 1 / (1 + g * (g + 1 / q))
    const weight = (gain * (0.42 + 0.32 * Math.sqrt(q))) / q
    const offset = k * 5
    row[offset] = a
    row[offset + 1] = a * g
    row[offset + 2] = a * g * g
    row[offset + 3] = weight * Math.sqrt(1 - pan)
    row[offset + 4] = weight * Math.sqrt(1 + pan)
  }
}

// Each oscillator keeps its phase over motion, bend and control block edges.
// A muted partial still advances while it crosses the anti-aliasing taper.
function renderSines(p: Patch, f: AudioFrame, step: number, size: number, attack: number, release: number) {
  const count = p.tail ? 64 : 24
  const bank = millBank(p, f.rate, count)
  const active = bank.bands.map((_, k) => k).filter(k => bank.bands[k]!.height)
  const phase = new Float64Array(count)
  const tau = 2 * Math.PI
  const block = 64
  const fade = Math.max(1, f.rate * 0.003)
  for (const { h, start, gate, end } of enginePlan(f, step, release, size)) {
    if (end <= start) continue
    const pitch = (at: number) =>
      f.root * 2 ** ((h.note + clamp(engineBend(h, (at - start) / gate), -120, 120) - 69) / 12)
    const state = (at: number) => {
      const hz = pitch(at)
      bank.move(at / step)
      return active.map(k => {
        const { freq, gain, pan } = bandAt(bank, k, hz)
        // Focus draws energy toward the lower partials in oscillator mode.
        const level = gain / (1 + p.focus! * 0.002 * k)
        return { omega: (tau * freq) / f.rate, l: level * Math.sqrt(1 - pan), r: level * Math.sqrt(1 + pan) }
      })
    }
    for (const k of active) phase[k] = (tau * ((k * 0.61803398875) % 1) * p.phase!) / 100
    let a = state(start)
    const amp = (p.level! / 100) * (h.velocity / 127) * 0.16
    for (let frame = start; frame < end; frame += block) {
      const n = Math.min(end - frame, block)
      const b = p.motion || h.curves?.bend?.length ? state(frame + n) : a
      for (let i = 0; i < n; i++) {
        const u = i / n
        let l = 0,
          r = 0
        for (let j = 0; j < active.length; j++) {
          const k = active[j]!,
            from = a[j]!,
            to = b[j]!
          const wave = Math.sin(phase[k]!)
          l += wave * (from.l + u * (to.l - from.l))
          r += wave * (from.r + u * (to.r - from.r))
          phase[k] = phase[k]! + from.omega + u * (to.omega - from.omega)
        }
        const at = frame + i,
          age = at - start
        const rise = Math.min(1, (age + 1) / attack, gate / attack)
        const tail = Math.min(1, (gate + release - age) / release)
        const gain = amp * rise * tail * tail * Math.min(1, (end - at - 1) / fade)
        f.left[at] = f.left[at]! + gain * l
        f.right[at] = f.right[at]! + gain * r
      }
      a = b
    }
  }
  for (const side of [f.left, f.right])
    for (let i = 0; i < size; i++) {
      const x = side[i]!
      const over = Math.abs(x) - 0.85
      if (over > 0) side[i] = Math.sign(x) * (0.85 + (0.15 * over) / (0.15 + over))
    }
}

function renderMill(p: Patch, f: AudioFrame): void {
  const { left, right, rate } = f
  left.fill(0)
  right.fill(0)
  if (
    !left.length ||
    !right.length ||
    !f.notes.length ||
    !p.level ||
    !(rate > 0 && f.tempo > 0 && f.root > 0)
  )
    return
  const step = (15 * rate) / f.tempo
  const size = Math.min(left.length, right.length, Math.ceil(f.length * step))
  const attack = Math.max(1, (p.attack! * rate) / 1000)
  const release = Math.max(1, Math.round((p.release! * rate) / 1000))
  if (p.engine) {
    renderSines(p, f, step, size, attack, release)
    return
  }
  const source = readPad(p, f)
  if (!source) return
  const fade = Math.max(1, rate * 0.003)
  const wet = Math.sqrt(p.wet! / 100)
  const dry = Math.sqrt(1 - p.wet! / 100)
  const bank = millBank(p, rate)
  const block = 128
  const input = new Float64Array(block)
  const l = new Float64Array(block)
  const r = new Float64Array(block)
  const memory = new Float64Array(48)
  let from = new Float64Array(120)
  let to = new Float64Array(120)

  for (const { h, start, gate, end } of enginePlan(f, step, release, size)) {
    if (end <= start) continue
    const read = padReader(p, f, source, h)
    const amplitude = (p.level! / 100) * clamp(h.velocity / 127)
    const update = (frame: number, row: Float64Array) => {
      const bend = engineBend(h, (frame - start) / gate)
      const hz = f.root * 2 ** ((h.note + clamp(bend, -120, 120) - 69) / 12)
      engineCoefficients(bank, hz, frame / step, row)
    }
    memory.fill(0)
    const moving = p.motion || h.curves?.bend?.length
    if (wet) {
      update(start, from)
      if (!moving) to.set(from)
    }
    for (let frame = start; frame < end; frame += block) {
      const count = Math.min(block, end - frame)
      for (let i = 0; i < count; i++) {
        const age = frame + i - start
        const sample = read(age)
        const x = Number.isFinite(sample) ? clamp(sample, -4, 4) : 0
        l[i] = r[i] = dry * x
        // Ease the excitation away first, then let stored energy ring out.
        const send = clamp(1 - Math.max(0, age - gate) / (release * 0.4))
        input[i] = x * send * send
      }
      if (wet) {
        if (moving) update(frame + count, to)
        // Ramp the whole state transition and stereo gains between updates.
        for (let k = 0; k < 24; k++) {
          if (!bank.bands[k]!.height) continue
          const j = 5 * k
          let a = from[j]!,
            b = from[j + 1]!,
            c = from[j + 2]!
          let wl = from[j + 3]!,
            wr = from[j + 4]!
          const da = (to[j]! - a) / count
          const db = (to[j + 1]! - b) / count
          const dc = (to[j + 2]! - c) / count
          const dl = (to[j + 3]! - wl) / count
          const dr = (to[j + 4]! - wr) / count
          let bp = memory[k * 2]!,
            lp = memory[k * 2 + 1]!
          for (let i = 0; i < count; i++) {
            const high = input[i]! - lp
            const band = a * bp + b * high
            lp += 2 * (b * bp + c * high)
            bp = 2 * band - bp
            l[i] = l[i]! + band * wl * wet
            r[i] = r[i]! + band * wr * wet
            a += da
            b += db
            c += dc
            wl += dl
            wr += dr
          }
          memory[k * 2] = Math.abs(bp) < 1e-25 ? 0 : bp
          memory[k * 2 + 1] = Math.abs(lp) < 1e-25 ? 0 : lp
        }
        const swap = from
        from = to
        to = swap
      }
      for (let i = 0; i < count; i++) {
        const index = frame + i
        const age = index - start
        const rise = Math.min(1, (age + 1) / attack, gate / attack)
        const tail = Math.min(1, (gate + release - age) / release)
        const edge = Math.min(1, (end - index - 1) / fade)
        const gain = amplitude * rise * tail * tail * edge
        left[index] = left[index]! + l[i]! * gain
        right[index] = right[index]! + r[i]! * gain
      }
    }
  }
  for (let i = 0; i < size; i++) {
    const a = left[i]!,
      b = right[i]!
    left[i] = a / Math.sqrt(1 + a * a)
    right[i] = b / Math.sqrt(1 + b * b)
  }
}

function millSpectrum(state: Face) {
  const { html, svg, patch: p, tick, length, notes, change } = state
  const bank = millBank(p, 48000)
  const bands = Array.from({ length: 24 }, (_, k) => k)
  const ink = ['#65f4e5', '#ffd168', '#f6f4ff']
  const group = ['Odd', 'Even', 'Inharmonic']
  const colour = (k: number) => ink[groupOf(k)]!
  const number = (k: number) => String(k + 1).padStart(2, '0')
  const gain = (k: number) => p['b' + k]!
  const pinned = (k: number) => !!p['pin' + k]
  const pin = (k: number) => change({ ['pin' + k]: pinned(k) ? 0 : 1 })
  const depth = 14
  const span = Math.max(1, length)
  // Reconstruct the bank at successive host positions, following the newest attack.
  // This is a response plot. No input sample or output level is inferred from it.
  function row(age: number) {
    const t = (((Math.max(0, tick) - (age * Math.min(span, p.period!)) / depth) % span) + span) % span
    let note: Hit | undefined, previous: Hit | undefined
    for (const hit of notes) {
      if (hit.at > t || hit.velocity <= 0 || hit.length <= 0) continue
      if (!previous || hit.at >= previous.at) previous = hit
      if (hit.at + hit.length > t && (!note || hit.at >= note.at)) note = hit
    }
    note ??= previous
    const curve = note?.curves?.bend
    const pos =
      note && curve?.length ? clamp((t - note.at) / Math.max(note.length, 1e-5)) * (curve.length - 1) : 0
    const i = Math.floor(pos)
    const a = curve?.[i] ?? note?.bend ?? 0
    const bend = a + ((curve?.[i + 1] ?? a) - a) * (pos - i)
    const pitch = note?.note ?? p.rootKey!
    // Face provides MIDI pitches only. Show nominal centres at A440.
    const hz = 440 * 2 ** ((pitch + clamp(bend, -120, 120) - 69) / 12)
    const z = age / depth
    const base = 177 - 78 * z
    bank.move(t)
    const points = bands.map(k => {
      const { gain: weight, freq } = bandAt(bank, k, hz)
      const x = 20 + 40 * k + (138 - 6 * k) * z
      const y = base - (138 - 54 * z) * Math.sqrt(clamp(weight))
      return { x: +x.toFixed(1), y: +y.toFixed(1), freq, weight }
    })
    const outline = points
      .map(({ x, y }) => {
        const w = 17 - z * 2
        return (
          'L' +
          (x - w).toFixed(1) +
          ' ' +
          (y + (base - y) * 0.69).toFixed(1) +
          ' Q' +
          (x - 4) +
          ' ' +
          y +
          ' ' +
          x +
          ' ' +
          y +
          ' T' +
          (x + w).toFixed(1) +
          ' ' +
          (y + (base - y) * 0.69).toFixed(1)
        )
      })
      .join(' ')
    const path = 'M' + (points[0]!.x - 19) + ' ' + base + outline + 'L' + (points[23]!.x + 19) + ' ' + base
    return { points, base, path, pitch }
  }
  const layers = Array.from({ length: depth + 1 }, (_, n) => row(depth - n))
  const front = layers[depth]!
  const peak = front.points.reduce(
    (best, point, k) => (point.weight > front.points[best]!.weight ? k : best),
    0,
  )
  const lit = front.points[peak]!.weight > 0
  function key(e: KeyboardEvent, k: number) {
    let value = gain(k)
    const step = e.shiftKey ? 10 : 1
    switch (e.key) {
      case 'ArrowLeft':
      case 'ArrowDown':
        value -= step
        break
      case 'ArrowRight':
      case 'ArrowUp':
        value += step
        break
      case 'PageUp':
        value += 10
        break
      case 'PageDown':
        value -= 10
        break
      case 'Home':
        value = 0
        break
      case 'End':
        value = 100
        break
      case ' ':
      case 'Enter':
        e.preventDefault()
        e.stopPropagation()
        if (!e.repeat) pin(k)
        return
      default:
        return
    }
    e.preventDefault()
    e.stopPropagation()
    change({ ['b' + k]: clamp(value, 0, 100) })
  }
  // Keep a stroke in its original row when a narrow panel wraps the faders.
  // Interpolate skipped columns so quick swipes leave a continuous contour.
  function paint(e: PointerEvent) {
    const grid = e.currentTarget as HTMLElement
    const d = grid.dataset
    if (e.type === 'pointerdown') {
      const el = (e.target as Element).closest<HTMLElement>('[data-oms-band]')
      if (!el || !e.isPrimary || e.button !== 0) return
      e.preventDefault()
      el.focus({ preventScroll: true })
      grid.setPointerCapture(e.pointerId)
      d.stroke = String(e.pointerId)
      d.anchor = el.dataset.omsBand!
      delete d.last
    } else if (
      !grid.hasPointerCapture(e.pointerId) ||
      d.stroke !== String(e.pointerId) ||
      d.anchor === undefined
    )
      return
    const faders = grid.querySelectorAll<HTMLElement>('[data-oms-band]')
    const start = Number(d.anchor)
    const rect = faders[start]!.getBoundingClientRect()
    let k = start,
      distance = Infinity
    faders.forEach((f, j) => {
      const r = f.getBoundingClientRect()
      const dx = Math.abs(r.left + r.width / 2 - e.clientX)
      if (Math.abs(r.top - rect.top) < 1 && dx < distance) {
        k = j
        distance = dx
      }
    })
    const level = Math.round(100 * clamp((rect.bottom - e.clientY) / Math.max(1, rect.height)))
    const old = d.last === undefined ? k : Number(d.last)
    const before = Number(d.level ?? level)
    const values: Patch = { ['b' + k]: level }
    if (old === k && before === level && d.last !== undefined) return
    for (let j = Math.min(old, k) + 1; j < Math.max(old, k); j++) {
      values['b' + j] = Math.round(before + ((level - before) * (j - old)) / (k - old))
    }
    d.last = String(k)
    d.level = String(level)
    change(values)
  }
  return html`<section class="oms" aria-label="Harmonic spectrum">
    <style>
      .oms{container-type:inline-size;width:100%;min-width:0;box-sizing:border-box;padding:6px;
        border:1px solid #090c0f;border-radius:8px;background:linear-gradient(#465457,#242e31 12%,#121a1d 48%,#354146);
        box-shadow:inset 0 1px #839395,inset 0 -2px #12191c,0 2px 5px #0009;color:#e1f7f7;font:600 11px/1.3 Arial,sans-serif}
      .oms *{box-sizing:border-box;min-width:0}
      .oms .oms-glass{position:relative;overflow:hidden;border:1px solid #020708;border-radius:5px;
        background-color:#07161b;background-image:radial-gradient(ellipse at 32% 56%,#00ffea24,transparent 65%),linear-gradient(#061920e3,#03212ac9 38%,#07161bf0),var(--cascade);background-position:center 48%;background-size:cover;
        box-shadow:0 1px #748384,inset 0 3px 12px #000e,inset 0 -1px #345158}
      .oms .oms-glass::after{content:'';position:absolute;inset:0;pointer-events:none;
        background:linear-gradient(168deg,#fff1,transparent 30% 62%,#bff4ff0c 62.3%,transparent),
        repeating-linear-gradient(transparent 0 2px,#00181d20 2px 3px)}
      .oms .oms-head,.oms .oms-guide,.oms .oms-key{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:4px 10px}
      .oms .oms-head{padding:7px 9px 0;color:#95fff1;font:700 11px/1.24 monospace;text-transform:uppercase;letter-spacing:.07em}
      .oms .oms-head output{color:#ffcb64;font:inherit;letter-spacing:0;white-space:nowrap}
      .oms .oms-view{display:block;width:100%;height:clamp(106px,18cqi,184px);overflow:visible}
      .oms .oms-key{justify-content:center;padding:0 4px 6px;font:700 11px/1.18 monospace}
      .oms .oms-key span{display:flex;align-items:center;gap:4px}
      .oms .oms-key i{width:6px;height:6px;border-radius:50%;background:currentColor;box-shadow:0 0 5px currentColor}
      .oms .oms-guide{padding:8px 2px 6px;color:#d5e9e9}
      .oms .oms-guide strong{font:700 11px/1.3 monospace;letter-spacing:.07em;text-transform:uppercase;color:#fff0cf}
      .oms .oms-grid{display:grid;grid-template-columns:repeat(24,minmax(0,1fr));gap:6px 2px;user-select:none}
      .oms .oms-strip{display:grid;gap:3px;grid-template-rows:auto 72px 30px}
      .oms .oms-strip output{font:bold 11px/1.2 monospace;text-align:center;color:var(--oms-glint)}
      .oms .oms-band{position:relative;touch-action:none;cursor:crosshair;border-radius:3px;
        background:linear-gradient(90deg,#000a,#112327 40%,#06191c);box-shadow:inset 0 2px 4px #000b,0 1px #728082}
      .oms .oms-band b{position:absolute;inset:auto 12% 0;height:var(--oms-value);background:linear-gradient(90deg,#00131669,transparent 32%,#ffffff50 64%,#00333745),var(--oms-glint);
        box-shadow:0 0 6px color-mix(in srgb,var(--oms-glint) 30%,transparent)}
      .oms .oms-band::before{content:'';position:absolute;inset:0;z-index:1;
        background:repeating-linear-gradient(to top,transparent 0 5px,#01111296 5px 6px)}
      .oms .oms-band::after{content:'';position:absolute;z-index:2;left:6%;right:6%;bottom:clamp(0px,calc(var(--oms-value) - 1px),calc(100% - 2px));
        height:2px;background:#edfffa;box-shadow:0 1px 2px #041418,0 0 3px var(--oms-glint)}
      .oms .oms-strip button{width:100%;height:100%;padding:0;min-width:0;min-height:0;border-radius:4px;
        font:700 11px/1 monospace;display:grid;place-content:center;justify-items:center;gap:3px;cursor:pointer;touch-action:manipulation;
        background:linear-gradient(#445459,#202a2e 55%,#182126);border:1px solid #0b1113;color:#f4feff;
        box-shadow:inset 0 1px #7a8a8d,0 1px 2px #000b}
      .oms .oms-strip button i{width:11px;height:3px;border-radius:2px;background:#08151a;box-shadow:0 1px #6b7879}
      .oms .oms-strip button[aria-pressed=true]{color:#221504;background:linear-gradient(#ffe7a6,#ffbd47 55%,#e7971a);
        box-shadow:inset 0 1px 3px #ffc157,0 0 4px #ffba4166}
      .oms .oms-strip button[aria-pressed=true] i{background:#382007;box-shadow:0 1px #fff8d3}
      .oms .oms-strip :is(button,.oms-band):focus-visible{outline:2px solid white;outline-offset:1px;z-index:3}
      .oms .oms-strip:hover .oms-band{box-shadow:inset 0 0 0 1px var(--oms-glint)}
      @container(max-width:730px){.oms .oms-grid{grid-template-columns:repeat(12,minmax(0,1fr))}.oms .oms-strip{grid-template-rows:auto 60px 34px}}
      @container(max-width:375px){.oms .oms-grid{grid-template-columns:repeat(8,minmax(0,1fr))}.oms .oms-head{font-size:10px;letter-spacing:0}.oms .oms-guide{justify-content:center}}
      @media(forced-colors:active){
        .oms .oms-band{outline:1px solid ButtonText}
        .oms .oms-band::after{background:Highlight;forced-color-adjust:none}
        .oms .oms-strip button[aria-pressed=true]{border:3px double Highlight}
      }
    </style>
    <div class="oms-glass">
      <div class="oms-head"><span>Band response</span><output aria-live="off" title="Strongest band at concert A = 440 Hz">${lit ? 'Peak ' + number(peak) + ' · ' + Math.round(front.points[peak]!.freq) + ' Hz' : 'Bands closed'}</output></div>
      <svg class="oms-view" role="img" aria-label=${'Band response history, MIDI ' + front.pitch} viewBox="0 0 960 190" preserveAspectRatio="none">
        ${bands.map(k => svg`<path stroke=${colour(k)} opacity=".19" fill="none" d=${'M' + front.points[k]!.x + ' 181L' + layers[0]!.points[k]!.x + ' 99'}/>`)}
        ${layers.map(
          ({ path, base, points }, i) => svg`<g opacity=${0.19 + (0.81 * i) / depth}>
          <path d=${path + 'Z'} fill=${i === depth ? '#06444a' : '#052933'} fill-opacity=".83"/>
          <path d=${path} fill="none" stroke=${i === depth ? '#fff0b1' : '#5cfaeb'} stroke-width=${i === depth ? 5 : 2.5} opacity=".21"/>
          <path d=${path} fill="none" stroke=${i === depth ? '#ffd175' : '#72f5f0'} stroke-width=${i === depth ? 1.9 : 1.1} vector-effect="non-scaling-stroke"/>
          ${
            i === depth
              ? points.map(
                  (
                    { x, y, weight },
                    k,
                  ) => svg`<path d=${'M' + x + ' ' + base + 'V' + y} stroke=${colour(k)} stroke-width="3" opacity=".75"/>
            <circle cx=${x} cy=${y} r=${weight > 0 ? 3 : 1} fill=${colour(k)}/>`,
                )
              : null
          }
        </g>`,
        )}
      </svg>
      <div class="oms-key">${group.map((name, i) => html`<span style=${'color:' + ink[i]}><i></i>${name}</span>`)}</div>
    </div>
    <div class="oms-guide"><strong>Levels · %</strong></div>
    <div class="oms-grid" @pointerdown=${paint} @pointermove=${paint} @pointerup=${paint}>
      ${bands.map(
        k => html`<div class="oms-strip" style=${'--oms-value:' + gain(k) + '%;--oms-glint:' + colour(k)}>
        <output aria-hidden="true">${gain(k)}</output>
        <div role="slider" class="oms-band" data-oms-band=${k} tabindex="0" aria-orientation="vertical"
          aria-label=${'Band ' + (k + 1) + ' amplitude'} aria-keyshortcuts="Space Enter" aria-valuemin="0" aria-valuemax="100" aria-valuenow=${gain(k)}
          aria-valuetext=${gain(k) + ' percent, ' + Math.round(front.points[k]!.freq) + ' Hz'}
          title=${'Band ' + (k + 1) + ' · ' + Math.round(front.points[k]!.freq) + ' Hz · ' + gain(k) + '% · Arrows adjust, Space pins'}
          @keydown=${(e: KeyboardEvent) => key(e, k)}><b></b></div>
        <button type="button" aria-pressed=${pinned(k)} aria-label=${'Pin band ' + (k + 1)}
          title=${(pinned(k) ? 'Unpin' : 'Pin') + ' band ' + (k + 1) + ' motion'} @click=${() => pin(k)}><i></i>${number(k)}</button>
      </div>`,
      )}
    </div>
  </section>`
}

function millFace(state: Face): ReturnType<Face['html']> {
  const { html, svg, patch: p, change } = state
  const pad = (n: number) => String(n).padStart(2, '0')
  const pitch = (n: number) =>
    ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'][n % 12]! + (Math.floor(n / 12) - 1)
  const edit = (key: string) => (e: Event) =>
    change({ [key]: Number((e.currentTarget as HTMLInputElement).value) })
  const macro = (key: string, name: string, min = 0, max = 100) => {
    const v = p[key]!
    const arc = ((v - min) / (max - min)) * 280
    const text = key === 'period' ? v + ' × 1/16' : (key === 'stretch' && v > 0 ? '+' : '') + v + '%'
    return html`<label class="om-dial" style=${'--arc:' + arc + 'deg'}>
      <span>${name}</span>
      <i aria-hidden="true"><b></b></i>
      <output>${text}</output>
      <input type="range" min=${min} max=${max} step="1" .value=${String(v)} data-response="dial"
        aria-label=${name} aria-valuetext=${text} @input=${edit(key)} />
    </label>`
  }
  const flip = (key: string, label: string) => html`
    <button type="button" class="om-switch" aria-pressed=${!!p[key]} @click=${() => change({ [key]: p[key] ? 0 : 1 })}>
      <i aria-hidden="true"></i>${label}
    </button>`
  const choose = (key: string, title: string, min: number, max: number, describe: (n: number) => string) =>
    html`<label class="om-choice">${title}
      ${choiceMenu(
        html,
        { label: title, min, choices: Array.from({ length: max - min + 1 }, (_, i) => describe(min + i)) },
        p[key]!,
        n => change({ [key]: n }),
      )}
    </label>`
  const trim = (key: string, label: string, min: number, max: number) => html`
    <label class="om-trim">${label}
      <input type="range" min=${min} max=${max} step="1" .value=${String(p[key])}
        aria-label=${p.engine ? label : 'Sample ' + label} aria-valuetext=${p[key] + '%'} @input=${edit(key)} />
      <output>${p[key]}%</output>
    </label>`
  const contours = [
    ['Flare', 'M1 15Q6 15 12 2Q19 12 31 15'],
    ['Hollow', 'M1 14Q5 -7 11 11Q16 18 21 11Q27 -7 31 14'],
    ['Vowel', 'M1 15C7 15 3 0 8 2S12 19 18 9S22 16 31 14'],
    ['Skew', 'M1 15L24 2L31 15'],
    ['Glass', 'M1 15L6 4L10 14L15 7L18 14L23 2L27 14L31 9'],
  ] as const
  return html`
    <style>
.om-chassis {
  --aqua-mill:#72f8e9;
  --sun-mill:#ffc563;
  --mill-type:700 12px/1.25 Arial,sans-serif;
  --mill-ink:700 11px/1.2 monospace;
  --mill-brush:repeating-linear-gradient(0deg,#fff1 0 1px,#0001 1px 2px,transparent 2px 4px);
  --mill-frame:inset 0 1px #fff5,inset 0 -2px #000a,0 3px 4px #0009;
  display:grid;grid-template-columns:minmax(0,1fr);gap:7px;
  padding:clamp(5px,1cqi,11px);
  border:1px solid #05070a;border-radius:10px;
  background:var(--mill-brush),linear-gradient(142deg,#65747b,#28333a 29%,#131c25 63%,#506066);
  box-shadow:var(--mill-frame);container-type:inline-size
}
.om-bridge {
  color:#eaf9fc;font:var(--mill-type);display:grid;gap:6px;
  grid-template-columns:minmax(0,1fr);min-width:0
}
.om-bridge * {box-sizing:border-box;min-width:0}
.om-bridge button,.om-bridge :is(select, music-dropdown) {
  font:var(--mill-type);color:#172128;min-height:34px;cursor:pointer;
  border:1px solid #081015;border-radius:4px;padding:3px 5px;
  background:var(--mill-brush),linear-gradient(#f7fcff,#b2bec5 49%,#96a4b1 51%,#d1dae1 92%,#7a8892);
  text-shadow:0 1px #fff7;box-shadow:inset 0 1px #fff9,0 2px 2px #000a,0 3px #fff1
}
.om-bridge button[aria-pressed=true] {
  background:linear-gradient(#c7fff7,#6ae9d8 49%,#42bbad 51%,#90ffee);color:#072822;
  box-shadow:inset 0 0 5px #fff,0 0 7px #42edd34f
}
.om-bridge button:hover,.om-bridge :is(select, music-dropdown):hover {filter:brightness(1.12)}
.om-bridge button:active {box-shadow:inset 1px 2px 6px #000a;transform:translateY(1px)}
.om-bridge :is(button,select, music-dropdown,input):focus-visible,.om-dial:focus-within {
  outline:2px solid #fff;outline-offset:2px;z-index:2
}
.om-bank {
  display:grid;grid-template-columns:repeat(8,minmax(0,1fr));isolation:isolate;
  position:relative;border-radius:7px;border:1px solid #02080c;
  background:
    linear-gradient(152deg,#c4efff15 0 23%,transparent 23%),
    repeating-linear-gradient(0deg,#0003 0 1px,transparent 1px 3px),
    linear-gradient(#03121cbd,#05202580 54%,#010d17dd),var(--cascade) center 46%/cover,#0d272f;
  box-shadow:inset 0 3px 8px #000c,0 1px #ffffff60
}
.om-dial {
  --beam:var(--aqua-mill);position:relative;cursor:ew-resize;
  display:grid;justify-items:center;align-content:center;
  gap:5px;padding:9px 0;box-shadow:1px 0 #0008,inset 1px 0 #ffffff1a;
  color:#f4fbfa;text-shadow:0 1px 2px #000,0 0 4px #000
}
.om-dial:nth-child(n+5){--beam:var(--sun-mill)}
.om-dial i {
  display:grid;place-items:center;position:relative;
  width:clamp(54px,7.8cqi,82px);aspect-ratio:1;border-radius:50%;
  background:repeating-conic-gradient(from 220deg,#0b1924 0deg 2deg,transparent 2deg 10deg),
    conic-gradient(from 220deg,var(--beam) var(--arc),#46545a var(--arc) 280deg,transparent 280deg);
  filter:drop-shadow(0 2px 3px #000)
}
.om-dial i::before {
  content:"";position:absolute;inset:6%;border-radius:50%;border:2px solid #0a1017;
  background:
    radial-gradient(circle at 37% 25%,#ffffff37,transparent 54%),
    radial-gradient(circle,#384750,#1e2932 57%,#060d12 59%,transparent 62%),
    repeating-conic-gradient(#0c131a 0deg 4deg,#59707c 5deg 6deg);
  box-shadow:inset 0 1px 2px #e8fcff99,inset 0 -3px 4px #0009,0 3px 2px #000b
}
.om-dial b {
  position:absolute;inset:19%;border-radius:50%;
  background:repeating-radial-gradient(#fff1 0 1px,transparent 1px 2px),
    conic-gradient(from 20deg,#83909c,#273540,#a5acad,#42505d,#a9b6bc,#435566,#83909c);
  box-shadow:inset 1px 1px #efffff88,inset -1px -1px #070e14,0 2px 2px #0009
}
.om-dial b::after {
  content:"";position:absolute;inset:-12% 46% 67%;border-radius:2px;
  background:var(--beam);transform-origin:50% 138%;
  transform:rotate(calc(var(--arc) - 140deg));
  box-shadow:0 0 0 1px #081314,0 0 6px var(--beam)
}
.om-dial output {
  font:var(--mill-ink);color:var(--beam);background:#020e16;
  box-shadow:inset 0 2px 2px #000,0 1px #ffffff38;
  padding:3px 4px;border-radius:3px;min-width:53px;text-align:center;
  text-shadow:0 0 6px color-mix(in srgb,var(--beam) 48%,transparent)
}
.om-dial input {position:absolute;inset:0;margin:0;width:100%;height:100%;opacity:0;cursor:ew-resize}
.om-inputs,.om-shapes {
  display:grid;align-items:center;gap:6px;padding:7px;
  border-radius:5px;border:1px solid #080d12;box-shadow:var(--mill-frame);
  background:linear-gradient(170deg,#45535e,#1d272e 56%,#303941)
}
.om-inputs {grid-template-columns:minmax(280px,1fr) minmax(180px,1fr) minmax(150px,.6fr)}
.om-source {display:grid;grid-template-columns:1.3fr 1fr .95fr;align-items:end;gap:5px}
.om-choices {display:grid;grid-template-columns:repeat(3,1fr);gap:3px}
.om-choice,.om-source>div {display:grid;gap:4px}
.om-bridge :is(select, music-dropdown) {--drop-focus:#fff;
  width:100%;color:var(--aqua-mill);font:var(--mill-ink);
  background:linear-gradient(#091116,#142831);text-shadow:none;
  box-shadow:inset 0 2px 3px #0009,0 1px #fff3
}
.om-bridge option {background:#10222a;color:#fff}
.om-source>div,.om-choice,.om-shapes>span {
  font:var(--mill-ink);letter-spacing:.05em;text-transform:uppercase;color:#e6f1f3
}
.om-pair {display:grid;grid-template-columns:1fr 1fr;gap:4px}
.om-bridge .om-switch {display:flex;align-items:center;justify-content:center;gap:6px}
.om-switch i {width:8px;height:8px;flex:none;border-radius:50%;background:#23323b;box-shadow:inset 0 1px 3px #000,0 1px #fff9}
.om-bridge .om-switch[aria-pressed=true] {
  background:linear-gradient(#fff0c5,#ffc66c 48%,#e79428 50%,#ffe39d);
  color:#251908;box-shadow:0 0 6px #ffbb443b,inset 0 1px 2px #fff
}
.om-switch[aria-pressed=true] i {background:#fff;box-shadow:0 0 0 1px #a26818,0 0 4px white}
.om-region {padding:2px 7px;border-radius:4px;border:1px solid #07090d;background:#0e1b24;box-shadow:inset 0 2px 3px #0008,0 1px #fff3}
.om-trim {display:grid;grid-template-columns:38px minmax(0,1fr) 36px;align-items:center;gap:5px}
.om-trim output {font:var(--mill-ink);color:var(--aqua-mill);text-align:right}
.om-trim input {
  appearance:none;cursor:ew-resize;margin:0;width:100%;height:26px;
  background:linear-gradient(#03070d,#38474f) center/100% 6px no-repeat,
  repeating-linear-gradient(90deg,#aeb9c580 0 1px,transparent 1px 10%) center/95% 12px no-repeat
}
.om-trim input::-webkit-slider-thumb {
  appearance:none;width:19px;height:19px;border:1px solid #050709;border-radius:4px;
  background:linear-gradient(90deg,#f1fff9,#5d7378 40%,#5ef7e6 42% 58%,#324754 60%,#b5c9d5);
  box-shadow:0 2px 3px #000a
}
.om-trim input::-moz-range-thumb {width:18px;height:18px;background:var(--aqua-mill);border-radius:3px}
.om-shapes {grid-template-columns:auto repeat(5,minmax(0,1fr)) minmax(110px,1fr)}
.om-shapes>span {padding-inline:6px;color:var(--sun-mill)}
.om-shapes button {display:flex;align-items:center;justify-content:center;gap:6px}
.om-shapes svg {width:31px;height:17px;stroke:currentColor;stroke-width:2;fill:none}
@container(width < 740px) {
  .om-bank {grid-template-columns:repeat(4,minmax(0,1fr))}
  .om-dial i {width:clamp(50px,13cqi,68px)}
  .om-inputs {grid-template-columns:minmax(0,1fr) 160px}
  .om-region {grid-column:1/-1;grid-row:2;display:grid;grid-template-columns:1fr 1fr;gap:12px}
  .om-shapes {grid-template-columns:repeat(5,minmax(0,1fr)) minmax(95px,1.25fr)}
  .om-shapes>span {display:none}
  .om-shapes button:not(.om-switch) {flex-direction:column;gap:2px}
}
@container(width < 475px) {
  .om-inputs {grid-template-columns:minmax(0,1fr)}
  .om-region {display:block}
  .om-shapes {grid-template-columns:repeat(3,minmax(0,1fr))}
  .om-shapes button {min-height:42px}
  .om-shapes .om-switch {flex-wrap:wrap;gap:3px}
  .om-dial {font-size:11px;padding:6px 0;gap:3px}
  .om-dial output {font-size:10px;padding-inline:2px}
  .om-dial i {width:clamp(45px,16cqi,59px)}
  .om-bridge :is(select, music-dropdown) {padding-inline:2px}
}
@container(width < 325px) {
  .om-dial,.om-choice,.om-source>div {font-size:10px}
  .om-source {grid-template-columns:repeat(2,minmax(0,1fr))}
  .om-source>div {grid-column:1/-1}
  .om-source button {padding-inline:1px;font-size:11px}
  .om-shapes button {padding-inline:2px;font-size:11px}
}
@media (forced-colors:active) {
  .om-dial i {display:none}
  .om-dial input {position:static;height:30px;opacity:1}
  .om-trim input {appearance:auto}
}
    </style>
    <div class="om-chassis">
      <div class="om-bridge">
        <div class="om-bank" role="group" aria-label="Overtone macros">
          ${macro('brightness', 'Brightness')}${macro('focus', 'Focus')}
          ${macro('colour', 'Colour')}${macro('stretch', 'Stretch', -50, 50)}
          ${macro('width', 'Width')}${macro('motion', 'Motion')}
          ${macro('period', 'Period', 1, 32)}${p.engine ? macro('tail', 'Upper partials') : macro('wet', 'Wet')}
        </div>
        <div class="om-inputs" role="group" aria-label="Sound source">
          ${choose('engine', 'Engine', 0, 1, n => (n ? 'Sines' : 'Pads'))}
          ${
            p.engine
              ? html`<div class="om-region">
            ${trim('metal', 'Inharmonicity', 0, 100)}${trim('phase', 'Phase spread', 0, 100)}
          </div>`
              : html`
          <div class="om-source">
            <div>Source
              <div class="om-choices">
                ${[1, 2, 3].map(
                  n => html`<button type="button" aria-label=${'Use built-in sound ' + n} aria-pressed=${p.source === n}
                  @click=${() => change({ source: n })}>${pad(n)}</button>`,
                )}
              </div>
            </div>
            ${choose('source', 'Source pad', 1, 3, n => ['Koto', 'FM bass', 'Choir'][n - 1]!)}
            ${choose('rootKey', 'Root key', 24, 96, n => pitch(n) + '  ' + n)}
          </div>
          <div class="om-region">${trim('start', 'Start', 0, 95)}${trim('span', 'Span', 5, 100)}</div>
          <div class="om-pair">${flip('loop', 'Loop')}${flip('reverse', 'Reverse')}</div>`
          }
        </div>
        <div class="om-shapes" role="group" aria-label="Spectral shape">
          <span>Shape</span>
          ${contours.map(
            ([name, path], i) => html`
            <button type="button" aria-pressed=${p.shape === i} @click=${() => change({ shape: i })}>
              ${svg`<svg aria-hidden="true" viewBox="0 0 32 18"><path d=${path}/></svg>`}${name}
            </button>`,
          )}
          ${flip('holdLow', 'Hold low')}
        </div>
      </div>
      ${millSpectrum(state)}
      ${millMotion(state)}
    </div>`
}

// Levels run from the fundamental up. The three motion rows address the
// odd, even and displaced bands respectively. Pin numbers start at zero.
type programsRow = [number, number, number, number, number, number, number, number]
function programsPatch(
  name: string,
  settings: Patch,
  levels: [...programsRow, ...programsRow, ...programsRow],
  curves: [programsRow, programsRow, programsRow],
  pins: number[] = [],
) {
  const patch: Patch = {
    rootKey: settings.source === 2 ? 36 : settings.source === 3 ? 57 : 60,
    start: 0,
    span: 100,
    loop: 0,
    reverse: 0,
    holdLow: 1,
    stretch: 0,
    ...settings,
  }
  const motion = curves.flat()
  for (let i = 0; i < levels.length; i++) {
    patch['b' + i] = levels[i]!
    patch['pin' + i] = pins.includes(i) ? 1 : 0
    patch['m' + i] = motion[i]!
  }
  return { name, patch }
}

const millPresets: Device['presets'] = [
  // Keep the original attack, low tone and breath close to the surface.
  programsPatch(
    'Cedar Light',
    {
      source: 1,
      shape: 0,
      attack: 3,
      release: 430,
      level: 80,
      wet: 42,
      brightness: 42,
      focus: 32,
      colour: 38,
      width: 52,
      motion: 23,
      period: 12,
    },
    [98, 79, 68, 42, 55, 24, 36, 29, 16, 24, 18, 12, 20, 10, 8, 13, 7, 5, 9, 4, 6, 3, 4, 2],
    [
      [68, 75, 88, 80, 66, 48, 41, 55],
      [37, 49, 55, 65, 78, 72, 55, 45],
      [20, 24, 34, 52, 69, 58, 36, 29],
    ],
    [1, 4],
  ),
  programsPatch(
    'Felt Bass',
    {
      source: 2,
      shape: 1,
      span: 48,
      attack: 6,
      release: 185,
      loop: 1,
      level: 76,
      wet: 32,
      brightness: 27,
      focus: 26,
      colour: 19,
      width: 16,
      motion: 13,
      period: 16,
    },
    [100, 47, 82, 14, 53, 8, 28, 5, 20, 4, 14, 3, 10, 3, 8, 2, 6, 2, 4, 1, 3, 1, 2, 1],
    [
      [83, 80, 73, 65, 58, 63, 72, 81],
      [42, 36, 39, 57, 62, 56, 53, 48],
      [22, 34, 45, 43, 36, 30, 24, 18],
    ],
    [1, 2],
  ),
  programsPatch(
    'Chapel Air',
    {
      source: 3,
      shape: 2,
      attack: 93,
      release: 920,
      loop: 1,
      level: 77,
      wet: 38,
      brightness: 51,
      focus: 37,
      colour: 54,
      width: 74,
      motion: 31,
      period: 24,
    },
    [84, 65, 58, 75, 82, 56, 27, 31, 45, 52, 37, 21, 19, 27, 32, 25, 14, 8, 11, 17, 13, 8, 5, 3],
    [
      [26, 39, 57, 74, 86, 83, 64, 43],
      [83, 72, 58, 52, 38, 43, 54, 69],
      [32, 25, 21, 37, 58, 75, 71, 54],
    ],
    [3, 4],
  ),

  // Short attacks and small, interlocking figures.
  programsPatch(
    'Porcelain Tip',
    {
      source: 1,
      shape: 4,
      attack: 1,
      release: 147,
      level: 82,
      wet: 74,
      brightness: 77,
      focus: 74,
      colour: 62,
      stretch: 16,
      width: 67,
      motion: 42,
      period: 6,
    },
    [81, 29, 36, 68, 16, 88, 8, 32, 62, 12, 19, 77, 22, 10, 47, 7, 9, 43, 6, 15, 32, 4, 11, 26],
    [
      [91, 44, 21, 22, 72, 41, 30, 23],
      [16, 37, 97, 51, 15, 20, 73, 42],
      [47, 76, 22, 48, 93, 30, 55, 74],
    ],
    [3, 5],
  ),
  programsPatch(
    'Pocket Reed',
    {
      source: 1,
      shape: 1,
      start: 1,
      span: 35,
      loop: 1,
      attack: 13,
      release: 106,
      level: 81,
      wet: 68,
      brightness: 55,
      focus: 56,
      colour: 34,
      stretch: -4,
      width: 29,
      motion: 55,
      period: 3,
    },
    [97, 6, 84, 7, 73, 5, 56, 4, 49, 4, 39, 3, 28, 2, 14, 3, 22, 2, 13, 2, 9, 1, 4, 1],
    [
      [90, 82, 50, 31, 36, 55, 75, 94],
      [5, 38, 83, 45, 7, 28, 71, 32],
      [44, 20, 36, 76, 98, 81, 58, 49],
    ],
    [2],
  ),
  programsPatch(
    'Copper Step',
    {
      source: 2,
      shape: 0,
      span: 54,
      attack: 2,
      release: 78,
      level: 79,
      wet: 57,
      brightness: 60,
      focus: 43,
      colour: 46,
      width: 33,
      motion: 74,
      period: 4,
    },
    [100, 88, 53, 79, 25, 49, 12, 64, 19, 43, 8, 32, 18, 41, 7, 24, 5, 12, 6, 26, 8, 17, 4, 9],
    [
      [100, 35, 15, 15, 82, 34, 8, 21],
      [7, 14, 96, 39, 11, 17, 89, 57],
      [22, 92, 15, 32, 75, 20, 31, 98],
    ],
    [1],
  ),
  programsPatch(
    'Vesper Cut',
    {
      source: 3,
      shape: 3,
      start: 6,
      span: 36,
      loop: 1,
      attack: 9,
      release: 125,
      level: 83,
      wet: 73,
      brightness: 64,
      focus: 53,
      colour: 73,
      stretch: -13,
      width: 82,
      motion: 90,
      period: 8,
    },
    [76, 66, 41, 28, 58, 47, 78, 87, 63, 37, 20, 17, 10, 28, 62, 74, 39, 23, 20, 12, 7, 18, 32, 51],
    [
      [99, 11, 7, 86, 12, 5, 96, 7],
      [7, 96, 8, 11, 79, 22, 10, 87],
      [9, 16, 98, 9, 12, 100, 7, 43],
    ],
    [4, 14],
  ),

  // Long holds with contrasting resonant centres.
  programsPatch(
    'Amber Mouth',
    {
      source: 2,
      shape: 2,
      start: 4,
      span: 52,
      loop: 1,
      attack: 28,
      release: 363,
      level: 77,
      wet: 67,
      brightness: 48,
      focus: 66,
      colour: 72,
      stretch: 3,
      width: 44,
      motion: 63,
      period: 10,
    },
    [98, 79, 35, 44, 88, 81, 39, 18, 12, 30, 63, 84, 50, 17, 9, 14, 34, 42, 21, 13, 8, 5, 4, 3],
    [
      [15, 29, 71, 93, 85, 52, 26, 19],
      [84, 76, 55, 24, 18, 37, 69, 89],
      [6, 15, 47, 88, 59, 17, 58, 90],
    ],
    [1, 5],
  ),
  programsPatch(
    'Bowed Wire',
    {
      source: 1,
      shape: 2,
      start: 2,
      span: 22,
      loop: 1,
      attack: 133,
      release: 723,
      level: 84,
      wet: 71,
      brightness: 62,
      focus: 64,
      colour: 58,
      stretch: 7,
      width: 64,
      motion: 57,
      period: 14,
    },
    [93, 56, 44, 68, 85, 62, 42, 27, 51, 68, 53, 39, 24, 15, 38, 44, 29, 16, 10, 26, 34, 21, 10, 4],
    [
      [18, 51, 79, 93, 76, 50, 39, 33],
      [12, 25, 34, 52, 65, 88, 73, 36],
      [88, 66, 41, 25, 20, 23, 43, 65],
    ],
    [3, 9],
  ),
  programsPatch(
    'Open Vault',
    {
      source: 3,
      shape: 1,
      loop: 1,
      attack: 210,
      release: 1480,
      level: 80,
      wet: 62,
      brightness: 38,
      focus: 53,
      colour: 28,
      stretch: -6,
      width: 93,
      motion: 49,
      period: 32,
    },
    [97, 36, 91, 11, 79, 8, 66, 12, 60, 9, 47, 8, 55, 7, 27, 6, 34, 8, 19, 4, 11, 3, 7, 2],
    [
      [40, 67, 86, 89, 73, 55, 35, 30],
      [88, 74, 48, 27, 16, 39, 68, 87],
      [31, 15, 23, 38, 64, 83, 72, 46],
    ],
    [2, 6],
  ),
  programsPatch(
    'Morning Bell',
    {
      source: 3,
      shape: 0,
      start: 3,
      span: 65,
      attack: 7,
      release: 1125,
      level: 80,
      wet: 65,
      brightness: 80,
      focus: 69,
      colour: 61,
      stretch: 10,
      width: 80,
      motion: 38,
      period: 16,
    },
    [87, 82, 66, 79, 38, 32, 25, 68, 35, 26, 48, 52, 21, 15, 27, 64, 16, 12, 23, 17, 9, 25, 11, 54],
    [
      [99, 87, 76, 50, 27, 34, 55, 75],
      [91, 77, 64, 56, 49, 42, 48, 73],
      [80, 56, 31, 47, 66, 48, 28, 59],
    ],
    [1, 3, 7],
  ),

  // High-motion textures. Some let the fundamental travel with the bank.
  programsPatch(
    'Shuttle',
    {
      source: 1,
      shape: 3,
      span: 26,
      loop: 1,
      reverse: 1,
      attack: 15,
      release: 167,
      level: 85,
      wet: 76,
      brightness: 70,
      focus: 48,
      colour: 78,
      stretch: -19,
      width: 96,
      motion: 97,
      period: 5,
      holdLow: 0,
    },
    [88, 54, 82, 32, 66, 86, 21, 46, 91, 19, 57, 66, 42, 17, 71, 51, 27, 60, 16, 39, 68, 41, 23, 52],
    [
      [100, 8, 2, 30, 85, 12, 1, 69],
      [9, 6, 100, 27, 3, 79, 62, 9],
      [0, 93, 25, 67, 13, 100, 4, 41],
    ],
    [2, 8],
  ),
  programsPatch(
    'Rotor Bass',
    {
      source: 2,
      shape: 3,
      start: 3,
      span: 39,
      loop: 1,
      attack: 4,
      release: 128,
      level: 76,
      wet: 74,
      brightness: 52,
      focus: 57,
      colour: 67,
      stretch: -23,
      width: 70,
      motion: 100,
      period: 2,
    },
    [100, 78, 64, 55, 52, 76, 40, 29, 63, 49, 30, 41, 37, 22, 50, 23, 11, 25, 16, 7, 30, 12, 8, 19],
    [
      [0, 11, 49, 88, 100, 92, 51, 13],
      [100, 86, 43, 9, 0, 10, 44, 89],
      [24, 96, 33, 5, 29, 100, 28, 0],
    ],
    [4],
  ),
  programsPatch(
    'Deep Prism',
    {
      source: 2,
      shape: 4,
      start: 3,
      span: 49,
      loop: 1,
      attack: 45,
      release: 585,
      level: 81,
      wet: 69,
      brightness: 71,
      focus: 79,
      colour: 80,
      stretch: 26,
      width: 85,
      motion: 84,
      period: 7,
    },
    [98, 60, 81, 25, 31, 89, 20, 13, 77, 37, 22, 92, 19, 41, 63, 16, 26, 75, 9, 14, 48, 8, 19, 40],
    [
      [81, 43, 7, 18, 76, 100, 45, 31],
      [21, 54, 100, 66, 14, 39, 92, 62],
      [88, 5, 22, 93, 13, 5, 97, 28],
    ],
    [5, 11],
  ),
  programsPatch(
    'Ice Curtain',
    {
      source: 3,
      shape: 4,
      start: 4,
      span: 50,
      loop: 1,
      reverse: 1,
      attack: 166,
      release: 1350,
      level: 82,
      wet: 78,
      brightness: 88,
      focus: 81,
      colour: 84,
      stretch: 32,
      width: 100,
      motion: 92,
      period: 18,
      holdLow: 0,
    },
    [65, 39, 80, 26, 36, 88, 15, 47, 97, 24, 19, 80, 13, 29, 73, 18, 12, 89, 20, 8, 72, 26, 17, 55],
    [
      [5, 28, 66, 94, 83, 56, 23, 10],
      [48, 15, 5, 17, 61, 93, 87, 70],
      [100, 21, 83, 2, 74, 28, 93, 10],
    ],
    [2, 11, 17],
  ),
]

export const device: Device = {
  id: 'overtonemill',
  title: 'Overtone Mill',
  kind: 'instrument',
  accent: '#6ce8dd',
  surface: '#182e34',
  help: 'Filter a pad or build a tone from 24 sine waves. Raise Upper partials to add up to 40 more. Draw the levels and pin any that should stay still. Three motion lanes move the remaining bands.',
  dials: millDials,
  presets: millPresets,
  render: renderMill,
  face: millFace,
}
