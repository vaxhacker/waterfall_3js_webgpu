import { kitDials, kitPrograms } from '@waterfallsim/sdk/parameters'
import type { Dial, Face, Generator, Hit, Patch } from '@waterfallmusic/sdk/generators/types'

const taps = [1, 2, 3, 4]
const denominations = [2, 4, 8, 16]
const ratios = [1 / 4, 1 / 3, 1 / 2, 2 / 3, 3 / 4, 1, 4 / 3, 1.5, 2, 2.5, 3, 4]
const scales = [0.5, 0.75, 1, 4 / 3, 1.5, 2]
const multiplier = (v: number) =>
  (v === 1 / 3 ? '⅓' : v === 2 / 3 ? '⅔' : v === 4 / 3 ? '1⅓' : String(v)) + '×'

function dial(key: string, label: string, min: number, max: number, value: number, hidden = true): Dial {
  return { key, label, min, max, value, step: 1, hidden }
}

const strips = taps.flatMap(i => {
  const field = (key: string, label: string, min: number, max: number, value: number) =>
    dial(key + i, `Tap ${i} ${label}`, min, max, value)
  return [
    field('mute', 'mute', 0, 1, 0),
    field('ratio', 'period ratio', 0, ratios.length - 1, [5, 2, 8, 4][i - 1]!),
    field('shift', 'shift', 0, 100, [0, 0, 100, 25][i - 1]!),
    field('more', 'more', 0, 100, [12, 24, 0, 20][i - 1]!),
    field('less', 'less', 0, 100, [0, 0, 0, 26][i - 1]!),
    field('a', 'note A', 0, 127, [36, 42, 38, 37][i - 1]!),
    ...(i < 3
      ? [
          field('steps', 'velocity steps', 1, 16, i === 1 ? 1 : 2),
          field('low', 'low velocity', 1, 127, i === 1 ? 112 : 52),
          field('high', 'high velocity', 1, 127, i === 1 ? 125 : 89),
        ]
      : [
          field('velocity', 'velocity', 1, 127, i === 3 ? 103 : 71),
          field('b', 'note B', 0, 127, i === 3 ? 39 : 46),
          field('chance', 'chance of B', 0, 100, i === 3 ? 45 : 21),
          field('lock', 'keep A', 0, 1, i === 3 ? 1 : 0),
        ]),
  ]
})

const house: Patch = Object.fromEntries(strips.map(d => [d.key, d.value]))
const lime: Patch = {
  ...house,
  ratio1: 4,
  steps1: 3,
  low1: 82,
  more1: 0,
  ratio2: 1,
  steps2: 4,
  less2: 13,
  shift2: 25,
  more2: 0,
  ratio3: 7,
  shift3: 50,
  lock3: 0,
  a4: 45,
  b4: 48,
  chance4: 55,
}
const shake: Patch = {
  ...house,
  ratio1: 7,
  more1: 56,
  steps1: 2,
  low1: 96,
  a2: 44,
  more2: 55,
  steps2: 3,
  a3: 40,
  b3: 37,
  ratio3: 5,
  shift3: 75,
  less3: 19,
  a4: 56,
  b4: 54,
  ratio4: 6,
  shift4: 0,
}
const fizz: Patch = {
  ...house,
  ratio1: 5,
  more1: 0,
  ratio2: 0,
  low2: 33,
  steps2: 8,
  high2: 105,
  more2: 0,
  shift3: 50,
  ratio3: 5,
  less3: 24,
  a4: 50,
  b4: 43,
  ratio4: 4,
  more4: 77,
  lock4: 1,
}
const recipes = [house, lime, shake, fizz]
const dials: Dial[] = [
  dial('numerator', 'Numerator', 1, 8, 1, false),
  { ...dial('division', 'Denominator', 0, 3, 1, false), choices: denominations.map(String) },
  { ...dial('scale', 'Master ratio', 0, scales.length - 1, 2, false), choices: scales.map(multiplier) },
  { ...dial('gate', 'Gate', 5, 100, 43, false), unit: '%' },
  dial('seed', 'Seed', 1, 999, 74, false),
  dial('tap', 'Edit tap', 1, 4, 2),
  dial('auto', 'Auto recall', 0, 1, 0),
  dial('every', 'Pulses per recall', 1, 8, 1),
  ...strips,
  ...taps.flatMap(s => [
    dial('stored' + s, 'Snapshot ' + s, 0, 1, 1),
    dial('weight' + s, 'Weight ' + s, 0, 100, [70, 40, 25, 15][s - 1]!),
    ...strips.map(d => ({
      ...d,
      key: `s${s}_${d.key}`,
      label: `Snapshot ${s} · ${d.label}`,
      value: recipes[s - 1]![d.key]!,
    })),
  ]),
]
const base: Patch = Object.fromEntries(dials.map(d => [d.key, d.value]))
const slotKey = (slot: number, key: string) => (slot ? `s${slot}_${key}` : key)

