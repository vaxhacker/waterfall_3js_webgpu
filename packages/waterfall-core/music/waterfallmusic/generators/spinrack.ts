import { choiceMenu, rowMenu } from '@waterfallmusic/sdk/choice'
import { kitDials, kitPrograms } from '@waterfallmusic/sdk/constellation/parameters'
import type { Dial, Face, Generator, Hit, Patch } from '@waterfallmusic/sdk/generators/types'

const rows = [0, 1, 2, 3, 4, 5, 6, 7]
const positions = [0, 1, 2, 3, 4]
const letters = 'ABCDEFGH'
const pitch = (row: number, slot: number) => 'pitch' + row + '_' + slot
const wrap = (n: number, size: number) => ((n % size) + size) % size

/** One cursor per trigger, owned by the calling track. A returned note belongs
 * to that strike through release, even when its key is struck again first. */
export function createRotation(p: Patch) {
  const byNote = new Map<number, number>()
  for (const row of rows) {
    const root = p[pitch(row, 0)]!
    if (p['rotate' + row] && !byNote.has(root)) byNote.set(root, row)
  }
  const next = new Uint8Array(rows.length)
  return {
    reset() {
      next.fill(0)
    },
    strike(note: number) {
      const row = byNote.get(note)
      if (row === undefined) return p.pass ? { note, row: -1, slot: -1 } : undefined
      const slot = next[row]!
      next[row] = (slot + 1) % p['count' + row]!
      return { note: p[pitch(row, slot)]!, row, slot }
    },
  }
}

/** Apply the same rotation to any incoming clip. The host owns paired
 * attack/release timing, so overlapping lengths stay with the mapped pitch. */
export function rotateHits(p: Patch, incoming: readonly Hit[]): Hit[] {
  const rotor = createRotation(p)
  const result: Hit[] = []
  for (const hit of [...incoming].sort((a, b) => a.at - b.at)) {
    if (hit.velocity <= 0) continue
    const output = rotor.strike(hit.note)
    if (output) result.push({ ...hit, note: output.note })
  }
  return result
}

// A root is also the first pitch. Reserve other rows’ input keys even
// during bypass so enabling a row cannot take over somebody else's hits.
function available(p: Patch, row: number, slot: number, note: number) {
  return !!slot || !rows.some(i => i !== row && p[pitch(i, 0)] === note)
}

export function setPitch(p: Patch, row: number, slot: number, note: number): Patch {
  return Number.isInteger(note) && note >= 0 && note <= 127 && available(p, row, slot, note)
    ? { [pitch(row, slot)]: note }
    : {}
}

export function chromatic(p: Patch, row: number, direction: -1 | 1): Patch | undefined {
  const n = p['count' + row]!
  const root = p[pitch(row, 0)]!
  const end = root + (n - 1) * direction
  if (n === 1 || end < 0 || end > 127) return undefined
  const edit: Patch = {}
  for (let i = 1; i < n; i++) edit[pitch(row, i)] = root + i * direction
  return edit
}

const stepValue = (p: Patch, row: number, step: number) =>
  !(p['hits' + row]! & (1 << step)) ? 0 : p['accents' + row]! & (1 << step) ? 2 : 1

export function setStep(p: Patch, row: number, step: number, value: 0 | 1 | 2): Patch {
  const bit = 1 << step
  const hits = 'hits' + row
  const accents = 'accents' + row
  return {
    [hits]: value ? p[hits]! | bit : p[hits]! & ~bit,
    [accents]: value === 2 ? p[accents]! | bit : p[accents]! & ~bit,
  }
}

/** A second tap is another incoming strike. Rests and muted sources
 * never advance the rotors. Hiding the tail of a pattern preserves it. */
export function inputHits(p: Patch, length: number, only?: number): Hit[] {
  const notes: Hit[] = []
  const gate = p.gate! / 100
  for (let step = 0; step < length; step++) {
    for (const i of rows) {
      if ((only !== undefined && i !== only) || p['mute' + i]) continue
      const value = stepValue(p, i, step)
      if (!value) continue
      const note = p[pitch(i, 0)]!
      const velocity = Math.min(127, p.velocity! + (value === 2 ? p.accent! : 0))
      const double = value === 2 && p['double' + i]
      const duration = double ? gate / 2 : gate
      notes.push({ at: step, note, velocity, length: duration })
      if (double) {
        notes.push({
          at: step + 0.5,
          note,
          velocity: Math.max(1, Math.round(velocity * 0.65)),
          length: duration,
        })
      }
    }
  }
  return notes
}

