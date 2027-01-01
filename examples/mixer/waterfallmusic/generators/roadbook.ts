import { choiceMenu } from '@waterfallmusic/sdk/choice'
import type { Dial, Face, Generator, Hit, Patch } from '@waterfallmusic/sdk/generators/types'

// All intervals are subdivisions of the host sixteenth. The transport owns swing and tuning.
const voices = [0, 1, 2, 3]
const letters = ['A', 'B', 'C', 'D']
const inks = ['#ffbd58', '#7deada', '#ffa4a6', '#b4c2ff']
const paper = '#fff0cc'
const brass = '#ffca68'
const petrol = '#102e36'
const scales = [
  [0, 3, 5, 7, 10],
  [0, 2, 4, 7, 9],
  [0, 2, 3, 5, 7, 9, 10],
  [0, 2, 4, 5, 7, 9, 11],
  [0, 2, 3, 5, 7, 8, 10],
]
const sources = ['LFO 1', 'LFO 2', 'LFO 3', 'Pad X', 'Pad Y']
const waves = ['Sine', 'Triangle', 'Ramp', 'Pulse', 'Random']
const periods = [1, 2, 3, 4, 6, 8, 12, 16, 24, 32]
const targets = ['density', 'pace', 'gate', 'accent', 'ornament', 'pitch']
const targetNames = ['Density', 'Rate', 'Length', 'Accent', 'Turns', 'Pitch']
const cards = ['Lake', 'Ridge', 'Glen']
const words = Array.from({ length: 8 }, (_, i) => i)
const clamp = (v: number, min = 0, max = 100) => Math.max(min, Math.min(max, v))
const key = (v: number, w: number) => 'page' + v + '_' + w
const route = (source: number, dest: number) => 'route' + source + '_' + dest

function draw(seed: number, index: number, salt: number) {
  let x = Math.imul(seed + 3, 0x45d9f3b) ^ Math.imul(index + 5, 0x27d4eb2d) ^ Math.imul(salt + 1, 0x9e3779b9)
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d)
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b)
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296
}

// Store four 12-bit random tokens per patch field. Each token regenerates all
// choices for a cell, including rests, rate, pitch, accent and articulation.
const radix = 4096
function pack(edits: Patch, v: number, cells: readonly number[]) {
  for (const w of words) {
    let value = 0
    for (let i = 3; i >= 0; i--) value = value * radix + cells[4 * w + i]!
    edits[key(v, w)] = value
  }
}
export function phraseMemory(p: Patch, v: number) {
  return Array.from({ length: 32 }, (_, i) => Math.floor(p[key(v, i >> 2)]! / radix ** (i % 4)) % radix)
}
function book(seed: number) {
  const patch: Patch = { pass: seed }
  for (const v of voices)
    pack(
      patch,
      v,
      Array.from({ length: 32 }, (_, i) => Math.floor(radix * draw(seed, i, v))),
    )
  return patch
}

