import type { Dial, Face, Generator, Hit, Patch } from '@waterfallmusic/sdk/generators/types'

const stages = Array.from({ length: 16 }, (_, i) => i + 1)
const slots = stages.slice(0, 8)
const grids = [0.5, 1, 2, 4]
const modes = ['Hold', 'Repeat', 'Once', 'Rest']
const targets = ['Gate %', 'Pitch', 'Velocity', 'Off']
const brass = '#ffce75'
const mint = '#85f4cc'
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))
const pad = (n: number) => String(n).padStart(2, '0')

function dial(key: string, label: string, min: number, max: number, value: number, unit = ''): Dial {
  return { key, label, min, max, value, unit, step: 1 }
}

const controls: Dial[] = [
  dial('first', 'Range start', 1, 16, 1),
  dial('count', 'Stages', 1, 16, 16),
  { ...dial('direction', 'Travel', 0, 3, 0), choices: ['Forward', 'Reverse', 'Bounce', 'Shuffle'] },
  { ...dial('grid', 'Pulse grid', 0, 3, 0), choices: ['1/32', '1/16', '1/8', '1/4'] },
  dial('transpose', 'Transpose', -24, 24, 0, ' st'),
  dial('gate', 'Gate', 5, 100, 82, '%'),
  { ...dial('target', 'Aux destination', 0, 3, 0), choices: targets },
  dial('seed', 'Shuffle seed', 1, 128, 17),
]
const bounds = Object.fromEntries(controls.map(d => [d.key, d]))

// A row edits one stage. Duration always counts pulses, including silent ones.
const rows = stages.map(n => {
  const i = n - 1
  return [
    dial('pitch', 'Pitch', 0, 127, 48 + [0, 7, 12, 3, 10][i % 5]!),
    dial('pulses', 'Pulses', 1, 8, [3, 2, 1, 2, 3, 1, 2, 2][i % 8]!),
    dial('mode', 'Mode', 0, 3, [0, 1, 2, 0, 1, 3, 0, 2][i % 8]!),
    dial('every', 'Repeat every', 1, 8, i % 8 === 4 ? 2 : 1),
    dial('velocity', 'Velocity', 1, 127, 114 - (i % 4) * 11),
    dial('aux', 'Aux', -24, 24, [12, -18, -6, 7][i % 4]!),
  ].map(d => ({ ...d, hidden: true, key: d.key + n, label: 'Stage ' + n + ' ' + d.label }))
})

// Each card stores one integer per row, with zero reserved for an empty card.
// Keep row order, dial order and bounds stable when reading saved cards.
// Use each dial's exact range as its radix. Even the control row fits in 34 bits.
const records = [controls, ...rows]
const size = (d: Dial) => d.max - d.min + 1
const cardKey = (slot: number, row: number) => 'card' + slot + '_' + row
const dials: Dial[] = [
  ...records.flat(),
  { ...dial('edit', 'Edit stage', 1, 16, 1), hidden: true },
  { ...dial('slot', 'Memory card', 1, 8, 1), hidden: true },
  ...slots.flatMap(slot =>
    records.map((record, row) => ({
      ...dial(
        cardKey(slot, row),
        'Card ' + slot + ' row ' + row,
        0,
        record.reduce((a, d) => a * size(d), 1),
        0,
      ),
      hidden: true,
    })),
  ),
]
const defaults: Patch = Object.fromEntries(dials.map(d => [d.key, d.value]))

function read(p: Patch, d: Dial): number {
  const value = p[d.key]!
  return Number.isFinite(value) ? clamp(Math.round(value), d.min, d.max) : d.value
}

/** Return only the patch edits needed to store or recall a complete phrase. */
export function storePhrase(p: Patch, slot: number): Patch {
  if (!slots.includes(slot)) throw RangeError('Choose memory card 1 to 8')
  return Object.fromEntries(
    records.map((record, row) => [
      cardKey(slot, row),
      1 + record.reduce((a, d) => a * size(d) + read(p, d) - d.min, 0),
    ]),
  )
}

