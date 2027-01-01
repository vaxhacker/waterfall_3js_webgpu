import type { Dial, Face, Generator, Hit, Patch } from '@waterfallmusic/sdk/generators/types'

const colors = ['#81f1e9', '#ffbc80']
const voicings = [
  [0, 7, 12, 19, 24, 31],
  [0, 2, 7, 12, 14, 19],
  [0, 3, 7, 10, 14, 19],
  [0, 4, 7, 9, 14, 19],
]
const orders = [
  [0, 1, 2, 3, 4, 5],
  [5, 4, 3, 2, 1, 0],
  [0, 5, 1, 4, 2, 3],
  [0, 2, 4, 5, 3, 1],
]
const dials = [
  { key: 'cycleA', label: 'Cycle A', min: 1, max: 16, step: 1, value: 4 },
  { key: 'cycleB', label: 'Cycle B', min: 1, max: 16, step: 1, value: 3 },
  { key: 'layers', label: 'Layers', min: 1, max: 6, step: 1, value: 5 },
  { key: 'drift', label: 'Vary stride', min: 0, max: 100, step: 1, value: 14, unit: '%' },
  { key: 'seed', label: 'Seed', min: 1, max: 999, step: 1, value: 41 },
  { key: 'root', label: 'Base note', min: 12, max: 96, step: 1, value: 48 },
  {
    key: 'chord',
    label: 'Pitch set',
    min: 0,
    max: 4,
    step: 1,
    value: 1,
    choices: ['Fifths', 'Sus 2', 'Minor 9', 'Major 6/9', 'Drum pads'],
  },
  {
    key: 'order',
    label: 'Pitch order',
    min: 0,
    max: 3,
    step: 1,
    value: 3,
    choices: ['Up', 'Down', 'Outside in', 'Weave'],
  },
  { key: 'accent', label: 'Accent every', min: 1, max: 16, step: 1, value: 4 },
  { key: 'gate', label: 'Gate', min: 10, max: 100, step: 1, value: 66, unit: '%' },
  { key: 'ghost', label: 'Ghost chance', min: 0, max: 100, step: 1, value: 22, unit: '%' },
  { key: 'mono', label: 'Voices', min: 0, max: 1, step: 1, value: 0, choices: ['Layered', 'Mono'] },
  { key: 'pass', label: 'Write pass', min: 1, max: 64, step: 1, value: 5, hidden: true },
  { key: 'muted', label: 'Muted layers', min: 0, max: 63, step: 1, value: 0, hidden: true },
] as const satisfies Dial[]
const initial = Object.fromEntries(dials.map(d => [d.key, d.value])) as Record<
  (typeof dials)[number]['key'],
  number
>

interface Cell {
  cycle: number
  collision: boolean
  ghost: boolean
  hit: Hit
}

