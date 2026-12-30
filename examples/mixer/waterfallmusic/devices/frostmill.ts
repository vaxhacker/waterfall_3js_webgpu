import type { Device, Dial, Patch } from '@waterfallmusic/sdk/devices/types'

const letters = 'ABCDEFGH'
const noteSteps = [0, 2, 4, 5, 7, 9, 11, 12]
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const ramp = (v: number) => v * v * (3 - 2 * v)
const dial = (
  key: string,
  label: string,
  value: number,
  min: number,
  max: number,
  unit = '',
  step = 1,
): Dial => ({ key, label, min, max, value, step, unit })
const menu = (key: string, label: string, value: number, ...choices: string[]): Dial => ({
  ...dial(key, label, value, 0, choices.length - 1),
  choices,
})

const regions = [
  [8, 64, 2, 0, 88, 8],
  [65, 132, 3, 7, 72, 16],
  [35, 42, 1, -12, 93, 6],
  [87, 88, 2, 0, 80, 14],
  [20, 100, 1, -5, 82, 22],
  [54, 34, 1, 12, 60, 10],
  [74, 158, 3, 0, 84, 0],
  [44, 112, 1, 5, 68, 20],
]
function scene(p: Patch, index: number) {
  const letter = letters[index]!
  return {
    position: p['position' + letter]!,
    size: p['grain' + letter]!,
    dwell: Math.round(p['dwell' + letter]!),
    shift: p['shift' + letter]!,
    level: p['gain' + letter]!,
    feedback: p['recycle' + letter]!,
  }
}
function cycle(p: Patch) {
  const bank = regions.map((_, i) => scene(p, i))
  const stops: number[] = []
  let period = 0
  for (let i = 0; i < Math.round(p.count!); i++) {
    period += bank[i]!.dwell
    stops.push(period)
  }
  function at(step: number) {
    const hold = Math.round(p.hold!)
    if (hold) return hold - 1
    const cursor = step % period
    return stops.findIndex(stop => cursor < stop)
  }
  return { bank, at }
}

// A state-variable filter with trapezoidal integrators. Each side keeps its own two memories.
function filter(rate: number, q: number, frequency: number) {
  let s1 = 0,
    s2 = 0,
    b = 0,
    c = 0,
    d = 0
  const k = 1 / q
  function tune(hz: number) {
    const g = Math.tan(Math.PI * Math.min(hz / rate, 0.45))
    b = 1 / (1 + g * (g + k))
    c = g * b
    d = g * c
  }
  tune(frequency)
  function sample(x: number, high = false) {
    const delta = x - s2
    const band = b * s1 + c * delta
    const low = s2 + c * s1 + d * delta
    s1 = 2 * band - s1
    s2 = 2 * low - s2
    return high ? x - k * band - low : low
  }
  return { sample, tune }
}

// Clock offsets are in sixteenths. Band memories never feed the capture.
function channel(p: Patch, rate: number, step: number, length: number) {
  const memory = new Float32Array(length)
  const low = new Float32Array(Math.min(length, Math.max(1, Math.round(step * p.bassTime!))))
  const high = new Float32Array(Math.min(length, Math.max(1, Math.round(step * p.airTime!))))
  const q = 0.55 + p.resonance! * 0.012
  const hp = filter(rate, q, p.lowCut!)
  const lp = filter(rate, q, p.highCut!)
  const split = filter(rate, 0.55 + p.focus! * 0.01, p.split!)
  function bandpass(x: number) {
    return p.filter! ? lp.sample(hp.sample(x, true)) : x
  }
  function echo(x: number, i: number) {
    if (!p.echo!) return x
    if (p.orbit! && i % 32 === 0)
      split.tune(p.split! * 2 ** (p.orbit! * 0.018 * Math.sin((Math.PI * i) / (4 * step))))
    const bottom = split.sample(x)
    const a = i % low.length,
      b = i % high.length
    const bass = low[a]!,
      air = high[b]!
    low[a] = Math.tanh(bottom + bass * p.bassTail! * 0.01)
    high[b] = Math.tanh(x - bottom + air * p.airTail! * 0.01)
    return x + (bass + air - x) * p.echo! * 0.01
  }
  return { memory, bandpass, echo }
}

