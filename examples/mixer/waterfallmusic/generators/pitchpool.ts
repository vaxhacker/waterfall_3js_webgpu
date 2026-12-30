import type { Dial, Face, Generator, Hit, Patch } from '@waterfallmusic/sdk/generators/types'

const degrees = [0, 1, 2, 3, 4, 5, 6]
const names = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B']
const modes = ['Major', 'Dorian', 'Phrygian', 'Lydian', 'Mixolydian', 'Minor', 'Locrian']
const positions = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII']
const rates = [4, 8 / 3, 2, 4 / 3, 1, 2 / 3, 0.5]
const scales = [
  { name: 'Major', notes: [0, 2, 4, 5, 7, 9, 11] },
  { name: 'Melodic minor', notes: [0, 2, 3, 5, 7, 9, 11] },
  { name: 'Harmonic minor', notes: [0, 2, 3, 5, 7, 8, 11] },
  { name: 'Harmonic major', notes: [0, 2, 4, 5, 7, 8, 11] },
  { name: 'Double harmonic', notes: [0, 1, 4, 5, 7, 8, 11] },
].flatMap(({ name, notes }, family) =>
  degrees.map(start => ({
    name: family === 0 ? modes[start]! : start === 0 ? name : `${name} · ${positions[start]}`,
    notes: degrees.map(d => (12 + notes[(d + start) % 7]! - notes[start]!) % 12),
  })),
)
scales.push({ name: 'Enigmatic', notes: [0, 1, 4, 6, 8, 10, 11] })

function weights(values: number[]): Patch {
  return Object.fromEntries(degrees.map(i => [`weight${i}`, values[i]!]))
}

const initial = weights([91, 27, 66, 20, 79, 35, 16])
const attributes = [
  { key: 'level', label: 'Velocity', min: 1, max: 127, value: 94 },
  { key: 'spread', label: 'Velocity ±', min: 0, max: 60, value: 15 },
  { key: 'octave', label: 'Octave', min: -1, max: 1, value: 0 },
  { key: 'jump', label: 'Jump %', min: 0, max: 100, value: 14 },
  { key: 'distance', label: 'Jump octaves', min: -2, max: 2, value: 1 },
]

const pads = [
  ['pitchDown', '−1 st', 'Down one semitone'],
  ['pitchUp', '+1 st', 'Up one semitone'],
  ['octaveDown', '−12 st', 'Down one octave'],
  ['octaveUp', '+12 st', 'Up one octave'],
  ['twice', '×2', 'Repeat twice'],
  ['fourTimes', '×4', 'Repeat four times'],
  ['hush', 'Mute', 'Mute generated notes'],
] as const
type Pad = (typeof pads)[number][0]
const multiplier = (n: number) => 2 ** (n / 100)
const repeats = (p: Patch) => (p.fourTimes ? 4 : p.twice ? 2 : 1)

const dials: Dial[] = [
  { key: 'root', label: 'Key', min: 0, max: 11, step: 1, value: 0, choices: names },
  {
    key: 'scale',
    label: 'Scale',
    min: 0,
    max: scales.length - 1,
    step: 1,
    value: 1,
    choices: scales.map(s => s.name),
  },
  { key: 'base', label: 'Register', min: 0, max: 2, step: 1, value: 1, choices: ['Low', 'Middle', 'High'] },
  {
    key: 'rate',
    label: 'Step size',
    min: 0,
    max: 6,
    step: 1,
    value: 4,
    choices: ['1/4', '1/4 triplet', '1/8', '1/8 triplet', '1/16', '1/16 triplet', '1/32'],
  },
  {
    key: 'speed',
    label: 'Trigger speed',
    min: -100,
    max: 100,
    step: 1,
    value: 0,
    legacyValue: 0,
    display: value => Number(multiplier(value).toFixed(3)) + '×',
  },
  { key: 'rest', label: 'Rest chance', min: 0, max: 100, step: 1, value: 19, unit: '%' },
  { key: 'tie', label: 'Join repeats', min: 0, max: 100, step: 1, value: 58, unit: '%' },
  { key: 'gate', label: 'Length', min: 10, max: 100, step: 1, value: 82, unit: '%' },
  { key: 'seed', label: 'Seed', min: 0, max: 65535, step: 1, value: 211 },
  { key: 'focus', label: 'Edit degree', min: 0, max: 6, step: 1, value: 0, hidden: true },
  ...pads.map(([key, , label]) => ({
    key,
    label,
    min: 0,
    max: 1,
    step: 1,
    value: 0,
    legacyValue: 0,
    hidden: true,
  })),
  ...degrees.flatMap(i => [
    {
      key: `weight${i}`,
      label: `Weight ${i + 1}`,
      min: 0,
      max: 100,
      step: 1,
      value: initial[`weight${i}`]!,
      hidden: true,
    },
    ...attributes.map(a => ({ ...a, label: `${a.label} ${i + 1}`, key: a.key + i, step: 1, hidden: true })),
  ]),
]