// Rebuild the stack from its seed and pass number. Muting only gates playback.
// This makes going back one pass exactly reversible, even across a layer overwrite.
function stack(patch: Patch, length: number, played?: readonly number[]) {
  const p = { ...initial, ...patch }
  let state = p.seed
  const draw = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
  const rows: Cell[][] = Array.from({ length: p.layers }, () => [])
  const occupied = new Uint8Array(length)
  let at = 0
  let cycle = 0
  for (let pass = 0; pass < p.pass; pass++) {
    const lane = pass % rows.length
    const row = rows[lane]
    if (!row) continue
    for (const old of row) occupied[old.hit.at] = (occupied[old.hit.at] ?? 1) - 1
    row.length = 0
    at %= length
    while (at < length) {
      const collision = (occupied[at] ?? 0) > 0
      const accent = at % p.accent === 0
      row.push({
        cycle,
        collision,
        ghost: false,
        hit: { at, length: p.gate / 100, note: 0, velocity: (accent ? 108 : 77) + Math.floor(draw() * 14) },
      })
      occupied[at] = (occupied[at] ?? 0) + 1
      if (collision) cycle = 1 - cycle
      const drift = draw() * 100 < p.drift ? (draw() < 0.5 ? -1 : 1) : 0
      at += Math.max(1, (cycle ? p.cycleB : p.cycleA) + drift)
    }
    at -= length
  }

  // Assign pitches after rhythm generation. Changing harmony or ghost density
  // leaves every earlier collision point intact.
  const notes: Hit[] = []
  const voicing = voicings[p.chord]
  const order = orders[p.order] ?? [0]
  for (const [lane, row] of rows.entries()) {
    const ghosts: Cell[] = []
    for (const [index, cell] of row.entries()) {
      const { hit } = cell
      const degree = order[(index + lane) % order.length] ?? 0
      hit.note = played ? played[degree % played.length]! : p.root + (voicing?.[degree] ?? order[lane] ?? 0)
      if (hit.at + 1 < length && !occupied[hit.at + 1] && draw() * 100 < p.ghost) {
        ghosts.push({
          cycle: cell.cycle,
          collision: false,
          ghost: true,
          hit: {
            ...hit,
            at: hit.at + 1,
            length: hit.length * 0.55,
            velocity: Math.round(hit.velocity * 0.37),
          },
        })
      }
    }
    row.push(...ghosts)
    if (!(p.muted & (1 << lane))) for (const { hit } of row) notes.push(hit)
  }
  // Coalesce unisons so one layer cannot release a shared hardware note early.
  notes.sort((a, b) => a.at - b.at || b.velocity - a.velocity || a.note - b.note)
  const last = new Int16Array(128).fill(-1)
  const hits = notes.filter(hit => {
    const key = p.mono ? 0 : hit.note
    if (last[key] === hit.at) return false
    last[key] = hit.at
    return true
  })
  return { rows, hits, cycle, p }
}

