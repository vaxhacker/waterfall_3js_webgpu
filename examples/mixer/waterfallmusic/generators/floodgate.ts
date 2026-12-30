import { kitDials, kitPrograms } from '@waterfallsim/sdk/parameters'
import type { Dial, Face, Generator, Hit, Patch } from '@waterfallmusic/sdk/generators/types'

const range = (n: number) => Array.from({ length: n }, (_, i) => i)
const lanes = ['Kick', 'Snare', 'Hat', 'Tom', 'Rim', 'Bell']
const banks = ['A', 'B']
const cells = range(16)
const columns = [
  { id: 'v', label: 'Velocity', max: 127, count: 5, low: 54, high: 114, fallback: 0 },
  { id: 'p', label: 'Chance', max: 100, count: 3, low: 50, high: 90, fallback: 100 },
  { id: 'd', label: 'Delay', max: 99, count: 4, low: 5, high: 28, fallback: 0 },
]
const dial = (key: string, label: string, min: number, max: number, value: number): Dial => ({
  key,
  label,
  min,
  max,
  value,
  step: 1,
  hidden: true,
})
const bankKey = (lane: number, bank: number) => banks[bank]! + lane
const editing = (p: Patch, lane: number) => bankKey(lane, p['edit' + lane]!)
const numbers = [
  [36, 48],
  [37, 38],
  [40, 41],
  [44, 45],
  [39, 42],
  [47, 46],
]

// Each step stores the three independent editor values. A mute bit preserves a ghost note
// when a performer switches its lamp off and on. Shrinking a bank keeps the hidden tail.
function memory(key: string, name: string) {
  return [
    dial(key + 'size', name + ' steps', 2, 16, 16),
    dial(key + 'off', name + ' rests', 0, 65535, 0),
    ...cells.flatMap(i =>
      columns.map(c => dial(key + c.id + i, `${name} ${c.label} ${i + 1}`, 0, c.max, c.fallback)),
    ),
  ]
}

const controls: Dial[] = [
  { ...dial('cycles', 'Cycles per loop', 1, 2, 2), hidden: false },
  { ...dial('gate', 'Gate', 5, 100, 57), unit: '%', hidden: false },
  { ...dial('seed', 'Chance seed', 1, 999, 157), hidden: false },
  dial('lane', 'Edit lane', 0, 5, 0),
  dial('step', 'Edit step', 0, 15, 0),
  dial('page', 'Editor page', 0, 3, 0),
  dial('draw', 'Fill number', 0, 9999, 0),
  dial('copied', 'Clipboard source', 0, 12, 0),
  ...memory('clip', 'Clipboard'),
  ...columns.flatMap(c => [
    dial('count' + c.id, c.label + ' count', 0, 16, c.count),
    dial('low' + c.id, c.label + ' minimum', 0, c.max, c.low),
    dial('high' + c.id, c.label + ' maximum', 0, c.max, c.high),
  ]),
  ...lanes.flatMap((name, i) => {
    const field = (key: string, title: string, min: number, max: number, value: number) =>
      dial(key + i, name + ' ' + title, min, max, value)
    return [
      field('edit', 'edit bank', 0, 1, 0),
      field('mode', 'bank mode', 0, 2, 0),
      field('route', 'bank order', 0, 15, 10),
      field('pick', 'B chance', 0, 100, 50),
      field('first', 'note 1', 0, 127, numbers[i]![0]!),
      field('second', 'note 2', 0, 127, numbers[i]![1]!),
      field('mix', 'note 2 chance', 0, 100, 0),
      field('hold', 'keep note 1', 0, 1, 0),
      field('ratio', 'cycle length %', 50, 200, 100),
      field('shift', 'phase shift %', 0, 100, 0),
      field('bend', 'bend %', 25, 400, 100),
      field('compress', 'compression %', 100, 400, 100),
      field('gain', 'velocity scale %', 0, 150, 100),
      field('lag', 'delay scale %', 0, 100, 100),
      field('mute', 'mute', 0, 1, 0),
      field('solo', 'solo', 0, 1, 0),
      field('fill', 'include in fill', 0, 1, Number(i >= 3)),
      ...banks.flatMap(bank => memory(bank + i, name + ' ' + bank)),
    ]
  }),
]

