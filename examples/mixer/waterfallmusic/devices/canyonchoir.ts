import type { Device, Dial, Hit, Patch, Score } from '@waterfallmusic/sdk/devices/types'
import { inputNotes, noteLimit } from '@waterfallmusic/sdk/devices/types'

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
    } else if (p.mode) {
      const degrees = scales[Math.round(p.mode)]!.length
      const resolve = (bend: number) => {
        const steps = (bend * degrees) / 12
        const bent = voice(p, note, rounded(steps, -24, 24))
        return Math.min(127, Math.max(0, bent)) - note
      }
      if (event.bend) event.bend = resolve(event.bend)
      if (event.curves?.bend) event.curves = { ...event.curves, bend: event.curves.bend.map(resolve) }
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
  return inputNotes(s)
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
    const toneName = (n: number) => (n < 0 || n > 127 ? '—' : pitchNames[n % 12]! + (Math.floor(n / 12) - 1))
    const delay = (h: Hit) => ((h.at - (anchor?.at ?? 0)) * 15000) / state.tempo
    const duration = Math.max(1, ...row.map(({ event }) => delay(event)))
    const paints = ['#f9dab1', '#ffb471', '#f39467', '#d97f87', '#cb94b5', '#ad99ce', '#91b8db']
    const height = (n: number) => clampY(55 - (n - pitch) * 1.42)
    return html`<style>
   .canyonchoir{container-type:inline-size;isolation:isolate;position:relative;
     color:#fff0d3;font:650 12px/1.3 system-ui,sans-serif;padding:clamp(8px,1.4cqi,15px);border:1px solid #210f18;border-radius:16px;
     background:repeating-linear-gradient(3deg,#24071414 0 1px,transparent 1px 5px),
     repeating-linear-gradient(174deg,#ffbc8b0b 0 2px,transparent 3px 8px),
     linear-gradient(115deg,#713833,#a45943 5%,#733334 19%,#612c32 64%,#914437 91%,#632328);
     box-shadow:inset 0 2px #ffcc9496,inset 0 -3px #36101e,inset -3px 0 4px #491623,inset 3px 0 5px #ff945930,0 3px 6px #1e0916}
   .canyonchoir *{min-width:0;box-sizing:border-box}
   .canyonchoir .cc-menu{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;
     background:linear-gradient(#411c26,#2c1823);border-radius:10px 10px 0 0;padding:7px 10px;box-shadow:inset 0 2px 4px #110415}
   .canyonchoir .cc-menu b{font:italic bold clamp(18px,3cqi,25px)/1.15 Georgia,serif;color:#ffd58e}
   .canyonchoir .cc-menu .cc-root{display:flex;align-items:baseline;gap:9px;flex:1;white-space:nowrap}
   .canyonchoir .cc-menu .cc-root span{color:#f2c191;font:600 12px/1.2 ui-monospace,monospace}
   .canyonchoir button{font:inherit;cursor:pointer;min-height:42px;border:1px solid #2b1321;
     padding:6px 11px;border-radius:6px;color:#ffeaca;
     background:linear-gradient(#975b47,#6a3437 51%,#532534 55%,#743c3f);
     box-shadow:inset 0 1px #ffa9758c,inset 0 -3px #401529,0 1px 2px #1e0c14}
   .canyonchoir button:disabled{color:#e0b298;cursor:default;background:#4a2c30;box-shadow:inset 0 1px #d3a3865c}
   .canyonchoir button:focus-visible{outline:2px solid #ffffdc;outline-offset:2px}
   .canyonchoir button:hover:enabled{border-color:#ffc695}
   .canyonchoir .cc-menu button:last-child:enabled{background:linear-gradient(#fff0d8,#e7bc85 51%,#db9966 56%,#efa976);color:#2a1221}
   .canyonchoir .cc-stage{position:relative;isolation:isolate;overflow:hidden;height:clamp(150px,30cqi,239px);
     background:linear-gradient(90deg,#321426e6,#832f3452 30%,#f08a465e 63%,#401429c4),
       linear-gradient(#19132da1,transparent 62%,#691f35b3),var(--cascade) center 47%/cover;
     box-shadow:inset 0 4px 12px #100419cc,inset 0 0 0 2px #1f0f1c}
   .canyonchoir .cc-rock{display:block;position:absolute;width:100%;height:100%;left:0;top:0}
   .canyonchoir .cc-pipe{position:absolute;width:12.3%;bottom:-9px;border:1px solid #2e1521;isolation:isolate;
     display:flex;flex-direction:column;align-items:center;padding:10px 2px 0;
     border-radius:50% 50% 3px 3px / 8px 8px 2px 2px;
     background:linear-gradient(90deg,#220f208c,#48203166 13%,#fffad87a 23%,#fffbe625 36%,#6b2b3522 52%,#1807279c 80%,#ffc98570),var(--cc-pipe);
     box-shadow:inset 0 2px 1px #ffecbda6,inset 0 -17px 9px #31091e8c,0 2px 5px #210e1e}
   .canyonchoir .cc-pipe::before{content:'';position:absolute;top:1px;left:4%;width:92%;height:8px;border-radius:50%;
     background:linear-gradient(#482632,#160b1e 65%);box-shadow:inset 0 1px 1px #160c0a,0 2px 1px #ffe7bda3}
   .canyonchoir .cc-pipe::after{content:'';position:absolute;bottom:21%;width:100%;height:11px;z-index:-1;
     background:linear-gradient(transparent 4%,#72333463 15%,#ffdeb56e 26%,#38152770 37%,transparent 38% 74%,#ffc9945e 80%,#4c293d80 88%,transparent 95%)}
   .canyonchoir .cc-pipe[data-off=true]{opacity:.4;box-shadow:none}
   .canyonchoir .cc-pipe[data-live=true]{box-shadow:inset 0 3px #fff6c8,inset 0 0 11px #fff2a2,0 0 9px #ffc78d;outline:1px solid #ffedae}
   .canyonchoir .cc-pipe strong{background:#321729dd;color:#ffecd8;padding:2px 4px;border-radius:4px;text-align:center;
     font:700 clamp(11px,1.9cqi,17px)/1.1 ui-monospace,monospace;min-width:70%;margin:6px 0 3px}
   .canyonchoir .cc-pipe[data-live=true] strong{background:#fff1c6;color:#391427;box-shadow:0 0 6px #fff1c1}
   .canyonchoir .cc-pipe small{display:block;background:#46182c;color:#fbebcb;border-radius:3px;font:700 11px/1.4 monospace;
     padding:0 3px;white-space:nowrap}
   .canyonchoir .cc-timeline{display:grid;grid-template-columns:auto 1fr auto;gap:10px;align-items:center;padding:5px 9px;
     background:#2b1422;color:#f9d5a7;box-shadow:inset 0 1px #efb88f44;border-radius:0 0 8px 8px;
     font:600 11px/1.3 ui-monospace,monospace}
   .canyonchoir .cc-timeline svg{display:block;width:100%;height:25px}
   .canyonchoir .cc-tiles{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:6px;
     margin-top:9px;padding:7px;border-radius:8px;background:linear-gradient(104deg,#280f1e,#3c1d28);box-shadow:inset 0 2px 5px #120613,0 1px #f1a87573}
   .canyonchoir .cc-tiles button{display:grid;gap:3px;color:#f7e5d8;background:linear-gradient(145deg,#68444b,#3e2631 66%);
     font:650 11px/1.2 ui-monospace,monospace;padding:7px 3px 10px;position:relative;
     box-shadow:inset 0 2px #a47672,inset 0 -5px #220d1a,0 2px 2px #130611}
   .canyonchoir .cc-tiles button[aria-pressed=true]{color:#2f1322;border-color:var(--cc-pipe);
     background:linear-gradient(#fff0d787,transparent 42%,#69232d47 47%,transparent 60%),var(--cc-pipe);
     box-shadow:inset 0 1px #ffe6c9,inset 0 -4px #612b3c69,0 3px 4px #1c0912}
   .canyonchoir .cc-tiles button::before{content:'';justify-self:center;background:#220f1d;
     width:39%;height:4px;border-radius:4px;box-shadow:0 1px #fff2;}
   .canyonchoir .cc-tiles button[data-live=true]::before{background:#fff5c4;box-shadow:0 0 6px #fff49c}
   .canyonchoir .cc-tiles strong{font:800 18px/1.1 system-ui,sans-serif}
   .canyonchoir .cc-key{font:600 12px/1.5 ui-monospace,monospace;margin-top:7px;color:#ffead9;text-shadow:0 1px #3c1328}
   @container (width<475px){
     .canyonchoir .cc-menu{padding:6px;gap:5px}
     .canyonchoir .cc-menu button{padding-inline:6px}
     .canyonchoir .cc-menu .cc-root{flex-direction:column;gap:1px}
     .canyonchoir .cc-tiles{grid-template-columns:repeat(3,minmax(0,1fr))}
     .canyonchoir .cc-tiles button{grid-template-columns:1fr 1fr;gap:3px;align-items:center;padding:6px 3px 8px}
     .canyonchoir .cc-tiles button::before{grid-column:1/-1}
     .canyonchoir .cc-tiles strong{grid-row:2/4;grid-column:1}
     .canyonchoir .cc-tiles span{grid-column:2}
     .canyonchoir .cc-pipe small{display:none}
     .canyonchoir .cc-pipe strong{padding-inline:1px;width:96%}
     .canyonchoir .cc-key{font-size:11px}}
   @container (width<315px){
     .canyonchoir .cc-menu .cc-root{white-space:normal;flex:1 1 100%;flex-direction:row;align-items:center;gap:6px}
     .canyonchoir .cc-menu button{flex:1}
     .canyonchoir .cc-tiles{padding:4px;gap:4px}
     .canyonchoir .cc-tiles strong{font-size:15px}
     .canyonchoir .cc-tiles span{font-size:10px}
     .canyonchoir .cc-pipe strong{font-size:10px}}
   </style>
   <section class="canyonchoir" aria-label="Interval choir">
   <div class="cc-menu"><div class="cc-root"><b>${anchor ? toneName(pitch) : 'No notes'}</b>${anchor ? html`<span>Root ${pitch}</span>` : null}</div>
   <button type="button" @click=${() => change({ strum: -p.strum! })} ?disabled=${!p.strum}>${p.strum! < 0 ? 'Reverse' : p.strum ? 'Forward' : 'Together'} · ${Math.abs(p.strum!)} ms</button>
   <button type="button" ?disabled=${!first} title=${first ? 'Learn the first held intervals' : 'Needs two overlapping pitches'} @click=${() => {
     if (first) change(first)
   }}>Learn</button></div>
   <div class="cc-stage" role="img" aria-label=${anchor ? 'Chord · ' + row.map(q => toneName(q.event.note)).join(' ') : 'Waiting for notes'}>
   <svg viewBox="0 0 364 126" preserveAspectRatio="none" class="cc-rock" aria-hidden="true">
     <path d="M0 27L17 22 32 36 38 36 54 48 78 38 86 40 112 73 136 76 156 97 180 105 202 91 221 87 240 61 253 58 271 35 297 28 312 40 329 21 344 25 364 15V126H0Z" fill="#48203b" fill-opacity=".68"></path>
     <path d="M0 47L19 44 38 75 65 72 77 84 91 79 148 102 202 95 260 69 272 74 309 54 351 51 364 32V126H0Z" fill="#a14939" fill-opacity=".6"></path>
     ${Array.from(
       { length: 13 },
       (
         _,
         i,
       ) => svg`<path d=${'M' + (135 + i * 3) + ' ' + (32 + (i % 3) * 3) + ' Q' + (155 + i * 3) + ' 32 ' + (160 + i * 3) + ' 63 T' + (165 + i * 3) + ' 98 L' + (173 + i * 2) + ' 104'}
        fill="none" stroke="#ffddc4" stroke-width=${i % 4 ? 1.1 : 2.3} opacity=${0.2 + 0.2 * (i % 3)}></path>`,
     )}
     ${[0, 1, 2].map(i => svg`<ellipse cx="181" cy="105" rx=${28 + i * 16} ry=${4 + i * 3} fill="none" stroke="#ffd4b3" stroke-opacity=".52"></ellipse>`)}
   </svg>
   ${contour.map(
     ({
       id,
       midi,
       muted,
       on,
       part,
     }) => html`<div aria-hidden="true" class="cc-pipe" data-off=${String(muted)} data-live=${String(on)}
      style=${'--cc-pipe:' + paints[id] + ';left:' + ((100 / 7) * (id + 0.5) - 6.15) + '%;top:' + height(midi) / 1.4 + '%'}>
      <strong>${part ? midi : '·'}</strong>${part ? html`<small>${toneName(midi)}</small>` : null}
   </div>`,
   )}
   </div>
   <div class="cc-timeline">
    <span>Strum</span>
    <svg viewBox="0 0 270 25" preserveAspectRatio="none" role="img" aria-label=${'Attack times in milliseconds · ' + row.map(q => Math.round(delay(q.event))).join(', ')}>
      <path d="M1 23H269" stroke="#deb49965" vector-effect="non-scaling-stroke"></path>
      ${row.map(({ event, id }, i) => {
        const x = 5 + (delay(event) / duration) * 260
        const h = 2 + (event.velocity / 127) * 20
        return svg`<rect x=${x - 3} y=${23 - h} width="6" height=${h} rx="1" fill=${paints[id]}></rect>
         ${
           i
             ? svg`<path d=${'M' + (5 + (delay(row[i - 1]!.event) / duration) * 260) + ' ' + (21 - (row[i - 1]!.event.velocity / 127) * 20) + ' L' + x + ' ' + (23 - h)}
           fill="none" stroke="#ffeab79c" vector-effect="non-scaling-stroke"></path>`
             : null
         }`
      })}
    </svg>
    <span>${row.length > 1 ? Math.round(delay(row.at(-1)!.event)) : 0} ms</span>
   </div>
   <div class="cc-tiles">${contour.slice(1).map(
     ({ id, offset, midi, odds, clash, on }) => html`<button type="button"
      aria-label="Voice ${id} chance ${odds} percent" aria-pressed="${!!odds}" data-live="${on}" style=${'--cc-pipe:' + paints[id]}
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