export function generate(p: Patch, length: number, input?: readonly Hit[]): Hit[] {
  return rotateHits(p, p.stepSource ? (input ?? []) : inputHits(p, length))
}

const field = (key: string, label: string, max: number, value = 0, min = 0): Dial => ({
  key,
  label,
  min,
  max,
  step: 1,
  value,
  hidden: true,
})

const controls: Dial[] = [
  { key: 'velocity', label: 'Velocity', min: 1, max: 127, step: 1, value: 84 },
  { key: 'accent', label: 'Accent lift', min: 0, max: 80, step: 1, value: 28 },
  { key: 'gate', label: 'Gate', min: 5, max: 100, step: 1, value: 68, unit: '%' },
  field('row', 'Selected row', 7),
  field('slot', 'Selected pitch', 4),
  field('pass', 'Pass unmatched notes', 1, 1),
  ...rows.flatMap(i => {
    const label = 'Row ' + letters[i] + ' '
    return [
      field('rotate' + i, label + 'rotate', 1, 1),
      field('mute' + i, label + 'mute strikes', 1),
      field('double' + i, label + 'double accents', 1),
      field('count' + i, label + 'cycle length', 5, 2, 1),
      field('hits' + i, label + 'strikes', 0xffffff),
      field('accents' + i, label + 'accents', 0xffffff),
      ...positions.map(j => field(pitch(i, j), label + (j ? 'pitch ' + (j + 1) : 'trigger'), 127)),
    ]
  }),
]

// Factory grids use evenly distributed strikes with row-specific offsets.
// Every stored pattern has 24 editable cells even with a shorter host loop.
type Lane = [cycle: number[], strikes: number, offset: number, emphasize: number, double?: boolean]
function program(lanes: Lane[], settings: Patch): Patch {
  const p: Patch = Object.fromEntries(controls.map(d => [d.key, d.value]))
  lanes.forEach(([cycle, strikes, offset, emphasize, double], i) => {
    p['count' + i] = cycle.length
    p['rotate' + i] = Number(cycle.length > 1)
    p['double' + i] = Number(!!double)
    for (const j of positions) p[pitch(i, j)] = cycle[j] ?? Math.min(127, cycle[0]! + j)
    for (let step = 0; step < 24; step++) {
      const phase = wrap(step - offset, 16)
      if ((phase * strikes) % 16 >= strikes) continue
      const emphasis = Math.floor((phase * strikes) / 16) % emphasize === 0
      Object.assign(p, setStep(p, i, step, emphasis ? 2 : 1))
    }
  })
  return { ...p, ...settings }
}

const slipstream = program(
  [
    [[36, 48, 36], 4, 0, 2],
    [[37, 49, 38], 2, 4, 1],
    [[40, 42, 40, 41], 8, 0, 4, true],
    [[39, 50], 3, 3, 3],
    [[44, 45, 46], 0, 0, 2],
    [[47, 46], 0, 0, 2],
    [[43], 0, 0, 2],
    [[51], 1, 14, 2],
  ],
  {},
)
const ferry = program(
  [
    [[48, 36], 5, 0, 3],
    [[49, 39], 2, 4, 1],
    [[42, 40, 41], 7, 1, 3],
    [[38], 1, 12, 2],
    [[46, 45, 44, 45, 46], 6, 2, 3, true],
    [[47, 50], 2, 6, 2],
    [[43], 0, 0, 2],
    [[51], 0, 0, 2],
  ],
  { row: 4, velocity: 72, accent: 33, gate: 46 },
)
const glass = program(
  [
    [[36, 48], 3, 0, 3],
    [[37, 38, 49, 39], 3, 5, 3],
    [[40, 41], 0, 0, 2],
    [[39, 45, 39], 2, 7, 2],
    [[44, 46], 0, 0, 2],
    [[47, 46, 45, 44, 50], 5, 2, 4],
    [[43, 42], 2, 0, 2],
    [[51, 50], 1, 15, 1],
  ],
  { row: 5, velocity: 66, accent: 42, gate: 94 },
)

const amber = '#ffc061'
const mint = '#73f6ca'
const coral = '#ff8c70'
const ivory = '#fff0d4'
const ink = '#14201f'
const inset =
  'border:1px solid #081517;border-radius:7px;box-shadow:inset 0 3px 7px #0008,0 1px 0 #ffffff28;background:#0a2024'
