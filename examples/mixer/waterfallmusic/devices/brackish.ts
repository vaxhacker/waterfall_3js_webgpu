import { noteLimit, soundBars, soundRun, soundVersion } from '@waterfallmusic/sdk/devices/types'
import type { AudioFrame, Device, Dial, Face, Patch } from '@waterfallmusic/sdk/devices/types'

const count = 8
const tau = 2 * Math.PI
const amplitudes = [89, 50, 66, 17, 48, 26, 18, 33]
const lengths = [40, 52, 35, 68, 33, 44, 70, 55]
const reeds = ['Reed', 'Foam', 'Glass']

function percent(key: string, label: string, value: number): Dial {
  return { key, label, value, min: 0, max: 100, step: 1, unit: '%', advanced: /^(air|tube)\d/.test(key) }
}
function choice(key: string, label: string, choices: string[]): Dial {
  return { key, label, value: 0, min: 0, max: choices.length - 1, step: 1, choices }
}
function bank(key: string, row: number[]): Patch {
  return Object.fromEntries(row.map((value, index) => [key + (index + 1), value]))
}

const dials: Dial[] = [
  choice('source', 'Exciter', reeds),
  choice('sustain', 'Air supply', ['Keys', 'Continuous']),
  { ...choice('strike', 'Strike', ['All tubes', 'New notes']), added: true },
  soundRun,
  percent('spread', 'Harmonic spread', 48),
  percent('reach', 'Tube length', 35),
  percent('tone', 'Brightness', 55),
  percent('returnGain', 'Recirculation', 69),
  percent('coupling', 'Cross drive', 23),
  percent('current', 'Pressure drift', 51),
  percent('width', 'Stereo span', 76),
  { key: 'seed', label: 'Grain seed', min: 1, max: 999, step: 1, value: 37 },
  ...amplitudes.map((v, i) => percent('air' + (i + 1), 'Pressure ' + (i + 1), v)),
  ...lengths.map((v, i) => percent('tube' + (i + 1), 'Bore ' + (i + 1), v)),
]

function pressure(p: Patch, i: number, step: number) {
  const depth = p.current! * 0.01
  const angle = tau * (i / count - step / 16)
  return p['air' + (i + 1)]! * 0.01 * (1 + depth * 0.93 * Math.cos(angle))
}

// Distribute a held chord across the eight bores. A release removes just its onset,
// even if another key with the same pitch is still sounding.
function gates(f: AudioFrame) {
  const frames = (f.rate * 15) / f.tempo
  return f.notes
    .slice(0, noteLimit(f))
    .flatMap((hit, index) => {
      const at = Math.max(0, Math.round(hit.at * frames))
      const end = Math.min(f.left.length, Math.round((hit.at + hit.length) * frames))
      if (!(end > at) || !(hit.velocity > 0) || !Number.isFinite(hit.note)) return []
      return [
        { at, index, open: true },
        { at: end, index, open: false },
      ]
    })
    .sort((a, b) => a.at - b.at || Number(a.open) - Number(b.open) || a.index - b.index)
}

// A bounded step, double-rate arch or shifted pulse edge spans less than
// two turns. One subtraction wraps it without a remainder per tube sample.
function wrap(x: number) {
  return x >= 1 ? x - 1 : x
}

function edge(x: number, step: number) {
  if (x < step) {
    const y = x / step - 1
    return -y * y
  }
  if (x > 1 - step) {
    const y = (x - 1) / step + 1
    return y * y
  }
  return 0
}
function soften(x: number) {
  return x / (1 + Math.abs(x))
}

