import type { Dial, Face, Generator, Hit, Patch } from '@waterfallmusic/sdk/generators/types'

const inks = ['#ff8957', '#ffbf83', '#c697f0', '#89b6ff']
const tracks = ['Pitch', 'Velocity', 'Chance']
const speeds = [0.25, 0.5, 0.75, 1, 1.5, 2]
const paths = ['Forward', 'Reverse', 'Bounce']
const heads = ['I', 'II', 'III', 'IV']
const ports = ['A', 'B', 'C', 'D']
const channels = Array.from({ length: 16 }, (_, i) => i + 1)
const mint = '#a5e1d6'
const range = (size: number) => Array.from({ length: size }, (_, i) => i)
const limit = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x))
const signed = (v: number) => (v > 0 ? '+' : '') + v
const pitchName = (n: number) =>
  ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'][n % 12]! + (Math.floor(n / 12) - 1)

// Address each random choice independently. Muting a reader never changes another one's pattern.
function draw(seed: number, stream: number, position: number) {
  let x = Math.imul(seed + 1, 0x85ebca6b) ^ Math.imul(stream + 1, 0xc2b2ae35) ^ position
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d)
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b)
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296
}

function dial(key: string, label: string, min: number, max: number, value: number, hidden = true): Dial {
  return { key, label, min, max, value, step: 1, hidden }
}

// Older patches have no receiver data. Keep the track's own output until
// the player explicitly switches to the four receiver ports.
function routingDial(key: string, label: string, min: number, max: number, value: number): Dial {
  return { ...dial(key, label, min, max, value), legacyValue: value }
}

const voices = [
  // start, span, speed, direction, shift, level, bend, warp, hold, depth
  [1, 16, 3, 0, 0, 92, 0, 0, 0, 0],
  [3, 6, 1, 2, 12, 64, -22, 20, 1, 35],
  [7, 5, 2, 1, -12, 74, 18, -15, 1, 10],
  [2, 9, 0, 0, 19, 52, 0, 42, 0, 60],
]
const headFields: [string, string, number, number][] = [
  ['start', 'Start', 1, 24],
  ['span', 'Span', 1, 24],
  ['speed', 'Rate', 0, speeds.length - 1],
  ['path', 'Direction', 0, 2],
  ['shift', 'Transpose', -36, 36],
  ['level', 'Velocity', 0, 120],
  ['bend', 'Bend', -90, 90],
  ['warp', 'Warp', -90, 90],
  ['hold', 'Hold rests', 0, 1],
  ['depth', 'Pulse depth', 0, 100],
]
const steps = range(24)
const initial = [50, 57, 53, 60, 62, 57, 65, 60, 53, 62, 69, 57, 65, 62, 60, 57]
const dials: Dial[] = [
  dial('size', 'Phrase steps', 1, 24, 16, false),
  { ...dial('gate', 'Gate', 5, 100, 81, false), unit: '%' },
  dial('reset', 'Reset steps', 0, 24, 0, false),
  dial('seed', 'Seed', 1, 999, 31, false),
  dial('lane', 'Edit lane', 0, 2, 0),
  dial('reader', 'Edit head', 0, 3, 0),
  dial('focus', 'Edit step', 0, 23, 0),
  ...steps.flatMap(i => [
    dial(`p${i}`, `Pitch ${i + 1}`, 0, 127, initial[i % 16]!),
    dial(`v${i}`, `Velocity ${i + 1}`, 0, 127, [106, 0, 71, 82, 92, 67, 0, 78][i % 8]!),
    dial(`c${i}`, `Chance ${i + 1}`, 0, 100, i % 4 === 0 ? 100 : 82),
  ]),
  ...voices.flatMap((values, i) => [
    dial(`on${i}`, `Head ${heads[i]}`, 0, 1, i === 3 ? 0 : 1),
    ...headFields.map(([k, label, lo, hi], j) => dial(k + i, `${label} ${heads[i]}`, lo, hi, values[j]!)),
  ]),
  routingDial('routing', 'Output mode', 0, 1, 0),
  ...ports.flatMap((port, i) => [
    routingDial(`port${i}`, `Head ${heads[i]} receiver`, 0, 3, i),
    routingDial(`channel${i}`, `Receiver ${port} MIDI channel`, 1, 16, i + 1),
  ]),
]
const base: Patch = Object.fromEntries(dials.map(d => [d.key, d.value]))
function phrase(pitches: number[], levels: number[]): Patch {
  const p: Patch = {}
  for (const i of steps) {
    p[`p${i}`] = pitches[i % pitches.length]!
    p[`v${i}`] = levels[i % levels.length]!
  }
  return p
}

