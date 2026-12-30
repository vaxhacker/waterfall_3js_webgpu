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
    left[i] = Math.tanh(a.echo(l, i))
    right[i] = Math.tanh(b.echo(r, i))
  }

  // The next pass starts with empty capture and echo memories. Release
  // only the audible return to that zero boundary, after all feedback.
  const release = Math.max(1, Math.min(Math.floor(n / 4), Math.round(rate * 0.004)))
  for (let j = 0; j < release; j++) {
    const i = n - 1 - j
    const gain = ramp(j / release)
    left[i] = left[i]! * gain
    right[i] = right[i]! * gain
  }
}

const dials: Dial[] = [
  { ...menu('freeze', 'Capture mode', 0, 'Rolling', 'Freeze'), advanced: true },
  dial('capture', 'Freeze after', 25, 1, 100, '%'),
  dial('memory', 'History', 8, 1, 24, 'steps'),
  dial('count', 'Regions', 4, 1, 8),
  { ...menu('hold', 'Read region', 0, 'Cycle', ...letters), advanced: true },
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
    ].map(field => ({ ...field, advanced: true }))
  }),
]

export const device: Device = {
  id: 'frostmill',
  title: 'Frost Mill',
  kind: 'effect',
  surface: '#252849',
  accent: '#b5ddff',
  help: 'Drag across history and up for longer grains. Freeze ends capture at a set point in each pass. A–H hold a region unless MIDI selects another.',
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
    const knobs = [
      ['position', 'History'],
      ['grain', 'Grain'],
      ['dwell', 'Dwell'],
      ['shift', 'Shift'],
      ['gain', 'Level'],
      ['recycle', 'Return'],
    ] as const
    const adjust = (key: string, label: string) => {
      const field = dials.find(item => item.key === key + letter)!
      const set = (e: Event) => {
        const input = e.currentTarget as HTMLInputElement
        const region = input.dataset.region ?? letter
        change({ [key + region]: Number(input.value), hold: letters.indexOf(region) + 1 })
      }
      return html`<label>
        <span>${label}</span><output>${p[field.key]} ${field.unit}</output>
        <input type="range" aria-label=${field.label} min=${field.min} max=${field.max}
          .value=${String(p[field.key])} @input=${set}
          @pointerdown=${(e: PointerEvent) => {
            const input = e.currentTarget as HTMLInputElement
            input.dataset.region = letter
          }}
          @pointerup=${(e: PointerEvent) => {
            delete (e.currentTarget as HTMLInputElement).dataset.region
          }}
          @pointercancel=${(e: PointerEvent) => {
            delete (e.currentTarget as HTMLInputElement).dataset.region
          }}/>
      </label>`
    }
    return html`
    <style>
     .frostmill{
       container-type:inline-size;color:#171d34;font:700 12px/1.25 Arial,sans-serif;
       font-variant-numeric:tabular-nums;border:1px solid #070d22;border-radius:13px;min-width:0;
       padding:clamp(7px,1.3cqi,13px);display:grid;gap:9px;
       background:linear-gradient(110deg,#fff5,transparent 27% 64%,#fff3),
        repeating-linear-gradient(0deg,#ffffff13 0 1px,#ffffff00 1px 3px),
        linear-gradient(160deg,#f7faff,#acbfda 28%,#adb5d0 67%,#8e9bbc);
       box-shadow:inset 0 2px white,inset 0 -3px #323c61,0 3px 8px #0105187d
     }
     .frostmill *{min-width:0;box-sizing:border-box}
     .frostmill .fm-line{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap}
     .frostmill .fm-top{display:grid;grid-template-columns:1fr auto auto;align-items:center;gap:7px}
     .frostmill .fm-status{font:700 12px/1.35 monospace;letter-spacing:.06em;text-transform:uppercase;color:#384363}
     .frostmill .fm-title{font:900 italic 21px/1.1 Arial,sans-serif;letter-spacing:-.045em;text-transform:uppercase;color:#222c54;text-shadow:0 1px #fff}
     .frostmill button{position:relative;font:700 13px/1.15 Arial,sans-serif;cursor:pointer;
       color:#eef6ff;min-height:44px;padding:4px 9px;border:1px solid #1c2348;border-radius:6px;
       background:linear-gradient(#677692,#495678 46%,#354364 49%,#2a3356);
       box-shadow:inset 0 1px #daeaff80,inset 0 -2px #161932,0 2px 1px #21234355,0 3px #fff6}
     .frostmill button:hover{border-color:#fff}
     .frostmill button[aria-pressed=true]{color:#22162e;background:linear-gradient(#fff6de,#ffde97 45%,#ffac63 51%,#ffc57a);
       box-shadow:inset 0 -2px #944628,0 2px 2px #463c63a6}
     .frostmill :focus-visible{outline:3px solid #641173;outline-offset:1px}
     .frostmill .fm-field{padding:6px;border:1px solid #172240;border-radius:8px;background:#161d3b;
       box-shadow:0 1px #e1efff,inset 0 3px 6px #04051c;overflow:hidden}
     .frostmill .fm-map{display:block;width:100%;height:clamp(165px,32cqi,260px);
       background:linear-gradient(90deg,#171737 0%,#27244988 30%,#20184473 65%,#171737 100%),
       linear-gradient(0deg,#15204482,#14255c42),var(--cascade) center 48%/cover,#1c2449;
       touch-action:none;cursor:crosshair;border-radius:4px}
     .frostmill .fm-map:focus-visible{outline:2px solid #fff2ad}
     .frostmill .fm-field .fm-line{font:700 14px/1.25 monospace;color:#dcf4ff;padding:7px 4px 2px}
     .frostmill .fm-row{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:5px}
     .frostmill .fm-row button{display:grid;justify-items:center;gap:4px;font-size:17px;padding:8px 2px 5px}
     .frostmill .fm-row button::before{content:"";height:4px;width:72%;max-width:40px;background:#171b32;border-radius:2px;box-shadow:0 1px #fff4}
     .frostmill .fm-row button[aria-current=true]::before{background:#b8ffff;box-shadow:0 0 6px #68eaff,0 0 0 1px #0c5f89}
     .frostmill .fm-row small{font:700 11px/1.1 monospace}
     .frostmill .fm-value{color:#ffcf8e}
     .frostmill .fm-edit{background:#8f9cba70;border-radius:5px;display:grid;gap:7px;
       grid-template-columns:repeat(6,minmax(0,1fr));padding:8px;box-shadow:inset 0 1px 4px #14284f74,0 1px #fffa}
     .frostmill .fm-edit label{display:grid;text-align:center;gap:4px;font:700 12px Arial,sans-serif}
     .frostmill .fm-edit output{color:#caf5ff;font:700 12px monospace;background:#1d2d49;
       border:1px solid #21253c;box-shadow:inset 0 2px 3px #050d20,0 1px #fff9;padding:4px 1px;border-radius:3px}
     .frostmill .fm-edit input{margin:0;accent-color:#292b57;width:100%;height:29px;cursor:ew-resize}
     @container (width < 540px){
       .frostmill .fm-row{grid-template-columns:repeat(4,minmax(0,1fr))}
       .frostmill .fm-edit{grid-template-columns:repeat(3,minmax(0,1fr))}
       .frostmill .fm-top{grid-template-columns:1fr 1fr}
       .frostmill .fm-top>div{grid-column:1/-1;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:4px}
       .frostmill .fm-field .fm-line{font-size:12px}
     }
    </style>
    <section class="frostmill" aria-label="Frost Mill grain editor">
      <div class="fm-top">
       <div><div class="fm-title">Ice field</div><div class="fm-status">${locked ? 'Frozen' : p.freeze ? 'Capture' : 'Rolling'} · ${p.freeze ? p.capture! + '%' : p.memory! + ' steps'}</div></div>
       <button type="button" aria-pressed="${!!p.freeze}" @click=${() => change({ freeze: p.freeze ? 0 : 1 })}>Freeze</button>
       <button type="button" aria-pressed="${!p.hold}" @click=${() => change({ hold: 0 })}>Cycle · ${p.count}</button>
      </div>
      <div class="fm-field">
      <svg class="fm-map" viewBox="0 0 360 140" preserveAspectRatio="none" role="slider" tabindex="0"
        aria-label="Region ${letter} position, up and down change grain size" aria-valuemin="0" aria-valuemax="100"
        aria-valuenow="${s.position}" aria-valuetext="${s.position}% history, ${s.size} milliseconds"
        @pointerdown=${point} @pointermove=${point} @keydown=${arrows}>
       <path d="M0 90L28 85 54 112 84 84 99 94 126 61 162 114 206 94 256 108 282 83 309 90 343 42 360 66V140H0Z" fill="#546ba6" opacity=".59"/>
       <path d="M0 133L28 85 22 127 84 84 67 112 99 94 126 61 118 98 162 114 202 107 282 83 266 110 309 90 343 42 326 107 360 88V140H0Z" fill="#97b9df" opacity=".6"/>
       <path d="M0 135L67 112 117 124 162 114 193 118 240 108 283 128 337 91 360 110V140H0Z" fill="#ddeaff" opacity=".7"/>
       <path d="M0 137L62 128 117 124 162 132 222 118 282 130 326 115 360 134V140H0Z" fill="#474373" opacity=".94"/>
       ${[16, 43, 70, 97, 124].map(row => svg`<path d="M0 ${row}H360" stroke="#dbf5ff" stroke-dasharray="1 4" opacity=".46"/>`)}
       ${Array.from({ length: 9 }, (_, i) => svg`<path d="M${14 + i * 41.5} 11v119" stroke="#9abdd7" stroke-dasharray="2 5" opacity=".34"/>`)}
       <polyline points="${constellation}" stroke="#040d35" stroke-width="3.4" fill="none" opacity=".6"/>
       <polyline points="${constellation}" stroke="#c1fbff" stroke-width="1.4" fill="none" stroke-dasharray="3 3"/>
       ${bank.map((r, i) => (i !== active && i < p.count! ? svg`<circle cx="${cx(r.position)}" cy="${cy(r.size)}" r="4" fill="#0e2f4a" stroke="#b6fff0" stroke-width="2"/>` : null))}
       <path stroke="#ffdeb0" stroke-width="1" opacity=".8" d="M${x} 0V140M0 ${y}H360"/>
       ${grit}
       <path transform="translate(${x} ${y})" d="M0 -14 12 -7 12 7 0 14 -12 7 -12 -7Z" fill="#fff7dd" opacity=".68"/>
       <circle cx="${x}" cy="${y}" r="10" fill="#103246" stroke="#ffcc88" stroke-width="2"/>
       <text x="${x}" y="${y + 4}" text-anchor="middle" font-size="12" fill="#ffdfab">${letter}</text>
      </svg>
      <div class="fm-line"><span class="fm-value">${keyed ? 'MIDI ' : ''}${letter} · ${s.position}% history</span><span>${s.size} ms grain</span></div>
      </div>
      <div class="fm-row">
       ${bank.map((r, i) => html`<button type="button" aria-label="Hold region ${letters[i]}, ${r.dwell} sixteenths" aria-pressed="${p.hold === i + 1}" aria-current="${active === i}" @click=${() => change({ hold: p.hold === i + 1 ? 0 : i + 1 })}>${letters[i]}<small>${i < p.count! ? r.dwell + '/16' : 'solo'}</small></button>`)}
      </div>
      <div class="fm-edit" role="group" aria-label="Region ${letter}">
        ${knobs.map(([key, label]) => adjust(key, label))}
      </div>
    </section>`
  },
}
