import type { Dial, Face, Generator, Hit, Patch } from '@waterfallmusic/sdk/generators/types'

const paths = [
  { title: 'Rows', order: [0, 1, 2, 3, 7, 6, 5, 4, 8, 9, 10, 11, 15, 14, 13, 12] },
  { title: 'Columns', order: [0, 4, 8, 12, 13, 9, 5, 1, 2, 6, 10, 14, 15, 11, 7, 3] },
  { title: 'Diagonal', order: [0, 1, 4, 8, 5, 2, 3, 6, 9, 12, 13, 10, 7, 11, 14, 15] },
  { title: 'Spiral', order: [0, 1, 2, 3, 7, 11, 15, 14, 13, 12, 8, 4, 5, 6, 10, 9] },
  { title: 'Fold', order: [0, 4, 5, 1, 2, 3, 7, 6, 10, 11, 15, 14, 13, 9, 8, 12] },
]
const directions = ['Forward', 'Reverse', 'Bounce']
const layers = [
  { key: 'pitch', label: 'Notes', color: '#ffbd45', min: 0, max: 127 },
  { key: 'gate', label: 'Gates', color: '#43e3f6', min: 0, max: 1 },
  { key: 'velocity', label: 'Velocity', color: '#5eed9b', min: 1, max: 127 },
]
const cells = Array.from({ length: 16 }, (_, i) => i)
const subdivisions = [2, 1, 0.5, 0.25]
const names = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']
const noteName = (note: number) => names[note % 12]! + (Math.floor(note / 12) - 1)

function grid(notes: number[], gateMask: number, accents: number[], settings: Patch): Patch {
  const values: Patch = { rate: 1, length: 72, transpose: 0, layer: 0, selected: 0, seed: 323 }
  for (const { key } of layers) {
    values[key + 'Path'] = 0
    values[key + 'Direction'] = 0
    values[key + 'Count'] = 16
    values[key + 'Offset'] = 0
  }
  for (const i of cells) {
    values['pitch' + i] = notes[i]!
    values['gate' + i] = (gateMask >>> i) & 1
    values['velocity' + i] = accents[i]!
  }
  return { ...values, ...settings }
}

const initial = grid(
  [50, 57, 65, 62, 48, 55, 58, 67, 53, 60, 69, 64, 45, 52, 62, 55],
  0xd7b7,
  [108, 82, 68, 92, 80, 59, 87, 102, 96, 71, 112, 63, 101, 74, 85, 55],
  { pitchPath: 1, velocityPath: 3, velocityCount: 7 },
)

function hidden(key: string, label: string, min: number, max: number): Dial {
  return { key, label, min, max, step: 1, value: initial[key]!, hidden: true }
}

/** Offset chooses the first cell in a circular path. Count crops that rotated
 * path. A bounce turns around without doubling the endpoint. */
function traversal(p: Patch, key: string) {
  const path = paths[p[key + 'Path']!]!.order
  const count = p[key + 'Count']!,
    start = p[key + 'Offset']!
  const route = Array.from({ length: count }, (_, i) => path[(i + start) % 16]!)
  const direction = p[key + 'Direction']
  if (direction === 1) route.reverse()
  const period = direction === 2 && count > 1 ? 2 * count - 2 : count
  function cell(step: number) {
    const pos = step % period
    return route[pos < count ? pos : period - pos]!
  }
  return { cell, route }
}

function generate(p: Patch, length: number): Hit[] {
  const pitch = traversal(p, 'pitch'),
    gate = traversal(p, 'gate'),
    velocity = traversal(p, 'velocity')
  const width = subdivisions[p.rate!]!
  const events: Hit[] = []
  for (let step = 0; step * width < length; step++) {
    if (!p['gate' + gate.cell(step)]) continue
    const at = step * width
    events.push({
      at,
      length: Math.min((width * p.length!) / 100, length - at),
      note: Math.max(0, Math.min(127, p['pitch' + pitch.cell(step)]! + p.transpose!)),
      velocity: p['velocity' + velocity.cell(step)]!,
    })
  }
  return events
}

/** Shuffle just the current layer. Preserve pitch material, hit count and dynamics. */
function shuffle(p: Patch, key: string) {
  let seed = p.seed!
  const values = cells.map(i => p[key + i]!)
  for (let i = 15; i > 0; i--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    const j = Math.floor((seed / 4294967296) * (i + 1))
    const tmp = values[i]!
    values[i] = values[j]!
    values[j] = tmp
  }
  return { seed: seed & 65535, ...Object.fromEntries(values.map((v, i) => [key + i, v])) }
}

