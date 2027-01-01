import { choiceMenu } from '@waterfallmusic/sdk/choice'
import type { Dial, Face, Generator, Hit, Patch } from '@waterfallmusic/sdk/generators/types'

const tracks = [0, 1, 2, 3, 4, 5]
const banks = ['A', 'B', 'C', 'D']
const colors = ['#ffac4a', '#efc071', '#ffe49b', '#e6925e', '#ffbc82', '#ffdf54']
const periods = [0.5, 2 / 3, 1, 4 / 3, 1.5, 2, 3, 4]
const divisions = ['1/32', '1/16 triplet', '1/16', '1/8 triplet', '1/16 dotted', '1/8', '1/8 dotted', '1/4']
const names = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B']
const pitchName = (note: number) => `${names[note % 12]}${Math.floor(note / 12) - 1}`
const mod = (n: number, size: number) => ((n % size) + size) % size
const maskKey = (bank: number, row: number) => `gate${bank}_${row}`
const cellKey = (row: number, step: number) => `cell${row}_${step}`
const on = (mask: number, step: number) => ((mask >>> step) & 1) === 1
const bit = (mask: number, step: number) => (mask ^ (1 << step)) >>> 0

// Four 32-bit gate maps share an articulation table, so a velocity edit follows every variation.
type Cell = { velocity: number; chance: number; duration: number }
const pack = ({ velocity, chance, duration }: Cell) =>
  velocity - 1 + 127 * (chance + 101 * (duration / 5 - 1))
function cell(p: Patch, row: number, step: number): Cell {
  const v = p[cellKey(row, step)]!
  return {
    velocity: (v % 127) + 1,
    chance: Math.floor(v / 127) % 101,
    duration: (1 + Math.floor(v / 12827)) * 5,
  }
}

function roll(seed: number, row: number, count: number): number {
  let v = Math.imul(seed + 37, 0x1979) ^ Math.imul(row + 3, 0x846ca68b) ^ Math.imul(count + 1, 0x9e3779b1)
  v = Math.imul(v ^ (v >>> 16), 0x7feb352d)
  v = Math.imul(v ^ (v >>> 15), 0x846ca68b)
  return ((v ^ (v >>> 16)) >>> 0) / 4294967296
}

function bankAt(p: Patch, tick: number) {
  if (!p.switchEvery) return p.bank!
  const total = p.w0! + p.w1! + p.w2! + p.w3!
  let x = roll(p.seed!, 7, Math.floor(tick / p.switchEvery)) * total
  for (let i = 0; i < 4; i++) {
    x -= p[`w${i}`]!
    if (x < 0) return i
  }
  return p.bank!
}

// Warp the boundaries, keeping both ends fixed and derivative positive throughout.
function lane(p: Patch, i: number) {
  const size = p[`steps${i}`]!
  const period = periods[p[`rate${i}`]!]!
  const delay = p[`delay${i}`]! / 100
  const bend = p[`bend${i}`]! / 100
  const rotate = p[`rotate${i}`]!
  const at = (n: number) => {
    const u = (n % size) / size
    return (n + delay + size * bend * u * (1 - u)) * period
  }
  const index = (n: number) => mod(n + rotate, size)
  return { size, at, index }
}

function generate(p: Patch, length: number): Hit[] {
  const events: Hit[] = []
  for (const i of tracks) {
    if (p[`mute${i}`]) continue
    const { at, index } = lane(p, i)
    for (let n = 0; at(n) < length - 1e-9; n++) {
      const start = at(n)
      const j = index(n)
      if (!on(p[maskKey(bankAt(p, start), i)]!, j)) continue
      const detail = cell(p, i, j)
      if (roll(p.seed!, i, n) * 100 >= detail.chance) continue
      // In chord mode each lane cycles through the six editable pitches from its own starting degree.
      const voice = p.arp ? mod(i + n, tracks.length) : i
      const note = p[`note${voice}`]! + p.transpose!
      const velocity = Math.min(127, Math.max(1, Math.round((detail.velocity * p[`level${i}`]!) / 100)))
      const duration = ((at(n + 1) - start) * detail.duration * p[`span${i}`]!) / 10000
      events.push({ at: start, length: Math.min(length - start, duration), note, velocity })
    }
  }
  events.sort((a, b) => a.at - b.at || a.note - b.note || b.velocity - a.velocity)
  // One port carries all six lanes. A repeat must release the previous note of that pitch first.
  const previous = new Map<number, Hit>()
  const result: Hit[] = []
  for (const hit of events) {
    const before = previous.get(hit.note)
    if (before && hit.at - before.at < 1e-7) continue
    if (before) before.length = Math.min(before.length, hit.at - before.at)
    previous.set(hit.note, hit)
    result.push(hit)
  }
  return result
}