function render(p: Patch, f: AudioFrame) {
  const { rate, root, left, right } = f
  left.fill(0)
  right.fill(0)
  const events = gates(f)
  if (!events.length && !p.sustain) return
  const active: ReturnType<typeof gates> = []
  const length = Math.min(left.length, right.length)
  const size = Math.ceil(rate * 0.16) + 2
  const mode = p.source!,
    tone = p.tone! * 0.01
  const motion = p.current! * 0.01,
    drive = p.coupling! * 0.01
  const channels = lengths.map((_, i) => {
    const bore = p['tube' + (i + 1)]! * 0.01
    const ratio = (i + 1) ** (p.spread! * 0.018)
    const pan = (i % 2 ? 1 : -1) * (0.2 + (0.8 * i) / (count - 1)) * p.width! * 0.01
    const cutoff = Math.min(rate * 0.425, 160 * 2 ** (tone * 6 + 0.6 * bore))
    return {
      line: new Float32Array(size),
      ratio,
      distance: 2 ** ((p.reach! - 35) * 0.05 + (bore - 0.4) * 2.7),
      reflect: 0.965 * p.returnGain! * 0.01 * (0.96 + 0.04 * bore),
      filter: 1 - Math.exp((-tau * cutoff) / rate),
      l: Math.sqrt(0.5 - 0.5 * pan),
      r: Math.sqrt(0.5 + 0.5 * pan),
      phase: (p.seed! * (i + 1) * 0.618033989) % 1,
      air: 0,
      target: 0,
      excite: 0,
      period: 0,
      travel: 0,
      increment: 0,
      lp: 0,
      velocity: 0,
    }
  })
  let event = 0,
    write = 0,
    shared = 0,
    seed = p.seed! | 0
  let zeroL = 0,
    zeroR = 0
  const drift = f.tempo / (rate * 15)
  const dc = 1 - Math.exp((-tau * 14) / rate)
  const rise = 1 - Math.exp(-1 / (0.002 * rate)),
    fall = 1 - Math.exp(-1 / (0.012 * rate))
  const grainDecay = Math.exp(-1 / (rate * 0.018))
  const limit = rate * 0.29
  for (let t = events.length && !p.sustain ? events[0]!.at : 0; t < length; t++) {
    let changed = t === 0
    while (event < events.length && events[event]!.at === t) {
      const e = events[event++]!
      if (e.open) active.push(e)
      else {
        const k = active.findIndex(held => held.index === e.index)
        if (k >= 0) active.splice(k, 1)
      }
      changed = true
    }
    if (changed) {
      for (let i = 0; i < count; i++) {
        const c = channels[i]!
        const gate = active.length ? active[i % active.length] : undefined
        const note = gate && f.notes[gate.index]
        c.velocity = note ? Math.min(127, note.velocity) / 127 : p.sustain ? 0.55 : 0
        if (!c.velocity) continue
        const pitch = note ? Math.max(0, Math.min(127, note.note)) : 45
        const hz = Math.min(limit, root * 2 ** ((pitch - 69) / 12) * c.ratio)
        c.increment = hz / rate
        c.period = Math.max(2, Math.min(size - 2, (rate / hz) * c.distance))
        if (!c.travel) c.travel = c.period
        // A chord change can move a tube to another held note. Glide to
        // its period, but start the 18 ms grain only on that note's attack.
        // A patch without the choice goes by its version.
        if (!(p.strike ?? p.soundVersion) || gate?.at === t) c.excite = 1
      }
    }
    if (changed || !(t % 32)) {
      let sum = 0
      for (let i = 0; i < count; i++) {
        const c = channels[i]!
        c.target = pressure(p, i, t * drift)
        sum += c.target * c.target
      }
      const scale = 1 / Math.sqrt(Math.max(1, sum))
      for (const c of channels) c.target *= scale * c.velocity
    }

    let a = 0,
      b = 0,
      total = 0
    for (let i = 0; i < count; i++) {
      const c = channels[i]!
      if (!c.travel) continue
      c.air += (c.target - c.air) * (c.target > c.air ? rise : fall)
      c.travel += rise * (c.period - c.travel)
      let pos = write - c.travel
      if (pos < 0) pos += size
      // Adding a sub-ulp negative offset can round up to the ring boundary.
      if (pos >= size) pos = 0
      const k = Math.floor(pos)
      const past = c.line[k]! + (pos - k) * (c.line[k + 1 === size ? 0 : k + 1]! - c.line[k]!)
      // A bounded previous-frame mean changes the speed, never the loop gain.
      const step = Math.min(0.4, c.increment * (1 + shared * drive * (i % 2 ? -0.78 : 0.78)))
      const x = c.phase
      c.phase = wrap(x + step)
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
      const grain = seed / 2147483648 - 1
      const curve = 6 * x * (1 - x) - 1
      let wave: number
      if (mode === 2) {
        // A smooth parabola acquires a second, double-rate arch as the glass brightens.
        const y = wrap(x * 2)
        wave = curve * (1 - tone * 0.7) + tone * 0.7 * (6 * y * (1 - y) - 1)
      } else if (mode === 1) {
        wave = 0.42 * curve + grain * (0.24 + 0.46 * motion)
      } else {
        const width = 0.23 + (0.26 * i) / (count - 1)
        wave = (x < width ? 1 : 0) - width + 0.5 * (edge(x, step) - edge(wrap(x - width + 1), step))
      }
      c.excite *= grainDecay
      let fresh = c.air * (wave + 0.8 * c.excite * grain)
      let echo = past
      if (mode < 2) {
        // Reed damps every reflection. Foam only colors new energy.
        c.lp += c.filter * ((mode === 0 ? past : fresh) - c.lp)
        if (mode === 0) echo = c.lp
        else fresh = c.lp
      }
      const signal = soften(fresh + echo * c.reflect)
      c.line[write] = signal
      total += signal
      const sound = 0.68 * signal + 0.54 * past
      a += c.l * sound
      b += c.r * sound
    }
    shared = total / count
    if (++write === size) write = 0
    zeroL += dc * (a - zeroL)
    zeroR += dc * (b - zeroR)
    const fade = f.open ? 1 : Math.min(1, (length - 1 - t) * rise)
    left[t] = fade * soften(0.92 * (a - zeroL))
    right[t] = fade * soften(0.92 * (b - zeroR))
  }
}