const render: NonNullable<Device['render']> = (p, f) => {
  const { left, right, rate } = f
  const n = Math.min(left.length, right.length)
  if (n < 2) {
    left.fill(0)
    right.fill(0)
    return
  }
  const step = (15 * rate) / f.tempo
  const latch = p.freeze! ? Math.max(1, Math.round(p.capture! * 0.01 * n)) : n
  const { at, bank } = cycle(p)
  const a = channel(p, rate, step, n)
  const b = channel(p, rate, step, n)
  const pedals = p.pedal! ? f.controls.filter(c => c.cc === 64).sort((x, y) => x.at - y.at) : []
  const keys = p.keys! ? [...f.notes].sort((x, y) => x.at - y.at) : []
  let seed = p.seed!
  const random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 2147483648 - 1
  }

  // Accumulate complete windowed grains against a snapshot of the written prefix.
  // The output ring spans just the longest grain. Left and right use one read clock.
  const span = Math.ceil(rate * 0.18) + 1
  const wl = new Float32Array(span),
    wr = new Float32Array(span),
    weights = new Float32Array(span)
  const fade = p.glide! ? 1 - Math.exp(-1000 / (rate * p.glide!)) : 1
  let written = 0,
    pedal = false,
    cc = 0,
    note = 0,
    selected = -1,
    shift = 0
  let index = at(0)
  let nextStep = 1
  let level = 0
  let nextGrain = Math.min(Math.round(0.008 * rate), Math.floor(n / 4))
  for (let i = 0; i < n; i++) {
    const beat = i / step
    while (cc < pedals.length && Math.round(pedals[cc]!.at * step) <= i) pedal = pedals[cc++]!.value >= 64
    while (note < keys.length && Math.round(keys[note]!.at * step) <= i) {
      const distance = keys[note++]!.note - p.keyBase!
      if (p.keys === 1) {
        const key = noteSteps.indexOf(distance)
        if (key >= 0) selected = key
      } else shift = clamp(distance, -24, 24)
    }
    if (selected >= 0) index = selected
    else if (i >= Math.round(nextStep * step)) index = at(nextStep++)
    const s = bank[index]!
    // A key at the start of the pass sets the initial level before glide begins.
    const target = s.level * 0.01
    level = i === 0 ? target : level + (target - level) * fade
    const base = i % span
    if (i >= nextGrain && written) {
      const duration = Math.max(2, Math.round(s.size * 0.001 * rate))
      const speed = 2 ** (clamp(s.shift + p.transpose! + shift + p.waver! * random(), -36, 36) / 12)
      const pan = p.width! * 0.01 * random()
      const start = Math.max(0, written - Math.max(1, Math.round(step * p.memory!)))
      const scan = ((beat / 4) % 1) * 2 - 1
      const x = clamp((s.position + scan * p.sweep! + p.scatter! * random()) * 0.01, 0, 1)
      const extent = written - 1 - start
      const center = extent * x
      const attack = duration * p.rise! * 0.01,
        release = duration * p.fall! * 0.01
      const end = Math.min(n - i, duration)
      for (let j = 0; j < end; j++) {
        // Mirror the edges. A grain that extends past a frozen edge must never read future audio.
        const offset = Math.abs(center + (j - duration * 0.5) * speed)
        const wrapped = offset <= extent ? offset : extent ? offset % (2 * extent) : 0
        const address = start + (wrapped <= extent ? wrapped : 2 * extent - wrapped)
        const point = Math.floor(address),
          frac = address - point
        const other = Math.min(point + 1, written - 1)
        const window = ramp(Math.min(1, j / attack, (duration - j) / release))
        const dest = (base + j) % span
        wl[dest] =
          wl[dest]! +
          window * (1 - Math.max(0, pan)) * (a.memory[point]! * (1 - frac) + a.memory[other]! * frac)
        wr[dest] =
          wr[dest]! +
          window * (1 + Math.min(0, pan)) * (b.memory[point]! * (1 - frac) + b.memory[other]! * frac)
        weights[dest] = weights[dest]! + window
      }
      nextGrain = i + Math.max(1, Math.round(duration / p.density!))
    }
    const scale = level / Math.max(1, weights[base]!)
    const l = a.bandpass(wl[base]! * scale),
      r = b.bandpass(wr[base]! * scale)
    wl[base] = wr[base] = weights[base] = 0
    if (i < latch && !pedal) {
      a.memory[written] = Math.tanh(left[i]! + l * s.feedback * 0.01)
      b.memory[written] = Math.tanh(right[i]! + r * s.feedback * 0.01)
      written++
    }
    // The loop restarts in silence, so fade the last two milliseconds into it.
    const edge = Math.min(1, (n - 1 - i) / (0.002 * rate))
    left[i] = Math.tanh(a.echo(l, i)) * edge
    right[i] = Math.tanh(b.echo(r, i)) * edge
  }
}