/** Patch edits for storing or recalling all four lanes. Global transport subdivisions stay live. */
export function snapshot(p: Patch, slot: number, store: boolean): Patch {
  if (!taps.includes(slot) || (!store && !p['stored' + slot])) return {}
  const changes: Patch = store ? { ['stored' + slot]: 1 } : { auto: 0 }
  for (const { key } of strips) changes[slotKey(store ? slot : 0, key)] = p[slotKey(store ? 0 : slot, key)]!
  return changes
}

// Independent draws keep a fill on one tap from re-rolling another tap or the snapshot order.
function draw(seed: number, channel: number, index: number) {
  let x = Math.imul(seed, 0x9e3779b1) ^ Math.imul(channel, 0x27d4eb2d) ^ index
  x = Math.imul(x ^ (x >>> 16), 0x21f0aaad)
  x = Math.imul(x ^ (x >>> 15), 0x735a2d97)
  return ((x ^ (x >>> 15)) >>> 0) / 4294967296
}

const master = (p: Patch) => ((16 * p.numerator!) / denominations[p.division!]!) * scales[p.scale!]!
const weight = (p: Patch, s: number) => (p['stored' + s] ? p['weight' + s]! : 0)
const beat = (value: number) => Math.round(value * 1e8) / 1e8

/** Slot zero is the live panel. An empty or unweighted bank always falls back to it. */
export function recalls(p: Patch, length: number) {
  const weights = taps.map(s => weight(p, s))
  const total = weights.reduce((a, b) => a + b, 0)
  if (!p.auto || !total) return [{ at: 0, end: length, slot: 0 }]
  const span = master(p) * p.every!
  return Array.from({ length: Math.ceil(length / span - 1e-9) }, (_, i) => {
    let ticket = draw(p.seed!, 0, i) * total
    const slot =
      weights.findIndex(w => {
        ticket -= w
        return ticket < 0
      }) + 1
    return { at: beat(i * span), end: Math.min(length, beat((i + 1) * span)), slot }
  })
}

interface Pulse {
  at: number
  length: number
  tap: number
  notes: number[]
  velocity: number
  extra: boolean
}

// On overload, shed extra triggers first, preserving whole locked pairs and coverage of the loop.
function budget(events: Pulse[], seed: number) {
  if (events.reduce((n, e) => n + e.notes.length, 0) <= 512) return events
  const priority = events.map((e, i) => ({ e, rank: Number(e.extra) + draw(seed, 50, i) }))
  let left = 512
  const keep = new Set<Pulse>()
  for (const { e } of priority.sort((a, b) => a.rank - b.rank)) {
    if (e.notes.length > left) continue
    left -= e.notes.length
    keep.add(e)
    if (!left) break
  }
  return events.filter(e => keep.has(e))
}