// Compact notation for original factory drum grids. Lower-case hits sit below the accents.
// Ghost notes (g) and late accents (>) illustrate the chance and delay editors.
function program(grids: string[][], values: Patch): Patch {
  const p: Patch = Object.fromEntries(controls.map(d => [d.key, d.value]))
  grids.forEach((pair, i) => {
    pair.forEach((text, j) => {
      const key = bankKey(i, j)
      p[key + 'size'] = text.length
      Array.from(text).forEach((ch, n) => {
        p[key + 'v' + n] = ch === 'X' ? 117 : ch === 'x' ? 91 : ch === '>' ? 79 : ch === 'g' ? 53 : 0
        p[key + 'p' + n] = ch === 'g' ? 68 : 100
        p[key + 'd' + n] = ch === '>' ? 23 : ch === 'g' ? 9 : 0
      })
    })
  })
  return { ...p, ...values }
}

const foundry = program(
  [
    ['X...X..x', 'X..gX.x.'],
    ['..X...X.', '..x..gXg'],
    ['x.>xX.xx', 'X.x>XgX.x.>xXxx>'],
    ['Xg.x..g', 'X.x.g.>..x..'],
    ['.g.>..x.', 'g.x.Xx'],
    ['...x..', '.x..g.x.'],
  ],
  {
    mode1: 1,
    mix1: 26,
    hold1: 1,
    mode2: 2,
    pick2: 50,
    mix2: 17,
    gain2: 73,
    edit3: 1,
    mix3: 50,
    ratio3: 200,
    bend3: 125,
    gain3: 68,
    edit4: 1,
    mix4: 50,
    gain4: 72,
    gain5: 64,
    shift5: 25,
    ratio5: 200,
  },
)
const tide = program(
  [
    ['X..x..X..x..', 'X..g.X..x...'],
    ['..X...X.', '..x.g.Xg'],
    ['X.x>x.xgX.x>', 'X.xx.x'],
    ['.X.x.x.', '.>..g>x'],
    ['g.X..x.', '...x>g'],
    ['X...x', 'g...>..x'],
  ],
  {
    lane: 2,
    cycles: 1,
    gate: 73,
    seed: 28,
    mode1: 2,
    pick1: 45,
    mix1: 50,
    gain2: 77,
    mix2: 50,
    bend2: 82,
    shift2: 5,
    edit3: 1,
    gain3: 70,
    mix3: 71,
    ratio4: 50,
    mode4: 1,
    gain4: 64,
    compress4: 190,
    bend4: 183,
    shift4: 34,
    gain5: 59,
  },
)
const cascade = program(
  [
    ['X...X..', 'X.x.Xg.'],
    ['..X...x.', '.g>X..X.'],
    ['Xxgx', '>xx>.xX.'],
    ['XXxx>xxg', '.xxgX.'],
    ['xg..x..', 'xg..>..x'],
    ['X.x..', '.>.>..x'],
  ],
  {
    lane: 3,
    gate: 45,
    seed: 787,
    mode0: 2,
    pick0: 50,
    mode1: 1,
    mix1: 29,
    ratio2: 50,
    mode2: 1,
    route2: 8,
    mix2: 19,
    gain2: 71,
    bend3: 187,
    shift3: 50,
    compress3: 200,
    mode3: 1,
    mix3: 50,
    gain3: 76,
    edit4: 1,
    ratio4: 200,
    gain4: 68,
    mix4: 24,
    bend5: 67,
    gain5: 53,
    shift5: 25,
  },
)

// Independent streams keep a fill, a mute or a new note assignment from redrawing a neighbour.
function roll(seed: number, lane: number, stream: number, serial: number) {
  let x = Math.imul(seed + 13, 0x9e3779b1) ^ Math.imul(lane * 32 + stream + 1, 0x85ebca77) ^ serial
  x = Math.imul(x ^ (x >>> 16), 0x21f0aaad)
  x = Math.imul(x ^ (x >>> 15), 0x735a2d97)
  return ((x ^ (x >>> 15)) >>> 0) / 4294967296
}
const choose = (chance: number, ordinal: number, sample: number) =>
  chance === 50 ? ordinal & 1 : Number(sample * 100 < chance)

export function playingBank(p: Patch, lane: number, cycle: number): number {
  if (p['mode' + lane] === 1) return (p['route' + lane]! >> (cycle & 3)) & 1
  if (p['mode' + lane] === 2) return choose(p['pick' + lane]!, cycle, roll(p.seed!, lane, 0, cycle))
  return p['edit' + lane]!
}

const on = (p: Patch, key: string, i: number) => !(p[key + 'off']! & (1 << i)) && p[key + 'v' + i]! > 0

/** All times here are loop fractions. Inverting the clipped ramp gives exact cell
 * boundaries without oversampling. Delays stretch with their own bent cell. */
