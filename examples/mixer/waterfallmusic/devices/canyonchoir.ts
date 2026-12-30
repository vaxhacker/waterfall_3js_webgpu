import type { Device, Dial, Hit, Patch, Score } from '@waterfallmusic/sdk/devices/types'
import { noteLimit } from '@waterfallmusic/sdk/devices/types'

const dial = (key: string, label: string, min: number, max: number, value: number, unit = ''): Dial => ({
  key,
  label,
  min,
  max,
  step: 1,
  value,
  unit,
})
const menu = (key: string, label: string, choices: string[], value = 0): Dial => ({
  ...dial(key, label, 0, choices.length - 1, value),
  choices,
})
const slots = [1, 2, 3, 4, 5, 6]
const scales = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
  [0, 2, 4, 5, 7, 9, 11],
  [0, 2, 3, 5, 7, 8, 10],
  [0, 2, 3, 5, 7, 9, 10],
  [0, 3, 5, 7, 10],
  [0, 2, 4, 6, 8, 10],
]
const pitchNames = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']
const signed = (n: number) => (n > 0 ? '+' : '') + n
const rounded = (v: number, min: number, max: number) => Math.max(min, Math.min(max, Math.round(v)))
function voice(p: Patch, note: number, steps: number) {
  if (!p.mode) return note + steps
  const allowed = scales[Math.round(p.mode)]!
  const tonic = Math.round(p.tonic!)
  const delta = Math.sign(steps)
  let next = note
  let remaining = Math.abs(steps)
  // Even an out-of-scale source walks to the nearest next member in the requested direction.
  for (let i = 0; remaining && i < 108; i++) {
    next += delta
    if (allowed.includes((((next - tonic) % 12) + 12) % 12)) remaining--
  }
  return next
}
function chance(seed: number, ordinal: number, slot: number) {
  let x = Math.imul(ordinal + 1, 0x85ebca6b) ^ Math.imul(slot, 0x9e3779b1) ^ seed
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d)
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b)
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296
}
type Part = { id: number; event: Hit }
// Leave a millisecond for the final release. A collapsed sweep must keep the root.
function sweepRoom(score: Score, h: Hit) {
  const room = score.length - h.at - score.tempo / 15000
  return room > 1e-9 ? room : 0
}
function parts(p: Patch, score: Score, h: Hit, ordinal: number, space: number): Part[] {
  const row: Part[] = [{ id: 0, event: { ...h } }]
  const room = sweepRoom(score, h)
  const used = new Set([h.note])
  for (const id of slots) {
    if (row.length - 1 >= space) break
    const odds = p['chance' + id]!
    if (!odds) continue
    const note = voice(p, h.note, Math.round(p['shift' + id]!))
    if (note < 0 || note > 127 || (used.has(note) && !(room && p.strum && p.repeat))) continue
    used.add(note)
    if (chance(p.seed!, ordinal, id) * 100 >= odds) continue
    const velocity = rounded(h.velocity * p['level' + id]! * 0.01, 1, 127)
    const event: Hit = { ...h, velocity, note }
    if (!p.expression) {
      delete event.bend
      delete event.pressure
      delete event.timbre
      delete event.curves
    }
    if (p.mode && event.bend) {
      // Twelve semitones span one octave of scale steps.
      const steps = (event.bend * scales[Math.round(p.mode)]!.length) / 12
      const bent = voice(p, note, rounded(steps, -24, 24))
      event.bend = Math.min(127, Math.max(0, bent)) - note
    }
    row.push({ id, event })
  }
  if (p.strum! < 0) row.reverse()
  const last = row.length - 1
  const interval = (Math.abs(p.strum!) * score.tempo) / 15000
  const curve = p.tension! * 0.01
  // Accumulate signed curvature across adjacent gaps. Every gap is bounded by 400 ms.
  const delays = [0]
  for (let i = 0; i < last; i++) {
    const phase = last > 1 ? 1 - (2 * i) / (last - 1) : 0
    delays.push(delays[i]! + Math.min(interval * (1 + curve * phase * 0.9), (400 * score.tempo) / 15000))
  }
  const stretch = delays[last]! > room ? room / delays[last]! : 1
  const tails = new Map<number, Hit>()
  for (const [i, { event }] of row.entries()) {
    event.at = h.at + delays[i]! * stretch
    event.length = Math.min(h.length, score.length - event.at)
    if (last && interval)
      event.velocity = rounded(event.velocity * (1 + p.swell! * 0.01 * ((2 * i) / last - 1)), 1, 127)
    const prev = tails.get(event.note)
    if (prev) prev.length = Math.min(prev.length, event.at - prev.at)
    tails.set(event.note, event)
  }
  return row.filter(v => v.event.length > 0)
}
function source(s: Score) {
  return s.notes
    .filter(
      h =>
        h.at >= 0 &&
        h.at < s.length &&
        h.length > 0 &&
        Number.isFinite(h.length) &&
        Number.isInteger(h.note) &&
        h.note >= 0 &&
        h.note < 128 &&
        Number.isInteger(h.velocity) &&
        h.velocity > 0 &&
        h.velocity <= 127,
    )
    .slice(0, noteLimit(s))
    .sort((a, b) => a.at - b.at)
}
// Reserve all roots before scheduling any strum. Only audible voices can close a note.
function arrange(p: Patch, score: Score, input: Hit[], preview?: number): Part[] {
  const output: Part[] = []
  let space = noteLimit(score) - input.length
  // Skip earlier chords when the current voice count cannot depend on their choices.
  if (preview !== undefined && input[preview] && (space === 0 || space >= (preview + 1) * slots.length)) {
    return parts(p, score, input[preview], preview, space)
  }
  for (const [ordinal, h] of input.entries()) {
    const row = parts(p, score, h, ordinal, space)
    if (ordinal === preview) return row
    space -= row.length - 1
    if (preview === undefined) output.push(...row)
  }
  return output
}
function process(p: Patch, score: Score) {
  const notes = arrange(p, score, source(score)).map(part => part.event)
  return { notes: notes.sort((a, b) => a.at - b.at) }
}
function learn(input: Hit[]) {
  const anchor = input[0]
  if (!anchor) return
  const shifts = [
    ...new Set(
      input
        .filter(h => h.at < anchor.at + anchor.length)
        .map(h => h.note - anchor.note)
        .filter(d => d !== 0 && Math.abs(d) <= 36),
    ),
  ]
  if (!shifts.length) return
  const patch: Patch = { mode: 0 }
  for (const id of slots) {
    patch['shift' + id] = shifts[id - 1] ?? 0
    patch['chance' + id] = id <= shifts.length ? 100 : 0
  }
  return patch
}
export const device: Device = {
  id: 'canyonchoir',
  title: 'Canyon Choir',
  kind: 'transform',
  surface: '#311b26',
  accent: '#ffb470',
  help: 'Each slot adds one voice. Chance zero mutes it. Strum spaces attacks in slot order or in reverse. Learn takes intervals held with the first note and returns to chromatic mode.',
  process,
  dials: [
    dial('strum', 'Strum', -400, 400, 28, 'ms'),
    dial('tension', 'Acceleration', -100, 100, 18, '%'),
    dial('swell', 'Crescendo', -100, 100, 14, '%'),
    menu('repeat', 'Strum repeats', ['Skip', 'Retrigger']),
    menu('mode', 'Intervals', [
      'Semitones',
      'Major steps',
      'Minor steps',
      'Dorian steps',
      'Minor pentatonic',
      'Whole tones',
    ]),
    menu('tonic', 'Scale tonic', pitchNames),
    menu('expression', 'Note expression', ['Root only', 'All voices'], 1),
    dial('seed', 'Chance seed', 0, 255, 41),
    ...slots.flatMap(i => [
      dial('shift' + i, 'Voice ' + i + ' interval', -36, 36, [7, 12, -12, 4, 14, 19][i - 1]!),
      dial('chance' + i, 'Voice ' + i + ' chance', 0, 100, [100, 100, 0, 0, 0, 0][i - 1]!, '%'),
      dial('level' + i, 'Voice ' + i + ' strength', 1, 200, [78, 61, 80, 64, 56, 43][i - 1]!, '%'),
    ]),
  ],
  presets: [
    { name: 'Sandstone', patch: { strum: 28, shift1: 7, shift2: 12 } },
    {
      name: 'Low arch',
      patch: { strum: -56, shift1: -12, shift2: -5, shift3: 3, chance3: 100, tension: 72, swell: -36 },
    },
    {
      name: 'Rain steps',
      patch: {
        mode: 3,
        shift1: 2,
        shift2: 4,
        shift3: 6,
        shift4: 8,
        chance3: 76,
        chance4: 43,
        strum: 76,
        tension: -48,
        swell: 32,
      },
    },
    {
      name: 'Twin shadow',
      patch: { strum: 125, shift1: 0, shift2: 7, shift3: 7, chance3: 100, repeat: 1, level1: 55, level3: 37 },
    },
  ],
  face(state) {
    const { html, svg, patch: p, tick, change } = state
    const input = source(state)
    const ordinal = Math.max(
      0,
      input.findLastIndex(h => h.at <= tick),
    )
    const anchor = input[ordinal]
    const row = arrange(p, state, input, ordinal)
    const repeats = anchor && sweepRoom(state, anchor) && p.strum && p.repeat
    const first = learn(input)
    const pitch = anchor?.note ?? 60
    const seen = new Set([pitch])
    const contour = [0, ...slots].map(id => {
      const offset = id ? Math.round(p['shift' + id]!) : 0
      const midi = voice(p, pitch, offset)
      const odds = id ? p['chance' + id]! : 100
      const clash = seen.has(midi) && id !== 0 && !repeats
      if (odds) seen.add(midi)
      const part = row.find(v => v.id === id)
      const muted = !part
      const on = !!part && tick >= part.event.at && tick < part.event.at + part.event.length
      return { id, offset, midi, odds, muted, on, clash, part }
    })
    return html`<style>
   .canyonchoir{container-type:inline-size;background:linear-gradient(156deg,#562b32,#281a28 65%);border:1px solid #955b52;padding:10px;border-radius:12px;color:#ffe8c2;font:600 12px/1.3 system-ui}
   .canyonchoir .cc-menu{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap}
   .canyonchoir .cc-menu b{font:italic bold 18px Georgia,serif;color:#ffd58e}
   .canyonchoir button{font:inherit;color:#fff2d5;background:#633039;cursor:pointer;min-height:44px;border:1px solid #ae6857;border-radius:6px;min-width:0;padding:4px 8px}
   .canyonchoir button:disabled{opacity:.6;cursor:default}.canyonchoir button:focus-visible{outline:2px solid #ffffdc;outline-offset:2px}
   .canyonchoir button:hover{border-color:#ffc695}
   .canyonchoir .cc-rock{display:block;width:100%;height:clamp(112px,34cqi,195px);margin:9px 0;border-radius:6px;background:#28182b}
   .canyonchoir .cc-tiles{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:5px}
   .canyonchoir .cc-tiles button{display:grid;gap:2px;background:#33202a;font:600 11px/1.2 monospace;padding:7px 3px}
   .canyonchoir .cc-tiles button[aria-pressed=true]{background:#ffcb93;color:#401f22;border-color:#ffe2bd}
   .canyonchoir .cc-tiles strong{font-size:17px}
   .canyonchoir .cc-tiles button[data-live=true]{box-shadow:inset 0 -4px #bb4125}
   .canyonchoir .cc-key{font:500 12px/1.5 ui-monospace,monospace;margin-top:8px;color:#f4cfc4}
   @container(max-width:355px){.canyonchoir .cc-tiles{grid-template-columns:repeat(3,minmax(0,1fr))}}
   </style>
   <section class="canyonchoir" aria-label="Interval choir">
   <div class="cc-menu"><b>${anchor ? 'Root ' + pitch : 'No notes'}</b>
   <button type="button" @click=${() => change({ strum: -p.strum! })} ?disabled=${!p.strum}>${p.strum! < 0 ? 'Reverse' : p.strum ? 'Forward' : 'Together'} · ${Math.abs(p.strum!)} ms</button>
   <button type="button" ?disabled=${!first} title="Needs two overlapping pitches" @click=${() => {
     if (first) change(first)
   }}>Learn</button></div>
   <svg viewBox="0 0 364 126" preserveAspectRatio="none" class="cc-rock" role="img" aria-label="Pitch cliffs for the root and six voices">
    <circle cx="292" cy="34" r="24" fill="#cb7960" opacity=".58"/>
    <path d="M0 43L29 34 53 56 81 48 127 82 180 71 199 79 279 59 341 55 364 40V126H0Z" fill="#623445"/>
    <path d="M0 89L44 92 112 70 153 99 240 95 312 64 364 83V126H0Z" fill="#874339"/>
    ${contour.map(({ id, midi, muted, on, part }) => {
      const x = id * 52 + 26,
        y = clampY(59 - (midi - pitch) * 1.45)
      return svg`<g transform="translate(${x} ${y})" opacity="${muted ? 0.46 : 1}">
       <path fill="${on ? '#ffe4b6' : part ? '#d57547' : '#583542'}" stroke="#f5b583" d="M-25 126L-19 11 -12 0H14L21 10 25 126Z"/>
       <path fill="#582231" opacity=".65" d="M-14 126L-11 9 13 9 18 126Z"/>
       <path stroke="#ffc488" stroke-width="2" d="M-12 0H14"/>
       <text y="24" text-anchor="middle" font-size="11" fill="#fff1d4">${muted ? '·' : midi}</text></g>`
    })}
   </svg>
   <div class="cc-tiles">${contour.slice(1).map(
     ({ id, offset, midi, odds, clash, on }) => html`<button type="button"
      aria-label="Voice ${id} chance ${odds} percent" aria-pressed="${!!odds}" data-live="${on}"
      @click=${() => change({ ['chance' + id]: odds ? 0 : 100 })}>
      <span>V${id}</span><strong>${signed(offset)}</strong>
      <span>${!odds ? 'Off' : clash ? 'Repeat' : midi < 0 || midi > 127 ? 'Range' : odds + '%'}</span>
    </button>`,
   )}</div>
    <div class="cc-key">${p.mode ? 'Scale steps' : 'Semitones'} · ${row.length} ${row.length === 1 ? 'voice' : 'voices'} ${!first ? '· Learn needs overlap' : ''}</div></section>`
  },
}
function clampY(value: number) {
  return Math.min(94, Math.max(9, value))
}