/** Anchor each lane to the loop, even when a new snapshot changes its period partway through. */
export function pulses(p: Patch, length: number): Pulse[] {
  const events: Pulse[] = []
  const division = master(p)
  const counters = [0, 0, 0, 0, 0]
  const seed = p.seed!
  for (const { at: start, end, slot } of recalls(p, length)) {
    for (const tap of taps) {
      const get = (key: string) => p[slotKey(slot, key + tap)]!
      if (get('mute')) continue
      const delay = (division * get('shift')) / 100
      const period = division * ratios[get('ratio')]!
      // Odd half-periods are optional midpoint fills. Shift always uses the master period.
      const first = Math.max(0, Math.ceil(((start - delay) * 2) / period - 1e-6))
      // At most 384 half-periods fit the 24-step host loop at the fastest settings.
      for (let i = first; i < 384; i++) {
        const at = beat(delay + (i * period) / 2)
        if (!(at < end)) break
        const extra = i % 2 !== 0
        if (extra && draw(seed, tap, i) * 100 >= get('more')) continue
        if (draw(seed, tap + 4, i) * 100 < get('less')) continue
        const a = get('a')
        let notes = [a]
        let velocity: number
        if (tap <= 2) {
          const steps = get('steps')
          const phase = (counters[tap]! % steps) / Math.max(1, steps - 1)
          velocity = Math.round(get('low') + (get('high') - get('low')) * phase)
          counters[tap] = counters[tap]! + 1
        } else {
          velocity = get('velocity')
          if (draw(seed, tap + 8, i) * 100 < get('chance')) {
            const b = get('b')
            notes = get('lock') && a !== b ? [a, b] : [b]
          }
        }
        events.push({
          at,
          length: Math.min(length - at, (period * p.gate!) / 100),
          tap,
          notes,
          velocity,
          extra,
        })
      }
    }
  }
  const ordered = budget(events, seed).sort((a, b) => a.at - b.at || a.tap - b.tap)
  // A fill can arrive before the normal gate closes. Retrigger cleanly without clipping at idle recalls.
  const previous: Pulse[] = []
  for (const e of ordered) {
    const prior = previous[e.tap]
    if (prior) prior.length = Math.min(prior.length, e.at - prior.at)
    previous[e.tap] = e
  }
  return ordered
}

export function generate(p: Patch, length: number): Hit[] {
  return pulses(p, length).flatMap(({ at, length, velocity, notes }) =>
    notes.map(note => ({ at, length, velocity, note })),
  )
}

const flavors = [
  { name: 'Cherry', color: '#ff796e', syrup: '#a62737' },
  { name: 'Lemon', color: '#ffdb61', syrup: '#9d5705' },
  { name: 'Mint', color: '#6ce7c9', syrup: '#006d66' },
  { name: 'Grape', color: '#ceabff', syrup: '#62348a' },
]
const ink = '#142d36'
const ivory = '#fff5d7'
const row = 'display:flex;gap:6px;flex-wrap:wrap;align-items:center'
const four = 'display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px'
const checkers = 'height:7px;background:repeating-conic-gradient(#23313b 0 25%,#fff4d7 0 50%) 0 0/14px 14px'
const keycap = (tint: string, down = false) =>
  `background:linear-gradient(${down ? '#0002,#fff2' : '#fff6,#fff0'},#0001),${tint};color:${ink};
   border:1px solid #101f28;border-radius:6px;padding:3px 6px;min-height:32px;font-weight:bold;
   box-shadow:${down ? 'inset 0 2px 4px #0005' : 'inset 0 1px #fff9,0 2px #17242b'}`
const pitch = (n: number) =>
  ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'][n % 12]! + (Math.floor(n / 12) - 1)