function pool(p: Patch) {
  const scale = scales[p.scale!]!
  const shift = (p.pitchUp ?? 0) - (p.pitchDown ?? 0) + 12 * ((p.octaveUp ?? 0) - (p.octaveDown ?? 0))
  const key = 36 + p.base! * 12 + p.root! + shift
  return degrees.map(i => ({
    weight: p[`weight${i}`]!,
    pitch: key + scale.notes[i]! + p[`octave${i}`]! * 12,
    velocity: p[`level${i}`]!,
    spread: p[`spread${i}`]!,
    jump: p[`jump${i}`]! / 100,
    distance: p[`distance${i}`]! * 12,
  }))
}

// One draw per decision per step. Editing velocity or inserting a rest never
// shifts the random sequence for the following events.
function draw(seed: number, step: number, lane: number) {
  let bits = Math.imul(seed + 1, 0x9e3779b1) ^ Math.imul(step * 8 + lane + 1, 0x85ebca6b)
  bits = Math.imul(bits ^ (bits >>> 16), 0x7feb352d)
  bits = Math.imul(bits ^ (bits >>> 15), 0x846ca68b)
  return ((bits ^ (bits >>> 16)) >>> 0) / 4294967296
}

// A routed amount of ±100 halves or doubles the selected division. The host
// samples routes on its timeline and still applies swing to both note edges.
export function spacing(p: Patch) {
  return rates[p.rate!]! / multiplier(p.speed ?? 0)
}

export function generate(p: Patch, length: number): Hit[] {
  if (p.hush) return []
  const items = pool(p)
  const total = items.reduce((sum, item) => sum + item.weight, 0)
  const notes: Hit[] = []
  if (!total) return notes
  const rate = spacing(p)
  const copies = repeats(p)
  const gap = rate / copies
  const seed = p.seed!
  let previous: Hit | undefined
  for (let step = 0; step * rate < length; step++) {
    if (draw(seed, step, 0) < p.rest! / 100) {
      previous = undefined
      continue
    }
    let pick = draw(seed, step, 1) * total
    const item = items.find(a => {
      pick -= a.weight
      return pick < 0
    })!
    const pitch = item.pitch + (draw(seed, step, 2) < item.jump ? item.distance : 0)
    const note = Math.max(0, Math.min(127, pitch))
    const delta = Math.floor(draw(seed, step, 3) * (item.spread * 2 + 1)) - item.spread
    const velocity = Math.max(1, Math.min(127, item.velocity + delta))
    // Re-strike a single draw without advancing the pitch, rest or velocity stream.
    for (let j = 0; j < copies; j++) {
      const at = (step * copies + j) * gap
      if (at >= length) break
      const end = Math.min(length, at + (gap * p.gate!) / 100)
      if (copies === 1 && previous && previous.note === note && draw(seed, step, 4) < p.tie! / 100) {
        previous.length = end - previous.at
      } else {
        previous = { at, note, velocity, length: end - at }
        notes.push(previous)
      }
    }
  }
  return notes
}

const noteName = (pitch: number) => names[pitch % 12]!
const lime = '#c0fc71'
const violet = '#b996ff'

// Hosts can keep these seven overlay values out of document and undo state.
// Legacy faces write and clear only the held flag, never a saved musical dial.
type PerformanceFace = Face & { hold?: (values: Patch) => () => void }
type Press = Pick<PerformanceFace, 'change' | 'hold'>

export function holdPad(button: HTMLButtonElement, pad: Pad, source: number | ' ' | 'Enter', state: Press) {
  if (button.dataset.held) return
  const listeners = new AbortController()
  const { signal } = listeners
  const doc = button.ownerDocument
  const view = doc.defaultView
  const edit = { [pad]: 1 }
  let release: (() => void) | undefined
  let observer: MutationObserver | undefined

  function end() {
    if (signal.aborted) return
    listeners.abort()
    observer?.disconnect()
    if (typeof source === 'number' && button.hasPointerCapture(source)) button.releasePointerCapture(source)
    delete button.dataset.held
    button.setAttribute('aria-pressed', 'false')
    release?.()
  }

  if (typeof source === 'number') {
    button.setPointerCapture(source)
    const lift = (e: PointerEvent) => {
      if (e.pointerId === source) end()
    }
    button.addEventListener('pointerup', lift, { signal })
    button.addEventListener('pointercancel', lift, { signal })
    button.addEventListener('lostpointercapture', lift, { signal })
  } else {
    button.addEventListener(
      'keyup',
      e => {
        if (e.key === source) {
          e.preventDefault()
          e.stopPropagation()
          end()
        }
      },
      { signal },
    )
    button.addEventListener('blur', end, { signal })
  }
  view?.addEventListener('blur', end, { signal })
  view?.addEventListener('pagehide', end, { signal })
  doc.addEventListener(
    'visibilitychange',
    () => {
      if (doc.hidden) end()
    },
    { signal },
  )
  doc.addEventListener(
    'keydown',
    e => {
      if (e.key === 'Escape') end()
    },
    { signal, capture: true },
  )

  // Removal can retarget lostpointercapture to the document. Watch only the
  // button's ancestor chain across shadow boundaries, and only during a hold.
  if (view && typeof MutationObserver !== 'undefined') {
    observer = new MutationObserver(() => {
      if (!button.isConnected) end()
    })
    let node: Node | null = button
    while (node) {
      node = node.parentNode ?? (node instanceof ShadowRoot ? node.host : null)
      if (node) observer.observe(node, { childList: true })
    }
  }
  button.dataset.held = '1'
  button.setAttribute('aria-pressed', 'true')
  if (state.hold) {
    release = state.hold(edit)
    if (signal.aborted) release()
  } else {
    release = () => state.change({ [pad]: 0 })
    state.change(edit)
  }
}