function face({ html, svg, patch: p, change, tick, length, notes }: Face) {
  const { key, color, min, max, label } = layers[p.layer!]!
  const selected = p.selected!,
    current = p[key + selected]!
  const { route, cell } = traversal(p, key)
  const width = subdivisions[p.rate!]!
  const phase = Math.max(0, tick % length) / width
  const step = Math.floor(phase),
    progress = phase - step
  const active = cell(step),
    next = (step + 1) * width < length ? cell(step + 1) : cell(0)
  const x = (i: number) => 50 + 100 * (i % 4)
  const y = (i: number) => 50 + 100 * Math.floor(i / 4)
  const format = (v: number) =>
    key === 'pitch' ? noteName(v) : key === 'gate' ? (v ? 'Hit' : 'Rest') : String(v)
  const select = (field: string, title: string, values: string[]) => html`
    <label style="display:grid;gap:4px;min-width:0">${title}
      <select aria-label=${label + ' ' + title} style="width:100%;min-height:36px;padding-inline:4px;background:#192229;color:${color};border:1px solid #455057;border-radius:5px"
        @change=${(e: Event) => change({ [key + field]: (e.target as HTMLSelectElement).selectedIndex })}>
        ${values.map((value, i) => html`<option ?selected=${i === p[key + field]}>${value}</option>`)}
      </select>
    </label>`
  const range = (field: string, title: string, low: number, high: number, text: string) => html`
    <label style="display:grid;gap:1px;flex:1;min-width:0">
      <span style="display:flex;justify-content:space-between;gap:4px">${title}<b style="color:${color}">${text}</b></span>
      <input aria-label=${label + ' ' + title} type="range" min=${low} max=${high}
        style="width:100%;height:30px;accent-color:${color};margin:0" .value=${String(p[field])}
        @input=${(e: Event) => change({ [field]: (e.target as HTMLInputElement).valueAsNumber })}>
    </label>`
  return html`
    <div style="color:#d4dce5;background:#090e13;border:1px solid #3b444b;padding:9px;border-radius:9px;font:12px ui-monospace,monospace">
      <div role="group" aria-label="Edit layer" style="display:grid;grid-template-columns:repeat(3,1fr);gap:5px">
        ${layers.map(
          (l, i) => html`
          <button type="button" aria-pressed=${String(i === p.layer)}
            style="padding:2px;min-height:36px;min-width:0;font:bold 13px system-ui;border:1px solid ${l.color};background:${i === p.layer ? l.color : '#10161c'};color:${i === p.layer ? '#0d161a' : l.color}"
            @click=${() => change({ layer: i })}>${l.label}</button>`,
        )}
      </div>
      <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:9px">
        <div style="position:relative;flex:1 1 250px;height:248px">
          <svg viewBox="0 0 400 400" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%" aria-hidden="true">
            ${route.map((i, n) => svg`<rect x=${x(i) - 40} y=${y(i) - 43} width="80" height="86" rx="9" fill=${color} opacity=${0.2 - n / 130}/>`)}
            <polyline fill="none" stroke=${color} stroke-width="3" stroke-linejoin="round" vector-effect="non-scaling-stroke" opacity=".82"
              points=${route.map(i => x(i) + ',' + y(i)).join(' ')}/>
            <path d="M${x(active)} ${y(active)}L${x(next)} ${y(next)}" stroke="#fff" stroke-width="3" stroke-dasharray="4 3" vector-effect="non-scaling-stroke"/>
            <ellipse cx=${x(active) + (x(next) - x(active)) * progress} cy=${y(active) + (y(next) - y(active)) * progress}
              fill="#fff" rx="5" ry="7"/>
          </svg>
          <div style="position:absolute;inset:0;display:grid;grid-template-columns:repeat(4,1fr);grid-template-rows:repeat(4,1fr);place-items:center">
            ${cells.map(i => {
              const value = p[key + i]!,
                hot = i === active,
                armed = i === selected
              const reading = format(value)
              const action = key === 'gate' ? (value ? 'Set rest' : 'Set hit') : 'Select'
              return html`
                <button type="button" aria-label=${action + ' · ' + label + ' cell ' + (i + 1) + ' · ' + reading}
                  aria-pressed=${String(key === 'gate' ? !!value : armed)}
                  @click=${() => change(key === 'gate' ? { selected: i, [key + i]: 1 - value } : { selected: i })}
                  style="position:relative;width:80%;min-width:0;height:44px;font:bold 14px ui-monospace,monospace;
                    padding:0;border:1px solid ${hot ? color : '#40505e'};border-radius:6px;
                    background:${hot ? color : '#101820'};color:${hot ? '#0a1218' : route.includes(i) ? color : '#98a5ad'};
                    box-shadow:${armed ? 'inset 0 0 0 2px #fff' : 'none'}">
                  ${reading}
                  <span style="position:absolute;bottom:6px;left:8%;background:currentColor;height:3px;opacity:.72;border-radius:2px;width:${(84 * value) / max}%"></span>
                </button>`
            })}
          </div>
        </div>
        <div style="flex:1 1 196px;display:grid;gap:9px;min-width:0">
          <div style="display:flex;justify-content:space-between;color:${color}">
            <b>CELL ${selected + 1}</b><span>${notes.length} hits · ${length} steps</span>
          </div>
          ${
            key === 'gate'
              ? html`<div style="line-height:1.45">${current ? 'Hit' : 'Rest'} · ${route.filter(i => p[key + i]).length} of ${route.length} gates on</div>`
              : range(key + selected, key === 'pitch' ? 'Pitch' : 'Velocity', min, max, format(current))
          }
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
            ${select(
              'Path',
              'Path',
              paths.map(path => path.title),
            )}
            ${select('Direction', 'Direction', directions)}
          </div>
          <div style="display:flex;gap:10px">
            ${range(key + 'Count', 'Cells', 1, 16, String(p[key + 'Count']))}
            ${range(key + 'Offset', 'Offset', 0, 15, String(p[key + 'Offset']))}
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:5px">
            <button type="button" style="padding:4px;min-height:36px" @click=${() => change(shuffle(p, key))}>Shuffle</button>
            <button type="button" style="padding:4px;min-height:36px"
              @click=${() => change(Object.fromEntries(Object.entries(initial).filter(([k]) => k.startsWith(key))))}>Reset layer</button>
          </div>
        </div>
      </div>
    </div>`
}