export function laneClock(p: Patch, lane: number) {
  const period = p['ratio' + lane]! / (100 * p.cycles!)
  const shift = (p['shift' + lane]! % 100) / 100
  const bend = p['bend' + lane]! / 100
  const compression = p['compress' + lane]! / 100
  const cycle = (t: number) => Math.floor(t / period - shift + 1e-10)
  const origin = (n: number) => (n + shift) * period
  const phase = (t: number) => Math.min(1, Math.max(0, (t - origin(cycle(t))) / period) ** bend * compression)
  const boundary = (n: number, x: number) => origin(n) + period * (x / compression) ** (1 / bend)
  return { cycle, origin, phase, boundary, period }
}

function audible(p: Patch, lane: number) {
  return !p['mute' + lane] && (!lanes.some((_, i) => p['solo' + i]) || !!p['solo' + lane])
}

export function laneEvents(p: Patch, lane: number, length: number) {
  const events: Hit[] = []
  const layers: Hit[] = []
  const clock = laneClock(p, lane)
  if (!audible(p, lane)) return { events, layers }
  let ordinal = 0
  for (let n = clock.cycle(0); n <= clock.cycle(1); n++) {
    const key = bankKey(lane, playingBank(p, lane, n))
    const size = p[key + 'size']!
    for (let i = 0; i < size; i++) {
      if (!on(p, key, i)) continue
      const velocity = Math.min(127, Math.round((p[key + 'v' + i]! * p['gain' + lane]!) / 100))
      const pointer = 16 * n + i
      if (!velocity || roll(p.seed!, lane, 1, pointer) * 100 >= p[key + 'p' + i]!) continue
      const start = clock.boundary(n, i / size)
      const end = clock.boundary(n, (i + 1) / size)
      const delay = (p[key + 'd' + i]! * p['lag' + lane]!) / 10000
      const t = start + (end - start) * delay
      if (t < -1e-10 || t >= 1 - 1e-10) continue
      const at = Math.max(0, t) * length
      const duration = Math.min(length - at, ((end * length - at) * p.gate!) / 100)
      if (!(duration > 0)) continue
      const second = choose(p['mix' + lane]!, ordinal++, roll(p.seed!, lane, 2, pointer))
      const first = p['first' + lane]!
      const note = second ? p['second' + lane]! : first
      const hit = { at, length: duration, velocity, note }
      events.push(hit)
      if (note !== first && p['hold' + lane]) layers.push({ ...hit, note: first })
    }
  }
  return { events, layers }
}

const byTime = (a: Hit, b: Hit) => a.at - b.at || a.note - b.note

export function generate(p: Patch, length: number): Hit[] {
  if (!(length > 0 && Number.isFinite(length))) return []
  const rows = lanes.map((_, lane) => laneEvents(p, lane, length))
  const events = rows.flatMap(r => r.events)
  const layers = rows.flatMap(r => r.layers).sort(byTime)
  // Retain all main triggers first. Thin only optional doubled notes across the
  // loop when a very dense layered kit would exceed the host's event budget.
  const count = Math.min(layers.length, 512 - events.length)
  for (let i = 0; i < count; i++) events.push(layers[Math.floor((i * layers.length) / count)]!)
  return events.sort(byTime).slice(0, 512)
}

export function copyPattern(p: Patch, source: string, target: string): Patch {
  const values: Patch = {}
  for (const suffix of ['size', 'off', ...columns.flatMap(c => cells.map(i => c.id + i))])
    values[target + suffix] = p[source + suffix]!
  return values
}

/** Each marked lane receives its own exact draw without replacement per column.
 * Keep the roll counter independent of playback so unmarked voices stay identical. */
export function fillPatterns(p: Patch): Patch {
  const draw = (p.draw! + 1) % 10000
  const values: Patch = { draw }
  lanes.forEach((_, lane) => {
    if (!p['fill' + lane]) return
    const key = editing(p, lane)
    const size = p[key + 'size']!
    values[key + 'off'] = p[key + 'off']! & ~((1 << size) - 1)
    columns.forEach((c, column) => {
      const lo = Math.min(p['low' + c.id]!, p['high' + c.id]!)
      const hi = Math.max(p['low' + c.id]!, p['high' + c.id]!)
      const count = Math.min(p['count' + c.id]!, size)
      const order = range(size)
      for (let i = 0; i < size; i++) {
        const sample = (sub: number) => roll(p.seed!, lane, 4 + column * 2 + sub, draw * 16 + i)
        const pick = i + Math.floor(sample(0) * (size - i))
        const index = order[pick]!
        order[pick] = order[i]!
        values[key + c.id + index] = i < count ? lo + Math.floor(sample(1) * (hi - lo + 1)) : c.fallback
      }
    })
  })
  return values
}

