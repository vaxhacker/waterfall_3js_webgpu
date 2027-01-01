import { choiceMenu } from '@waterfallmusic/sdk/choice'
import type { Dial, Face, Generator, Hit, Patch } from '@waterfallmusic/sdk/generators/types'
import { holdPointer } from '@waterfallsim/studio/controls/pointer-hold'

const parts = [0, 1, 2, 3]
const letters = ['A', 'B', 'C', 'D']
const colors = ['#ffe17a', '#ff9380', '#acffcb', '#e3b8ff']
const speeds = [4, 2, 1, 0.5] // sixteenths per cell
const rates = [4, 8, 16] // sixteenths per Jam decision
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))
const mod = (n: number, m: number) => ((n % m) + m) % m
const range = (n: number) => Array.from({ length: n }, (_, i) => i)
const pitchName = (n: number) =>
  ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'][n % 12]! + (Math.floor(n / 12) - 1)

function dial(key: string, label: string, min: number, max: number, value: number, choices?: string[]): Dial {
  const d = { key, label, min, max, step: 1, value, hidden: true }
  return choices ? { ...d, choices } : d
}

// The two banks for each wheel and the common bank are also available to non-visual hosts.
export const controlBanks: Dial[][] = [
  ...parts.flatMap(i => {
    const note = [48, 55, 60, 63][i]!
    const field = (key: string, label: string, min: number, max: number, value: number, options?: string[]) =>
      dial(key + i, letters[i] + ' ' + label, min, max, value, options)
    return [
      [
        field('on', 'Enabled', 0, 1, 1),
        field('roll', 'Retrigger', 0, 1, 0),
        field('note', 'Note', 0, 127, note),
        field('steps', 'Steps', 1, 24, [16, 5, 12, 7][i]!),
        field('events', 'Events', 0, 24, [4, 2, 5, 2][i]!),
        field('rotate', 'Rotate', 0, 23, [0, 2, 1, 3][i]!),
        field('gate', 'Duration', 5, 200, [125, 65, 42, 80][i]!),
        field('extra', 'Extra hit', 0, 100, i === 3 ? 40 : 0),
      ],
      [
        field('jam', 'Jam', 0, 1, 0),
        field('wander', 'Note Jam', 0, 1, 0),
        field('rate', 'Change every', 0, 2, i % 3, ['¼ note', '½ note', '1 bar']),
        field('low', 'Low note', 0, 127, note - 2),
        field('high', 'High note', 0, 127, note + 5),
        field('velocity', 'Velocity', 1, 127, [105, 88, 65, 78][i]!),
        field('vary', 'Variation', 0, 63, [4, 10, 16, 12][i]!),
      ],
    ]
  }),
  [
    dial('divide', 'Step size', 0, 3, 2, ['1/4', '1/8', '1/16', '1/32']),
    dial('transpose', 'Transpose', -24, 24, 0),
    dial('seed', 'Seed', 1, 999, 37),
    dial('window', 'Loop window', 1, 80, 1),
    dial('output', 'Track output', 0, 4, 0, ['All wheels', 'A only', 'B only', 'C only', 'D only']),
  ],
]

const settings = controlBanks.flat()
const slots = range(32)
const memoryKey = (slot: number, index: number) => `slot${slot}_${index}`

// Mixed radix keeps each stored pattern small and the digits exact, even after JSON round trips.
// Zero in its first word marks an empty slot. Editor navigation and the matrix itself are excluded.
function layout() {
  const words: { fields: Dial[]; size: number }[] = []
  for (const field of settings) {
    const radix = field.max - field.min + 1
    let word = words.at(-1)
    if (!word || word.size * radix > 2 ** 48) {
      word = { fields: [], size: 1 }
      words.push(word)
    }
    word.fields.push(field)
    word.size *= radix
  }
  return words
}

const words = layout()
const dials = [
  ...settings,
  dial('wheel', 'Edit wheel', 0, 3, 0),
  dial('tab', 'Edit bank', 0, 2, 0),
  dial('store', 'Arm pattern storage', 0, 1, 0),
  ...slots.flatMap(slot =>
    words.map((word, i) => dial(memoryKey(slot, i), `Pattern ${slot + 1} word ${i + 1}`, 0, word.size, 0)),
  ),
]
const defaults: Patch = Object.fromEntries(dials.map(d => [d.key, d.value]))