export const generator: Generator = {
  id: 'meander',
  title: 'Meander',
  accent: '#ffbd45',
  help: 'Three paths across a square grid control pitch, rests and velocity.',
  dials: [
    {
      key: 'rate',
      label: 'Cell rate',
      min: 0,
      max: 3,
      step: 1,
      value: initial.rate!,
      choices: ['1/8', '1/16', '1/32', '1/64'],
    },
    { key: 'length', label: 'Note length', min: 5, max: 100, step: 1, value: initial.length!, unit: '%' },
    {
      key: 'transpose',
      label: 'Transpose',
      min: -24,
      max: 24,
      step: 1,
      value: initial.transpose!,
      unit: ' st',
    },
    hidden('layer', 'Layer', 0, 2),
    hidden('selected', 'Cell', 0, 15),
    hidden('seed', 'Shuffle seed', 0, 65535),
    ...layers.flatMap(({ key, label, min, max }) => [
      hidden(key + 'Path', label + ' path', 0, paths.length - 1),
      hidden(key + 'Direction', label + ' direction', 0, directions.length - 1),
      hidden(key + 'Count', label + ' count', 1, 16),
      hidden(key + 'Offset', label + ' offset', 0, 15),
      ...cells.map(i => hidden(key + i, label + ' ' + (i + 1), min, max)),
    ]),
  ],
  presets: [
    { name: 'Side channels', patch: initial },
    {
      name: 'Glass eddy',
      patch: grid(
        [72, 67, 75, 79, 62, 70, 74, 81, 84, 77, 70, 65, 69, 74, 79, 63],
        0xad6d,
        [97, 62, 71, 58, 79, 90, 56, 65, 88, 66, 83, 75, 97, 65, 63, 115],
        {
          pitchPath: 3,
          pitchDirection: 2,
          pitchCount: 13,
          gatePath: 2,
          gateCount: 9,
          velocityPath: 1,
          rate: 2,
          length: 38,
        },
      ),
    },
    {
      name: 'Underpass',
      patch: grid(
        [38, 45, 38, 41, 48, 33, 43, 36, 38, 50, 48, 36, 33, 41, 38, 45],
        0xe5ed,
        [110, 65, 89, 79, 71, 81, 90, 105, 74, 112, 53, 80, 102, 61, 89, 117],
        {
          pitchPath: 4,
          pitchDirection: 1,
          gatePath: 1,
          gateOffset: 2,
          velocityCount: 5,
          rate: 0,
          length: 96,
        },
      ),
    },
  ],
  generate,
  face,
}