function knob(key: string, label: string, value: number, min = 0, max = 100): Dial {
  return { key, label, value, min, max, step: 1 }
}
function hidden(key: string, label: string, value: number, min = 0, max = 100): Dial {
  return { ...knob(key, label, value, min, max), hidden: true }
}
const first = book(117)
const phrase: Dial[] = [
  { ...knob('lock', 'Global lock', 58), unit: '%' },
  knob('root', 'Base note', 48, 36, 72),
  {
    ...knob('scale', 'Scale', 0, 0, scales.length - 1),
    choices: ['Minor pentatonic', 'Major pentatonic', 'Dorian', 'Major', 'Minor'],
  },
  ...[61, 44, 67, 34, 12].map((value, i) => ({
    ...knob(targets[i]!, ['Density', 'Fast rate', 'Long notes', 'Accent chance', 'Turn chance'][i]!, value),
    unit: '%',
  })),
  hidden('pass', 'Variation number', first.pass!, 0, 65535),
  ...voices.flatMap(v => {
    const tag = 'Voice ' + letters[v] + ' '
    return [
      hidden('active' + v, tag + 'enabled', 1, 0, 1),
      hidden('steps' + v, tag + 'steps', [4, 5, 7, 3][v]!, 1, 32),
      hidden('octave' + v, tag + 'octave', v - 1, -3, 3),
      hidden('own' + v, tag + 'independent lock', 0, 0, 1),
      hidden('lock' + v, tag + 'lock', [100, 72, 45, 10][v]!),
      ...words.map(w => hidden(key(v, w), tag + 'memory ' + (w + 1), first[key(v, w)]!, 0, radix ** 4 - 1)),
    ]
  }),
]
const scenic: Patch[] = [
  {},
  {
    ...book(209),
    root: 43,
    scale: 2,
    lock: 100,
    density: 48,
    pace: 16,
    gate: 93,
    ornament: 5,
    steps0: 6,
    steps1: 8,
    steps2: 4,
    steps3: 9,
    active3: 0,
  },
  {
    ...book(938),
    root: 53,
    scale: 1,
    lock: 22,
    pace: 70,
    gate: 20,
    density: 74,
    accent: 61,
    ornament: 35,
    own0: 1,
    lock0: 100,
    steps0: 8,
    steps1: 3,
    steps2: 6,
    steps3: 11,
  },
]
const slotKey = (slot: number, id: string) => 'card' + slot + '_' + id
const combinations = Array.from({ length: 15 }, (_, i) =>
  voices
    .filter(v => (i + 1) & (1 << v))
    .map(v => letters[v])
    .join(' + '),
)
const dials: Dial[] = [
  ...phrase,
  { ...knob('output', 'Voices to this track', 15, 1, 15), choices: combinations, sourceMenu: true },
  hidden('x', 'Pad X', 50),
  hidden('y', 'Pad Y', 50),
  hidden('auto', 'New page each loop', 0, 0, 1),
  hidden('armed', 'Waiting for loop start', 0, 0, 1),
  hidden('source', 'Matrix row', 0, 0, 4),
  hidden('store', 'Write postcard', 0, 0, 1),
  ...[0, 1, 2].flatMap(i => [
    hidden('wave' + i, sources[i] + ' waveform', i, 0, waves.length - 1),
    hidden('period' + i, sources[i] + ' division', [7, 5, 2][i]!, 0, periods.length - 1),
  ]),
  ...sources.flatMap((label, i) =>
    targets.map((_, j) => hidden(route(i, j), label + ' to ' + targetNames[j], 0, -100, 100)),
  ),
  ...cards.flatMap((name, i) =>
    phrase.map(d => ({
      ...d,
      key: slotKey(i, d.key),
      label: name + ' ' + d.label,
      hidden: true,
      value: scenic[i]![d.key] ?? d.value,
    })),
  ),
]

/** Postcards leave the matrix, pad, loop mode and track assignment in the player's hands. */
export function postcard(p: Patch, slot: number, store: boolean): Patch {
  const delta: Patch = { store: 0 }
  for (const d of phrase) {
    const k = slotKey(slot, d.key)
    if (store) delta[k] = p[d.key]!
    else delta[d.key] = p[k]!
  }
  return delta
}

function lockAt(p: Patch, v: number) {
  return p['own' + v] ? p['lock' + v]! : p.lock!
}
function revise(p: Patch, v: number, cells: number[], lap: number) {
  const lock = lockAt(p, v)
  if (lock === 100) return
  const pass = (p.pass! + lap) % 65536
  for (let i = 0; i < p['steps' + v]!; i++) {
    if (100 * draw(pass, v * 32 + i, 4) >= lock)
      cells[i] = (cells[i]! + 1 + Math.floor((radix - 1) * draw(pass, v * 32 + i, 5))) % radix
  }
}

/** Advance one reproducible generation. Locked and muted memories are untouched. */
export function turnPage(p: Patch): Patch {
  const edits: Patch = {}
  for (const v of voices) {
    if (!p['active' + v] || lockAt(p, v) === 100) continue
    const cells = phraseMemory(p, v)
    revise(p, v, cells, 1)
    pack(edits, v, cells)
    edits.pass = (p.pass! + 1) % 65536
  }
  return edits
}