const rail = 'display:flex;align-items:center;gap:5px;flex-wrap:wrap;min-width:0'
const legend = 'font:700 11px/1.35 system-ui,sans-serif;letter-spacing:.075em;text-transform:uppercase'
const button = (lit: boolean, hue = amber) =>
  `min-width:0;min-height:36px;padding:4px 3px;border-radius:6px;font:650 12px/1.25 system-ui,sans-serif;
  color:${lit ? ink : ivory};border:1px solid ${lit ? hue : '#496367'};
  box-shadow:inset 0 1px 0 #fffa,0 2px 0 #061317;
  background:linear-gradient(165deg,${lit ? hue + ',color-mix(in srgb,' + hue + ' 83%,#a46c37)' : '#355359,#19353b'})`
const names = [
  'Kick',
  'Snare',
  'Clap',
  'Rim',
  'Tight hat',
  'Open hat',
  'Shaker',
  'Cymbal',
  'Low tom',
  'High tom',
  'Hand drum',
  'Bell',
  'Kick II',
  'Snare II',
  'Blip',
  'Sweep',
]
const keys = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']
const keyName = (n: number) => keys[n % 12]! + (Math.floor(n / 12) - 1)
const sound = (p: Patch, n: number) => (p.voiceKit ? names[wrap(n - 36, 16)]! : keyName(n))

// The preview's note list includes host modulation of velocity and gate.
// Those dials never reorder attacks. Read the selected row's last input,
// looking through the previous loop tail when the first strike is still ahead.
function monitor({ patch: p, tick, length, notes, input }: Face) {
  const source = (p.stepSource ? [...(input ?? [])] : inputHits(p, length)).sort((a, b) => a.at - b.at)
  const rotor = createRotation(p)
  const row = p.row!
  const root = p[pitch(row, 0)]!
  let output = 0
  let last: { at: number; velocity: number; slot: number; note: number | undefined } | undefined
  const now = wrap(tick, length)
  for (const hit of source) {
    const mapped = rotor.strike(hit.note)
    const played = mapped ? notes[output++] : undefined
    if (hit.note !== root) continue
    const at = hit.at > now ? hit.at - length : hit.at
    if (!last || at >= last.at)
      last = {
        at,
        velocity: played?.velocity ?? hit.velocity,
        slot: mapped?.slot ?? -1,
        note: mapped?.note,
      }
  }
  return { root, now, last }
}