const rowControls = [
  ['note', 'Pitch', 24, 103],
  ['steps', 'Steps', 2, 32],
  ['rotate', 'Rotate', 0, 31],
  ['delay', 'Delay %', 0, 100],
  ['bend', 'Bend %', -90, 90],
  ['level', 'Level %', 10, 140],
  ['span', 'Length %', 10, 180],
] as const

function hidden(key: string, label: string, value: number, min: number, max: number): Dial {
  return { key, label, min, max, step: 1, value, hidden: true }
}

function pattern(steps: number, pulses: number, offset: number): number {
  let mask = 0
  for (let j = 0; j < steps; j++) if (mod((j + offset) * pulses, steps) < pulses) mask = bit(mask, j)
  return mask
}

const dials: Dial[] = [
  { key: 'transpose', label: 'Transpose', min: -24, max: 24, step: 1, value: 0, unit: ' st' },
  { key: 'seed', label: 'Seed', min: 1, max: 999, step: 1, value: 63 },
  { key: 'switchEvery', label: 'Auto change', min: 0, max: 24, step: 1, value: 0, unit: ' steps' },
  hidden('arp', 'Cycle pitches', 0, 0, 1),
  hidden('bank', 'Gate variation', 0, 0, 3),
  hidden('row', 'Edit lane', 0, 0, 5),
  hidden('step', 'Edit cell', 0, 0, 31),
  hidden('page', 'Edit property', 0, 0, 3),
  ...banks.map((name, b) => hidden(`w${b}`, `Weight ${name}`, 4 - b, 0, 10)),
]

for (const i of tracks) {
  const steps = [16, 8, 7, 12, 5, 16][i]!
  const hits = [4, 2, 2, 3, 1, 2][i]!
  const initial: Patch = {
    note: [36, 43, 51, 55, 62, 67][i]!,
    steps,
    rotate: 0,
    delay: 0,
    bend: 0,
    level: 100 - 6 * i,
    span: 100,
  }
  for (const [key, label, min, max] of rowControls)
    dials.push(hidden(`${key}${i}`, `Lane ${i + 1} ${label}`, initial[key]!, min, max))
  dials.push(hidden(`rate${i}`, 'Division', 2, 0, periods.length - 1), hidden(`mute${i}`, 'Muted', 0, 0, 1))
  for (let b = 0; b < 4; b++) {
    const mask = pattern(steps, hits + (b % 3), i + b * (i + 1))
    dials.push(hidden(maskKey(b, i), 'Gate map', mask, 0, 0xffffffff))
  }
  for (let j = 0; j < 32; j++) {
    const data = pack({
      velocity: j % 4 ? 76 + ((j * 7 + i) % 24) : 114,
      chance: 100,
      duration: i < 2 ? 90 : 60,
    })
    dials.push(hidden(cellKey(i, j), 'Articulation', data, 0, 12827 * 20 - 1))
  }
}