const brass = '#f2cf84'
const jade = '#7de8c6'
const coral = '#ff9473'
const metal = 'linear-gradient(115deg,#b3763a,#ffeab1 32%,#eecc83 61%,#bb7d36)'
const row = 'display:flex;align-items:center;flex-wrap:wrap;gap:5px'
const fields = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(min(113px,100%),1fr));gap:6px 11px'
const readout = 'font:700 11px/1.35 ui-monospace,monospace;text-transform:uppercase;letter-spacing:.6px'
const well = 'background:#081a1d;border:1px solid #856b43;border-radius:4px;box-shadow:inset 0 2px 5px #0009'
const switchStyle = (pressed = false) =>
  `min-width:0;padding:4px 6px;font:700 12px/1.1 system-ui;border:1px solid ${pressed ? '#ffe4a6' : '#536355'};
  border-radius:4px;color:${pressed ? '#28271d' : '#f9e4b5'};background:${pressed ? metal : 'linear-gradient(#214345,#11272c)'};
  box-shadow:inset 0 -3px #0004,inset 0 1px #fff2,0 1px 2px #030609;min-height:30px`
const pad = (n: number) => String(n).padStart(2, '0')
const tint = (bank: number) => (bank ? coral : jade)

// A brass turbine over twin spillways. All movement comes from the host's loop position.
function crest({ html, svg, length, notes }: Face, t: number) {
  const meter = (label: string, value: number) => html`
    <div style="text-align:center;${readout};color:${brass}">
      ${label}<div style="font:700 19px/1.2 monospace;color:${jade};text-shadow:0 0 7px #3db399">${pad(value)}</div>
    </div>`
  return html`<div style="display:grid;grid-template-columns:minmax(45px,1fr) minmax(0,277px) minmax(45px,1fr);align-items:center">
    ${meter('Loop', length)}
    <svg role="img" aria-label="Turbine on the song clock" viewBox="0 0 278 58" width="100%" style="display:block">
      ${[1, -1].map(
        side => svg`
        <g transform="translate(139 0) scale(${side} 1)">
          <path d="M24 14H133L114 33H76L70 39H24" fill="#132a29" stroke="#b99957"/>
          <path d="M28 18H123M28 22H119M28 26H115M28 30H111" stroke="#e6b863" stroke-width="1.5"/>
          <path d="M25 30H84V50H25Z" fill="#061a1d" stroke="#b78348"/>
          ${range(10).map(
            i => svg`
            <path d="M${32 + i * 5} 33q0 11 ${i / 2} 17" stroke="${i % 3 ? '#38a897' : jade}" stroke-width="3"/>
            <path d="M${32 + i * 5} ${34 + ((i * 5 + 88 * t) % 11)}v3" stroke="#ceffdb" stroke-width="1.5"/>
          `,
          )}
          <path d="M30 48H23V10H27V6H34V10H37V48H34V19H30Z M80 48V19H83V15H90V19H93V48H90V26H84V48Z"
            fill="#bb8b4c" stroke="#ffe199"/>
          <path d="M30 12H33V16H30ZM85 20H88V23H85Z" fill="#fff5bf"/>
          ${range(3).map(
            i => svg`
            <path d="M22 ${48 + 3 * i}q6 -3 12 0t12 0t12 0t12 0t12 0t12 0t12 0" stroke="${i ? '#44978d' : '#84ebc9'}" fill="none"/>
          `,
          )}
          <path d="M105 39H131L136 34M101 42H138" fill="none" stroke="#ad8244"/>
        </g>
      `,
      )}
      <g transform="translate(139 29)">
        <circle r="27" stroke="#efc57b" stroke-width="2" fill="#0b1719"/>
        <circle r="23" stroke="#ad7840" stroke-width="3" stroke-dasharray="2 2" fill="#143f3d"/>
        <g transform="rotate(${t * 360})">
          ${range(8).map(
            i => svg`<path transform="rotate(${45 * i})"
            d="M0 -5Q-8 -12 -4 -20Q2 -21 9 -17Q1 -16 3 -4Z" fill="${i % 2 ? '#f1ca80' : '#c68e4e'}" stroke="#ffe6a0"/>`,
          )}
          <circle r="6" fill="#072729" stroke="#ffde92" stroke-width="2"/>
          <path d="M-3 0H3" stroke="${jade}" stroke-width="2"/>
        </g>
      </g>
    </svg>
    ${meter('Hits', notes.length)}
  </div>`
}