/** Returns the changed fields only, for the host's patch merge. */
export function storePattern(p: Patch, slot: number): Patch {
  if (!slots.includes(slot)) return {}
  const edits: Patch = { store: 0 }
  words.forEach((word, i) => {
    edits[memoryKey(slot, i)] =
      1 + word.fields.reduce((value, d) => value * (d.max - d.min + 1) + p[d.key]! - d.min, 0)
  })
  return edits
}

export function recallPattern(p: Patch, slot: number): Patch {
  if (!slots.includes(slot) || !p[memoryKey(slot, 0)]) return {}
  const edits: Patch = { store: 0 }
  for (const [i, word] of words.entries()) {
    let value = p[memoryKey(slot, i)]! - 1
    if (value < 0 || value >= word.size || !Number.isInteger(value)) return {}
    for (let j = word.fields.length - 1; j >= 0; j--) {
      const d = word.fields[j]!
      const radix = d.max - d.min + 1
      edits[d.key] = d.min + (value % radix)
      value = Math.floor(value / radix)
    }
  }
  return edits
}

// Separate streams by wheel and purpose. Editing one wheel never re-rolls its neighbours.
function pick(seed: number, part: number, stream: number, time: number, count: number) {
  let x = Math.imul(seed * 64 + part * 16 + stream, 0x9e3779b1) ^ Math.imul(time + 1, 0x85ebca77)
  x = Math.imul(x ^ (x >>> 16), 0x21f0aaad)
  x = Math.imul(x ^ (x >>> 15), 0x735a2d97)
  return Math.floor((((x ^ (x >>> 15)) >>> 0) * count) / 4294967296)
}

/** One complete turn contains exactly events pulses. Positive rotation delays the first pulse. */
export function pulse(cell: number, steps: number, events: number, rotate: number) {
  return mod((cell - rotate) * events, steps) < events
}

/** Read the effective settings at an absolute straight-sixteenth position. */
export function wheelState(p: Patch, i: number, time: number) {
  const steps = p['steps' + i]!
  const cell = Math.floor(time / speeds[p.divide!]!)
  const epoch = Math.floor(time / rates[p['rate' + i]!]!)
  let events = Math.min(steps, p['events' + i]!)
  let rotate = p['rotate' + i]!
  let note = p['note' + i]!
  if (p['jam' + i] && events) {
    events = clamp(events + pick(p.seed!, i, 0, epoch, 5) - 2, 1, steps)
    rotate += pick(p.seed!, i, 1, epoch, steps)
  }
  if (p['wander' + i]) {
    const low = Math.min(p['low' + i]!, p['high' + i]!)
    note = low + pick(p.seed!, i, 2, epoch, Math.abs(p['low' + i]! - p['high' + i]!) + 1)
  }
  const double = !!p['roll' + i] || pick(p.seed!, i, 3, cell, 100) < p['extra' + i]!
  return {
    cell,
    steps,
    events,
    rotate: rotate % steps,
    double,
    note: clamp(note + p.transpose!, 0, 127),
    hit: !!p['on' + i] && pulse(cell, steps, events, rotate),
  }
}

/** Separate outputs for hosts with multi-track routing. Pass the absolute window origin to
 * continue the four cycles across consecutive renders. The stock host repeats a finite clip. */
export function renderParts(p: Patch, length: number, origin = (p.window! - 1) * length): Hit[][] {
  const step = speeds[p.divide!]!
  return parts.map(i => {
    const result: Hit[] = []
    if (!p['on' + i]) return result
    const variation = p['vary' + i]!
    const duration = (step * p['gate' + i]!) / 100
    for (let t = Math.floor(origin / step) * step; t < origin + length; t += step) {
      const state = wheelState(p, i, t)
      if (!state.hit) continue
      const strikes = state.double ? 2 : 1
      for (let j = 0; j < strikes; j++) {
        const at = t - origin + (j * step) / strikes
        if (at < 0) continue
        if (at >= length) break
        const velocity =
          p['velocity' + i]! + pick(p.seed!, i, 4 + j, state.cell, 2 * variation + 1) - variation
        const last = result.at(-1)
        if (last && last.note === state.note) last.length = Math.min(last.length, at - last.at)
        result.push({
          at,
          note: state.note,
          velocity: clamp(velocity, 1, 127),
          length: Math.min(duration / strikes, length - at),
        })
      }
    }
    return result
  })
}