const base: Patch = Object.fromEntries(dials.map(d => [d.key, d.value]))
const kit: Patch = {
  ...base,
  note0: 36,
  note1: 38,
  note2: 42,
  note3: 46,
  note4: 39,
  note5: 45,
  rate2: 0,
  rate4: 3,
  switchEvery: 8,
  bend5: -35,
  delay4: 16,
  seed: 318,
}
const cascade: Patch = {
  ...base,
  arp: 1,
  transpose: 12,
  rate0: 3,
  rate1: 5,
  rate2: 1,
  rate3: 4,
  rate4: 6,
  rate5: 5,
  bend1: -55,
  bend2: 62,
  delay3: 50,
  bank: 1,
}
const bells: Patch = {
  ...base,
  transpose: 12,
  rate0: 5,
  rate2: 4,
  rate3: 7,
  rate4: 5,
  rate5: 3,
  level0: 74,
  bend0: 48,
  bend4: -65,
  span2: 147,
  span3: 167,
  switchEvery: 4,
  seed: 88,
}
for (const i of tracks) {
  for (let j = 0; j < 32; j++) {
    const key = cellKey(i, j)
    bells[key] = pack({ velocity: 78 + ((i * j) % 30), duration: 95, chance: i === 0 ? 100 : 64 })
    kit[key] = pack({ velocity: j % 4 ? 78 : 119, duration: 30, chance: i < 3 ? 100 : 74 })
  }
}

const pages = ['Gate', 'Velocity', 'Chance', 'Duration']
const pad = 'background:#10171b;border:1px solid #394146;border-radius:7px;padding:7px'
const grid = 'display:grid;gap:5px;grid-template-columns:repeat(auto-fit,minmax(110px,1fr))'
const mono = 'font:11px/1.25 ui-monospace,monospace;font-variant-numeric:tabular-nums'
const read = (event: Event) => Number((event.currentTarget as HTMLInputElement).value)
const button = (selected: boolean) =>
  `min-height:32px;min-width:0;padding:3px;font-size:12px;${selected ? 'color:#21190d;background:#ffc263;border-color:#ffc263' : ''}`