function matrix(state: Face, t: number) {
  const { html, patch: p, change } = state
  return lanes.map((name, lane) => {
    const selected = p.lane === lane
    const key = editing(p, lane)
    const bank = p['edit' + lane]!
    const size = p[key + 'size']!
    const color = tint(bank)
    const focus = selected ? Math.min(p.step!, size - 1) : 0
    const clock = laneClock(p, lane)
    const playing = playingBank(p, lane, clock.cycle(t))
    const head = bank === playing ? Math.floor(clock.phase(t) * size) : -1
    const live = audible(p, lane)
    const chooseStep = (i: number, e: KeyboardEvent) => {
      const next =
        e.key === 'ArrowLeft'
          ? (i + size - 1) % size
          : e.key === 'ArrowRight'
            ? (i + 1) % size
            : e.key === 'Home'
              ? 0
              : e.key === 'End'
                ? size - 1
                : -1
      if (next < 0) return
      e.preventDefault()
      const strip = (e.currentTarget as HTMLElement).closest('[data-strip]')
      strip?.querySelectorAll('button')[next]?.focus()
      change({ lane, step: next, page: 0 })
    }
    // Wrap long patterns in small, balanced groups so sixteen steps stay tappable on a phone.
    const groups = Math.ceil(size / 4)
    const keys = (indices: number[]) => html`
      <div style="display:flex;flex:${indices.length} 1 ${indices.length * 24}px;min-width:0">
        ${indices.map(i => {
          const lit = on(p, key, i)
          const velocity = p[key + 'v' + i]!
          const chance = p[key + 'p' + i]!
          const delay = p[key + 'd' + i]!
          const text = `${name} ${banks[bank]} · Step ${i + 1} · ${lit ? 'Velocity ' + velocity : 'Rest'} · ${chance}% chance · ${delay}% delay`
          const flip = () =>
            change({
              lane,
              step: i,
              page: 0,
              [key + 'off']: lit ? p[key + 'off']! | (1 << i) : p[key + 'off']! & ~(1 << i),
              [key + 'v' + i]: velocity || 94,
            })
          const editingStep = selected && focus === i
          // Ink contrast crosses over at different velocities on the jade and coral lamp centres.
          const stepInk = lit && chance && velocity >= (bank ? 72 : 36) ? '#000' : '#fff'
          return html`<button type="button" @click=${flip} aria-label=${text} title=${text} aria-pressed=${lit}
            tabindex=${focus === i ? 0 : -1} @keydown=${(e: KeyboardEvent) => chooseStep(i, e)}
            style="position:relative;flex:1 1 0;min-height:30px;border:1px solid ${editingStep ? brass : '#0007'};
              background:#041418;min-width:0;padding:0;border-radius:3px;
              box-shadow:${editingStep ? 'inset 0 0 0 1px ' + brass : 'inset 0 2px 4px #0006'};margin-left:${i && i % 4 === 0 ? 2 : 0}px">
            <span style="position:absolute;inset:3px 2px;border-radius:3px;
              background:${lit ? `linear-gradient(#fffc,transparent 32%),linear-gradient(${color},${color}ab)` : 'linear-gradient(#284042,#152c30)'};
              opacity:${lit ? (0.46 + (0.54 * velocity) / 127) * (chance ? 1 : 0.25) : 1};
              box-shadow:inset 0 1px #fff2,inset 0 -2px 1px #0006,0 0 ${lit ? 7 : 0}px ${color}62">
              ${
                lit
                  ? html`<span style="position:absolute;bottom:2px;left:0;width:${chance}%;height:2px;background:#09272c99"></span>
                ${delay ? html`<span style="position:absolute;top:1px;left:${delay * 0.82}%;height:4px;width:2px;background:#082a29"></span>` : null}`
                  : selected
                    ? null
                    : html`<span style="position:absolute;inset:45% 35%;background:#021317"></span>`
              }
            </span>
            ${
              selected
                ? html`<span aria-hidden="true" style="position:absolute;inset:0;display:grid;place-items:center;
              font:700 11px/1 monospace;color:${stepInk}">${pad(i + 1)}</span>`
                : null
            }
            ${
              head === i
                ? html`<span style="position:absolute;bottom:0;left:15%;right:15%;height:3px;background:white;
              box-shadow:0 0 0 1px #041418"></span>`
                : null
            }
          </button>`
        })}
      </div>`
    return html`<div style="display:grid;align-items:stretch;grid-template-columns:clamp(43px,11cqw,68px) minmax(0,1fr) clamp(56px,11cqw,69px);
      gap:4px;padding:2px;background:${selected ? '#94613357' : '#071c1e'};border-radius:5px">
      <button type="button" style="${switchStyle(selected)};padding:1px 0"
        aria-label="Edit ${name} lane" aria-pressed=${selected} @click=${() => change({ lane, step: 0 })}>
        ${name}<span style="display:block;font:700 10px/1.2 monospace;color:${selected ? '#473117' : live ? color : coral}">
        ${p['mute' + lane] ? 'MUTE' : p['solo' + lane] ? 'SOLO' : ['HAND', 'SEQ', 'ODDS'][p['mode' + lane]!]}</span>
      </button>
      <div data-strip role="group" aria-label="${name} steps" aria-keyshortcuts="ArrowLeft ArrowRight Space"
        style="display:flex;flex-wrap:wrap;align-items:stretch;min-width:0;opacity:${live ? 1 : 0.48}">
        ${range(groups).map(i => keys(cells.slice(Math.ceil((i * size) / groups), Math.ceil(((i + 1) * size) / groups))))}
      </div>
      <div style="display:flex;gap:2px;padding:2px;${well}">
        ${banks.map(
          (label, b) => html`
          <button type="button" aria-label="${name} bank ${label}" aria-pressed=${bank === b} aria-current=${playing === b}
            style="${switchStyle(bank === b)};padding:0;flex:1;font:bold 14px Georgia,serif;min-height:24px"
            @click=${() => change({ lane, ['edit' + lane]: b, step: 0 })}>
            ${label}<span style="display:block;margin:2px auto 0;width:10px;height:3px;background:${playing === b ? tint(b) : '#061516'};
              box-shadow:0 0 0 1px #142121,0 0 4px ${playing === b ? tint(b) : '#0000'}"></span>
          </button>`,
        )}
      </div>
    </div>`
  })
}