// Four wheels × 48 cells × two strikes = 384 events at the fastest setting over 24 steps.
export function generate(p: Patch, length: number): Hit[] {
  const outputs = renderParts(p, length)
  const active = p.output ? outputs[p.output - 1]! : outputs.flat()
  return active.sort((a, b) => a.at - b.at || a.note - b.note)
}

export function shuffle(p: Patch, jam: boolean): Patch {
  const seed = (p.seed! % 999) + 1
  const edits: Patch = { seed }
  for (const i of parts) {
    const draw = (stream: number, count: number) => pick(seed, i, stream, jam ? 42 : 24, count)
    if (jam) {
      edits['jam' + i] = i === 3 ? 1 : draw(0, 2)
      edits['wander' + i] = draw(1, 2)
      edits['rate' + i] = draw(2, 3)
      edits['low' + i] = Math.max(0, p['note' + i]! - draw(3, 6))
      edits['high' + i] = Math.min(127, p['note' + i]! + 2 + draw(4, 9))
      edits['vary' + i] = 3 + draw(5, 24)
      edits['velocity' + i] = 64 + draw(6, 41)
    } else {
      const steps = 5 + draw(0, 16)
      edits['steps' + i] = steps
      edits['events' + i] = 1 + draw(1, Math.ceil(steps / 2))
      edits['rotate' + i] = i ? draw(2, steps) : 0
      edits['gate' + i] = 25 + draw(3, 105)
      edits['extra' + i] = draw(4, 31)
      edits['note' + i] = 36 + 12 * i + [0, 3, 5, 7, 10][draw(5, 5)]!
    }
  }
  return edits
}

const row = 'display:flex;align-items:center;gap:5px;flex-wrap:wrap'
const plate =
  'background:#062f36;border:1px solid #459283;border-radius:7px;box-shadow:inset 0 2px 3px #001b25'
const keyStyle = (on: boolean, color: string) =>
  `padding:4px 2px;border-radius:5px;font:bold 12px system-ui;
  color:${on ? '#162c31' : '#fffaed'};border:1px solid ${on ? '#fff1c2' : '#60a399'};
  background:${on ? color : '#104951'};box-shadow:inset 0 2px #ffffff25,inset 0 -3px #0003,0 2px #031c25`