interface WindowStep {
  at: number
  end: number
  cell: number
  gain: number
  sync: boolean
}

// Inverse readhead curve. The two monotone maps preserve all source attacks even on very short loops.
function bendTime(t: number, bend: number, warp: number) {
  const u = t + bend * t * (1 - t)
  return u + (warp * Math.sin(2 * Math.PI * u)) / (2 * Math.PI)
}

function walk(p: Patch, h: number, length: number): WindowStep[] {
  const size = p.size!
  const span = Math.min(size, p[`span${h}`]!)
  const start = p[`start${h}`]! - 1
  const mode = p[`path${h}`]!
  const count = mode === 2 && span > 1 ? 2 * span - 2 : span
  const period = count / speeds[p[`speed${h}`]!]!
  const bend = p[`bend${h}`]! / 100
  const warp = p[`warp${h}`]! / 100
  const reset = p.reset! || length
  const windows: WindowStep[] = []
  for (let origin = 0; origin < length; origin += reset) {
    const stop = Math.min(length, origin + reset)
    for (let cycle = 0; ; ++cycle) {
      const epoch = origin + cycle * period
      if (epoch >= stop - 1e-7) break
      for (let j = 0; j < count; ++j) {
        const at = epoch + period * bendTime(j / count, bend, warp)
        if (at >= stop - 1e-7) break
        const end = Math.min(stop, epoch + period * bendTime((j + 1) / count, bend, warp))
        const offset = mode === 1 ? span - 1 - j : j < span ? j : count - j
        const gain = 1 - (p[`depth${h}`]! / 100) * Math.sin((Math.PI * j) / count) ** 2
        windows.push({ at, end, cell: (start + offset) % size, gain, sync: !cycle && !j })
      }
    }
  }
  return windows
}

// Heads can share a receiver. Changing its channel moves all of them,
// without duplicating hits or changing their per-head hold and reset logic.
export function receiverChannel(p: Patch, head: number) {
  if (p.routing !== 1) return undefined
  const port = p[`port${head}`] ?? head
  return p[`channel${port}`] ?? port + 1
}

function generate(p: Patch, length: number) {
  const result: Hit[] = []
  for (const h of range(4)) {
    if (!p[`on${h}`] || !p[`level${h}`]) continue
    const channel = receiverChannel(p, h)
    let held: Hit | undefined
    let index = 0
    for (const w of walk(p, h, length)) {
      if (w.sync) held = undefined
      const velocity = Math.round((p[`v${w.cell}`]! * w.gain * p[`level${h}`]!) / 100)
      const chance = draw(p.seed!, h, index++) * 100
      if (velocity && chance < p[`c${w.cell}`]!) {
        held = {
          at: w.at,
          length: ((w.end - w.at) * p.gate!) / 100,
          note: limit(p[`p${w.cell}`]! + p[`shift${h}`]!, 0, 127),
          velocity: Math.min(127, velocity),
          ...(channel === undefined ? {} : { channelOverride: channel }),
        }
        result.push(held)
      } else if (held && p[`hold${h}`]) {
        held.length = w.end - held.at
      }
    }
  }
  return result.sort((a, b) => a.at - b.at || a.note - b.note)
}

function fill(p: Patch): Patch {
  const seed = (p.seed! % 999) + 1
  const changes: Patch = { seed }
  const intervals = [0, 0, 0, 2, 3, 5, 7, 7, 7, 10, 12, 12, 15]
  for (const i of range(p.size!)) {
    const r = draw(seed, 10 + p.lane!, i)
    if (!p.lane)
      changes[`p${i}`] = limit(p.p0! + (i ? intervals[Math.floor(r * intervals.length)]! : 0), 0, 127)
    else if (p.lane === 1) changes[`v${i}`] = r < 0.23 ? 0 : Math.round(41 + 80 * r)
    else changes[`c${i}`] = Math.round(24 + 76 * r)
  }
  return changes
}