function scope({ html, svg, length, patch: p }: Face, t: number) {
  const lane = p.lane!
  const clock = laneClock(p, lane)
  const bank = playingBank(p, lane, clock.cycle(t))
  const reading = clock.phase(t)
  const { events } = laneEvents(p, lane, length)
  const first = clock.cycle(0)
  const last = clock.cycle(1 - 1e-8)
  return html`<div style="display:grid;grid-template-columns:64px minmax(0,1fr);align-items:center;gap:5px;padding:4px;${well}">
    <div style="text-align:center;${readout};color:${brass}">
      ${audible(p, lane) ? 'Play' : 'Mute'} ${banks[bank]}<div style="color:${tint(bank)};font:bold 16px/1.4 monospace">${Math.round(reading * 100)}%</div>Phase
    </div>
    <svg viewBox="0 0 480 62" preserveAspectRatio="none" style="display:block;width:100%;height:57px"
      role="img" aria-label="${lanes[lane]} phase and delayed hits for the song loop">
      ${range(5).map(i => svg`<path d="M0 ${4 + 10 * i}H480" stroke="#1d3c40"/>`)}
      ${range(length + 1).map(i => svg`<path d="M${(480 * i) / length} 0V62" stroke="${i % 4 ? '#173235' : '#395151'}"/>`)}
      ${range(last - first + 1).map(i => {
        const cycle = first + i
        const low = Math.max(0, clock.origin(cycle))
        const high = Math.min(1, clock.origin(cycle + 1))
        const color = tint(playingBank(p, lane, cycle))
        const trace = range(81)
          .map(j => {
            const x = low + ((high - low) * j) / 80
            const y = 44 - 40 * clock.phase(j === 80 ? x - 1e-8 : x)
            return `${j ? 'L' : 'M'}${(x * 480).toFixed(2)} ${y.toFixed(2)}`
          })
          .join(' ')
        return svg`<path d="${trace} V44 H${low * 480}Z" fill=${color} opacity=".14"/>
          <path d=${trace} fill="none" stroke=${color} stroke-width="2"/>
          <path d="M${low * 480} 4V44" stroke=${color} opacity=".5"/>`
      })}
      ${events.map(hit => svg`<path d="M${(hit.at * 480) / length} 62v-${hit.velocity * 0.12}" stroke=${brass} stroke-width="3"/>`)}
      <path d="M${t * 480} 0V62" stroke="#fff7ce" stroke-width="1.5"/>
      <circle cx=${t * 480} cy=${44 - 40 * reading} r="3.5" fill="#fff7ce"/>
    </svg>
  </div>`
}

// Resolve the control bounds once for the native sliders. The same dial descriptors
// validate the stored patch in the host, including any temporarily hidden banks.
const limits = new Map(controls.map(d => [d.key, d] as const))