function wheel({ html, svg, patch: p, change, readPatch = () => p }: Face, i: number, time: number) {
  const color = colors[i]!
  const name = letters[i]!
  const selected = p.wheel === i && p.tab !== 2
  const routed = !p.output || p.output === i + 1
  const on = !!p['on' + i]
  const roll = !!p['roll' + i]
  const state = wheelState(p, i, time)
  const { steps, events, rotate, hit, cell, note } = state
  const next = () => {
    const tab = readPatch().tab!
    return { wheel: i, tab: tab === 2 ? 0 : tab, store: 0 }
  }
  const tune = (value: number) => change({ ...next(), ['wander' + i]: 0, ['note' + i]: clamp(value, 0, 127) })
  const start = (e: PointerEvent) => {
    if (!holdPointer(e)) return
    const el = e.currentTarget as HTMLButtonElement
    el.dataset.start = String(e.clientY)
    el.dataset.pitch = String(readPatch()['note' + i])
  }
  const drag = (e: PointerEvent) => {
    const el = e.currentTarget as HTMLButtonElement
    if (!holdPointer(e)) return
    const pitch = clamp(
      Number(el.dataset.pitch) + Math.trunc((Number(el.dataset.start) - e.clientY) / 6),
      0,
      127,
    )
    if (pitch !== readPatch()['note' + i]) tune(pitch)
  }
  const keyboard = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return
    e.preventDefault()
    tune(readPatch()['note' + i]! + (e.key === 'ArrowUp' ? 1 : -1))
  }
  const slot = cell % steps
  const label = `Wheel ${name}, ${pitchName(note)}, ${events} of ${steps} steps`
  return html`<div style="min-width:0;text-align:center">
    <button type="button" aria-pressed=${selected} aria-label=${label} title=${label}
      @pointerdown=${start} @pointermove=${drag} @keydown=${keyboard} @click=${() => change(next())}
      style="display:block;width:100%;background:none;padding:0;margin:0;border:0;box-shadow:none;
        border-radius:50%;touch-action:none;cursor:ns-resize;user-select:none">
      <svg viewBox="-73 -73 146 148" aria-hidden="true" style="display:block;width:100%;pointer-events:none;opacity:${routed ? 1 : 0.5}">
        <circle r="69" cy="3" fill="#021d24"/>
        <circle r="68" stroke=${selected ? '#fff7b7' : '#195553'} stroke-width="3" fill="#a26632"/>
        <circle r="65" stroke="#ffc77b" stroke-width="2" fill="#0d3f45"/>
        <circle r="48" fill="#1ca797" stroke="#ffd98c" stroke-width="2"/>
        ${range(12).map(
          j => svg`<g transform="rotate(${30 * j})">
          <path d="M0 -48 Q-1 -37 16 -24 L25 -15 L20 -33 Q8 -40 12 -46Z"
            fill=${j % 2 ? '#0a6768' : '#00585e'} stroke="#194a4d" stroke-width=".65"/>
          <path d="M-5 -46 L-2 -40 L-5 -34 L-8 -40Z" fill=${j % 2 ? color : '#fff6ce'}/>
        </g>`,
        )}
        ${range(steps).map(j => {
          const lit = on && pulse(j, steps, events, rotate)
          const now = j === slot
          return svg`<g transform="rotate(${(j * 360) / steps})">
            ${lit ? svg`<circle cy="-57" r="8.5" fill=${color} opacity=".31"/>` : null}
            <circle cy="-57" r="6" stroke=${now ? '#fffbed' : lit ? '#ecaf55' : '#4e8e83'}
              stroke-width=${now ? 2 : 1} fill=${lit ? color : '#082b32'}/>
            <circle cx="-1.6" cy="-59" r="2" fill="#fffbea" opacity=${lit ? 1 : 0.21}/>
            ${now ? svg`<path d="M-7 -36 L0 -51 L7 -36Z" fill="#ff5e38" stroke="#fffadd" stroke-width="1.5"/>` : null}
          </g>`
        })}
        <circle r="33" fill="#743d27" cy="2"/>
        <circle r="32" fill=${selected ? color : '#fcdfa4'} stroke="#fffae6" stroke-width="1.8"/>
        <circle r="29" fill=${hit ? '#134b50' : '#0b3039'}/>
        <g text-anchor="middle" fill=${color} font-family="Georgia,serif" font-weight="bold">
          <path d="M-21 -16h11l-6 -2z M21 -16h-11l6 -2z" fill="#fae9ac"/>
          <text y="-11" font-size="15">${name}</text>
          <text y="8" fill="#fffdeb" font-size="22">${on ? pitchName(note) : 'Off'}</text>
          <text y="22" font-family="system-ui" font-size="13">${events}∕${steps}</text>
        </g>
        ${hit && state.double ? svg`<path d="M-5 34v10M5 34v10" stroke="#fff7a8" stroke-width="4"/>` : null}
      </svg>
    </button>
    <div style="display:grid;gap:4px;grid-template-columns:repeat(2,minmax(0,1fr))">
      <button style=${keyStyle(!on, color)} aria-pressed=${!on} aria-label="Mute wheel ${name}"
        @click=${() => change({ ['on' + i]: readPatch()['on' + i] ? 0 : 1 })}>Mute</button>
      <button style=${keyStyle(roll, color)} aria-pressed=${roll} aria-label="Retrigger every event on wheel ${name}"
        title="Retrigger every event twice" @click=${() => change({ ['roll' + i]: readPatch()['roll' + i] ? 0 : 1 })}>Roll</button>
    </div>
  </div>`
}

function matrix({ html, patch: p, change, readPatch = () => p }: Face) {
  const selectSlot = (slot: number) => {
    const current = readPatch()
    if (current.store) change(storePattern(current, slot))
    else if (current[memoryKey(slot, 0)]) change(recallPattern(current, slot))
  }
  const armed = !!p.store
  return html`<div style="display:grid;grid-template-columns:minmax(0,1fr);gap:6px">
    <div style=${row}>
      <button style=${keyStyle(armed, '#ffa47d')} aria-pressed=${armed}
        @click=${() => change({ store: readPatch().store ? 0 : 1 })}>${armed ? 'Cancel store' : 'Store pattern'}</button>
      <span>${armed ? 'Store mode' : 'Recall mode'}</span>
    </div>
    <div style="display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:4px">
      ${slots.map(slot => {
        const full = !!p[memoryKey(slot, 0)]
        const action = armed ? (full ? 'Replace' : 'Store in') : full ? 'Recall' : 'Empty'
        return html`<button aria-label="${action} slot ${slot + 1}" ?disabled=${!armed && !full}
          style="${keyStyle(full, '#ffe399')};opacity:${armed || full ? 1 : 0.44};cursor:${armed || full ? 'pointer' : 'default'}"
          @click=${() => selectSlot(slot)}>${slot + 1}</button>`
      })}
    </div>
  </div>`
}