/** The page that follows this one when every loop turns it. */
export function nextPage(p: Patch): Patch | undefined {
  return p.auto ? { ...turnPage(p), armed: 0 } : undefined
}

// The transport supplies a loop-relative tick. Arm once after half a step,
// then mutate only at the wrap. Opening or redrawing the panel never writes.
export function advance(p: Patch, tick: number): Patch | undefined {
  if (!p.auto || tick < 0) return
  if (tick >= 0.5) return p.armed ? undefined : { armed: 1 }
  if (p.armed) return nextPage(p)
}

export function signals(p: Patch, at: number) {
  const values = [0, 1, 2].map(i => {
    const cycles = at / periods[p['period' + i]!]!
    const phase = cycles - Math.floor(cycles)
    switch (p['wave' + i]) {
      case 1:
        return 1 - 4 * Math.abs(phase - 0.5)
      case 2:
        return 2 * phase - 1
      case 3:
        return phase < 0.5 ? 1 : -1
      case 4:
        return 2 * draw(113, Math.floor(cycles), i) - 1
      default:
        return Math.sin(2 * Math.PI * phase)
    }
  })
  return [...values, p.x! / 50 - 1, p.y! / 50 - 1]
}

export function motion(p: Patch, at: number) {
  const inputs = signals(p, at)
  return targets.map((target, j) => {
    let value = p[target] ?? 0
    for (let i = 0; i < inputs.length; i++) value += p[route(i, j)]! * inputs[i]!
    return clamp(value, target === 'pitch' ? -100 : 0)
  })
}

// Two independent draws give three weights (1−p)², 2p(1−p), p².
// A 50% control thus favors the middle value without excluding either edge.
function choose(token: number, v: number, lane: number, amount: number) {
  return Number(draw(token, v, lane) * 100 < amount) + Number(draw(token, v, lane + 1) * 100 < amount)
}
function pitch(scale: readonly number[], degree: number, base: number) {
  const octave = Math.floor(degree / scale.length)
  return clamp(base + 12 * octave + scale[degree - octave * scale.length]!, 0, 127)
}
function weight(p: Patch, v: number) {
  const x = p.x! / 100,
    y = p.y! / 100
  return (v === 0 || v === 3 ? 1 - x : x) * (v < 2 ? 1 - y : y)
}

/** Each voice has its own cursor. A later lap only replaces unlocked cells.
 * A rendered preview is pure, so host reads, exports and seeks agree. */
function part(p: Patch, v: number, length: number, capture?: Patch) {
  const hits: Hit[] = []
  if (!p['active' + v]) return hits
  const scale = scales[p.scale!]!,
    cells = phraseMemory(p, v)
  const count = p['steps' + v]!,
    base = p.root! + 12 * p['octave' + v]!
  const gain = Math.min(1, 1.7 * Math.sqrt(weight(p, v)))
  const add = (at: number, span: number, degree: number, velocity: number) => {
    if (gain && at < length)
      hits.push({
        at,
        note: pitch(scale, degree, base),
        velocity: clamp(Math.round(velocity * gain), 1, 127),
        length: Math.min(span, length - at),
      })
  }
  for (let index = 0, at = 0; at < length; index++) {
    const slot = index % count
    if (index && !slot) revise(p, v, cells, index / count)
    const token = cells[slot]!
    const m = motion(p, at)
    const duration = [2, 1, 0.5][choose(token, v, 0, m[1]!)]!
    const gate = [0.25, 0.6, 0.96][choose(token, v, 2, m[2]!)]!
    const chance = draw(token, v, 4) * (slot === 0 ? 62 : 100)
    if (chance < m[0]!) {
      const degree = Math.floor(draw(token, v, 5) * scale.length) + Math.round((m[5]! * scale.length) / 100)
      const velocity = (100 * draw(token, v, 6) < m[3]! ? 109 : 76) + Math.floor(14 * draw(token, v, 7))
      const turn = draw(token, v, 8) * 100 < m[4]!
      add(at, duration * gate * (turn ? 0.66 : 1), degree, velocity)
      if (turn)
        add(
          at + duration * 0.75,
          duration * 0.23,
          degree + (draw(token, v, 9) < 0.5 ? -1 : 1),
          velocity * 0.7,
        )
    }
    at += duration
  }
  if (capture) pack(capture, v, cells)
  return hits
}