function editor({ html, patch: p, change }: Face) {
  const lane = p.lane!
  const key = editing(p, lane)
  const size = p[key + 'size']!
  const step = Math.min(p.step!, size - 1)
  const bank = p['edit' + lane]!
  const name = lanes[lane]! + ' ' + banks[bank]!
  const color = tint(bank)
  const mode = p['mode' + lane]!
  const toggle = (key: string, label: string) => html`
    <button type="button" aria-pressed=${!!p[key]} style=${switchStyle(!!p[key])}
      @click=${() => change({ [key]: 1 - p[key]! })}>${label}</button>`

  const slider = (field: string, label: string, unit = '%') => {
    const dial = limits.get(field)!
    const velocity = field === key + 'v' + step
    const value = velocity && !on(p, key, step) ? 0 : p[field]!
    const display =
      unit === '×' ? (value / 100).toFixed(2) + unit : velocity && !value ? 'Rest' : value + unit
    const set = (event: Event) => {
      const v = (event.currentTarget as HTMLInputElement).valueAsNumber
      const update: Patch = { [field]: v }
      if (velocity) update[key + 'off'] = p[key + 'off']! & ~(1 << step)
      if (field.startsWith('low') && v > p['high' + field.slice(3)]!) update['high' + field.slice(3)] = v
      if (field.startsWith('high') && v < p['low' + field.slice(4)]!) update['low' + field.slice(4)] = v
      change(update)
    }
    return html`<label style="display:grid;gap:1px;min-width:0">
      <span style="${row};justify-content:space-between;gap:1px 4px">
        ${label}<span style="font:bold 12px monospace;color:${color}">${display}</span>
      </span>
      <input type="range" aria-label=${dial.label} aria-valuetext=${display}
        min=${dial.min} max=${dial.max} step="1" .value=${String(value)}
        style="width:100%;margin:0;min-width:0;height:24px;accent-color:${color}" @input=${set}>
    </label>`
  }

  const picker = (label: string, value: number, min: number, max: number, set: (n: number) => void) => html`
    <label style="${row}">${label}
      <select style="${switchStyle()};background:#0c2327;color:${brass};font:700 12px monospace"
        aria-label="${name} ${label}" @change=${(e: Event) => set(Number((e.currentTarget as HTMLSelectElement).value))}>
        ${range(max - min + 1).map(i => html`<option value=${i + min} .selected=${i + min === value}>${pad(i + min)}</option>`)}
      </select>
    </label>`

  const steps = () => html`
    <div style="${row};justify-content:space-between">
      <div style=${row}>
        ${picker('Length', size, 2, 16, n => change({ [key + 'size']: n, step: Math.min(step, n - 1) }))}
        ${picker('Step', step + 1, 1, size, n => change({ step: n - 1 }))}
      </div>
      <div style=${row}>
        ${toggle('mute' + lane, 'Mute')}
        ${toggle('solo' + lane, 'Solo')}
      </div>
    </div>
    <div style=${fields}>
      ${columns.map(c => slider(key + c.id + step, c.label, c.id === 'v' ? '' : '%'))}
    </div>`

  const routing = () => {
    const route = p['route' + lane]!
    const clock = laneClock(p, lane)
    const slots = range(clock.cycle(1 - 1e-8) - clock.cycle(0) + 1).map(i => (i + clock.cycle(0)) & 3)
    return html`
      <div style=${row}>Bank
        ${['Hand', 'Sequence', 'Odds'].map(
          (label, i) => html`<button type="button"
          aria-pressed=${mode === i} style=${switchStyle(mode === i)}
          @click=${() => change({ ['mode' + lane]: i })}>${label}</button>`,
        )}
      </div>
      ${
        mode === 1
          ? html`<div style=${row}>
        ${Array.from(new Set(slots)).map(i => {
          const b = (route >> i) & 1
          return html`<button type="button" aria-label="Cycle ${i + 1} bank ${banks[b]}, switch to ${banks[1 - b]}"
            style="${switchStyle()};flex:1;color:${tint(b)}"
            @click=${() => change({ ['route' + lane]: route ^ (1 << i) })}>${i + 1} · ${banks[b]}</button>`
        })}
      </div>`
          : mode === 2
            ? slider('pick' + lane, 'Bank B chance')
            : null
      }
      ${mode === 2 && p['pick' + lane] === 50 ? html`<span>Alternating banks</span>` : null}
      <div style=${fields}>
        ${slider('first' + lane, 'Note 1', '')}
        ${slider('second' + lane, 'Note 2', '')}
        ${slider('mix' + lane, 'Note 2 odds')}
      </div>
      <div style=${row}>${toggle('hold' + lane, 'Layer note 1')}${p['mix' + lane] === 50 ? html`<span>Alternating notes</span>` : null}</div>
    `
  }

  const phase = () => html`
    <div style=${fields}>
      ${slider('ratio' + lane, 'Cycle', '×')}
      ${slider('shift' + lane, 'Shift')}
      ${slider('bend' + lane, 'Bend', '×')}
      ${slider('compress' + lane, 'Compress', '×')}
      ${slider('gain' + lane, 'Velocity')}
      ${slider('lag' + lane, 'Delay')}
    </div>`

  const fill = () => {
    const count = lanes.filter((_, i) => p['fill' + i]).length
    const stamp = p.copied! - 1
    const from = stamp < 0 ? '' : lanes[Math.floor(stamp / 2)]! + ' ' + banks[stamp % 2]!
    return html`
      <div style=${row}>
        <button type="button" style=${switchStyle()}
          @click=${() => change({ ...copyPattern(p, key, 'clip'), copied: lane * 2 + bank + 1 })}>Copy ${name}</button>
        <button type="button" ?disabled=${!from} title=${from || 'Clipboard empty'} style="${switchStyle()};opacity:${from ? 1 : 0.65}"
          @click=${() => change({ ...copyPattern(p, 'clip', key), step: 0 })}>${from ? `Paste ${from} into ${name}` : 'Paste'}</button>
      </div>
      <div style="${row};border-top:1px solid #715a35;padding-top:6px">
        ${lanes.map((name, i) => toggle('fill' + i, name + ' ' + banks[p['edit' + i]!]!))}
      </div>
      ${columns.map(
        c => html`<div style="padding-top:4px;border-top:1px solid #3a554c">
        <div style="${readout};color:${brass}">${c.label}</div>
        <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">
          ${slider('count' + c.id, 'Steps', '')}
          ${slider('low' + c.id, 'Min', '')}
          ${slider('high' + c.id, 'Max', '')}
        </div>
      </div>`,
      )}
      <button type="button" style="${switchStyle(!!count)}" ?disabled=${!count}
        @click=${() => change(fillPatterns(p))}>
        ${count ? `Replace ${count} ${count === 1 ? 'bank' : 'banks'} · Draw ${(p.draw! + 1) % 10000}` : 'No banks selected'}
      </button>`
  }

  return html`<div style="display:grid;min-width:0;gap:7px;padding:6px;${well}">
    <div style=${row}>
      <span style="${readout};color:${color};margin-right:auto">Edit ${name}</span>
      <div style="display:flex;gap:3px;flex:1 1 207px">
        ${['Steps', 'Route', 'Phase', 'Fill'].map(
          (label, i) => html`
          <button type="button" style="${switchStyle(p.page === i)};flex:1;padding:4px 2px"
            aria-pressed=${p.page === i} @click=${() => change({ page: i })}>${label}</button>`,
        )}
      </div>
    </div>
    ${[steps, routing, phase, fill][p.page!]!()}
  </div>`
}