function bank(state: Face, index: number) {
  const { html, patch: p, change, readPatch = () => p, live = String } = state
  const part = p.wheel!
  const color = index === 8 ? '#ffe399' : colors[part]!
  const steps = p['steps' + part]!
  const controls = controlBanks[index]!
  const jam = index % 2 === 1
  const parameter = (d: Dial) => {
    const label = index === 8 ? d.label : d.label.slice(2)
    const k = d.key
    const limit = (length: number) =>
      k === 'events' + part ? length : k === 'rotate' + part ? length - 1 : d.max
    const cap = limit(steps)
    const value = k === 'rotate' + part ? p[k]! % steps : Math.min(cap, p[k]!)
    const write = (input: number) => {
      if (!Number.isFinite(input)) return
      const current = readPatch()
      const next = clamp(Math.round(input), d.min, limit(current['steps' + part]!))
      const edits: Patch = { [k]: next }
      if (k === 'steps' + part) {
        edits['events' + part] = Math.min(next, current['events' + part]!)
        edits['rotate' + part] = current['rotate' + part]! % next
      }
      if (k === 'low' + part) edits['high' + part] = Math.max(next, current['high' + part]!)
      if (k === 'high' + part) edits['low' + part] = Math.min(next, current['low' + part]!)
      if (k === 'note' + part) edits['wander' + part] = 0
      change(edits)
    }
    if (d.choices)
      return html`<label style="display:grid;gap:3px">${label}
      ${choiceMenu(
        html,
        { ...d, style: 'background:#104951;border:1px solid #60a399;color:#fff5d4;padding:4px' },
        value,
        write,
      )}
    </label>`
    const unit = /^(gate|extra)/.test(k) ? '%' : k === 'transpose' ? ' st' : ''
    const display = /^(note|low|high)/.test(k)
      ? pitchName(value)
      : (k === 'vary' + part ? '±' : '') + value + unit
    return html`<label style="display:grid;gap:3px;min-width:0">
      <span style="${row};justify-content:space-between">${label}
        <b style="color:${color}">${display}</b>
      </span>
      <input type="range" style="width:100%;min-width:0;height:28px;margin:0;accent-color:${color};cursor:pointer"
        min=${d.min} max=${cap} step="1" .value=${live(String(value))} ?disabled=${cap === d.min}
        aria-label=${d.label} aria-valuetext=${display}
        @input=${(e: Event) => write(Number((e.currentTarget as HTMLInputElement).value))}>
    </label>`
  }
  const grid =
    'display:grid;gap:7px 12px;align-items:end;grid-template-columns:repeat(auto-fit,minmax(min(100%,max(30%,98px)),1fr))'
  if (index === 8)
    return html`
    <div style="${grid}">
      ${controls.map(parameter)}
    </div>
    <div style=${row}>
      ${[false, true].map(
        randomJam => html`<button style="${keyStyle(false, color)};flex:1"
        @click=${() => change(shuffle(readPatch(), randomJam))}>Shuffle ${randomJam ? 'Jam' : 'rhythms'}</button>`,
      )}
    </div>
    ${matrix(state)}`
  return html`
    ${
      jam
        ? html`<div style=${row}>
      ${controls.slice(0, 2).map(
        d => html`<button style="${keyStyle(!!p[d.key], color)};flex:1"
        aria-label=${d.label} aria-pressed=${!!p[d.key]} @click=${() => change({ [d.key]: 1 - readPatch()[d.key]! })}>
        ${d.label.slice(2)} ${p[d.key] ? 'on' : 'off'}
      </button>`,
      )}
    </div>`
        : null
    }
    <div style=${grid}>${controls.slice(2).map(parameter)}</div>`
}