function face({ html, svg, patch, tick, length, notes, change, readPatch = () => patch }: Face) {
  const { rows, cycle, p } = stack(patch, length)
  const write = (p.pass - 1) % rows.length
  const position = tick < 0 ? -1 : tick % length
  const step = Math.floor(position)
  const w = 480 / length
  const moving = notes.filter(hit => hit.at === step)
  return html`
    <div style="background:linear-gradient(120deg,#063c54,#075870 65%,#0b435a);border:1px solid #26839b;border-radius:9px;padding:10px;color:#efffff;font:12px system-ui">
      <div style="display:flex;align-items:center;flex-wrap:wrap;gap:6px 13px;margin-bottom:9px;font-variant-numeric:tabular-nums">
        <strong style="letter-spacing:1.3px">PASS ${String(p.pass).padStart(2, '0')}</strong>
        <span style="color:${colors[0]}">▰ A · ${p.cycleA}</span>
        <span style="color:${colors[1]}">▰ B · ${p.cycleB}</span>
        <span style="margin-left:auto">${notes.length} notes</span>
      </div>
      <div style="display:grid;grid-template-columns:38px minmax(0,1fr);gap:3px 5px">
        ${rows.map((row, lane) => {
          const muted = !!(p.muted & (1 << lane))
          const active = lane === write
          const action = (muted ? 'Unmute layer ' : 'Mute layer ') + (lane + 1)
          return html`
            <button type="button" title=${action} aria-label=${action} aria-pressed=${muted}
              style="padding:0;min-width:0;min-height:32px;border:1px solid ${active ? '#fff' : '#428398'};background:${muted ? '#142e3b' : active ? '#caeeee' : '#11667a'};color:${active && !muted ? '#112c34' : '#fff'};border-radius:4px"
              @click=${() => change({ muted: readPatch().muted! ^ (1 << lane) })}>${muted ? '× ' : ''}${lane + 1}</button>
            <svg viewBox="0 0 480 32" preserveAspectRatio="none" width="100%" height="100%" aria-hidden="true"
              style="display:block;border-radius:3px;overflow:hidden;background:${active ? '#20859a' : '#073247'}">
              ${Array.from(
                { length },
                (_, i) => svg`
                <rect x=${i * w} y="0" width=${w - 1.5} height="32" fill=${i === step ? '#79d9e6' : i % 4 === 0 ? '#377391' : '#235675'} opacity=${active ? 0.48 : 0.62}/>
              `,
              )}
              <g opacity=${muted ? 0.2 : 1}>
                ${row.map(({ cycle, collision, ghost, hit }) => {
                  const x = hit.at * w
                  const h = ghost ? 5 : Math.round(hit.velocity / 4.4)
                  return svg`
                    <rect x=${x + 1} y=${30 - h} width=${w - 3} height=${h} rx="2" fill=${hit.at === step && !muted ? '#fff' : colors[cycle]}/>
                    ${collision ? svg`<path d="M${x + w / 2},10 l5,5 -5,5 -5,-5 Z" fill="#123441" stroke="white" vector-effect="non-scaling-stroke"/>` : null}
                  `
                })}
              </g>
              ${position >= 0 ? svg`<path d="M${position * w},0v32" stroke="#fff" stroke-width="2.5"/>` : null}
            </svg>
          `
        })}
      </div>
      <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;margin:8px 0;color:#cef2ff">
        <span>◇ Collision</span><span>▂ Ghost</span>
        <span style="margin-left:auto;color:${colors[cycle]}">Next ${cycle ? 'B' : 'A'}</span>
      </div>
      <div style="display:grid;grid-template-columns:minmax(max-content,1fr) 2fr minmax(max-content,1fr);gap:5px">
        <button type="button" style="min-height:36px;padding:4px;opacity:${p.pass === 1 ? 0.55 : 1}" ?disabled=${p.pass === 1}
          @click=${() => change({ pass: Math.max(1, readPatch().pass! - 1) })}>Previous</button>
        <button type="button" style="min-height:36px;padding:4px;color:#102e34;background:#92f3de"
          @click=${() => change({ pass: (readPatch().pass! % 64) + 1 })}>${p.pass === 64 ? 'Restart' : `Write layer ${(p.pass % rows.length) + 1}`}</button>
        <button type="button" style="min-height:36px;padding:4px;opacity:${p.muted ? 1 : 0.55}" ?disabled=${p.muted === 0}
          @click=${() => change({ muted: 0 })}>Unmute all</button>
      </div>
      <div style="margin-top:8px;color:#cceffc;font-variant-numeric:tabular-nums;min-height:17px">
        ${step < 0 ? `${rows.length} layers` : `Step ${step + 1} / ${length} · MIDI ${moving.map(n => n.note).join('  ') || '—'}`}
      </div>
    </div>`
}

export const generator: Generator = {
  id: 'mistcell',
  title: 'Mist Cell',
  accent: '#7ce7de',
  help: 'Overlapping rhythm layers change stride on impact and add quiet ghost notes.',
  dials,
  presets: [
    { name: 'Cloud lattice', patch: { ...initial } },
    {
      name: 'Pebble kit',
      patch: {
        ...initial,
        cycleA: 5,
        cycleB: 2,
        layers: 4,
        pass: 7,
        root: 36,
        chord: 4,
        order: 0,
        accent: 3,
        ghost: 47,
        drift: 24,
        seed: 73,
        gate: 37,
      },
    },
    {
      name: 'Veiled ascent',
      patch: {
        ...initial,
        cycleA: 7,
        cycleB: 5,
        layers: 3,
        pass: 6,
        root: 55,
        chord: 2,
        order: 2,
        accent: 6,
        ghost: 0,
        mono: 1,
        drift: 4,
        gate: 94,
        seed: 158,
      },
    },
  ],
  generate: (patch, length) => stack(patch, length).hits,
  keys: (patch, length, keys) => stack(patch, length, keys).hits,
  face,
}