export function face(state: Face) {
  const { html, tick, length } = state
  const t = length > 0 ? Math.max(0, tick % length) / length : 0
  return html`<section aria-label="Floodgate drum console" style="display:grid;gap:5px;
    grid-template-columns:minmax(0,1fr);font:12px/1.35 system-ui;color:#f4eace;
    border:3px double #c69557;padding:6px;border-radius:10px;
    background:radial-gradient(ellipse at 50% 0%,#33645a,#143c3d 46%,#12272c);
    box-shadow:inset 0 1px 5px #030807bb,inset 0 0 30px #031417">
    ${crest(state, t)}
    <div style="display:grid;gap:2px;grid-template-columns:minmax(0,1fr);padding:3px;${well}">
      ${matrix(state, t)}
    </div>
    ${scope(state, t)}
    ${editor(state)}
  </section>`
}

export const generator: Generator = {
  id: 'floodgate',
  title: 'Floodgate Deluxe',
  accent: jade,
  help: 'Tap a lamp to toggle a hit. Pick a step to edit it. Brass A/B switches select a bank. Route sets automatic changes and note pairs. The light under a switch shows which bank plays.',
  dials: [...kitDials('Track MIDI'), ...controls.map(d => ({ ...d, value: foundry[d.key]! }))],
  presets: kitPrograms([
    { name: 'Night shift', patch: foundry },
    { name: 'Neap tide', patch: tide },
    { name: 'Spillway rush', patch: cascade },
  ]),
  face,
  generate,
}