function face(state: Face) {
  const { html, svg, patch: p, tick, length, change } = state
  const time = (p.window! - 1) * length + mod(Math.max(0, tick), length)
  const index = p.tab === 2 ? 8 : p.wheel! * 2 + p.tab!
  const color = p.tab === 2 ? '#ffe399' : colors[p.wheel!]!
  const filled = slots.filter(slot => p[memoryKey(slot, 0)]).length
  return html`<section aria-label="Forklight wheels"
    style="min-width:0;display:grid;grid-template-columns:minmax(0,1fr);gap:7px;padding:0 7px 8px;font:12px/1.3 system-ui;color:#fff7df;
      background:repeating-linear-gradient(115deg,#fff0 0 7px,#cffff608 7px 8px),linear-gradient(#269784,#075962 48%,#043239);
      border:2px solid #d8a661;border-radius:10px;box-shadow:inset 0 0 0 2px #623a28,inset 0 0 12px #09242a;
      font-variant-numeric:tabular-nums">
    <svg viewBox="0 0 480 21" aria-hidden="true" preserveAspectRatio="none" style="width:100%;min-width:0;height:21px">
      ${range(20).map(
        j => svg`<g transform="translate(${j * 24} 0)">
        <path d="M0 1v9q12 16 24 0V1" fill=${j % 2 ? '#d55242' : '#fff0bf'} stroke="#683f2b" stroke-width="1.2"/>
        <path d="M1 3h22" stroke="#fff" opacity=".44" stroke-width="2"/>
        <circle cx="12" cy="10" r="2.8" stroke="#8a5d2f" fill=${mod(Math.floor(time) - j, 5) === 0 ? '#fffde0' : '#f5ae54'}/>
      </g>`,
      )}
    </svg>
    <div style="display:flex;gap:6px;flex-wrap:wrap">
      ${[0, 2].map(
        i => html`<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;flex:1 1 216px;min-width:0">
        ${wheel(state, i, time)}${wheel(state, i + 1, time)}
      </div>`,
      )}
    </div>
    <div style="${plate};display:grid;grid-template-columns:minmax(0,1fr);gap:9px;padding:8px">
      <div style="display:grid;gap:6px;grid-template-columns:repeat(3,minmax(0,1fr))">
        ${['Rhythm', 'Jam', 'Global'].map(
          (label, i) => html`<button
          style=${keyStyle(p.tab === i, color)} aria-pressed=${p.tab === i}
          @click=${() => change({ tab: i, store: 0 })}>
          ${i < 2 ? letters[p.wheel!] + ' ' : ''}${label}
        </button>`,
        )}
      </div>
      ${p.output ? html`<b style="color:#ffe399">Track output · Wheel ${letters[p.output - 1]} only</b>` : null}
      ${bank(state, index)}
      ${
        filled || p.tab === 2
          ? html`<b style="color:#ffcb9c">
        ${filled} / 32 stored
      </b>`
          : null
      }
    </div>
  </section>`
}

export const generator: Generator = {
  id: 'forklight',
  title: 'Forklight Fiesta',
  help: 'Pick a wheel to edit its rhythm or Jam settings. Drag it up or down to tune by hand and stop Note Jam. Global holds the pattern slots.',
  accent: '#72e6ce',
  dials,
  sound: settings.map(d => d.key),
  face,
  generate,
  parts: renderParts,
  presets: [
    { name: 'Ferris lights', patch: { ...defaults } },
    {
      name: 'Brass parade',
      patch: {
        ...defaults,
        seed: 88,
        divide: 3,
        note0: 36,
        steps0: 16,
        events0: 3,
        gate0: 140,
        note1: 38,
        steps1: 16,
        events1: 2,
        rotate1: 4,
        note2: 42,
        steps2: 8,
        events2: 4,
        rotate2: 2,
        gate2: 56,
        extra2: 24,
        note3: 49,
        steps3: 13,
        events3: 2,
        rotate3: 6,
        jam3: 1,
        extra3: 0,
        vary3: 20,
      },
    },
    {
      name: 'Midnight carousel',
      patch: {
        ...defaults,
        seed: 717,
        divide: 1,
        transpose: 7,
        steps0: 5,
        events0: 1,
        gate0: 190,
        steps1: 7,
        events1: 2,
        rotate1: 1,
        gate1: 152,
        vary1: 24,
        steps2: 8,
        events2: 3,
        rotate2: 2,
        wander2: 1,
        rate2: 0,
        low2: 58,
        high2: 62,
        steps3: 9,
        events3: 2,
        rotate3: 3,
        jam3: 1,
        rate3: 1,
        roll3: 1,
        extra3: 0,
      },
    },
  ],
}