// A working soda tap. The lever opens on a pulse, its second lamp shows B, and velocity fills the glass.
function fountain(svg: Face['svg'], i: number, pulse: Pulse | undefined, noteA: number) {
  const { color, syrup } = flavors[i - 1]!
  const chrome = `url(#springheads-steel-${i})`
  const top = pulse ? 84 - pulse.velocity * 0.145 : 82
  const lit = (on: boolean, x: number) => svg`<g transform="translate(${x} 20)">
    <circle r="11" fill="#16282e" stroke="#c8dcdc" stroke-width="1.4"/>
    <circle r="8" fill=${on ? color : syrup}/>
    <circle r="5.4" fill=${on ? '#fffde0' : color} opacity=${on ? 1 : 0.64}/>
    <circle cx="-2.5" cy="-3" r="2.5" fill="#fff9ee"/>
    ${on ? svg`<path d="M-13 0H13M0 -13V13" stroke="#fffdd7" stroke-width="2"/>` : null}
  </g>`
  return svg`<defs>
    <linearGradient id="springheads-steel-${i}">
      <stop stop-color="#677888"/><stop offset=".18" stop-color="#dbe8e7"/>
      <stop offset=".32" stop-color="#fffef0"/><stop offset=".55" stop-color="#93afb6"/>
      <stop offset=".72" stop-color="#44616e"/><stop offset=".9" stop-color="#d3edf2"/>
      <stop offset="1" stop-color="#87a2ad"/>
    </linearGradient>
  </defs>
  <path d="M10 91V21Q10 4 30 4H70Q90 4 90 21V91Z" fill=${chrome} stroke="#123038" stroke-width="2"/>
  <rect x="15" y="10" width="70" height="77" rx="11" fill="#223b43" stroke="#edfcf7"/>
  <rect x="19" y="14" width="62" height="70" rx="8" fill=${syrup}/>
  <path d="M19 76L81 25V47L38 84H19ZM19 60L72 16H80L19 67Z" fill=${color} opacity=".36"/>
  <path d="M10 20Q10 3 30 3H70Q90 3 90 20V37H10Z" fill=${chrome} stroke="#243c44" stroke-width="2"/>
  <path d="M13 34H87" stroke="#fffde7" stroke-width="2"/>
  ${lit(!!pulse?.notes.includes(noteA), 32)}
  ${
    i > 2
      ? lit(!!pulse?.notes.some(n => n !== noteA), 68)
      : svg`<path d="M56 20H80M60 15H76M60 25H76" stroke="#17323b" stroke-width="2.7" stroke-linecap="round"/>`
  }
  <path d="M43 31H57L55 48H45Z" fill=${chrome} stroke="#1a323b" stroke-width="2"/>
  <g transform="rotate(${pulse ? 20 : -22} 50 34)">
    <path d="M50 34H72" stroke="#122730" stroke-width="7"/>
    <path d="M50 33H72" stroke="#ecf7e9" stroke-width="3"/>
    <circle cx="76" cy="34" r="7" fill=${color} stroke="#122730" stroke-width="2"/>
    <ellipse cx="74" cy="31" rx="3" ry="1.6" fill="white"/>
  </g>
  <circle cx="50" cy="34" r="5" fill=${chrome} stroke="#18323d"/>
  <rect x="6" y="88" width="88" height="9" rx="4" fill=${chrome} stroke="#092330" stroke-width="2"/>
  <path d="M18 93H82" stroke="#234450" stroke-width="3" stroke-dasharray="3 3"/>
  ${
    pulse
      ? svg`<path d="M50 49V79" stroke=${color} stroke-width="5"/>
    <path d="M49 49V74" stroke="#fff7df" stroke-width="1.5"/>
    <path d="M38 57L35 51M32 59L25 57M69 54L75 48" stroke="#fff9e7" stroke-width="3" stroke-linecap="round"/>`
      : svg`<path d="M50 50Q43 60 50 60Q57 60 50 50" fill=${color}/>`
  }
  <path d="M55 80L66 51L76 47" fill="none" stroke="#fff6df" stroke-width="4"/>
  <path d="M55 80L66 51L76 47" fill="none" stroke="#f05250" stroke-width="4" stroke-dasharray="3 4"/>
  <path d="M31 62H69L63 92H37Z" fill="#d7f4fa" fill-opacity=".45" stroke="#f8fffa" stroke-width="2"/>
  <path d="M${34 + (top - 65) / 6} ${top}H${66 - (top - 65) / 6}L61 89H39Z" fill=${color}/>
  <path d="M${34 + (top - 65) / 6} ${top}Q50 ${top - 4} ${66 - (top - 65) / 6} ${top}" fill="none"
    stroke="#fff7dc" stroke-width="3" stroke-linecap="round"/>
  <path d="M37 66L41 87" stroke="white" stroke-width="2" opacity=".75"/>
  <circle cx="56" cy="83" r="2" fill="#fffddd"/><circle cx="51" cy="86" r="1.6" fill="#fffddd"/>
  <path d="M20 45L22 51L27 53L22 55L20 61L18 55L13 53L18 51Z" fill="#fffde3"/>`
}