const panel = 'display:flex;gap:5px;align-items:center;flex-wrap:wrap'
const selectStyle = (color: string, active: boolean) =>
  'min-height:32px;font:inherit;padding:3px 8px;color:' +
  (active ? '#10181c' : color) +
  ';background:' +
  (active ? color : '#1c252c') +
  ';border:1px solid ' +
  color +
  '88;border-radius:5px'

function outputs({ html, patch: p, change }: Face) {
  const routed = p.routing === 1
  const grid = 'display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px'
  const selector = (
    field: string,
    label: string,
    choices: readonly (string | number)[],
    min: number,
    color: string,
  ) =>
    html`<select aria-label=${label}
      style="width:100%;min-height:36px;padding:3px;color:${color};background:#111a20;border-color:${color}80"
      @change=${(e: Event) => change({ [field]: Number((e.currentTarget as HTMLSelectElement).value) })}>
      ${choices.map((text, i) => html`<option value=${min + i} .selected=${p[field] === min + i}>${text}</option>`)}
    </select>`
  return html`<section aria-label="MIDI output" style="display:grid;gap:7px;padding:6px;border:1px solid #334847;border-radius:6px">
    <div style=${panel}>
      <b style="margin-right:auto">Output</b>
      ${['Direct', 'Receivers'].map(
        (name, i) => html`<button type="button"
        style="${selectStyle(mint, routed === !!i)};min-height:36px" aria-pressed=${routed === !!i}
        @click=${() => change({ routing: i })}>${name}</button>`,
      )}
    </div>
    ${
      routed
        ? html`
      <div style=${grid}>
        ${heads.map(
          (head, i) => html`<label style="min-width:0;display:grid;gap:3px;color:${inks[i]}">
          <b>Head ${head}</b>
          ${selector('port' + i, 'Head ' + head + ' receiver', ports, 0, inks[i]!)}
          <span style="text-align:center;font:600 12px monospace">Ch ${receiverChannel(p, i)}</span>
        </label>`,
        )}
      </div>
      <b style="color:${mint};border-top:1px solid #334847;padding-top:6px">Receiver channels</b>
      <div style=${grid}>
        ${ports.map(
          (port, i) => html`<label style="display:grid;gap:3px;min-width:0;text-align:center">
          ${port}
          ${selector('channel' + i, 'Receiver ' + port + ' MIDI channel', channels, 1, mint)}
        </label>`,
        )}
      </div>`
        : null
    }
  </section>`
}