/** Capture the currently sounding lap, including the first cell at a boundary. */
export function lockHere(p: Patch, tick: number): Patch {
  const edits: Patch = { lock: 100, auto: 0, armed: 0 }
  for (const v of voices) {
    part(p, v, Math.max(0, tick) + 1e-7, edits)
    edits['own' + v] = 0
  }
  return edits
}

/** A host can fan one performance out to arbitrary MIDI tracks by voice mask.
 * Bit zero is voice A. Mask 5, for example, carries voices A and C. */
export function roadbookTracks(p: Patch, length: number, masks: readonly number[]) {
  const parts = voices.map(v => part(p, v, length))
  return masks.map(mask =>
    parts.flatMap((hits, i) => (mask & (1 << i) ? hits : [])).sort((a, b) => a.at - b.at || a.note - b.note),
  )
}
export function generate(p: Patch, length: number): Hit[] {
  return roadbookTracks(p, length, [p.output!])[0]!
}

const frame = 'display:grid;min-width:0;gap:6px'
const tray =
  frame +
  ';padding:7px;border:1px solid #628687;border-radius:8px;background:#0b2831;box-shadow:inset 0 2px 4px #061822'
const row = 'display:flex;align-items:center;flex-wrap:wrap;gap:5px;min-width:0'
const cap = 'border-radius:5px;font:700 12px system-ui;min-height:37px;min-width:0;padding:3px 4px;'
function keycap(active: boolean, color = brass) {
  return (
    cap +
    'box-shadow:inset 0 2px #ffffff36,inset 0 -3px #03182440;outline-offset:-3px;' +
    (active
      ? 'color:#122c33;background:' + color + ';border-color:' + color
      : 'color:' + color + ';background:linear-gradient(#254851,#16343e);border-color:#4c757b')
  )
}
const box = 'flex:1;min-width:0;display:grid;gap:3px;font:600 12px system-ui'
function menu(
  { html, patch: p, change }: Face,
  id: string,
  label: string,
  items: readonly string[],
  start = 0,
) {
  const style = cap + 'width:100%;color:#ffedc8;background:#10232b;border-color:#41636b'
  return choiceMenu(html, { label, style, min: start, choices: items }, p[id]!, n => change({ [id]: n }))
}
function slider({ html, patch: p, change }: Face, id: string, label: string, min = 0) {
  const value = p[id]!
  return html`<input aria-label=${label} style="width:100%;margin:0;min-width:0;height:32px;cursor:pointer"
    type="range" min=${min} max="100" step="1" .value=${String(value)} aria-valuetext=${value + '%'}
    @input=${(e: Event) => change({ [id]: (e.currentTarget as HTMLInputElement).valueAsNumber })}>`
}