const pitches = Array.from({ length: 128 }, (_, n) => `${pitch(n)} · ${n}`)

function editor({ html, patch: p, change }: Face) {
  const i = p.tap!
  const { color, name } = flavors[i - 1]!
  const read = (key: string) => p[key + i]!
  const update = (key: string, value: number) => change({ [key + i]: value, auto: 0 })
  const field = (key: string, label: string, options?: string[]) => {
    const { min, max } = strips.find(d => d.key === key + i)!
    const value = read(key)
    const text = value + (['shift', 'more', 'less', 'chance'].includes(key) ? '%' : '')
    const set = (e: Event) => update(key, Number((e.currentTarget as HTMLInputElement).value))
    const title = name + ' ' + label
    return html`<label style="display:grid;gap:2px;min-width:0">
      <span style="display:flex;flex-wrap:wrap;gap:0 3px;justify-content:space-between;align-items:baseline">
        ${label}${options ? null : html`<b style="color:${color}">${text}</b>`}
      </span>
      ${
        options
          ? html`<select aria-label=${title} @change=${set}
        style="height:31px;min-height:31px;width:100%;padding:2px 4px;background:#11232c;color:${ivory};border:1px solid #8ca7ad">
        ${options.map((s, j) => html`<option value=${j} .selected=${value === j}>${s}</option>`)}
      </select>`
          : html`<input type="range" aria-label=${title} aria-valuetext=${text} min=${min} max=${max}
        style="width:100%;height:31px;margin:0;accent-color:${color}" .value=${String(value)} @input=${set}>`
      }
    </label>`
  }
  const scramble = () => {
    const changes: Patch = { auto: 0 }
    for (const t of taps) {
      const old = p['ratio' + t]!
      changes['ratio' + t] =
        (old + 1 + Math.floor(draw(p.seed!, 22 + t, old) * (ratios.length - 1))) % ratios.length
    }
    change(changes)
  }
  return html`<div style="padding:7px 8px 5px;border-top:3px solid ${color};background:#213a44;color:${ivory}">
    <div style="${row};margin-bottom:7px">
      <strong style="color:${color};font:italic bold 16px Georgia,serif;margin-right:auto">${i} · ${name}${p.auto ? ' · Live' : ''}</strong>
      <button style=${keycap(color, !!read('mute'))} aria-pressed=${!!read('mute')}
        @click=${() => update('mute', 1 - read('mute'))}>${read('mute') ? 'Unmute' : 'Mute'}</button>
      <button style=${keycap(ivory)} @click=${scramble} title="Change all four tap ratios">Mix ratios</button>
    </div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,max(96px,22%)),1fr));gap:6px 12px;align-items:end">
      ${field('ratio', 'Period', ratios.map(multiplier))}
      ${field('shift', 'Shift')}
      ${field('more', 'Extra hits')}
      ${field('less', 'Skip chance')}
      ${
        i <= 2
          ? html`
        ${field('a', 'Note', pitches)}
        ${field('steps', 'Vel. steps')}
        ${field('low', read('steps') === 1 ? 'Velocity' : 'Low')}
        ${read('steps') === 1 ? null : field('high', 'High')}`
          : html`
        ${field('a', 'Note A', pitches)}
        ${field('b', 'Note B', pitches)}
        ${field('chance', 'B chance')}
        ${field('velocity', 'Velocity')}
        <button style=${keycap(color, !!read('lock'))} aria-pressed=${!!read('lock')}
          title="Layer A when B fires" @click=${() => update('lock', 1 - read('lock'))}>
          Keep A · ${read('lock') ? 'on' : 'off'}
        </button>`
      }
    </div>
  </div>`
}