function performancePads(state: PerformanceFace) {
  const { html, patch: p } = state
  const triggers = p.hush ? 0 : (4 * repeats(p)) / spacing(p)
  return html`<section style="display:grid;gap:6px;padding:7px;border:1px solid #55416e;border-radius:7px;
    background:linear-gradient(#211a33,#191527);box-shadow:inset 0 2px 4px #060313">
    <div style="display:flex;flex-wrap:wrap;gap:3px;justify-content:space-between;font:600 11px monospace;color:${violet}">
      <span>HOLD</span><span style="color:${lime}">${Number(triggers.toFixed(2))} triggers / beat</span>
    </div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,202px),1fr));gap:6px">
      ${[pads.slice(0, 4), pads.slice(4)].map(
        group => html`<div style="display:grid;grid-template-columns:repeat(${group.length},minmax(0,1fr));gap:4px">
        ${group.map(
          ([key, label, action]) => html`<button type="button" title=${action} aria-pressed=${!!p[key]}
          aria-label=${'Hold · ' + action} style="padding:3px 1px;min-height:42px;touch-action:none;user-select:none;
            font:700 12px system-ui;border-color:${key === 'hush' ? '#ffad9a' : violet};
            box-shadow:inset 0 1px #fff3,inset 0 -4px #0003,0 2px 3px #090815"
          @pointerdown=${(e: PointerEvent) => {
            if (e.button !== 0) return
            e.preventDefault()
            holdPad(e.currentTarget as HTMLButtonElement, key, e.pointerId, state)
          }}
          @keydown=${(e: KeyboardEvent) => {
            if (e.key !== ' ' && e.key !== 'Enter') return
            e.preventDefault()
            e.stopPropagation()
            if (!e.repeat) holdPad(e.currentTarget as HTMLButtonElement, key, e.key, state)
          }}>${label}</button>`,
        )}
      </div>`,
      )}
    </div>
  </section>`
}