const corners = [
  [26, 26],
  [334, 26],
  [334, 194],
  [26, 194],
] as const
function atlas(state: Face, lamps: boolean[]) {
  const { html, svg, tick, patch: p, change } = state
  const x = 26 + 3.08 * p.x!,
    y = 26 + 1.68 * p.y!
  function move(e: PointerEvent) {
    if (!e.isPrimary || e.button > 0) return
    const map = e.currentTarget as SVGSVGElement
    if (e.type === 'pointerdown') map.setPointerCapture(e.pointerId)
    if (!map.hasPointerCapture(e.pointerId)) return
    const transform = map.getScreenCTM()
    if (!transform) return
    const at = new DOMPoint(e.clientX, e.clientY).matrixTransform(transform.inverse())
    change({ x: clamp(Math.round((at.x - 26) / 3.08)), y: clamp(Math.round((at.y - 26) / 1.68)) })
  }
  const pine = (cx: number, cy: number, scale: number) => svg`
    <g transform="translate(${cx} ${cy}) scale(${scale})">
      <path fill="#803e27" d="M-2 -6h4V4h-4Z"/>
      <path fill="#215753" d="M0 -36l-9 17h4l-8 11h6l-7 7h28l-7 -7h6l-8 -11h4Z"/>
      <path fill="#143e40" opacity=".7" d="M0 -36L9 -19H5L13 -8H7L14 -1H0Z"/>
    </g>`
  return html`<svg viewBox="0 0 360 220" width="100%" role="img"
      aria-label="Voice balance map. A northwest, B northeast, C southeast, D southwest."
      style="display:block;touch-action:none;cursor:crosshair;user-select:none;border-radius:6px;box-shadow:0 1px 2px #031b22"
      @pointerdown=${move} @pointermove=${move}>
    <rect width="360" height="220" fill="#f6c57b"/>
    <path fill="#ed8f5e" d="M0 0H360V52Q270 26 189 45T0 39Z"/>
    <path fill="#ce6354" d="M0 0H360V23Q279 12 168 23T0 15Z"/>
    <circle cx="235" cy="49" r="31" fill="#ffedaa"/>
    <path d="M0 90L81 23L116 56L147 34L223 106L287 49L360 103V162H0Z" fill="#b36c5b"/>
    <path d="M0 90L81 23L62 70L116 56L104 86L147 34L157 73L223 106L287 49L273 87L360 103V158H0Z" fill="#764854"/>
    <path d="M54 45L81 23L105 46L84 39L78 46L75 39ZM120 65L147 34L175 61L150 50L146 56L138 51ZM266 69L287 49L304 62L284 58Z" fill="#ffebc9"/>
    <path fill="#397677" d="M0 74Q62 100 105 85T206 90T360 69V220H0Z"/>
    <path fill="#6eaea0" d="M0 129Q90 83 163 115T360 100V220H0Z"/>
    <path fill="#d4b765" d="M0 165Q102 122 198 155T360 139V220H0Z"/>
    <path d="M167 84C240 86 114 117 180 132S143 200 40 220H156C284 157 199 138 189 130S257 82 167 84" fill="#c2eee0"/>
    <path d="M176 85C238 89 121 116 184 131S168 196 69 220H131C257 166 202 140 185 132S248 83 176 85" fill="#48a1b0"/>
    ${[
      pine(33, 125, 1.2),
      pine(63, 128, 0.84),
      pine(81, 119, 1.3),
      pine(289, 109, 0.8),
      pine(302, 117, 1.32),
      pine(321, 113, 1),
      pine(271, 183, 1.6),
      pine(247, 190, 0.96),
    ]}
    <path d="M0 150Q83 171 91 220M295 220Q312 177 360 164" fill="none" stroke="#a38252" stroke-width="3"/>
    ${corners.map(([cx, cy], v) => {
      const road = `M${cx} ${cy} C${cx} ${y} ${x} ${cy} ${x} ${y}`
      const enabled = !!p['active' + v] && !!(p.output! & (1 << v))
      return svg`<g opacity=${enabled ? 1 : 0.55}>
        <path d=${road} stroke="#563a33" stroke-width="8" fill="none"/>
        <path d=${road} stroke=${inks[v]} stroke-width=${2 + 4 * weight(p, v)}
          stroke-dasharray="9 6" stroke-dashoffset=${-tick * 6} fill="none"/>
        <g transform="translate(${cx} ${cy})">
          <path d="M-16 -14Q-6 -19 0 -15Q7 -19 16 -14V0Q16 12 0 18Q-16 12 -16 0Z"
            fill=${lamps[v] ? inks[v] : petrol} stroke=${paper} stroke-width="2.5"/>
          <text text-anchor="middle" y="7" font-size="21" font-family="monospace" font-weight="bold"
            fill=${lamps[v] ? petrol : inks[v]}>${letters[v]}</text>
        </g>
      </g>`
    })}
    <g transform="translate(${x} ${y})" stroke="#18323a" stroke-width="2" stroke-linejoin="round">
      <ellipse cy="12" rx="19" ry="4" fill="#42253c" stroke="none" opacity=".4"/>
      <path d="M-19 8V-8Q-19 -14 -13 -14H8Q14 -14 16 -7L20 1V8Z" fill="#fff5d2"/>
      <path d="M-19 -1H19L21 8H-19Z" fill="#e85835"/>
      <path d="M-14 -10h7v6h-7ZM-3 -10h7v6h-7ZM8 -10h6l3 6H8Z" fill="#63bfca"/>
      <path d="M-13 -17h17" stroke-width="4" stroke-linecap="round"/>
      <circle cx="-11" cy="9" r="4.5" fill=${paper}/><circle cx="12" cy="9" r="4.5" fill=${paper}/>
      <path d="M18 2h3v3h-3" stroke="#fff4a3"/>
    </g>
    <rect x="2" y="2" width="356" height="216" rx="6" fill="none" stroke=${paper} stroke-width="3"/>
  </svg>`
}