// Shift the profile as a group, reflecting at the ends instead of flattening the peaks.
function edit(p: Patch, key: string, amount: number): Patch {
  const values = amplitudes.map((_, i) => p[key + (i + 1)]!)
  let state = values.reduce((x, v) => Math.imul(x ^ v, 16777619), p.seed!)
  return bank(
    key,
    values.map(v => {
      if (amount !== 0) return 100 - Math.abs(Math.abs(v + amount) - 100)
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0
      return 8 + Math.floor((88 * state) / 4294967296)
    }),
  )
}

// A pressure brush is scoped to the captured panel and commits one patch per
// stroke. Keep its pending values across playhead updates and discard on cancel.
type Stroke = { pointer: number; values: Patch; last: number }
const brushes = new WeakMap<HTMLElement, Stroke>()
function face({ html, svg, patch: p, change, tick }: Face) {
  function paint(e: PointerEvent) {
    const panel = e.currentTarget as HTMLElement
    const brush = brushes.get(panel)
    if (!brush || brush.pointer !== e.pointerId) return
    const rect = panel.getBoundingClientRect()
    const column = Math.max(0, Math.min(7, Math.floor(((e.clientX - rect.left) * 8) / rect.width)))
    const level = Math.max(0, Math.min(100, Math.round(100 - ((e.clientY - rect.top) * 100) / rect.height)))
    const distance = Math.abs(column - brush.last)
    const from = brush.values['air' + (brush.last + 1)] ?? level
    for (let j = 0; j <= distance; j++) {
      const index = column + 1 - Math.sign(column - brush.last) * j
      const value = Math.round(level + ((from - level) * j) / Math.max(1, distance))
      brush.values['air' + index] = value
      panel.style.setProperty('--ink' + index, value + '%')
    }
    brush.last = column
  }
  function start(e: PointerEvent) {
    if (e.button !== 0 || !e.isPrimary) return
    const panel = e.currentTarget as HTMLElement
    panel.setPointerCapture(e.pointerId)
    brushes.set(panel, {
      pointer: e.pointerId,
      values: {},
      last: Math.max(
        0,
        Math.min(
          7,
          Math.floor(
            ((e.clientX - panel.getBoundingClientRect().left) * 8) / panel.getBoundingClientRect().width,
          ),
        ),
      ),
    })
    paint(e)
  }
  function finish(e: PointerEvent) {
    const panel = e.currentTarget as HTMLElement
    const brush = brushes.get(panel)
    if (!brush || brush.pointer !== e.pointerId) return
    if (e.type === 'pointerup') paint(e)
    brushes.delete(panel)
    for (let i = 1; i <= 8; i++) panel.style.removeProperty('--ink' + i)
    if (e.type === 'pointerup') change(brush.values)
  }
  const phase = Math.max(0, tick)
  const profiles = amplitudes.map((_, i) => pressure(p, i, phase))
  // Each peak sits on its own channel. Wider bores round the shoulders without
  // adding the heights of overlapping curves at full pressure.
  const section = Array.from({ length: 81 }, (_, i) => {
    const x = i * 5
    let height = 0
    for (let j = 0; j < count; j++) {
      const span = 14 + 0.16 * p['tube' + (j + 1)]!
      const u = (x - (25 + j * 50)) / span
      height = Math.max(height, Math.exp(-u * u) * profiles[j]! * 34)
    }
    return height
  })
  const boundary = (depth: number) =>
    section.map((h, i) => (i ? 'L' : 'M') + i * 5 + ' ' + (80 - h * depth).toFixed(1)).join(' ')
  const row = (key: string, name: string) => html`
    <div class="brackish-row">
      <div class="brackish-head">
        <strong>${name}</strong>
        <button type="button" aria-label=${'Lower ' + name + ' with reflection'} @click=${() => change(edit(p, key, -15))}>−15</button>
        <button type="button" aria-label=${'Raise ' + name + ' with reflection'} @click=${() => change(edit(p, key, 15))}>+15</button>
        <button type="button" aria-label=${'Shuffle ' + name} @click=${() => change(edit(p, key, 0))}>Shuffle</button>
      </div>
      <div class="brackish-rails">
        ${amplitudes.map((_, i) => {
          const id = key + (i + 1)
          const value = p[id]!
          return html`<label style=${'--fill:' + value + '%'}>
            <span>${i + 1}</span><i aria-hidden="true"></i>
            <input aria-label=${name + ' ' + (i + 1)} aria-valuetext=${value + ' percent'} type="range"
              min="0" max="100" step="1" .value=${String(value)}
              @input=${(evt: Event) => change({ [id]: (evt.currentTarget as HTMLInputElement).valueAsNumber })} />
            <b>${value}</b>
          </label>`
        })}
      </div>
    </div>`
  return html`
    <style>
      .brackish-panel {
        --ink:#95ffc5;--alloy:#d3985b;
        container-type:inline-size;box-sizing:border-box;color:#f0ffe8;
        padding:clamp(7px,1.4cqi,14px);border-radius:9px;border:1px solid #060d0a;
        font:600 12px/1.3 system-ui,sans-serif;font-variant-numeric:tabular-nums;
        background:radial-gradient(ellipse at 34% -30%,#377652,transparent 54%),
          repeating-linear-gradient(116deg,#051a1240 0 2px,#19332640 2px 4px),linear-gradient(120deg,#193729,#0c1e1a 67%,#2d4839);
        box-shadow:inset 0 1px 2px #d5e2bc88,inset 0 -3px #051911,0 3px 7px #0008;
      }
      .brackish-panel .brackish-head {display:flex;gap:5px;align-items:center;flex-wrap:wrap}
      .brackish-panel .brackish-head strong {
        font:800 12px/1.4 system-ui;letter-spacing:.08em;color:var(--ink);margin-right:auto;
        text-transform:uppercase;text-shadow:0 1px #00120c;
      }
      .brackish-panel .brackish-head strong::before {
        content:'';display:inline-block;vertical-align:middle;margin-right:6px;
        width:7px;height:7px;background:var(--ink);border-radius:50%;box-shadow:0 0 6px var(--ink);
      }
      .brackish-panel .brackish-head button {
        font:inherit;color:#fff4d7;min-width:42px;min-height:35px;padding:3px 7px;border-radius:6px;
        background:linear-gradient(#5d5742,#3b382e 51%,#2e2d25);
        border:1px solid #0a160f;box-shadow:inset 0 1px #ffe6bc87,inset 0 -2px #1d211a,0 1px 3px #000a;cursor:pointer;
      }
      .brackish-panel .brackish-head button:hover {border-color:#fff8be}
      .brackish-panel .brackish-head button:active {background:#adf9c4;color:#12251a}
      .brackish-panel .brackish-head button:focus-visible,.brackish-panel .brackish-rails label:focus-within {outline:2px solid #fff;outline-offset:1px}
      .brackish-panel .brackish-glass {
        position:relative;display:grid;grid-template-columns:repeat(8,minmax(0,1fr));align-items:end;
        margin:10px 2px 0;height:clamp(120px,22cqi,195px);min-width:0;touch-action:none;cursor:crosshair;
        border-radius:5px;outline:3px solid #997342;
        box-shadow:inset 0 0 12px 3px #060e0b,0 0 0 4px #dfbd89,0 3px 6px #031812;
        background:repeating-linear-gradient(90deg,#b0ffcc3d 0 1px,transparent 1px 12.5%),
          repeating-linear-gradient(0deg,#8dcea92e 0 1px,transparent 1px 10%),
          linear-gradient(109deg,#0f301cd4,#132a1b73 59%,#1b321c9e),
          var(--cascade) center 42%/cover;
        overflow:hidden;
      }
      .brackish-panel .brackish-glass::after {
        content:'';position:absolute;inset:0;background:linear-gradient(165deg,#ffedb438,transparent 39%,#06171322 40%,transparent 76%);
        pointer-events:none;
      }
      .brackish-panel .brackish-glass i {
        pointer-events:none;background:linear-gradient(#ffe98baa,#f6c87626);position:relative;
        box-shadow:inset 0 2px #fff8b3;z-index:2;
      }
      .brackish-panel .brackish-land {
        display:block;position:absolute;inset:0;width:100%;height:100%;pointer-events:none;
        filter:drop-shadow(0 2px 2px #001709)
      }
      .brackish-panel .brackish-caption {
        display:flex;gap:5px;flex-wrap:wrap;justify-content:space-between;
        color:#ffdda5;letter-spacing:.04em;font:600 11px/1.4 monospace;margin-top:10px
      }
      .brackish-panel .brackish-row {margin-top:9px;border-top:1px solid #d3ffd138;padding-top:7px}
      .brackish-panel .brackish-row:last-child {--ink:#ffbf73}
      .brackish-panel .brackish-rails {
        display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:4px;margin-top:6px;
      }
      .brackish-panel .brackish-rails label {
        position:relative;display:grid;justify-items:center;grid-template-rows:auto 1fr auto;
        padding:5px 2px;gap:4px;color:var(--ink);border-radius:5px;
        background:linear-gradient(90deg,#0a1810,#193025 45%,#0e2117);
        box-shadow:0 1px #97c8aa4a,inset 0 1px 5px #000a;
      }
      .brackish-panel .brackish-rails label::before{
        content:'';pointer-events:none;position:absolute;top:24px;bottom:25px;left:6%;right:6%;
        background:repeating-linear-gradient(to top,#9ac19563 0 1px,transparent 1px 10%);
      }
      .brackish-panel .brackish-rails i{
        grid-row:2;grid-column:1;position:relative;pointer-events:none;height:clamp(70px,9cqi,90px);width:clamp(20px,60%,42px);
        border-radius:10px;box-shadow:0 0 0 1px #010e05,inset 0 0 6px #000c;
        background:linear-gradient(90deg,#010c0869,#ffe7b722 9%,#17392022 20%,#fff5 28%,transparent 44%,#10090080 94%),
          linear-gradient(to top,color-mix(in srgb,var(--ink) 65%,#09290f) var(--fill),#04120a var(--fill));
      }
      .brackish-panel .brackish-rails i::after {
        content:'';position:absolute;left:-6%;right:-6%;height:8px;border-radius:4px;
        bottom:clamp(0px,calc(var(--fill) - 4px),calc(100% - 8px));
        background:linear-gradient(#ffe1ae,#9d6030 40%,#382312 55%,#e5a964 78%,#654021);
        box-shadow:0 0 3px 1px #0008,inset 0 1px #fff4ce,0 1px var(--ink)
      }
      .brackish-panel .brackish-rails input[type=range] {
        grid-row:2;grid-column:1;writing-mode:vertical-lr;direction:rtl;touch-action:none;
        width:100%;min-width:0;height:clamp(70px,9cqi,90px);margin:0;padding:0;opacity:0;cursor:ns-resize;z-index:2
      }
      .brackish-panel .brackish-rails label span,.brackish-panel .brackish-rails label b {
        pointer-events:none;font:600 12px/1.2 ui-monospace,monospace;text-shadow:0 1px #0008;
      }
      .brackish-panel .brackish-rails label span{color:#c7ddca}
      .brackish-panel .brackish-rails label b{color:var(--ink)}
      @media (pointer:coarse){.brackish-panel .brackish-head button {min-height:42px;min-width:42px}}
      @container (width < 365px){
        .brackish-panel .brackish-rails{grid-template-columns:repeat(4,minmax(0,1fr))}
        .brackish-panel .brackish-head strong{letter-spacing:.01em}
        .brackish-panel .brackish-head button{min-width:36px;padding-inline:5px}
      }
    </style>
    <section class="brackish-panel" aria-label="Bore contours">
      <div class="brackish-head">
        <strong>${reeds[p.source!]} · ${p.sustain ? 'Continuous' : 'Keys'}</strong>
        <button type="button" @click=${() => change({ ...edit(p, 'air', 0), ...edit(p, 'tube', 0) })}>Shuffle both</button>
      </div>
      <div class="brackish-glass" title="Drag across the eight columns to draw pressure"
        @pointerdown=${start} @pointermove=${paint} @pointerup=${finish} @lostpointercapture=${finish}>
      <svg class="brackish-land" preserveAspectRatio="none" viewBox="0 0 400 88" role="img" aria-label="Eight pressure contours, shaped by bore length">
        <path d=${boundary(1) + ' L400 88H0Z'} fill="#022316a8"/>
        ${profiles.map(
          (v, i) => svg`
          <line x1=${25 + i * 50} x2=${25 + i * 50} y1="6" y2="81" stroke="#afd6b1" opacity=".18" stroke-dasharray="2 3"/>
          <circle cx=${25 + i * 50} cy=${80 - 34 * v} r=${2 + v} fill="#ffc881"/>`,
        )}
        ${Array.from(
          { length: 10 },
          (_, i) => svg`<path d=${boundary(0.1 + i * 0.1)} fill="none" stroke="#9bf7bd"
           stroke-width=${i === 9 ? 1.8 : 1} opacity=${0.16 + i * 0.085}/>`,
        )}
      </svg>
      ${profiles.map((_, i) => html`<i style=${'height:var(--ink' + (i + 1) + ',0%)'}></i>`)}
      </div>
      <div class="brackish-caption"><span>Pressure brush</span><span>8 resonators</span></div>
      ${row('air', 'Pressure')}
      ${row('tube', 'Bore')}
    </section>`
}