export function recallPhrase(p: Patch, slot: number): Patch | undefined {
  if (!slots.includes(slot)) return
  const edits: Patch = {}
  for (const [row, record] of records.entries()) {
    let value = (p[cardKey(slot, row)] ?? 0) - 1
    if (!Number.isSafeInteger(value) || value < 0) return
    for (let j = record.length - 1; j >= 0; j--) {
      const d = record[j]!
      edits[d.key] = (value % size(d)) + d.min
      value = Math.floor(value / size(d))
    }
    if (value) return
  }
  return edits
}

export function stageOrder(p: Patch): number[] {
  const start = read(p, bounds.first!) - 1
  const order = Array.from({ length: read(p, bounds.count!) }, (_, i) => ((start + i) % 16) + 1)
  if (p.direction === 1) order.reverse()
  if (p.direction === 2) order.push(...order.slice(1, -1).reverse())
  if (p.direction === 3) {
    // Spread nearby seeds before drawing, even when there are only two stages.
    let seed = Math.imul(read(p, bounds.seed!), 0x9e3779b9)
    for (let i = order.length - 1; i > 0; i--) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      const j = Math.floor((seed / 4294967296) * (i + 1))
      const temp = order[i]!
      order[i] = order[j]!
      order[j] = temp
    }
  }
  return order
}

export interface Visit {
  stage: number
  at: number
  end: number
  pulse: number
  pulses: number
  mode: number
  every: number
  gate: number
  note: number
  velocity: number
}

/** Expand the itinerary once for both the playhead and the MIDI source. */
export function stageVisits(input: Patch, length: number): Visit[] {
  if (!Number.isFinite(length) || length <= 0) return []
  const stop = Math.min(length, 24)
  const p: Patch = {}
  for (const row of records) for (const d of row) p[d.key] = read(input, d)
  const order = stageOrder(p)
  const pulse = grids[p.grid!]!
  const visits: Visit[] = []
  for (let at = 0; at < stop; ) {
    const stage = order[visits.length % order.length]!
    const pulses = p['pulses' + stage]!
    const aux = p['aux' + stage]!
    const end = Math.min(stop, at + pulses * pulse)
    visits.push({
      stage,
      at,
      end,
      pulse,
      pulses,
      mode: p['mode' + stage]!,
      every: p['every' + stage]!,
      gate: clamp(p.gate! + (p.target === 0 ? aux : 0), 5, 100) / 100,
      note: clamp(p['pitch' + stage]! + p.transpose! + (p.target === 1 ? aux : 0), 0, 127),
      velocity: clamp(p['velocity' + stage]! + (p.target === 2 ? aux : 0), 1, 127),
    })
    at = end
  }
  return visits
}

export function generate(p: Patch, length: number): Hit[] {
  const hits: Hit[] = []
  for (const v of stageVisits(p, length)) {
    if (v.mode === 3) continue
    // Hold carries the gate through all but the final pulse. Once and Repeat
    // gate each attack independently, even if the next pulse is silent.
    const stride = v.mode === 1 ? v.every : v.pulses
    const duration = v.pulse * ((v.mode === 0 ? v.pulses - 1 : 0) + v.gate)
    for (let at = v.at; at < v.end; at += stride * v.pulse) {
      hits.push({ at, note: v.note, velocity: v.velocity, length: Math.min(duration, v.end - at) })
    }
  }
  return hits
}

function program(name: string, global: Patch, intervals: number[], durations: number[], gates: number[]) {
  const patch = { ...defaults, ...global }
  stages.forEach((n, i) => {
    patch['pitch' + n] = 48 + intervals[i % intervals.length]!
    patch['pulses' + n] = durations[i % durations.length]!
    patch['mode' + n] = gates[i % gates.length]!
    patch['aux' + n] = [0, 7, -5, 12][i % 4]!
    patch['every' + n] = i % 3 === 1 ? 2 : 1
  })
  return { name, patch }
}

function pitchName(note: number) {
  return (
    ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'][note % 12]! +
    (Math.floor(note / 12) - 1)
  )
}