const counts = Array.from({ length: 32 }, (_, i) => String(i + 1))
const registers = ['−3', '−2', '−1', '0', '+1', '+2', '+3']
const grid =
  'display:grid;grid-template-columns:34px 46px 46px minmax(0,1fr);gap:4px;align-items:center;text-align:center'
function voicePanel(state: Face, lamps: boolean[]) {
  const { html, patch: p, change, tick } = state
  const free = voices.some(v => p['active' + v] && lockAt(p, v) < 100)
  return html`<section style=${tray + ';align-content:start'}>
    <div style=${grid + ';color:#ccdfda;font:600 12px system-ui'}>
      <span>Play</span><span>Steps</span><span>Oct.</span><span>Lock</span>
    </div>
    ${voices.map(v => {
      const active = !!p['active' + v],
        own = !!p['own' + v]
      const tag = 'Voice ' + letters[v],
        color = inks[v]!
      const sent = !!(p.output! & (1 << v))
      const name = active ? 'Mute ' : 'Enable '
      return html`<div style=${grid}>
        <button type="button" aria-label=${name + tag} title=${name + tag + (sent ? '' : ' · excluded from this track')}
          style=${keycap(active, color) + ';font:800 16px monospace;opacity:' + (sent ? 1 : 0.58)}
          aria-pressed=${active} @click=${() => change({ ['active' + v]: Number(!active) })}>
          ${letters[v]}<span style=${'display:block;height:3px;background:' + (lamps[v] ? '#fff' : '#061d2755')}></span>
        </button>
        ${menu(state, 'steps' + v, tag + ' steps', counts, 1)}
        ${menu(state, 'octave' + v, tag + ' octave', registers, -3)}
        <button type="button" style=${keycap(own, color)} aria-pressed=${own}
          aria-label=${tag + (own ? ' use global lock' : ' use individual lock')}
          title=${own ? 'Use global lock' : 'Edit individual lock'}
          @click=${() => change({ ['own' + v]: Number(!own) })}>
          ${own ? 'Own' : 'Global'} ${lockAt(p, v)}%
        </button>
        ${
          own
            ? html`<label style="grid-column:1/-1;display:grid;grid-template-columns:auto 1fr;gap:8px;align-items:center">
          ${letters[v]} lock ${slider(state, 'lock' + v, tag + ' lock')}</label>`
            : null
        }
      </div>`
    })}
    <div style=${frame + ';grid-template-columns:repeat(2,minmax(0,1fr))'}>
      <button type="button" style=${keycap(false) + ';opacity:' + (free ? 1 : 0.5)} ?disabled=${!free}
        title=${free ? 'Replace unlocked cells with a new variation' : 'All enabled voices are locked'}
        @click=${() => change(turnPage(p))}>Next page</button>
      <button type="button" style=${keycap(true)}
        title="Keep the current lap of each voice and set global lock to 100%"
        @click=${() => change(lockHere(p, tick))}>Lock here</button>
    </div>
    <div style=${row + ';justify-content:space-between'}>
      <button type="button" style=${keycap(!!p.auto)} aria-pressed=${!!p.auto}
        @click=${() => change({ auto: 1 - p.auto!, armed: 0 })}>${p.auto ? 'Keep page' : 'Turn each cycle'}</button>
      <output style="font:700 12px monospace;letter-spacing:1px;color:#ffe2a7;background:#031b22;padding:4px">
        ${String(p.pass!).padStart(5, '0')}
      </output>
    </div>
  </section>`
}