function face(state: Face) {
  const { html, svg, patch: p, length, tick, change } = state
  const stepButton = selectStyle(mint, false) + ';width:34px;min-height:36px;padding:0;font-size:19px'
  const size = p.size!
  const selected = Math.min(p.focus!, size - 1)
  const lane = p.lane!
  const h = p.reader!
  const ink = inks[h]!
  const key = ['p', 'v', 'c'][lane]!
  const ceiling = lane === 2 ? 100 : 127
  const values = range(size).map(i => p[key + i]!)
  const low = lane ? 0 : Math.min(43, ...values)
  const high = lane ? ceiling : Math.max(79, ...values)
  const y = (value: number) => 118 - (107 * (value - low)) / (high - low)
  const fmt = (value: number) => (lane === 0 ? pitchName(value) : lane === 1 ? value || 'Rest' : `${value}%`)
  const width = 576 / size
  const now = Math.max(0, tick % length)
  const routes = heads.map((_, i) => walk(p, i, length))
  const cells = routes.map(row => row.find(w => now >= w.at && now < w.end)?.cell ?? 0)
  const active = cells[h]!
  const select = (step: number) => change({ focus: (step + size) % size })
  const edit = (event: PointerEvent) => {
    const el = event.currentTarget as SVGSVGElement
    if (event.type === 'pointerdown') el.setPointerCapture(event.pointerId)
    else if (!el.hasPointerCapture(event.pointerId)) return
    const rect = el.getBoundingClientRect()
    const index = limit(Math.floor((size * (event.clientX - rect.left)) / rect.width), 0, size - 1)
    if ((event.clientY - rect.top) / rect.height > 123 / 152) {
      select(index)
      return
    }
    const value = Math.round(
      ((118 - ((event.clientY - rect.top) / rect.height) * 152) / 107) * (high - low) + low,
    )
    change({ focus: index, [key + index]: limit(value, low, high) })
  }
  const prop = (name: string) => p[name + h]!
  const control = (name: string, label: string, lo: number, hi: number) => {
    const field = name + h
    const value = prop(name)
    const set = (e: Event) => change({ [field]: Number((e.target as HTMLInputElement).value) })
    const options = name === 'speed' ? speeds.map(v => `${v}×`) : name === 'path' ? paths : undefined
    const read =
      name === 'shift'
        ? `${signed(value)} st`
        : name === 'start'
          ? 1 + ((value - 1) % size)
          : name === 'span'
            ? Math.min(size, value)
            : `${value}%`
    if (name === 'hold')
      return html`<button style=${selectStyle(ink, !!value)}
      aria-pressed=${!!value} @click=${() => change({ [field]: 1 - value })}>Hold rests</button>`
    if (options)
      return html`<label style="display:grid;gap:3px">${label}
      <select style="height:28px;background:#141b20;color:inherit;border:1px solid #4e616b;border-radius:4px"
        @change=${set}>${options.map((text, i) => html`<option .selected=${i === value} value=${i}>${text}</option>`)}
      </select></label>`
    return html`<label style="min-width:0"><span style="display:flex;justify-content:space-between;gap:2px">
      ${label}<b style="color:${ink}">${read}</b></span>
      <input style="width:100%;height:25px;accent-color:${ink};margin:0" type="range" min=${lo}
        max=${name === 'start' || name === 'span' ? size : hi}
        .value=${String(name === 'start' || name === 'span' ? read : value)} @input=${set}></label>`
  }
  return html`<section style="display:grid;gap:8px;min-width:0;background:#151a1f;color:#f2f3f4;font:12px/1.3 system-ui;font-variant-numeric:tabular-nums">
    <div style=${panel}>
      ${tracks.map(
        (name, i) => html`<button style=${selectStyle(mint, lane === i)}
        aria-pressed=${lane === i} @click=${() => change({ lane: i })}>${name}</button>`,
      )}
      <button style=${selectStyle(mint, false)} title="Generate values for this lane and advance the seed"
        @click=${() => change(fill(p))}>Fill</button>
    </div>
    <svg viewBox="0 0 576 152" preserveAspectRatio="none"
      style="width:100%;height:135px;touch-action:none;cursor:crosshair;background:#10171a;border-radius:6px"
      role="img" aria-label="${tracks[lane]} lane and playhead positions"
      @pointerdown=${edit} @pointermove=${edit}>
      ${range(5).map(i => svg`<path d="M0 ${11 + i * 26.75}h576" stroke="#31444a" stroke-dasharray="2 3"/>`)}
      ${values.map((v, i) => {
        const x = (i + 0.5) * width
        const line = y(v)
        return svg`<g>
          <rect x=${i * width} width=${width - 1} height="123" fill=${mint}
            opacity=${selected === i ? 0.16 : i % 4 === 0 ? 0.05 : 0}/>
          ${cells.map((c, j) =>
            c === i && p[`on${j}`]
              ? svg`<rect x=${i * width} width=${width - 1}
            height="123" fill=${inks[j]} opacity=".28"/>`
              : null,
          )}
          ${selected === i ? svg`<path d="M${i * width + 1} 2h${width - 2}" stroke=${mint} stroke-width="4"/>` : null}
          <path d="M${x - width * 0.4} ${118 - (107 * p[`p${i}`]!) / 127}h${width * 0.8}"
            stroke="#506e70" stroke-width=${lane ? 4 : 0}/>
          <path d="M${x} 118V${line}" stroke=${mint} opacity=${p[`v${i}`] ? 0.9 : 0.22} stroke-width="4"/>
          <circle cx=${x} cy=${line} r="4.6" stroke=${mint} stroke-width="2"
            fill=${p[`v${i}`] ? mint : '#142329'}/>
          ${cells.map((_, j) => {
            const inRange = (i - ((p[`start${j}`]! - 1) % size) + size) % size < p[`span${j}`]!
            return svg`<rect x=${i * width + 1} y=${126 + 6 * j} width=${width - 2} height="4"
              rx="1.7" fill=${inks[j]} opacity=${!inRange ? 0.07 : !p[`on${j}`] ? 0.18 : i === cells[j] ? 1 : 0.52}/>`
          })}
        </g>`
      })}
    </svg>
    <div style=${panel}>
      <button aria-label="Previous step" style=${stepButton} @click=${() => select(selected - 1)}>‹</button>
      <b style="min-width:4em;text-align:center">Step ${selected + 1}</b>
      <button aria-label="Next step" style=${stepButton} @click=${() => select(selected + 1)}>›</button>
      <input type="range" style="flex:1 1 48px;min-width:44px;margin:0;height:34px;accent-color:${mint}"
        aria-label="${tracks[lane]} of step ${selected + 1}" min="0" max=${ceiling} .value=${String(values[selected])}
        @input=${(e: Event) => change({ [key + selected]: Number((e.target as HTMLInputElement).value) })}>
      <b style="color:${mint}">${fmt(values[selected]!)}</b>
      <button style=${selectStyle(mint, !p[`v${selected}`])} aria-pressed=${!p[`v${selected}`]}
        @click=${() => change({ [`v${selected}`]: p[`v${selected}`] ? 0 : 92 })}>Rest</button>
    </div>
    <div style="display:grid;gap:4px;grid-template-columns:repeat(4,minmax(0,1fr))">
      ${heads.map(
        (
          name,
          i,
        ) => html`<button style="${selectStyle(inks[i]!, false)};padding:5px;background:${i === h ? `${inks[i]}23` : '#0f1519'};border-color:${i === h ? inks[i] : '#304048'}"
        aria-label="Edit head ${name}" aria-pressed=${i === h} @click=${() => change({ reader: i })}>
        <div style="display:flex;justify-content:space-between;align-items:center">
          <b>${name}</b><span>${p[`on${i}`] ? pitchName(limit(p[`p${cells[i]!}`]! + p[`shift${i}`]!, 0, 127)) : 'Off'}</span>
        </div>
        <svg viewBox="0 0 130 34" preserveAspectRatio="none" style="width:100%;height:30px;display:block">
          <path d="M0 17h130" stroke="#364247" stroke-dasharray="2 4"/>
          <path fill="none" stroke="currentColor" stroke-width="1.7" opacity=${p[`on${i}`] ? 1 : 0.38}
            d=${routes[i]!.map(
              (w, k) =>
                (k ? 'L' : 'M') +
                (w.at * 130) / length +
                ' ' +
                (32 - (30 * (w.cell + 0.5)) / size) +
                'H' +
                (w.end * 130) / length,
            ).join('')}/>
          <path d="M${(now * 130) / length} 0v34" stroke="#e3fbff" opacity=".75"/>
        </svg>
      </button>`,
      )}
    </div>
    ${outputs(state)}
    <div style="border:1px solid ${ink}99;border-radius:7px;padding:8px;display:grid;gap:7px">
      <div style=${panel}>
        <button style=${selectStyle(ink, !!prop('on'))} aria-pressed=${!!prop('on')}
          @click=${() => change({ [`on${h}`]: 1 - prop('on') })}>Head ${heads[h]} ${prop('on') ? 'on' : 'off'}</button>
        <span style="color:${ink}">Step ${active + 1} · ${speeds[prop('speed')]}× · ${paths[prop('path')]}</span>
      </div>
      <div style="display:grid;align-items:center;grid-template-columns:repeat(auto-fit,minmax(106px,1fr));gap:6px 12px">
        ${headFields.map(items => control(...items))}
      </div>
    </div>
  </section>`
}

export const generator: Generator = {
  id: 'fourfalls',
  title: 'Four Falls',
  accent: mint,
  help: 'Four playheads read a shared phrase. Direct uses the track channel. In Receivers, heads sharing a port follow its MIDI channel together.',
  dials,
  face,
  generate,
  presets: [
    { name: 'Glass terraces', patch: { ...base } },
    {
      name: 'Ascending mist',
      patch: {
        ...base,
        ...phrase([48, 55, 62, 63, 67, 72, 74], [91, 68, 77, 0, 63]),
        size: 14,
        seed: 116,
        on3: 1,
        speed0: 2,
        speed2: 0,
        path3: 2,
        shift3: 7,
        start2: 4,
        span1: 7,
        warp0: -58,
        bend3: 55,
        gate: 98,
        hold0: 1,
      },
    },
    {
      name: 'Two spillways',
      patch: {
        ...base,
        ...phrase([40, 52, 47, 43, 50, 45], [112, 84, 0, 90]),
        on2: 0,
        size: 12,
        span0: 6,
        span1: 5,
        start1: 6,
        path0: 2,
        path1: 1,
        speed1: 5,
        bend1: -44,
        depth1: 78,
        gate: 40,
        reset: 8,
        seed: 308,
      },
    },
  ],
}