function bank({ html, patch: p, change }: Face, live: number) {
  const empty = !taps.some(s => weight(p, s))
  const stored = taps.filter(s => p['stored' + s]).length
  const clear = () => {
    if (!confirm('Erase all four snapshot slots?')) return
    const edits: Patch = { auto: 0 }
    for (const s of taps) {
      edits['stored' + s] = 0
      for (const d of strips) edits[slotKey(s, d.key)] = d.min
    }
    change(edits)
  }
  return html`<section style="background:${ivory};color:${ink};padding:7px 6px 5px;--accent:#a2263c">
    <div style="${row};padding-bottom:7px">
      <b style="margin-right:auto">Snapshots</b>
      <button aria-pressed=${!!p.auto} style=${keycap(p.auto ? '#83e4c6' : '#ffc58d', !!p.auto)}
        @click=${() => change({ auto: 1 - p.auto! })}>Auto ${p.auto ? 'on' : 'off'}</button>
      <label>Every
        <select aria-label="Master pulses per recall" style="min-height:32px;padding:2px 4px;background:${ink};color:${ivory}"
          @change=${(e: Event) => change({ every: Number((e.currentTarget as HTMLSelectElement).value) })}>
          ${Array.from(
            { length: 8 },
            (_, j) => html`<option value=${j + 1} .selected=${p.every === j + 1}>${j + 1}</option>`,
          )}
        </select> ${p.every === 1 ? 'pulse' : 'pulses'}
      </label>
    </div>
    <div style=${four}>
      ${taps.map(s => {
        const saved = !!p['stored' + s]
        const w = p['weight' + s]!
        const active = saved && (live ? live === s : strips.every(d => p[d.key] === p[slotKey(s, d.key)]))
        return html`<div style="display:grid;min-width:0;gap:5px;text-align:center">
          <button style="${keycap(active ? '#71e5c5' : '#f6bc99', active)};padding:2px;opacity:${saved ? 1 : 0.57}"
            ?disabled=${!saved} aria-label="Load ${s} · recall snapshot" aria-pressed=${active}
            title=${saved ? 'Recall all four taps' : 'Empty slot'}
            @click=${() => change(snapshot(p, s, false))}>
            ${saved ? 'Load ' + s : 'Empty'}
          </button>
          <button aria-label="Store ${s} · save live taps" style="${keycap('#f3e7cf')};padding:2px"
            @click=${() => change(snapshot(p, s, true))}>Store ${s}</button>
          <label style="display:grid;gap:0;min-width:0;font-size:11px">Weight ${w}
            <input type="range" min="0" max="100" .value=${String(w)} aria-label="Snapshot ${s} weight"
              style="color-scheme:light;accent-color:#ac293c;width:100%;height:26px;margin:0"
              @input=${(e: Event) => change({ ['weight' + s]: Number((e.currentTarget as HTMLInputElement).value) })}>
          </label>
        </div>`
      })}
    </div>
    <div style="${row};justify-content:space-between">
      <span>${p.auto && empty ? 'No weight · live taps' : stored + ' / 4 stored'}</span>
      <button type="button" style=${keycap('#ff8d81')} ?disabled=${!stored && !p.auto}
        @click=${clear}>Clear bank</button>
    </div>
  </section>`
}