function matrix(state: Face) {
  const { html, patch: p, change, tick } = state
  const selected = p.source!,
    values = signals(p, tick)
  return html`<section aria-label="Modulation matrix" style=${tray}>
    <div style=${row + ';justify-content:space-between'}>
      <strong>Modulation</strong>
      <span style="color:#a6d9ce">${sources[selected]} · ${Math.round(100 * values[selected]!)}%</span>
    </div>
    <div style=${frame + ';grid-template-columns:repeat(5,minmax(0,1fr));gap:3px'}>
      ${sources.map((label, i) => {
        const used = targets.some((_, j) => p[route(i, j)])
        return html`<button type="button" style=${keycap(i === selected) + ';padding:3px 1px;font-size:11px'}
          aria-pressed=${i === selected} title=${'Edit ' + label + (used ? ' routes' : ' · no routes')}
          @click=${() => change({ source: i })}>
          ${label}
          <span style="display:block;position:relative;height:4px;background:#04171e;overflow:hidden;margin:4px 3px 0">
            <span style=${
              'position:absolute;top:0;bottom:0;width:5px;background:' +
              (used ? '#ff9061' : '#9fdbd1') +
              ';left:calc(' +
              (values[i]! + 1) * 50 +
              '% - 2px)'
            }></span>
          </span>
        </button>`
      })}
    </div>
    ${
      selected < 3
        ? html`<div style=${row}>
      <label style=${box}>Shape ${menu(state, 'wave' + selected, sources[selected] + ' waveform', waves)}</label>
      <label style=${box}>Period ${menu(
        state,
        'period' + selected,
        sources[selected] + ' period',
        periods.map(n => n + ' × 1/16'),
      )}</label>
    </div>`
        : null
    }
    <div style=${frame + ';grid-template-columns:repeat(auto-fit,minmax(min(100%,95px),1fr));gap:4px'}>
      ${targetNames.map((name, j) => {
        const id = route(selected, j),
          value = p[id]!
        return html`<label style=${box + ';padding:4px;border-radius:4px;background:' + (value ? '#23535a' : '#133842')}>
          <span style=${row + ';justify-content:space-between;gap:2px'}>
            ${name}<output style="color:#ffe29e;font-family:monospace">${value > 0 ? '+' : ''}${value}</output>
          </span>${slider(state, id, sources[selected] + ' to ' + name, -100)}
        </label>`
      })}
    </div>
  </section>`
}