const playing = { strike: 1, repeats: 1 }

export const device: Device = {
  id: 'brackish',
  title: 'Brackish',
  kind: 'instrument',
  continuous: p => !!p.sustain,
  start: { ...playing, sustain: 1 },
  cycle: soundBars,
  // Three air release time constants, long enough for the old bore to settle.
  carries: p => (p.repeats ? 0.036 : 0),
  accent: '#a5f5ae',
  surface: '#182c20',
  help: 'Drag across the glass to paint pressure for eight tubes. Bore sets each tube’s length. Continuous keeps air moving between notes.',
  dials: [...dials, soundVersion],
  presets: [
    {
      name: 'Salt reed',
      patch: { ...playing, source: 0, sustain: 1, returnGain: 69, reach: 35, spread: 48 },
    },
    {
      name: 'Tidal flats',
      patch: {
        ...playing,
        source: 1,
        sustain: 1,
        current: 93,
        coupling: 74,
        reach: 74,
        returnGain: 89,
        spread: 28,
        tone: 37,
        seed: 128,
        ...bank('air', [13, 28, 88, 37, 27, 95, 40, 20]),
        ...bank('tube', [71, 59, 90, 74, 83, 27, 49, 60]),
      },
    },
    {
      name: 'Glass skiff',
      patch: {
        ...playing,
        source: 2,
        tone: 74,
        current: 16,
        spread: 80,
        width: 95,
        reach: 18,
        coupling: 12,
        returnGain: 42,
        ...bank('air', [85, 58, 38, 80, 23, 64, 32, 9]),
        ...bank('tube', [22, 24, 41, 48, 17, 39, 51, 26]),
      },
    },
    {
      name: 'Inlet',
      patch: {
        ...playing,
        source: 0,
        tone: 19,
        current: 84,
        spread: 10,
        width: 34,
        reach: 55,
        coupling: 87,
        returnGain: 97,
        ...bank('air', [68, 27, 45, 82, 67, 23, 36, 99]),
        ...bank('tube', [87, 12, 74, 32, 69, 27, 94, 39]),
      },
    },
  ],
  render,
  face,
}