function panorama({ html, svg }: Face, phase: number, lit: boolean) {
  const car = 166 + phase * 413
  const glow = lit ? '#ffda74' : '#407174'
  return html`
    <svg viewBox="0 0 620 106" aria-hidden="true" width="100%"
      style="display:block;background:linear-gradient(#194252,#62959b 64%,#ffbd8d);border-radius:5px 5px 0 0">
      <circle cx="487" cy="40" r="29" fill="#ffc693"/>
      <circle cx="487" cy="40" r="24" fill="#ffe5af"/>
      <path d="M0 50l42-25 37 20 30-10 55 35 33-20 19 8 72-46 54 38 20-5 57 22 37-21 28 3 49-21 87 46v32H0Z"
        fill="#4e7885"/>
      <path d="M217 58l71-46 54 38-33-11-3 8-20-21-26 25 4-13-20 16-3-6Z
          M484 49l49-21 44 23-31-7 3 9-17-14-13 12 4-10Z" fill="#d4eeec"/>
      <path d="M0 80L80 52l71 23 52-11 65 25 43-20 17 3 57-47 49 36 21-4 58 23 107-31v57H0Z" fill="#285666"/>
      <path d="M328 72l57-47 49 36-22-6 4 13-27-25-6 13-3-9-34 24 10-13Z" fill="#eff3e3"/>
      <path d="M0 84q82-21 191-2t199-3 230 5v22H0Z" fill="#b2d7d7"/>
      ${[14, 29, 54, 167, 195, 463, 488, 520, 582, 612].map(
        (x, i) => svg`
        <g transform="translate(${x} ${96 + (i % 3) * 4}) scale(${0.55 + ((i * 7) % 5) / 7})">
          <path d="M0 0v-27" stroke="#431c17" stroke-width="5"/>
          <path d="M0-63l-11 21 6-2-10 20 7-2-11 20 19-4 19 4-11-20 7 2-10-20 6 2Z" fill="#103936"/>
          <path d="M0-63l-11 21 10-9 8 3Z M-5-44l-10 20 14-12 11 3Z" fill="#e6f5ed"/>
        </g>`,
      )}
      <g transform="translate(39 12)">
        <path d="M16 83V47l46-34 46 34v36Z" fill="#a95c36" stroke="#3c2118" stroke-width="3"/>
        <path d="M16 53h92M16 62h92M16 72h92M16 81h92" stroke="#673324" stroke-width="2"/>
        <path d="M84 29V9h12v28" fill="#53261b"/>
        <path d="M3 52L62 8l59 44" stroke="#581e18" stroke-width="12" fill="none"/>
        <path d="M3 46L62 2l59 44" fill="none" stroke="#f4fff0" stroke-width="9" stroke-linecap="round"/>
        <path d="M13 54l49-37 49 37" fill="none" stroke="#ffb657" stroke-width="3" stroke-dasharray="4 4"/>
        <path d="M52 85V58h20v27" fill="#482b20" stroke="#ffcd7c" stroke-width="2"/>
        <circle cx="67" cy="73" r="1.8" fill="#f9df91"/>
        ${[23, 81].map(
          x => svg`
          <rect x=${x} y="53" width="20" height="18" fill=${glow} stroke="#3b2720" stroke-width="3"/>
          <path d="M${x} 62h20m-10-9v18" stroke="#3b2720" stroke-width="2"/>`,
        )}
        <circle cx="62" cy="39" r="8" fill=${glow} stroke="#4c2413" stroke-width="3"/>
      </g>
      <path d="M0 102q145-25 241-3t244-3q58-9 135 0v10H0Z" fill="#edf3dd"/>
      <path d="M133 96l4-52 4 52m-12-52h16M592 91l5-82 5 82m-14-82h19" fill="none" stroke="#132d35" stroke-width="3"/>
      <path d="M0 54L620 7" stroke="#192936" stroke-width="2"/>
      <g transform="translate(${car} ${54 - (car * 47) / 620})" stroke="#321d18" stroke-width="2">
        <path d="M-6 0h12M0 0v11" stroke-width="4"/>
        <path d="M-16 10h32l6 17-4 13h-36l-4-13Z" fill="#e14b33"/>
        <path d="M-13 13h26l4 13h-34Z" fill=${glow}/>
        <path d="M0 13v13"/>
        <path d="M-15 32h30" stroke="#ffe8ad" stroke-width="3"/>
      </g>
    </svg>
  `
}