function face(state: Face) {
  const { html, tick, length, patch: p, change } = state
  const lamps = voices.map(
    v => !!(p.output! & (1 << v)) && part(p, v, length).some(n => n.at <= tick && tick < n.at + n.length),
  )
  const live = motion(p, tick)
  function odds(name: string, labels: string[], value: number) {
    const t = value / 100
    return html`<div style=${box}>
      <strong>${name}</strong>
      <div style=${frame + ';grid-template-columns:repeat(3,minmax(0,1fr));gap:2px'}>
        ${[(1 - t) ** 2, 2 * t * (1 - t), t ** 2].map(
          (prob, i) => html`
          <div style="text-align:center;background:#071e26;border-radius:3px;padding:4px 0;font:12px monospace">
            ${labels[i]}<div style=${'height:5px;margin:3px 0;background:' + inks[i] + ';width:' + (100 * prob) + '%'}></div>
            ${Math.round(100 * prob)}%
          </div>`,
        )}
      </div>
    </div>`
  }
  return html`<div style=${
    frame +
    ';border:1px solid #57858a;border-radius:9px;padding:6px;color:' +
    paper +
    ';background:linear-gradient(120deg,#285864,#13323b);font:12px system-ui;box-shadow:inset 0 2px #ffffff29'
  }>
    <div style=${frame + ';grid-template-columns:repeat(auto-fit,minmax(min(100%,236px),1fr))'}>
      <section style=${tray + ';align-content:start'}>
        ${atlas(state, lamps)}
        <div style=${row + ';justify-content:space-between'}>
          <strong>Voice balance</strong>
          <button type="button" style=${keycap(false)} @click=${() => change({ x: 50, y: 50 })}>Center</button>
        </div>
        ${['x', 'y'].map(
          id => html`<div style=${row}>
          <label style=${box + ';flex:1 1 90px;grid-template-columns:15px 1fr 32px;align-items:center'}>
            ${id.toUpperCase()} ${slider(state, id, 'Pad ' + id.toUpperCase())}
            <output style="text-align:right;font-family:monospace">${p[id]}%</output>
          </label>
          ${state.sockets?.(dials.find(d => d.key === id)!)}
        </div>`,
        )}
      </section>
      ${voicePanel(state, lamps)}
    </div>
    <section style=${tray}>
      <div style=${row + ';justify-content:space-between'}>
        <strong>Postcards</strong>
        <button type="button" style=${keycap(!!p.store)} aria-pressed=${!!p.store}
          @click=${() => change({ store: 1 - p.store! })}>${p.store ? 'Cancel write' : 'Write card'}</button>
      </div>
      <div style=${frame + ';grid-template-columns:repeat(3,minmax(0,1fr))'}>
        ${cards.map((name, i) => {
          const matches = phrase.every(d => p[d.key] === p[slotKey(i, d.key)])
          return html`<button type="button" style=${keycap(matches || !!p.store, p.store ? '#ff9e81' : '#b4e5cc')}
            title=${(p.store ? 'Replace ' : 'Recall ') + name + ' phrase and voice settings'}
            @click=${() => change(postcard(p, i, !!p.store))}>${p.store ? 'Write ' : 'Load '}${name}</button>`
        })}
      </div>
    </section>
    ${matrix(state)}
    <div style=${tray + ';grid-template-columns:repeat(auto-fit,minmax(min(100%,155px),1fr))'}>
      ${odds('Rate odds', ['1/8', '1/16', '1/32'], live[1]!)}
      ${odds('Length odds', ['25%', '60%', '96%'], live[2]!)}
    </div>
  </div>`
}

export const generator: Generator = {
  id: 'roadbook',
  title: 'Roadbook Rambler',
  accent: brass,
  help: 'Drag the camper toward a voice. Lock here keeps the current phrases. Postcards recall the notes and voice settings while your modulation and track choices stay put.',
  routable: ['x', 'y'],
  dials,
  sound: dials.filter(d => !d.key.startsWith('card')).map(d => d.key),
  presets: [
    { name: 'Lakeshore', patch: scenic[0]! },
    { name: 'High ridge', patch: scenic[1]! },
    { name: 'Foxglove glen', patch: scenic[2]! },
    {
      name: 'Night ferry',
      patch: {
        ...book(405),
        scale: 4,
        lock: 88,
        pace: 26,
        density: 56,
        root: 44,
        steps0: 8,
        steps1: 6,
        steps2: 10,
        steps3: 4,
        x: 37,
        y: 64,
        route0_5: 25,
        route1_2: 22,
        route2_3: -32,
        route3_0: 18,
        route4_4: 50,
      },
    },
  ],
  generate,
  parts: (p, length) =>
    roadbookTracks(
      p,
      length,
      voices.map(v => 1 << v),
    ),
  advance,
  turn: nextPage,
  face,
}