function track(state: Face, row: number) {
  const { html, svg, patch: p, change, tick } = state
  const { size, at, index } = lane(p, row)
  let n = 0
  while (at(n + 1) <= tick && n < 64) n++
  const current = tick >= at(0) ? index(n) : -1
  const tag = maskKey(p.bank!, row)
  const mask = p[tag]!
  const selected = p.row === row
  const color = colors[row]!
  const mute = `mute${row}`
  const width = 512 / size
  const step = Math.min(p.step!, size - 1)
  const edit = (j: number, toggle: boolean) => {
    const values: Patch = { row, step: j }
    if (toggle && p.page === 0) values[tag] = bit(mask, j)
    change(values)
  }
  const keys = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
    e.preventDefault()
    e.stopPropagation()
    edit(mod(step + (e.key === 'ArrowRight' ? 1 : -1), size), false)
  }
  const select = (e: MouseEvent) => {
    const box = (e.currentTarget as HTMLElement).getBoundingClientRect()
    const j = Math.floor(((e.clientX - box.left) * size) / box.width)
    edit(e.detail ? Math.max(0, Math.min(size - 1, j)) : step, true)
  }
  const label = pitchName(p[`note${row}`]! + p.transpose!)
  return html`<div style="display:grid;grid-template-columns:43px minmax(0,1fr) 34px;gap:4px;align-items:stretch">
    <button type="button" aria-label=${`Edit lane ${row + 1}, ${label}`} aria-pressed=${selected}
      style=${button(selected)} @click=${() => edit(step, false)}>${label}</button>
    <button type="button" style=${`padding:0;background:#0c1114;min-width:0;border:1px solid ${selected ? color : '#354147'};border-radius:3px;opacity:${p[mute] ? 0.45 : 1}`}
      aria-label=${`Lane ${row + 1}, ${size} steps. Step ${step + 1} ${on(mask, step) ? 'on' : 'off'}`}
      @click=${select} @keydown=${keys}>
      <svg viewBox="0 0 512 32" preserveAspectRatio="none" style="display:block;width:100%;height:32px" aria-hidden="true">
        ${Array.from({ length: size }, (_, j) => {
          const d = cell(p, row, j)
          const active = on(mask, j)
          const v = [d.velocity / 127, d.velocity / 127, d.chance / 100, d.duration / 100][p.page!]!
          const height = 2 + v * 23
          const x = j * width + 1
          const marked = selected && step === j
          return svg`<g>
            <rect x=${x} y="1" width=${width - 2} height="30" rx="2" fill=${j % 4 ? '#1d262b' : '#303b40'}/>
            <rect x=${x} y=${27 - height} width=${width - 2} height=${height} rx="1.5"
              fill=${color} fill-opacity=${active ? 0.55 + d.chance * 0.0045 : p.page ? 0.18 : 0}/>
            ${active ? svg`<rect x=${x} y="28" height="2" width=${((width - 2) * d.duration) / 100} fill="#ffe3b3"/>` : ''}
            ${marked ? svg`<rect x=${x} y="1" width=${width - 2} height="30" fill="none" stroke="#ffdf95" stroke-width="2" vector-effect="non-scaling-stroke"/>` : ''}
            ${
              j === current
                ? svg`<rect x=${x} y="0" width=${width - 2} height="32" fill="#fff" fill-opacity=".25"/>
              <rect x=${x} y="0" width=${width - 2} height="4" fill="#fff"/>`
                : ''
            }
          </g>`
        })}
      </svg>
    </button>
    <button type="button" style=${button(!!p[mute])} aria-pressed=${!!p[mute]}
      aria-label=${`${p[mute] ? 'Unmute' : 'Mute'} lane ${row + 1}`} title=${`${p[mute] ? 'Unmute' : 'Mute'} lane ${row + 1}`}
      @click=${() => change({ [mute]: 1 - p[mute]! })}>${p[mute] ? 'Off' : size}</button>
  </div>`
}

function slider(
  html: Face['html'],
  name: string,
  now: number,
  min: number,
  max: number,
  step: number,
  set: (v: number) => void,
) {
  return html`<label style=${`${mono};display:grid;min-width:0;color:#cbd6de`}>
    <span>${name} <b style="color:#ffd393">${now}</b></span>
    <input type="range" min=${min} max=${max} step=${step} .value=${String(now)} aria-label=${name}
      style="width:100%;height:25px;margin:0;min-width:0;accent-color:#ffb04c"
      @input=${(e: Event) => set(read(e))}/>
  </label>`
}

function face(state: Face) {
  const { html, patch: p, tick, change, notes } = state
  const row = p.row!
  const size = p[`steps${row}`]!
  const step = Math.min(size - 1, p.step!)
  const data = cell(p, row, step)
  const mask = maskKey(p.bank!, row)
  const playing = bankAt(p, tick)
  const cellTag = cellKey(row, step)
  const page = p.page!
  const stepButton = (selected: boolean) => button(selected) + ';min-width:36px;min-height:36px'
  const scatter = () => {
    const seed = (p.seed! % 999) + 1
    let gates = p[mask]!
    const edits: Patch = { seed }
    for (let j = 0; j < size; j++) {
      const r = roll(seed, row, j)
      if (page === 0) {
        if ((j === 0 || r < 0.38) !== on(gates, j)) gates = bit(gates, j)
      } else {
        const detail = cell(p, row, j)
        if (page === 1) detail.velocity = 48 + Math.floor(80 * r)
        if (page === 2) detail.chance = 30 + Math.floor(71 * r)
        if (page === 3) detail.duration = 5 + Math.floor(20 * r) * 5
        edits[cellKey(row, j)] = pack(detail)
      }
    }
    if (page === 0) edits[mask] = gates
    change(edits)
  }
  return html`<div style="display:grid;gap:7px;min-width:0;font-size:12px">
    <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:3px;flex:1">
        ${['Riff', 'Arp'].map(
          (name, i) => html`<button type="button" style=${button(p.arp === i)}
          aria-pressed=${p.arp === i} @click=${() => change({ arp: i })}>${name}</button>`,
        )}
      </div>
      <span style=${`${mono};color:#ffcc87`}>${notes.length} notes · ${banks[playing]}</span>
    </div>
    <div style="display:grid;gap:4px;grid-template-columns:repeat(4,minmax(0,1fr))">
      ${pages.map(
        (name, i) => html`<button type="button" style=${button(page === i)} aria-pressed=${page === i}
        @click=${() => change({ page: i })}>${name}</button>`,
      )}
    </div>
    <div style="display:grid;gap:4px">${tracks.map(i => track(state, i))}</div>
    <div style=${pad}>
      <div style="display:flex;align-items:center;gap:4px;flex-wrap:wrap">
        <strong style="color:#ffc06c;flex:3 0 auto;white-space:nowrap">Lane ${row + 1} · ${step + 1}/${size}</strong>
        <button type="button" style=${stepButton(false)} aria-label="Previous step" @click=${() => change({ step: mod(step - 1, size) })}>◀</button>
        <button type="button" style=${stepButton(on(p[mask]!, step))} aria-pressed=${on(p[mask]!, step)}
          @click=${() => change({ [mask]: bit(p[mask]!, step) })}>${on(p[mask]!, step) ? 'On' : 'Off'}</button>
        <button type="button" style=${stepButton(false)} aria-label="Next step" @click=${() => change({ step: mod(step + 1, size) })}>▶</button>
        <button type="button" style="${button(false)};flex:1 0 104px;min-height:36px" @click=${scatter}>Scatter ${pages[page]}</button>
      </div>
      <div style=${`${grid};margin-top:6px`}>
        ${slider(html, 'Velocity', data.velocity, 1, 127, 1, velocity => change({ [cellTag]: pack({ ...data, velocity }) }))}
        ${slider(html, 'Chance %', data.chance, 0, 100, 1, chance => change({ [cellTag]: pack({ ...data, chance }) }))}
        ${slider(html, 'Duration %', data.duration, 5, 100, 5, duration => change({ [cellTag]: pack({ ...data, duration }) }))}
      </div>
    </div>
    <div style=${`${pad};${grid}`}>
      ${rowControls.map(([base, name, min, max]) => {
        const key = `${base}${row}`
        return slider(html, name, p[key]!, min, max, 1, v => change({ [key]: v }))
      })}
      <label style=${mono}>Division
        ${choiceMenu(
          html,
          {
            label: 'Division',
            style:
              'display:block;width:100%;min-height:34px;padding-inline:3px;background:#202932;color:#fff',
            choices: divisions.map(String),
          },
          p['rate' + row]!,
          n => change({ ['rate' + row]: n }),
        )}
      </label>
    </div>
    <div style=${pad}>
      <div style=${`${mono};margin-bottom:6px`}>Bank ${banks[p.bank!]} · ${p.switchEvery ? `Weighted · ${p.switchEvery} steps` : 'Manual'}</div>
      <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px">
        ${banks.map(
          (name, i) => html`<div style="display:grid;gap:4px;min-width:0">
          <button type="button" style=${button(p.bank === i)} aria-label=${`Edit bank ${name}`}
            aria-pressed=${p.bank === i} @click=${() => change({ bank: i })}>${name}${playing === i ? ' •' : ''}</button>
          ${slider(html, `${name} wt`, p[`w${i}`]!, 0, 10, 1, v => change({ [`w${i}`]: v }))}
        </div>`,
        )}
      </div>
    </div>
  </div>`
}

export const generator: Generator = {
  id: 'hexaflow',
  title: 'Hexaflow',
  help: 'Six independent lanes share four weighted gate patterns for riffs and arpeggios.',
  accent: '#ffb04c',
  dials,
  presets: [
    { name: 'Crossing lights', patch: base },
    { name: 'Six strings', patch: cascade },
    { name: 'Percussion relay', patch: kit },
    { name: 'Glancing bells', patch: bells },
  ],
  generate,
  keys: (p, length, keys) => {
    const chord = { ...p }
    for (const i of tracks) chord[`note${i}`] = keys[i % keys.length]!
    return generate(chord, length)
  },
  face,
}