export function face(state: Face) {
  const { html, svg, patch: p, length, tick, change } = state
  const now = Math.max(0, tick % length)
  const events = pulses(p, length)
  const slot = recalls(p, length).find(s => now >= s.at && now < s.end)?.slot ?? 0
  const lanes = taps.map(i => events.filter(e => e.tap === i))
  const label = `${p.numerator}/${denominations[p.division!]!} · ${multiplier(scales[p.scale!]!)}`
  const x = (t: number) => 5 + (t * 590) / length
  return html`<section style="min-width:0;font:12px/1.3 system-ui,sans-serif;font-variant-numeric:tabular-nums;
    color:${ivory};background:#152a34;border:2px solid #6c8991;border-radius:11px;padding:3px;--accent:#ffb57f">
    <div style="background:linear-gradient(#e14e49,#a82234);border-radius:6px 6px 0 0;
      display:flex;flex-wrap:wrap;gap:4px;align-items:center;justify-content:space-between;padding:3px 7px;text-shadow:0 2px #851630">
      <span style="font:italic bold 18px Georgia,serif">${slot ? 'Snapshot ' + slot : 'Live'}</span>
      <b title="Master division and ratio">${label}</b>
    </div>
    <div style=${checkers}></div>
    <div style="${four};padding:6px 2px;background:linear-gradient(#17343a,#066361)">
      ${taps.map(i => {
        const { name, color } = flavors[i - 1]!
        const selected = i === p.tap
        const read = (key: string) => p[slotKey(slot, key + i)]!
        let active: Pulse | undefined
        for (const e of lanes[i - 1]!) {
          if (e.at <= now && now - e.at < Math.min(0.65, Math.max(0.45, e.length))) active = e
        }
        return html`<button aria-label="Edit tap ${i} · ${name}" aria-pressed=${selected}
          @click=${() => change({ tap: i })} style="${keycap(color, selected)};padding:3px 0;
            border-radius:12px 12px 5px 5px;box-shadow:${selected ? '0 0 0 2px white,inset 0 0 0 2px #142d36' : '0 2px #13252b'};
            background:linear-gradient(125deg,#ffffff70,transparent 37%),${color};font-size:clamp(11px,2.6cqi,14px)">
          <span style="display:block;letter-spacing:.02em">${name}</span>
          <svg aria-hidden="true" viewBox="0 0 100 100"
            style="display:block;margin:auto;width:100%;max-height:112px;opacity:${read('mute') ? 0.45 : 1}">
            ${fountain(svg, i, active, read('a'))}
          </svg>
          <span style="display:block;overflow-wrap:anywhere;font:700 clamp(11px,2.4cqi,13px) monospace">
            ${read('mute') ? 'Muted' : pitch(read('a')) + (i > 2 ? '·' + pitch(read('b')) : '')}
          </span>
        </button>`
      })}
    </div>
    <svg viewBox="0 0 600 72" preserveAspectRatio="none" role="img"
      aria-label="Pulse velocity and layered notes by tap"
      style="width:100%;height:61px;display:block;background:#101e25;border-top:2px solid #c2d5d2">
      ${Array.from({ length }, (_, k) => svg`<path d="M${x(k)} 0v72" stroke="#fffafd" opacity=${k % 4 ? 0.07 : 0.26}/>`)}
      ${lanes.map(
        (lane, index) => svg`<g transform="translate(0 ${index * 18})" fill=${flavors[index]!.color}>
        <rect y="1" width="600" height="16" opacity=${p.tap === index + 1 ? 0.21 : 0.05}/>
        <rect y="2" width="4" height="14"/>
        ${lane.map(e => {
          const h = 3 + (12 * e.velocity) / 127
          return svg`<rect x=${x(e.at)} y=${16 - h} rx="2" width=${Math.max(4, x(e.length) - 6)}
            height=${h} opacity=${e.extra ? 0.62 : 1}/>
            ${e.notes.length > 1 ? svg`<path d="M${x(e.at)} ${16 - h}h8" stroke="white" stroke-width="3"/>` : null}`
        })}
      </g>`,
      )}
      <path d="M${x(now)} 0v72" stroke="white" stroke-width="2"/>
    </svg>
    ${editor(state)}
    <div style=${checkers}></div>
    ${bank(state, slot)}
  </section>`
}

export const generator: Generator = {
  id: 'springheads',
  title: 'Springhead Quartet',
  accent: '#79e6ce',
  help: 'Pick a fountain to edit its drum pulses. Shift delays by a share of the master pulse. Extra hits adds midpoint pulses. Skip chance drops hits. Store saves all four taps. Auto draws from the snapshots by weight.',
  dials: [...kitDials('Track MIDI'), ...dials],
  generate,
  face,
  presets: kitPrograms([
    { name: 'Cherry float', patch: { ...base } },
    { name: 'Lime triplets', patch: { ...base, ...lime, seed: 119, tap: 3, gate: 52 } },
    { name: 'Malt shake', patch: { ...base, ...shake, seed: 241, tap: 4, scale: 1, gate: 64 } },
    { name: 'Lucky dip', patch: { ...base, auto: 1, seed: 50, weight1: 42, weight4: 41 } },
  ]),
}