function indicator(
  { html, svg, change, patch: p }: Face,
  n: number,
  visit: Visit,
  beat: number,
  reached: boolean,
) {
  const pitch = pitchName(p['pitch' + n]!)
  const pulses = p['pulses' + n]!
  const mode = p['mode' + n]!
  const every = p['every' + n]!
  const active = visit.stage === n
  const selected = n === p.edit
  const label =
    'Edit stage ' +
    n +
    ', ' +
    pitch +
    ', ' +
    modes[mode] +
    ', ' +
    pulses +
    ' pulses' +
    (mode === 1 ? ', repeat every ' + every : '') +
    (reached ? '' : ', outside this loop')
  const ink = [mint, '#ffb182', '#ffe8b3', '#bdc8d2'][mode]!
  const rim = selected ? '#fff4c0' : active ? mint : '#7f5832'
  return html`
    <button type="button" aria-pressed=${selected} title=${label} aria-label=${label} @click=${() => change({ edit: n })}
      style="padding:2px;display:grid;gap:2px;justify-items:stretch;align-items:center;line-height:1;
        background:${selected ? '#9c402b' : active ? '#14584c' : '#251b17'};color:#fff4d1;
        border:2px solid ${rim};border-radius:6px;box-shadow:0 2px 2px #190e0a,inset 0 1px #ffffff32;
        opacity:${reached || selected ? 1 : 0.7};min-width:0">
      <span style="position:relative;border-radius:2px;color:#381d0e;letter-spacing:1px;font:bold 13px/16px monospace;
        background:linear-gradient(113deg,#b47e3b,#ffe6a2 28%,#e2b468 55%,#ffdf90 78%,#bd8742)">
        ${pad(n)}
        <span style="position:absolute;right:3px;top:5px;width:6px;height:6px;border-radius:50%;background:${active ? '#be3013' : '#57301f'};
          box-shadow:${active ? '0 0 0 2px #fff5a8,0 0 7px #ffe471' : 'inset 0 1px 2px #220f08'}"></span>
      </span>
      <span style="display:block;position:relative;font:700 16px/23px monospace;border-radius:2px;background:
        linear-gradient(#403c35,#2a2a25 49%,#080808 50%,#1a1916 55%,#2a271e);box-shadow:inset 0 0 3px #080705">
        ${pitch}
        <span style="position:absolute;inset:48% 0 auto;height:1px;border-inline:4px solid #bc944d"></span>
      </span>
      <span style="display:flex;gap:2px;justify-content:space-evenly;font:bold clamp(10px,4.2cqi,11px)/14px Arial,sans-serif;color:${ink}">
        <span>${modes[mode]}</span><span>${pulses}</span>
      </span>
      <svg aria-hidden="true" width="100%" height="7" viewBox="0 0 48 7" preserveAspectRatio="none">
        ${slots.map(i => {
          const hit = mode === 0 || (mode === 1 ? (i - 1) % every === 0 : mode === 2 && i === 1)
          const color = hit ? ink : '#78645b'
          return svg`<rect x=${(i - 1) * 6} y="1" width="5" height="5" rx="1"
            opacity=${i > pulses ? 0.2 : 1} fill=${active && i === beat ? '#ffffff' : color}/>`
        })}
      </svg>
    </button>
  `
}

const selector =
  'background:#1e2b29;color:#fff1c6;border:1px solid #987344;min-width:0;padding:4px;font-size:13px'
const keycap =
  'border:1px solid #b28b56;border-radius:5px;color:#3d2110;font-size:13px;font-weight:700;padding:4px 7px;' +
  'background:linear-gradient(#ffecb5,#d9a558);box-shadow:inset 0 1px #fff3cc,0 2px #55351f'
const numberFrom = (e: Event) => Number((e.currentTarget as HTMLInputElement | HTMLSelectElement).value)