function turntable(state: Face, reading: ReturnType<typeof monitor>) {
  const { html, svg, patch: p } = state
  const { root, now, last } = reading
  const row = p.row!
  const size = p['count' + row]!
  const active = last?.slot ?? -1
  const velocity = last?.velocity ?? 0
  const arm = (Math.max(0, active) * 360) / size
  const live = last && now - last.at < 0.42
  const screen = !last ? '—' : last.note === undefined ? 'Cut' : last.note
  const detail = !last
    ? p['mute' + row]
      ? 'Muted'
      : 'No strikes'
    : last.note === undefined
      ? 'Blocked'
      : sound(p, last.note)
  return html`<div style="display:grid;grid-template-columns:minmax(0,1.12fr) minmax(0,1fr);align-items:center;
    gap:6px;min-width:0;padding:5px;${inset};background:radial-gradient(ellipse at 15% 5%,#295155,#0b2124 77%)">
    <svg viewBox="0 0 180 175" role="img" aria-label="Row ${letters[row]} · ${active < 0 ? detail : 'Pitch ' + (active + 1) + ' of ' + size}"
      style="width:100%;max-height:182px;display:block;margin:auto">
      <defs>
        <linearGradient id="spinBrass" x2=".63" y2=".9">
          <stop stop-color="#fff9be"/><stop offset=".28" stop-color="#c98238"/>
          <stop offset=".52" stop-color="#ffda8a"/><stop offset=".87" stop-color="#a56533"/>
          <stop offset="1" stop-color="#f0b264"/>
        </linearGradient>
        <radialGradient id="spinHub" cx=".4" cy=".25" r=".77">
          <stop stop-color="#8eacaa"/><stop offset=".56" stop-color="#385b61"/>
          <stop offset="1" stop-color="#0e2728"/>
        </radialGradient>
      </defs>
      <g transform="translate(90,87)">
        <circle cy="3" r="84" fill="#051016"/>
        <circle r="83" fill="url(#spinBrass)"/>
        <circle r="78" fill="#10272d" stroke="#422617" stroke-width="2"/>
        ${Array.from(
          { length: 60 },
          (_, i) => svg`<path transform="rotate(${i * 6})"
          d=${i % 5 ? 'M0 -76v3' : 'M0 -76v7'} stroke=${i % 5 ? '#86968a' : amber} stroke-width=${i % 5 ? 1 : 2}/>`,
        )}
        <circle r="66" fill="url(#spinHub)" stroke="#07191e" stroke-width="3"/>
        <circle r="62" fill="none" stroke="#d4ead8" opacity=".4" stroke-dasharray="1 3"/>
        ${positions.slice(0, size).map(j => {
          const angle = (Math.PI * 2 * j) / size
          const lit = j === active
          return svg`<g transform="translate(${44 * Math.sin(angle)},${-44 * Math.cos(angle)})">
            <circle cy="2" r="18" fill="#071618"/>
            <circle r="17" fill=${lit ? mint : '#1b3337'} stroke=${lit ? '#effff1' : '#b2caba'} stroke-width="1.5"/>
            <text text-anchor="middle" y="5.5" font-family="monospace" font-weight="bold" font-size="16"
              fill=${lit ? ink : ivory}>${p[pitch(row, j)]}</text>
          </g>`
        })}
        <g transform="rotate(${arm})" opacity=${active < 0 ? 0.35 : 1}>
          <path d="M-10 -5L0 -28L10 -5Z" fill=${coral} stroke="#402b1b" stroke-width="2"/>
          <path d="M-5 -11L0 -25L5 -11Z" fill="#fff1bf"/>
        </g>
        <circle r="17" fill="url(#spinBrass)" stroke="#271c1d" stroke-width="2"/>
        <circle r="12" fill="#FFDB97"/>
        <text y="6" font-size="18" font-family="Georgia,serif" font-weight="bold" fill="#431e18" text-anchor="middle">${letters[row]}</text>
      </g>
    </svg>
    <div style="display:grid;align-content:center;grid-template-columns:minmax(0,1fr);gap:4px;min-width:0;padding-right:3px">
      ${[
        ['In', root],
        ['Vel', velocity || '—'],
        ['Out', screen],
      ].map(
        ([label, value], j) => html`
        <div style="display:flex;align-items:center;flex-wrap:wrap;justify-content:space-between;gap:1px 4px">
          <span style=${legend}>${label}</span>
          <span style="min-width:3.2em;text-align:center;background:#061814;border-radius:4px;
            box-shadow:inset 0 2px 4px #0008,0 1px 1px #fff2;padding:2px 3px;
            color:${j === 2 ? mint : amber};font:bold clamp(15px,4.2cqw,21px)/1.2 monospace">${value}</span>
        </div>`,
      )}
      <div style="height:7px;display:flex;gap:2px" aria-hidden="true">
        ${Array.from(
          { length: 12 },
          (
            _,
            i,
          ) => html`<span style="flex:1;background:${velocity > (i * 127) / 12 ? (i > 9 ? coral : mint) : '#405254'};
          opacity:${live ? 1 : 0.68};border-radius:1px"></span>`,
        )}
      </div>
      <span style="font:700 12px/1.4 system-ui;color:${mint};text-align:right;overflow-wrap:anywhere">${detail}</span>
    </div>
  </div>`
}

function selector({ html, patch: p, change }: Face, now: number) {
  return html`<div role="group" aria-label="Trigger rows" style="display:flex;gap:4px;flex-wrap:wrap">
    ${[0, 4].map(
      start => html`<div style="display:grid;flex:1 1 195px;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px">
      ${rows.slice(start, start + 4).map(i => {
        const note = p[pitch(i, 0)]!
        const on = !!p['rotate' + i]
        const muted = !!p['mute' + i]
        const lit = !muted && stepValue(p, i, Math.floor(now)) && (on || p.pass)
        return html`<button type="button" aria-pressed=${i === p.row}
          aria-label="Edit row ${letters[i]}, trigger ${note}, ${muted ? 'muted' : on ? 'rotating' : p.pass ? 'passing' : 'blocked'}"
          @click=${() => change({ row: i, slot: 0 })}
          style="${button(i === p.row)};font:700 13px/1.2 monospace;min-height:43px">
          ${letters[i]}<span aria-hidden="true" style="display:inline-block;width:7px;height:7px;margin-left:5px;
            background:${lit ? mint : muted ? coral : '#0e292f'};box-shadow:0 0 0 1px #071c20;border-radius:50%"></span>
          <span style="display:block;margin-top:3px;font-size:12px">${note}</span>
        </button>`
      })}
    </div>`,
    )}
  </div>`
}

function toggle({ html, patch: p, change }: Face, key: string, label: string, color = mint) {
  return html`<button type="button" aria-pressed=${!!p[key]} style="${button(!!p[key], color)};flex:1 1 auto"
    @click=${() => change({ [key]: 1 - p[key]! })}>${label}</button>`
}

function editor(state: Face) {
  const { html, patch: p, change } = state
  const row = p.row!
  const count = p['count' + row]!
  const slot = Math.min(count - 1, p.slot!)
  const note = p[pitch(row, slot)]!
  const fill = (direction: -1 | 1) => {
    const edit = chromatic(p, row, direction)
    const title =
      count === 1
        ? 'Choose at least two pitches'
        : !edit
          ? 'The run would leave the MIDI range'
          : 'Fill active pitches from the trigger in semitones'
    return html`<button type="button" title=${title} ?disabled=${!edit}
      @click=${() => edit && change(edit)}
      style="${button(false)};flex:1;opacity:${edit ? 1 : 0.55}">Fill ${direction > 0 ? 'up ↑' : 'down ↓'}</button>`
  }
  const increment = (direction: -1 | 1) => {
    let n = note + direction
    while (n >= 0 && n <= 127 && !available(p, row, slot, n)) n += direction
    const disabled = n < 0 || n > 127
    return html`<button type="button" aria-label=${direction < 0 ? 'Previous available pitch' : 'Next available pitch'}
      ?disabled=${disabled} @click=${() => change(setPitch(p, row, slot, n))}
      style="${button(false)};min-width:35px;font-size:18px;opacity:${disabled ? 0.55 : 1}">${direction < 0 ? '−' : '+'}</button>`
  }
  return html`<div style="display:grid;grid-template-columns:minmax(0,1fr);gap:7px;min-width:0;padding:7px;${inset}">
    <div style="${rail};justify-content:space-between">
      <label style="${rail};${legend}">
        Cycle
        ${choiceMenu(
          html,
          {
            label: `Row ${letters[row]} cycle length`,
            style: 'font:700 14px monospace;background:#152f33',
            min: 1,
            choices: positions.map(j => String(j + 1)),
          },
          count,
          size => change({ ['count' + row]: size, slot: Math.min(slot, size - 1) }),
        )}
      </label>
      ${toggle(state, 'rotate' + row, 'Rotate')}
    </div>
    <div role="group" aria-label="Pitch order" style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px">
      ${positions.map(j => {
        const value = p[pitch(row, j)]!
        return html`<button type="button" style="${button(j === slot)};opacity:${j < count ? 1 : 0.42};font:700 14px/1.3 monospace"
          title=${j < count ? sound(p, value) : 'Extend the cycle to use this pitch'}
          aria-label="Edit ${j ? 'pitch ' + (j + 1) : 'trigger'}, MIDI ${value}"
          ?disabled=${j >= count} aria-pressed=${slot === j} @click=${() => change({ slot: j })}>
          <span style="display:block;font:700 10px/1.2 system-ui">${j ? j + 1 : 'IN'}</span>
          ${j < count ? value : '–'}
        </button>`
      })}
    </div>
    <div style="${rail};justify-content:space-between">
      <span style=${legend}>${slot ? 'Pitch ' + (slot + 1) : 'Trigger'}</span>
      <span style="font:bold 12px monospace;color:${amber}">${keyName(note)}${p.voiceKit ? ' · ' + sound(p, note) : ''}</span>
    </div>
    <div style="display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:4px">
      ${increment(-1)}
      ${rowMenu(
        html,
        {
          label: `Row ${letters[row]} ${slot ? 'pitch ' + (slot + 1) : 'trigger and first pitch'}`,
          style: 'width:100%;height:36px;background:#152f33;padding:4px;font:700 13px monospace',
        },
        Array.from({ length: 128 }, (_, n) => ({
          id: String(n),
          label: n + ' · ' + keyName(n),
          blocked: !available(p, row, slot, n),
        })),
        String(note),
        id => change(setPitch(p, row, slot, Number(id))),
      )}
      ${increment(1)}
    </div>
    <div style=${rail}>${fill(-1)}${fill(1)}</div>
  </div>`
}

function pads(state: Face, now: number) {
  const { html, length, patch: p, change } = state
  const row = p.row!
  const groupCount = Math.ceil(length / 4)
  const cell = (step: number) => {
    const value = stepValue(p, row, step)
    const playing = step === Math.floor(now)
    const name = ['rest', 'hit', 'accent']
    const next = value === 2 ? 0 : value === 1 ? 2 : 1
    return html`<button type="button" aria-label="Step ${step + 1}, ${name[value]}, set ${name[next]}"
      title="Set ${name[next]}" @click=${() => change(setStep(p, row, step, next))}
      style="${button(!!value, value === 2 ? amber : mint)};flex:1;position:relative;
        min-height:38px;font:700 13px/1 monospace;box-shadow:inset 0 1px #fffa,0 2px 0 #030f13;
        border:${playing ? '2px solid #fff' : '1px solid #061a1e'}">
      ${step + 1}
      <span aria-hidden="true" style="position:absolute;bottom:4px;left:25%;width:50%;height:3px;border-radius:2px;
        background:${value === 2 ? '#6f330f' : value === 1 ? '#167864' : '#092223'}"></span>
      ${
        playing
          ? html`<span aria-hidden="true" style="position:absolute;top:2px;left:22%;width:56%;height:3px;
        border-radius:3px;background:#ff7258;box-shadow:0 0 0 1px #33160f"></span>`
          : null
      }
    </button>`
  }
  return html`<div style="display:grid;grid-template-columns:minmax(0,1fr);gap:7px;min-width:0;padding:7px;${inset}">
    <div style="${rail};justify-content:space-between">
      <span style=${legend}>Strikes · ${letters[row]}</span>
      <span style="font:650 11px system-ui"><span style="color:${mint}">Hit</span> ›
        <span style="color:${amber}">Accent</span> › Rest</span>
    </div>
    <div role="group" aria-label="Source strikes" style="display:flex;flex-wrap:wrap;gap:5px;min-width:0">
      ${Array.from({ length: groupCount }, (_, g) => {
        const first = g * 4
        const size = Math.min(4, length - first)
        return html`<div style="display:flex;gap:2px;min-width:0;flex:${size} 1 ${size * 30}px">
          ${Array.from({ length: size }, (_, j) => cell(first + j))}
        </div>`
      })}
    </div>
    <div style=${rail}>
      ${toggle(state, 'mute' + row, 'Mute row', coral)}
      ${toggle(state, 'double' + row, 'Double accents', amber)}
    </div>
  </div>`
}

export function face(state: Face) {
  const { html, change, patch: p } = state
  const reading = monitor(state)
  return html`<section aria-label="Drum rotation console"
    style="display:grid;grid-template-columns:minmax(0,1fr);gap:8px;min-width:0;padding:7px;
      color:${ivory};border:2px solid #a97848;border-radius:10px;font:12px/1.4 system-ui;
      background:linear-gradient(145deg,#346369,#224550 42%,#132e36);
      box-shadow:inset 0 0 0 1px #f5e3ac80,inset 0 -6px 14px #07151970">
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(228px,100%),1fr));gap:8px;align-items:center">
      ${turntable(state, reading)}
      <div style="display:grid;grid-template-columns:minmax(0,1fr);gap:9px;min-width:0">
        ${selector(state, reading.now)}
        <div role="group" aria-label="Unmatched notes" style="${rail};justify-content:space-between">
          <span style=${legend}>Other notes</span>
          ${['Pass', 'Block'].map(
            (label, i) => html`<button type="button" aria-pressed=${p.pass === 1 - i}
            style="${button(p.pass === 1 - i, i ? coral : mint)};flex:1 1 45px"
            @click=${() => change({ pass: 1 - i })}>${label}</button>`,
          )}
        </div>
      </div>
    </div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(235px,100%),1fr));gap:8px">
      ${editor(state)}
      ${pads(state, reading.now)}
    </div>
  </section>`
}

export const generator: Generator = {
  id: 'spinrack',
  title: 'Spin Rack',
  accent: mint,
  help: 'Select a row and tap its steps for hits, accents or rests. Each strike advances one pitch. IN is the trigger and first pitch. With Rotate off, Other notes decides whether strikes pass or stop.',
  linearPads: () => true,
  dials: [...kitDials('Track MIDI'), ...controls.map(d => ({ ...d, value: slipstream[d.key]! }))],
  presets: kitPrograms([
    { name: 'Slipstream', patch: slipstream },
    { name: 'Night ferry', patch: ferry },
    { name: 'Glass beads', patch: glass },
  ]),
  generate,
  face,
}