const dials: Dial[] = [
  menu('freeze', 'Capture mode', 0, 'Rolling', 'Freeze'),
  dial('capture', 'Freeze after', 25, 1, 100, '%'),
  dial('memory', 'History', 8, 1, 24, 'steps'),
  dial('count', 'Regions', 4, 1, 8),
  menu('hold', 'Read region', 0, 'Cycle', ...letters),
  dial('density', 'Overlap', 4, 1, 8, 'grains'),
  dial('scatter', 'Scatter', 5, 0, 50, '%'),
  dial('sweep', 'Scan ramp', 4, 0, 50, '%'),
  dial('transpose', 'Transpose', 0, -24, 24, 'st'),
  dial('waver', 'Pitch spread', 1, 0, 12, 'st'),
  dial('width', 'Pan spread', 32, 0, 100, '%'),
  dial('glide', 'Level glide', 24, 0, 300, 'ms'),
  dial('rise', 'Grain attack', 38, 1, 50, '%'),
  dial('fall', 'Grain decay', 42, 1, 50, '%'),
  dial('seed', 'Seed', 57, 0, 255),
  menu('filter', 'Tone filter', 1, 'Bypass', 'On'),
  dial('lowCut', 'Low cut', 70, 20, 2500, 'Hz', 10),
  dial('highCut', 'High cut', 7500, 300, 18000, 'Hz', 100),
  dial('resonance', 'Resonance', 14, 0, 100, '%'),
  dial('echo', 'Echo mix', 22, 0, 100, '%'),
  dial('bassTime', 'Low echo', 3, 1, 16, 'steps'),
  dial('airTime', 'High echo', 2, 1, 16, 'steps'),
  dial('bassTail', 'Low return', 24, 0, 88, '%'),
  dial('airTail', 'High return', 36, 0, 88, '%'),
  dial('split', 'Band split', 1200, 100, 8000, 'Hz', 50),
  dial('focus', 'Split resonance', 18, 0, 100, '%'),
  dial('orbit', 'Split motion', 16, 0, 100, '%'),
  menu('pedal', 'CC 64 freeze', 0, 'Off', 'On'),
  menu('keys', 'Key latch', 0, 'Off', 'Select region', 'Transpose'),
  dial('keyBase', 'Key origin', 48, 0, 115, 'MIDI'),
  ...regions.flatMap((r, i) => {
    const name = letters[i]!
    return [
      dial('position' + name, name + ' position', r[0]!, 0, 100, '%'),
      dial('grain' + name, name + ' grain', r[1]!, 8, 180, 'ms'),
      dial('dwell' + name, name + ' dwell', r[2]!, 1, 32, 'steps'),
      dial('shift' + name, name + ' shift', r[3]!, -24, 24, 'st'),
      dial('gain' + name, name + ' level', r[4]!, 0, 100, '%'),
      dial('recycle' + name, name + ' feedback', r[5]!, 0, 75, '%'),
    ]
  }),
]