function editor({ html, patch: p, change }: Face, selected: Visit | undefined) {
  const n = p.edit!
  const mode = p['mode' + n]!
  const pitch = p['pitch' + n]!
  const choices = (key: string, label: string, values: string[], min: number, disabled = false) => html`
    <label style="min-width:0;display:grid;gap:3px;color:${disabled ? '#b6c6bb' : 'inherit'}">
      ${disabled ? 'Repeat only' : label}
      <select aria-label=${'Stage ' + n + ' ' + label} style=${selector} ?disabled=${disabled}
        title=${disabled ? 'Repeat mode only' : label}
        @change=${(e: Event) => change({ [key + n]: numberFrom(e) })}>
        ${values.map((v, i) => html`<option value=${i + min} ?selected=${p[key + n] === i + min}>${v}</option>`)}
      </select>
    </label>
  `
  const slider = (key: string, label: string, low: number, high: number) => html`
    <label style="display:grid;min-width:0;align-content:center">
      <span style="display:flex;justify-content:space-between;align-items:baseline;flex-wrap:wrap">
        ${label} <output style="color:${mint};font:bold 13px monospace">${p[key + n]}</output>
      </span>
      <input type="range" aria-label=${'Stage ' + n + ' ' + key} min=${low} max=${high} step="1"
        aria-valuetext=${key === 'pitch' ? pitchName(pitch) + ', MIDI ' + pitch : String(p[key + n])}
        .value=${String(p[key + n])} style="width:100%;margin:0;height:26px;accent-color:${brass}"
        @input=${(e: Event) => change({ [key + n]: numberFrom(e) })}>
    </label>
  `
  const step = (offset: number) => html`
    <button type="button" style="${keycap};font-size:18px;min-width:36px"
      aria-label=${'Stage ' + n + (offset < 0 ? ' lower' : ' raise') + ' pitch by one semitone'}
      ?disabled=${pitch + offset < 0 || pitch + offset > 127}
      @click=${() => change({ ['pitch' + n]: pitch + offset })}>${offset < 0 ? '−' : '+'}</button>
  `
  const detail = !selected
    ? 'Outside this loop'
    : mode === 3
      ? 'Rest for ' + selected.pulses + (selected.pulses === 1 ? ' pulse' : ' pulses')
      : 'Out ' +
        pitchName(selected.note) +
        ' · Vel ' +
        selected.velocity +
        ' · ' +
        Math.round(selected.gate * 100) +
        '%'
  return html`
    <div style="display:grid;gap:5px;padding:7px 8px;background:linear-gradient(100deg,#163a34,#122320);
      border:1px solid #d5ae70;border-radius:6px;box-shadow:inset 0 1px 5px #0b100b">
      <div style="display:flex;align-items:center;gap:2px 6px;justify-content:space-between;flex-wrap:wrap">
        <strong style="font:bold 13px monospace;color:${brass}">STAGE ${pad(n)}</strong>
        <span style="color:${selected ? mint : '#ffb085'};font-size:12px">${detail}</span>
      </div>
      <div style="display:grid;gap:6px;grid-template-columns:repeat(auto-fit,minmax(min(100%,205px),1fr));align-items:center">
        <div style="display:grid;grid-template-columns:minmax(74px,1.1fr) minmax(44px,.75fr) minmax(78px,1.15fr);gap:4px">
          ${choices('mode', 'Gate mode', modes, 0)}
          ${choices('pulses', 'Pulses', slots.map(String), 1)}
          ${choices(
            'every',
            'Repeat every',
            slots.map(i => i + (i === 1 ? ' pulse' : ' pulses')),
            1,
            mode !== 1,
          )}
        </div>
        <div style="display:grid;align-items:center;grid-template-columns:auto minmax(0,1fr) auto;gap:8px">
          ${step(-1)} ${slider('pitch', 'Pitch ' + pitchName(pitch), 0, 127)} ${step(1)}
        </div>
      </div>
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px">
        ${slider('velocity', 'Velocity', 1, 127)}
        ${slider('aux', 'Aux · ' + targets[p.target!]!, -24, 24)}
      </div>
    </div>
  `
}