function face(state: PerformanceFace) {
  const { html, svg, patch: p, change, notes, tick } = state
  const items = pool(p)
  const total = items.reduce((sum, item) => sum + item.weight, 0)
  const focus = p.focus!
  const selected = items[focus]!
  const sounding = notes.find(n => tick >= n.at && tick < n.at + n.length)
  const velocityY = (n: number) => 59 - Math.min(127, Math.max(1, n)) * 0.4
  const set = (key: string) => (event: Event) =>
    change({ [key]: (event.currentTarget as HTMLInputElement).valueAsNumber })
  return html`<div style="display:grid;gap:9px;padding:8px;background:linear-gradient(150deg,#262034,#13121c);border:1px solid #45395a;border-radius:10px;color:#f2f3f4;font-size:12px;font-variant-numeric:tabular-nums">
    <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;justify-content:space-between">
      <strong style="color:${lime}">${total ? `${100 - p.rest!}% play` : 'No weights'}</strong>
      <span>Velocity ±</span>
      <button type="button" @click=${() => change({ seed: (p.seed! + 1) % 65536 })}>New draw</button>
    </div>

    ${performancePads(state)}
    <svg viewBox="0 0 490 68" style="width:100%;height:60px;display:block" preserveAspectRatio="none" role="img" aria-label="Velocity ranges per degree and current note">
      <rect width="490" height="68" rx="6" fill="#111119"/>
      ${[32, 64, 96].map(n => svg`<path d=${`M0 ${velocityY(n)}H490`} stroke-dasharray="2 4" stroke="#484054"/>`)}
      <polyline points=${items.map(({ velocity }, i) => `${35 + i * 70},${velocityY(velocity)}`).join(' ')} fill="none" stroke="#cbb9e3" opacity=".55"/>
      ${items.map(({ velocity, spread, pitch }, i) => {
        const x = i * 70 + 35
        const y = velocityY(velocity)
        const color = focus === i ? lime : violet
        const active = sounding && sounding.note % 12 === pitch % 12
        return svg`<path d=${`M${x} ${velocityY(velocity - spread)}V${velocityY(velocity + spread)}`} stroke=${color} stroke-width="14" stroke-linecap="round" vector-effect="non-scaling-stroke" opacity=".46"/>
          <path d=${`M${x - 12} ${y}h24`} stroke=${color} stroke-width="3"/>
          ${
            active
              ? svg`<path d="M${x} ${velocityY(sounding.velocity)}h.1" stroke="#101018" stroke-width="13" stroke-linecap="round" vector-effect="non-scaling-stroke"/>
            <path d="M${x} ${velocityY(sounding.velocity)}h.1" stroke="#fff" stroke-width="9" stroke-linecap="round" vector-effect="non-scaling-stroke"/>`
              : ''
          }`
      })}
    </svg>
    <div style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:3px">
      ${items.map(({ pitch, weight }, i) => {
        const active = sounding && sounding.note % 12 === pitch % 12
        const share = total ? ((100 - p.rest!) * weight) / total : 0
        const current = focus === i
        return html`<div style=${`display:grid;justify-items:center;gap:4px;padding:4px 0;border-radius:6px;background:${active ? '#423956' : current ? '#302840' : '#1b1826'}`}>
          <button type="button" style=${`min-width:0;width:100%;padding:1px;min-height:36px;font-weight:700;color:${current ? '#221735' : '#f2f3f4'};background:${current ? violet : '#382f4c'}`}
            aria-label=${`Edit degree ${i + 1}, ${noteName(pitch)}`} aria-pressed=${current}
            @click=${() => change({ focus: i })}>${noteName(pitch)}</button>
          <span style="color:#d8c9ee;font-size:11px">${weight}</span>
          <input type="range" min="0" max="100" step="1" .value=${String(weight)}
            style=${`writing-mode:vertical-lr;direction:rtl;accent-color:${active ? lime : violet};width:100%;max-width:34px;height:94px;padding:0;margin:0;cursor:pointer;touch-action:none`}
            aria-label=${`${noteName(pitch)} weight`} aria-valuetext="${weight}, ${share.toFixed(1)}% chance" @input=${set(`weight${i}`)} />
          <strong style="color:${lime};font-size:11px">${share.toFixed(share >= 10 ? 0 : 1)}%</strong>
        </div>`
      })}
    </div>
    <div style="display:flex;align-items:center;justify-content:space-between;gap:4px;flex-wrap:wrap">
      <strong style="color:${violet}">${positions[focus]} · ${noteName(selected.pitch)}${Math.floor(selected.pitch / 12) - 1}</strong>
      <span>Weight ${selected.weight}</span>
    </div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(100px,1fr));gap:6px 10px">
      ${attributes.map(attr => {
        const key = attr.key + focus
        return html`<label style="display:grid;min-width:0;gap:3px;font-size:12px">
          <span style="display:flex;justify-content:space-between;gap:3px">${attr.label} <b style="color:${lime}">${p[key]}</b></span>
          <input type="range" min=${attr.min} max=${attr.max} step="1" .value=${String(p[key])}
            aria-label=${`${noteName(selected.pitch)} ${attr.label}`} @input=${set(key)}
            style="width:100%;margin:0;accent-color:#b996ff;min-height:30px;cursor:pointer"/>
        </label>`
      })}
    </div>
  </div>`
}

export const generator: Generator = {
  id: 'pitchpool',
  title: 'Pitch Pool',
  accent: violet,
  help: 'Seven weighted scale degrees shape a melody with rests, octave jumps and tied repeats.',
  dials,
  presets: [
    { name: 'Violet stones', patch: { ...initial, root: 0, scale: 1, seed: 211, rest: 19 } },
    {
      name: 'Low current',
      patch: {
        ...weights([98, 0, 14, 0, 54, 4, 0]),
        root: 5,
        base: 0,
        scale: 5,
        rest: 10,
        tie: 78,
        gate: 98,
        rate: 2,
        jump0: 0,
        jump4: 6,
        level0: 110,
        seed: 47,
      },
    },
    {
      name: 'Skimming light',
      patch: {
        ...weights([40, 22, 60, 39, 90, 69, 12]),
        root: 2,
        base: 2,
        scale: 3,
        rate: 5,
        gate: 39,
        tie: 5,
        rest: 32,
        jump2: 58,
        jump4: 73,
        distance4: -1,
        spread5: 43,
        seed: 908,
      },
    },
  ],
  generate,
  face,
}