export const device: Device = {
  id: 'frostmill',
  title: 'Frost Mill',
  kind: 'effect',
  surface: '#0a2135',
  accent: '#88f9de',
  help: 'Freeze stops recording at the chosen percentage of each pass. Drag across history and up for longer grains. Cycle follows the track. MIDI selection overrides Hold.',
  dials,
  render,
  presets: [
    { name: 'Blue moraine', patch: { freeze: 0, capture: 25, count: 4 } },
    {
      name: 'Copper sleet',
      patch: {
        freeze: 0,
        grainA: 22,
        grainB: 14,
        grainC: 34,
        dwellA: 1,
        dwellB: 1,
        count: 3,
        density: 2,
        waver: 5,
        scatter: 20,
        airTime: 1,
        echo: 34,
        lowCut: 420,
        sweep: 12,
      },
    },
    {
      name: 'Night shelf',
      patch: {
        freeze: 1,
        capture: 42,
        grainA: 174,
        grainB: 162,
        dwellA: 6,
        dwellB: 4,
        shiftA: -12,
        shiftB: -5,
        count: 2,
        density: 7,
        waver: 0,
        scatter: 3,
        highCut: 2400,
        echo: 19,
        glide: 156,
        width: 65,
      },
    },
    {
      name: 'Hushed crossing',
      patch: {
        freeze: 0,
        memory: 3,
        count: 8,
        density: 5,
        scatter: 9,
        sweep: 28,
        glide: 75,
        transpose: 7,
        echo: 46,
        bassTime: 4,
        airTime: 3,
        airTail: 63,
        orbit: 70,
        focus: 59,
      },
    },
  ],
  face({ html, svg, patch: p, tick, length, notes, controls, change }) {
    const { bank, at } = cycle(p)
    const time = Math.max(0, tick) % length
    let active = at(time)
    let last = -1
    if (p.keys === 1)
      for (const hit of notes) {
        const slot = noteSteps.indexOf(hit.note - p.keyBase!)
        if (hit.at >= last && hit.at <= time && slot !== -1) {
          last = hit.at
          active = slot
        }
      }
    const keyed = last >= 0
    let pedal = false
    last = -1
    if (p.pedal)
      for (const c of controls) {
        if (c.cc === 64 && c.at >= last && c.at <= time) {
          pedal = c.value >= 64
          last = c.at
        }
      }
    const locked = pedal || (p.freeze && time >= length * p.capture! * 0.01)
    const letter = letters[active]!
    const s = bank[active]!
    const cx = (position: number) => 14 + 3.32 * position
    const cy = (size: number) => 124 - ((size - 8) * 108) / 172
    const x = cx(s.position),
      y = cy(s.size)
    function move(pos: number, size: number, target = active) {
      const region = letters[target]!
      change({
        hold: target + 1,
        ['position' + region]: clamp(Math.round(pos), 0, 100),
        ['grain' + region]: clamp(Math.round(size), 8, 180),
      })
    }
    function point(e: PointerEvent) {
      const target = e.currentTarget as SVGSVGElement
      const box = target.getBoundingClientRect()
      if (e.type === 'pointerdown') {
        if (!e.isPrimary || e.button !== 0) return
        target.dataset.region = String(active)
        target.setPointerCapture(e.pointerId)
        target.focus()
      } else if (!target.hasPointerCapture(e.pointerId)) return
      move(
        (((e.clientX - box.left) / box.width) * 360 - 14) / 3.32,
        8 + ((124 - ((e.clientY - box.top) / box.height) * 140) * 172) / 108,
        Number(target.dataset.region ?? active),
      )
    }
    function arrows(e: KeyboardEvent) {
      const amount = e.shiftKey ? 10 : 1
      const dx = e.key === 'ArrowLeft' ? -amount : e.key === 'ArrowRight' ? amount : 0
      const dy = e.key === 'ArrowDown' ? -amount : e.key === 'ArrowUp' ? amount : 0
      if (!dx && !dy) return
      e.preventDefault()
      e.stopPropagation()
      move(s.position + dx, s.size + dy)
    }
    const constellation = bank
      .slice(0, p.count)
      .map(a => cx(a.position) + ',' + cy(a.size))
      .join(' ')
    const grit = Array.from({ length: 6 * p.density! }, (_, i) => {
      const angle = i * 2.39996 + time * 0.36
      const radius = Math.sqrt((i + 1) / (6 * p.density!))
      const px = x + Math.sin(angle) * radius * (6 + 3.32 * p.scatter!)
      const py = y + Math.cos(angle) * radius * (8 + p.waver! * 2)
      return svg`<path transform="translate(${px} ${py}) rotate(${i * 53})" d="M0 -3 1.5 0 0 3 -1.5 0Z" fill="#cafff5" opacity="${1 - radius * 0.65}"/>`
    })
    return html`
    <style>
     .frostmill{container-type:inline-size;color:#defbff;font:600 12px/1.35 ui-monospace,monospace;font-variant-numeric:tabular-nums;background:linear-gradient(148deg,#183e54,#081e34 62%);border:1px solid #437589;border-radius:12px;padding:10px;min-width:0}
     .frostmill .fm-line{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap}
     .frostmill .fm-status{color:#a9c9e1;font-size:11px;letter-spacing:.08em;text-transform:uppercase}
     .frostmill .fm-title{font:italic 700 19px/1.25 Georgia,serif;color:#c0fff0}
     .frostmill button{font:inherit;cursor:pointer;color:#cdf0ff;min-width:0;min-height:44px;padding:3px 5px;background:#14364c;border:1px solid #50768c;border-radius:5px}
     .frostmill button:hover{background:#27576c}
     .frostmill button[aria-pressed=true]{color:#0b2335;background:#8af6df;border-color:#c9ffef;box-shadow:inset 0 -3px #53c8b1}
     .frostmill :focus-visible{outline:2px solid #ffcc88;outline-offset:2px}
     .frostmill .fm-map{display:block;background:#07192e;width:100%;height:clamp(116px,39cqi,200px);touch-action:none;cursor:crosshair;border-radius:7px;margin:8px 0}
     .frostmill .fm-row{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px;margin-top:8px}
     .frostmill .fm-row button{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:14px}
     .frostmill .fm-row button[aria-current=true]{border-color:#ffd59d;box-shadow:inset 0 -4px #f29c51}
     .frostmill .fm-row small{font:500 11px/1.25 ui-monospace,monospace}
     .frostmill .fm-value{color:#ffdaac}
     @container (min-width:410px){.frostmill .fm-row{grid-template-columns:repeat(8,minmax(0,1fr))}}
    </style>
    <section class="frostmill" aria-label="Frost Mill grain editor">
      <div class="fm-line">
       <div><div class="fm-title">Ice field</div><div class="fm-status">${locked ? 'Frozen' : p.freeze ? 'Capture' : 'Rolling'} · ${p.freeze ? p.capture! + '%' : p.memory! + ' steps'}</div></div>
       <button type="button" aria-pressed="${!!p.freeze}" @click=${() => change({ freeze: p.freeze ? 0 : 1 })}>Freeze</button>
       <button type="button" aria-pressed="${!p.hold}" @click=${() => change({ hold: 0 })}>Cycle · ${p.count}</button>
      </div>
      <svg class="fm-map" viewBox="0 0 360 140" preserveAspectRatio="none" role="slider" tabindex="0"
        aria-label="Region ${letter} position, up and down change grain size" aria-valuemin="0" aria-valuemax="100"
        aria-valuenow="${s.position}" aria-valuetext="${s.position}% history, ${s.size} milliseconds"
        @pointerdown=${point} @pointermove=${point} @keydown=${arrows}>
       <path fill="#113753" d="M0 89 29 72 54 79 92 32 121 52 143 43 184 81 228 53 249 68 296 22 325 54 360 67V140H0Z"/>
       <path fill="#1c536b" d="M0 116 54 79 41 113 92 32 76 95 107 79 151 111 206 84 228 53 220 97 296 22 281 75 325 54 298 102 360 85V140H0Z"/>
       <path fill="#388696" d="M0 131 53 107 100 122 178 90 225 115 286 89 307 107 360 70V140H0Z"/>
       <path fill="#14364c" d="M0 140 50 123 149 132 199 105 223 121 263 108 304 119 360 90V140Z"/>
       ${Array.from({ length: 9 }, (_, i) => svg`<path d="M${14 + i * 41.5} 11v119" stroke="#9abdd7" stroke-dasharray="2 5" opacity=".34"/>`)}
       <polyline points="${constellation}" stroke="#8af6df" stroke-width="1.4" fill="none" stroke-dasharray="3 3"/>
       ${bank.map((r, i) => (i !== active && i < p.count! ? svg`<circle cx="${cx(r.position)}" cy="${cy(r.size)}" r="4" fill="#0e2f4a" stroke="#b6fff0" stroke-width="2"/>` : null))}
       <path stroke="#ffdeb0" stroke-width="1" opacity=".8" d="M${x} 0V140M0 ${y}H360"/>
       ${grit}
       <circle cx="${x}" cy="${y}" r="10" fill="#103246" stroke="#ffcc88" stroke-width="2"/>
       <text x="${x}" y="${y + 4}" text-anchor="middle" font-size="12" fill="#ffdfab">${letter}</text>
      </svg>
      <div class="fm-line"><span class="fm-value">${keyed ? 'MIDI ' : ''}${letter} · ${s.position}% history</span><span>${s.size} ms grain</span></div>
      <div class="fm-row">
       ${bank.map((r, i) => html`<button type="button" aria-label="Hold region ${letters[i]}, ${r.dwell} sixteenths" aria-pressed="${p.hold === i + 1}" aria-current="${active === i}" @click=${() => change({ hold: p.hold === i + 1 ? 0 : i + 1 })}>${letters[i]}<small>${i < p.count! ? r.dwell + '/16' : 'solo'}</small></button>`)}
      </div>
    </section>`
  },
}