function memory({ html, patch: p, change }: Face) {
  const slot = p.slot!
  const stored = recallPhrase(p, slot)
  const same = !!stored && Object.entries(stored).every(([key, value]) => p[key] === value)
  return html`
    <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap">
      <select style="${selector};flex:1 1 96px" aria-label="Phrase memory"
        @change=${(e: Event) => change({ slot: numberFrom(e) })}>
        ${slots.map(
          i => html`<option value=${i} ?selected=${slot === i}>
          Card ${i} · ${p[cardKey(i, 0)] ? 'saved' : 'empty'}
        </option>`,
        )}
      </select>
      <button type="button" style="${keycap};opacity:${same ? 0.65 : 1}" ?disabled=${same}
        title=${same ? 'Card matches' : 'Store on card ' + slot}
        @click=${() => change(storePhrase(p, slot))}>${stored ? 'Replace' : 'Store'}</button>
      <button type="button" style="${keycap};opacity:${same || !stored ? 0.65 : 1}" ?disabled=${same || !stored}
        title=${same ? 'Card matches' : stored ? 'Recall card ' + slot : 'Empty card'}
        @click=${() => stored && change(stored)}>Recall</button>
    </div>
    <span style="font-size:12px;padding:0 2px;text-shadow:0 1px #211108">
      Cards clear on reset or factory patch change.
    </span>
  `
}

function face(state: Face) {
  const { html, tick, length, notes, patch: p } = state
  const visits = stageVisits(p, length)
  const position = ((tick % length) + length) % length
  const visit = visits.find(v => v.at <= position && position < v.end) ?? visits[0]!
  const beat = Math.floor((position - visit.at) / visit.pulse) + 1
  const hit = notes.find(h => h.at <= position && position < h.at + h.length)
  const reached = new Set(visits.map(v => v.stage))
  return html`
    <div style="display:grid;grid-template-columns:minmax(0,1fr);gap:7px;padding:7px;border-radius:9px;border:1px solid #e6b779;
      box-shadow:inset 0 1px 2px #fedb9c,inset 0 -3px 3px #341605;
      background:repeating-radial-gradient(ellipse 80% 9% at 5% 42%,#3c170f33 1px,transparent 3px 7px),
        linear-gradient(130deg,#663523,#a16037 38%,#6a341f 65%,#472418);
      color:#fff3dc;font:12px/1.3 system-ui,sans-serif">
      <div style="border:2px solid #39241a;box-shadow:0 1px #e8b271;border-radius:6px">
        ${panorama(state, position / length, !!hit)}
        <div style="background:#102725;padding:5px 6px;display:flex;justify-content:space-between;flex-wrap:wrap;
          color:${brass};font:bold 12px/15px monospace;gap:2px 6px">
          <span>Stage ${pad(visit.stage)}</span>
          <span>Pulse ${beat}/${visit.pulses}</span>
          <span style="color:${mint}">MIDI ${hit?.note ?? '–'}</span>
        </div>
      </div>
      <div role="group" aria-label="Stage selection"
        style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,max(34%,218px)),1fr));gap:5px">
        ${[0, 4, 8, 12].map(
          start => html`
          <div style="container-type:inline-size;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px">
            ${stages.slice(start, start + 4).map(n => indicator(state, n, visit, beat, reached.has(n)))}
          </div>`,
        )}
      </div>
      ${editor(
        state,
        visits.find(v => v.stage === p.edit),
      )}
      ${memory(state)}
    </div>
  `
}

export const generator: Generator = {
  id: 'lockstep',
  title: 'Lockstep Lodge',
  help: 'Choose a brass number to edit. Pulses set time at each stage. Hold sustains, Repeat retriggers, Once strikes on entry and Rest waits. Aux offsets the chosen control at each stage.',
  accent: brass,
  dials,
  presets: [
    program(
      'Switchbacks',
      { grid: 1, count: 5, direction: 2, target: 2 },
      [0, 4, 7, 12],
      [1, 3, 2],
      [1, 1, 0, 2],
    ),
    program(
      'Night train',
      { grid: 1, count: 8, direction: 1, transpose: -12, gate: 54, target: 1 },
      [0, 0, 7, 0],
      [2, 1, 2, 3],
      [0, 3, 1, 1],
    ),
    program(
      'Snowdrift',
      { count: 11, direction: 3, gate: 96, transpose: 12, seed: 63 },
      [0, 3, 5, 10],
      [5, 3, 1],
      [0, 2, 1, 3, 0],
    ),
  ],
  generate,
  face,
}
