import { keyButton } from '@waterfallmusic/sdk/choice'
import type { Device, Dial, Face, Hit, Patch, Score } from '@waterfallmusic/sdk/devices/types'
import { stripControllers } from '@waterfallmusic/sdk/devices/types'

const slots = Array.from({ length: 8 }, (_, i) => i + 1)
const anchors = [0, ...slots]
const initial = [0, 98, -1, 42, 71, -1, 18, -1, 0]
const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v))
const dial = (
  key: string,
  label: string,
  value: number,
  max: number,
  min = 0,
  unit = '',
  step = 1,
): Dial => ({ key, label, value, min, max, step, unit })
const select = (key: string, label: string, choices: string[], value = 0): Dial => ({
  ...dial(key, label, value, choices.length - 1),
  choices,
})
const dials: Dial[] = [
  select('mode', 'CC range', ['Bipolar', 'Unipolar', 'Window']),
  dial('floor', 'Window low', 26, 127),
  dial('ceiling', 'Window high', 109, 127),
  dial('depth', 'Depth', 82, 100, 0, '%'),
  dial('offset', 'Offset', 0, 100, -100, '%'),
  dial('velocity', 'Velocity', 64, 100, 0, '%'),
  select('clock', 'Timing', ['Steps', 'Hertz']),
  dial('duration', 'Cycle', 4, 16, 0.5, 'steps', 0.5),
  dial('frequency', 'Free rate', 2, 16, 0.25, 'Hz', 0.25),
  select('loop', 'While held', ['Once', 'Loop']),
  { ...dial('sustain', 'Hold point', 0, 7), advanced: true },
  dial('jitter', 'Variation', 0, 100, 0, '%'),
  dial('smooth', 'Smooth', 12, 200, 0, 'ms'),
  dial('echo', 'Echo depth', 0, 88, 0, '%'),
  dial('spacing', 'Echo gap', 2, 12, 0.25, 'steps', 0.25),
  dial('arc', 'Curvature', 0, 100, -100, '%'),
  select('snap', 'Value snap', ['Off', 'Quarters', 'Eighths', 'Sixteenths']),
  // What becomes of events on the track that move a target as well.
  { ...select('takeover', 'Track events', ['Mix', 'Replace'], 1), advanced: true },
  ...anchors.map(i => ({
    ...dial('point' + i, 'Point ' + i, initial[i]!, 100, i > 0 && i < 8 ? -1 : 0, '%'),
    advanced: true,
  })),
  ...slots.flatMap(i => [
    { ...dial('cc' + i, 'Target ' + i, i === 1 ? 74 : -1, 119, -1, 'CC'), reserved: stripControllers },
    dial('amount' + i, 'Amount ' + i, 100, 100, -100, '%'),
  ]),
]
for (const d of dials) {
  if (d.key === 'duration') d.shown = p => !p.clock
  if (d.key === 'frequency') d.shown = p => !!p.clock
  if (d.key === 'sustain') d.shown = p => !p.loop
  if (d.key === 'floor' || d.key === 'ceiling') d.shown = p => p.mode === 2
  if (d.key === 'spacing') d.shown = p => !!p.echo
  if (d.key.startsWith('amount')) d.shown = p => p['cc' + d.key.slice(6)]! >= 0
}
function settings(p: Patch) {
  const out: Patch = {}
  for (const f of dials) out[f.key] = clamp(Math.round((p[f.key] ?? f.value) / f.step) * f.step, f.min, f.max)
  return out
}
function layout(values: number[]) {
  return Object.fromEntries(anchors.map(i => ['point' + i, values[i]!]))
}
function points(p: Patch) {
  return anchors.filter(i => p['point' + i]! >= 0)
}
function curve(p: Patch, nodes: number[], phase: number) {
  let left = 0
  for (const right of nodes) {
    if (right > left && phase * 8 <= right) {
      const t = clamp((phase * 8 - left) / (right - left))
      const u = t ** (2 ** (p.arc! / 50))
      return (p['point' + left]! * (1 - u) + p['point' + right]! * u) * 0.01
    }
    left = right
  }
  return p.point8! * 0.01
}
function span(p: Patch, tempo: number) {
  return p.clock ? tempo / (15 * p.frequency!) : p.duration!
}
function targets(p: Patch) {
  const map = new Map<number, number>()
  for (const id of slots) {
    const cc = p['cc' + id]!
    const gain = p['amount' + id]! * 0.01
    if (cc >= 0 && !stripControllers.includes(cc) && gain && !map.has(cc)) map.set(cc, gain)
  }
  return map
}
function phase(p: Patch, elapsed: number, held: number, period: number) {
  if (elapsed < 0) return -1
  if (p.loop) return elapsed < held ? (elapsed / period) % 1 : -1
  const point = p.sustain!
  const freeze = (point * period) / 8
  if (point && p['point' + point]! >= 0 && held > freeze) {
    elapsed -= clamp(elapsed - freeze, 0, held - freeze)
  }
  return elapsed > period ? -1 : elapsed / period
}
// Each onset owns its contour until the next onset. A chord uses the strongest
// velocity, breaking ties by hold length. Extra contours only drive controllers.
function attacks(notes: Hit[]) {
  const events: Hit[] = []
  for (const n of notes) {
    const last = events.at(-1)
    if (last && n.at - last.at < 1e-7) {
      if (n.velocity > last.velocity || (n.velocity === last.velocity && n.length > last.length))
        events[events.length - 1] = n
    } else events.push(n)
  }
  return events
}
function process(values: Patch, s: Score) {
  const p = settings(values)
  const until = s.until ?? s.length
  const notes = s.notes
    .slice(0, 512)
    .filter(
      n =>
        n.at >= 0 &&
        n.at < s.length &&
        n.length > 0 &&
        n.velocity >= 1 &&
        n.velocity <= 127 &&
        n.note >= 0 &&
        n.note <= 127,
    )
    .map(n => ({ ...n, length: Math.min(n.length, until - n.at) }))
    .sort((a, b) => a.at - b.at)
  const sends = targets(p)
  // A held input resumes its contour at its real age without another note-on.
  const held = s.held ? attacks([...s.held].sort((a, b) => a.at - b.at)).slice(-1) : []
  const onsets = [...held, ...attacks(notes)]
  // From the first strike on the curve owns its controllers, or two writers
  // would pull them back and forth. That goes on in bars without a strike.
  const struck = p.takeover && onsets[0] ? onsets[0].at : Infinity
  const original = s.controls.slice(0, 1024)
  const given = original.filter(c => !s.taken?.has(c.cc))
  const controls = given.filter(c => c.at < struck || !sends.has(c.cc))
  const nodes = points(p)
  const budget = Math.floor((1024 - controls.length) / Math.max(1, sends.size))
  // Controller replacement is atomic. With no space for a sample per
  // destination the track keeps its original writers.
  if (!onsets.length || !sends.size) return { notes, controls: given }
  if (!budget) return { notes, controls: original }
  const period = span(p, s.tempo)
  const tail = p.echo! ? 3 : 0
  const half = p.mode === 1 ? 0 : 0.5
  const last = new Map<number, number>()
  // Decimate the regular sampling grid before dropping attacks. Include release
  // and sustain boundaries explicitly so long rests never steal their slots.
  const delta = Math.max(Math.min(0.25, period / 16), s.length / Math.max(1, budget - onsets.length * 3))
  let remaining = budget
  for (const [i, note] of onsets.entries()) {
    if (!remaining) break
    const limit = onsets[i + 1]?.at ?? s.length
    const hold =
      p.sustain! && p['point' + p.sustain!]! >= 0 ? Math.max(0, note.length - (p.sustain! * period) / 8) : 0
    const duration = (p.loop ? note.length : period + hold) + tail * p.spacing!
    // Only a held key can resume in the next slice. End the other
    // contours here so a trailing echo cannot leave its CC hanging.
    // The end of a file lets the key go, and the next pass begins without it.
    const continues = Math.min(until, s.cut ?? until) > s.length && note.at + note.length > s.length
    const reset = !continues && i === onsets.length - 1 ? (limit - note.at) * 0.99999 : Infinity
    const stop = Math.min(duration, limit - note.at, reset)
    if (note.at + stop < 0) continue
    const times = new Set([0, stop])
    if (note.length < stop) times.add(note.length)
    if (!p.loop && hold) times.add(Math.min(stop, (p.sustain! * period) / 8))
    // Replay the elapsed grid silently to recover the smoothing filter.
    for (let j = 1; j * delta < stop; j++) times.add(j * delta)
    const strength = 1 - (1 - note.velocity / 127) * p.velocity! * 0.01
    const random =
      (Math.imul(
        Math.round((note.at < 0 ? note.at + Math.ceil(-note.at / s.length) * s.length : note.at) * 8192) +
          note.note +
          1,
        0x9e3779b1,
      ) >>>
        0) /
        2147483648 -
      1
    const power = p.depth! * 0.01 * strength * (1 + 0.45 * random * p.jitter! * 0.01)
    let z = 0,
      previous = 0
    for (const t of Array.from(times).sort((a, b) => a - b)) {
      const at = note.at + t
      if (at >= limit || !remaining) break
      let value = 0
      for (let k = 0; k <= tail; k++) {
        const u = phase(p, t - k * p.spacing!, note.length, period)
        if (u >= 0) value += (curve(p, nodes, u) - half) * (p.echo! * 0.01) ** k
      }
      // Reset on release or the last contour endpoint, even with smoothing on.
      const factor = p.smooth! ? -Math.expm1((-(t - previous) * 15000) / s.tempo / p.smooth!) : 1
      z = t >= duration || t === reset ? 0 : z + (value - z) * factor
      previous = t
      if (at < 0) continue
      for (const [cc, amount] of sends) {
        const base = half + p.offset! * 0.005
        const normalized = clamp(base + power * amount * z)
        const level = Math.round(
          p.mode === 2 ? p.floor! + normalized * (p.ceiling! - p.floor!) : 127 * normalized,
        )
        if (last.get(cc) !== level || t === 0) {
          controls.push({ at, cc, value: level })
          last.set(cc, level)
        }
      }
      remaining--
    }
  }
  if (p.takeover && !last.size) return { notes, controls: given }
  // Preserve local per-note slide. The channel stream now has a single
  // explicit owner, including when its value stays constant for the note.
  if (p.takeover && last.has(74))
    for (const h of notes) if (h.timbre !== undefined || h.curves?.timbre) h.channelSlide = true
  return {
    notes,
    controls: controls.sort((a, b) => a.at - b.at),
    ...(p.takeover && { taken: sends.keys() }),
  }
}
let preview: { key: string; events: ReturnType<typeof process> } | undefined
function face(state: Face) {
  const { html, svg, patch, change, tick } = state
  const p = settings(patch)
  const nodes = points(p)
  const key = JSON.stringify([
    p,
    state.length,
    state.tempo,
    state.until,
    state.controls,
    state.held,
    state.notes.map(h => [h.at, h.length, h.note, h.velocity]),
  ])
  if (preview?.key !== key) preview = { key, events: process(p, state) }
  const events = preview.events
  const sends = targets(p)
  const period = span(p, state.tempo)
  const path = Array.from(
    { length: 129 },
    (_, i) => [10 + i * 2, 109 - curve(p, nodes, i / 128) * 96] as const,
  )
  const trace = path.map(pair => pair.join(',')).join(' ')
  const waterline = path
    .filter((_, i) => i % 2 === 0)
    .map(([x, y]) => ((x * 100) / 276).toFixed(3) + '% ' + ((y * 100) / 122).toFixed(3) + '%')
    .join(',')
  const active = attacks(events.notes).findLast(h => h.at <= tick) ?? state.held?.at(-1)
  const play = active ? phase(p, tick - active.at, active.length, period) : -1
  const steps = [100, 4, 8, 16][p.snap!]!
  const edit = (index: number, value: number) => {
    change({ ['point' + index]: Math.round((Math.round(steps * clamp(value)) / steps) * 100) })
  }
  const clear = () => change({ ...layout([0, -1, -1, -1, -1, -1, -1, -1, 0]), sustain: 0 })
  const remove = (i: number) => {
    if (i > 0 && i < 8) change({ ['point' + i]: -1, ...(p.sustain === i ? { sustain: 0 } : {}) })
  }
  const draw = (event: PointerEvent) => {
    if (event.type === 'pointermove' && !event.buttons) return
    const element = event.currentTarget as SVGSVGElement
    if (event.type === 'pointerdown') {
      if (event.button > 0) return
      element.setPointerCapture(event.pointerId)
    }
    if (!element.hasPointerCapture(event.pointerId)) return
    const box = element.getBoundingClientRect()
    if (box.width <= 0 || box.height <= 0) return
    const x = clamp((((event.clientX - box.left) * 276) / box.width - 10) / 256)
    const y = clamp((109 - ((event.clientY - box.top) * 122) / box.height) / 96)
    edit(Math.round(x * 8), y)
  }
  const nudge = (event: KeyboardEvent, i: number, value: number) => {
    const key = event.key
    if (key === 'Delete' || key === 'Backspace') remove(i)
    else if (key === 'Home' || key === 'End') edit(i, key === 'Home' ? 0 : 1)
    else if (key === 'ArrowDown' || key === 'ArrowUp') {
      const direction = key === 'ArrowDown' ? -1 : 1
      const jump = event.shiftKey && !p.snap ? 10 : 1
      edit(i, (value < 0 ? 0.5 : value / 100) + (direction * jump) / steps)
    } else return
    event.preventDefault()
    event.stopPropagation()
  }
  const hold = (index: number) => {
    if (index && index < 8)
      change({
        sustain: index === p.sustain ? 0 : index,
        ...(p['point' + index]! < 0 ? { ['point' + index]: 50 } : {}),
      })
  }
  const pin = (i: number) => {
    const x = 10 + i * 32
    const y = 109 - p['point' + i]! * 0.96
    const held = p.sustain === i && i > 0 && !p.loop
    const d = 'M' + x + ' ' + y + 'h.01'
    return svg`<g fill="none" stroke-linecap="round">
      <path d=${'M' + x + ' ' + y + 'V109'} stroke=${held ? '#ffde8d' : '#a7ffef'} opacity=".42" vector-effect="non-scaling-stroke"/>
      <path d=${d} stroke="#042f38" stroke-width="15" vector-effect="non-scaling-stroke"/>
      <path d=${d} stroke=${held ? '#ffd073' : '#cefff1'} stroke-width="11" vector-effect="non-scaling-stroke"/>
      <path d=${d} stroke=${held ? '#e07846' : '#208c8e'} stroke-width="5" vector-effect="non-scaling-stroke"/>
    </g>`
  }
  return html`<style>
    .unit[data-model="foamcurve"]{--rim:#ccf7ed;--cap:#267377}
    .foamcurve-face {
      display:grid;
      grid-template-columns:minmax(0,1fr);
      padding:clamp(6px,1.2cqi,12px);
      border:1px solid #17313a;
      border-radius:12px;
      background:
        repeating-linear-gradient(0deg,#fff1 0 1px,#0000 1px 3px),
        linear-gradient(157deg,#edfdf5 0%,#98cfcc 21%,#559fa4 57%,#3c777f);
      color:#123944;
      font:700 12px/1.25 Arial,sans-serif;
      gap:6px;
      text-shadow:0 1px #e4fff48a;
      box-shadow:inset 1px 2px #f2ffff90,inset -1px -3px #17343888,0 3px 5px #06090773;
    }
    .foamcurve-face *{box-sizing:border-box;min-width:0}
    .foamcurve-face .fc-head,.foamcurve-face .fc-ports{
      display:flex;
      align-items:center;
      flex-wrap:wrap;
      gap:4px 10px;
      justify-content:space-between;
    }
    .foamcurve-face .fc-head b{
      font:italic 900 clamp(14px,2.2cqi,21px) Arial,sans-serif;
      letter-spacing:-.025em;
      color:#092833;
    }
    .foamcurve-face :is(button, music-key){
      display:grid;
      justify-content:center;
      align-content:center;
      min-height:34px;
      cursor:pointer;
      padding:5px 1px;
      border-radius:5px;
      font:bold 12px/1.2 monospace;
      color:#e8ffff;
      background:linear-gradient(#357482,#204454 55%,#12323f 57%,#17414c);
      border:1px solid #042332;
      text-shadow:0 1px #082029;
      box-shadow:inset 0 1px #caeefe70,inset 0 -2px #02222d6e,0 2px 2px #051a1e97;
    }
    .foamcurve-face :is(button, music-key):hover{filter:brightness(1.14)}
    .foamcurve-face :is(button:focus-visible, music-key[data-ring]){outline:2px solid #fff9bb;outline-offset:1px;z-index:1}
    .foamcurve-face :is(button, music-key):is(:active, [data-down]){transform:translateY(1px)}
    .foamcurve-face .fc-head :is(button, music-key){
      color:#073441;
      border-color:#224d56;
      font:bold 12px Arial,sans-serif;
      text-shadow:0 1px #fff8;
      border-radius:20px;
      padding-inline:14px;
      background:linear-gradient(#f4fffc,#c4e5e0 48%,#99c2c0 51%,#85b5b7);
    }
    .foamcurve-face .fc-frame{
      padding:4px;
      border-radius:10px;
      border:1px solid #041e26;
      background:linear-gradient(#183a41,#072737);
      box-shadow:inset 0 2px 3px #02191eb8,0 1px #caffffab;
      color:#c4fff1;
      text-shadow:0 1px 2px #092629;
    }
    .foamcurve-face .fc-ports {
      padding:4px 6px 6px;
      color:#b4f0ee;
      font:700 12px/1.25 monospace;
      justify-content:flex-start;
    }
    .foamcurve-face .fc-ports strong{font:inherit;color:#ffda91; margin-left:auto}
    .foamcurve-face .fc-ports b{color:#87f4cc}
    .foamcurve-face .fc-ports b::before{
      content:"";display:inline-block;
      width:7px;height:7px;border-radius:50%;
      background:radial-gradient(circle at 38% 30%,#fff,#67ffc7 40%,#056244);
      box-shadow:0 0 5px #4fe7b5;
      vertical-align:1px;margin-right:5px;
    }
    .foamcurve-face .fc-glass{
      position:relative;
      overflow:hidden;
      border-radius:5px;
      background:
        repeating-linear-gradient(0deg,transparent 0 2px,#001a244d 2px 3px),
        radial-gradient(ellipse at 35% 45%,#0e5862,#052535 81%);
    }
    .foamcurve-face .fc-glass::after{
      position:absolute;content:"";inset:0;pointer-events:none;
      background:linear-gradient(160deg,#d8ffff1f,transparent 34%,#0fe1c610 34.5%,transparent);
      box-shadow:inset 1px 2px 8px #001c25b0;
    }
    .foamcurve-face .fc-water{
      position:absolute;inset:0;pointer-events:none;
      background:
        linear-gradient(#16cab13d,#0b9fc14d 44%,#042637d9 95%),
        repeating-linear-gradient(90deg,#afffef1c 0 1px,#0000 1px 6px),
        var(--cascade) 50% 57% / cover;
    }
    .foamcurve-face .fc-glass svg{
      position:relative;
      display:block;
      width:100%;
      height:clamp(143px,26cqi,241px);
      touch-action:none;
      cursor:crosshair;
    }
    .foamcurve-face .fc-bank {
      display:grid;
      gap:4px;
      background:linear-gradient(#27616d,#123d4a);
      padding:5px 6px 8px;
      border-radius:6px;
      box-shadow:inset 0 1px 3px #05232d96,0 1px #cee7de77;
    }
    .foamcurve-face .fc-hint {
      display:flex;justify-content:space-between;
      color:#d4f9ef;
      font:700 11px/1.3 Arial,sans-serif;
      letter-spacing:.05em;
      text-transform:uppercase;
      text-shadow:0 1px #062534;
    }
    .foamcurve-face .fc-hint b{font:700 11px monospace;letter-spacing:.02em;color:#b4e7df}
    .foamcurve-face .fc-points,.foamcurve-face .fc-actions{
      display:grid;
      grid-template-columns:repeat(9,minmax(0,1fr));
      gap:clamp(2px,.6cqi,6px);
    }
    .foamcurve-face .fc-actions{grid-template-columns:repeat(7,minmax(0,1fr))}
    .foamcurve-face .fc-points :is(button, music-key){
      font-size:13px;
      min-height:41px;
      align-items:center;
      justify-content:stretch;
      gap:5px;
    }
    .foamcurve-face .fc-points i{
      margin:0 12%;
      height:4px;
      border-radius:2px;
      background:linear-gradient(to right,#b4ffe5 var(--fill),#04212a var(--fill));
      box-shadow:0 1px #e3ffff22;
    }
    .foamcurve-face .fc-points :is(button, music-key)[data-empty="1"]{
      background:#0b313c;color:#88dcd1;font-size:17px;
      box-shadow:inset 0 1px 5px #021b24,0 1px #93ece855;
    }
    .foamcurve-face .fc-points :is(button, music-key)[data-empty="1"] i{display:none}
    .foamcurve-face .fc-bank :is(button, music-key)[aria-pressed=true]{
      color:#482312;
      background:linear-gradient(#fff4bc,#ffd48a 54%,#f6b65a 55%,#e69741);
      text-shadow:0 1px #fff4be;
      box-shadow:inset 0 1px #fff1db,0 0 7px #f3a44877;
    }
    @container (width < 380px) {
      .foamcurve-face .fc-head {gap:5px}
      .foamcurve-face .fc-head span{font-size:11px}
      .foamcurve-face .fc-head :is(button, music-key){padding-inline:7px}
      .foamcurve-face .fc-points :is(button, music-key){font-size:11px;padding-inline:0}
      .foamcurve-face .fc-bank{padding-inline:2px}
      .foamcurve-face .fc-hint {font-size:10px;letter-spacing:0}
    }
    @container (width < 270px) {
      .foamcurve-face .fc-points{grid-template-columns:repeat(5,minmax(0,1fr))}
    }
  </style>
  <div class="foamcurve-face">
    <div class="fc-head">
      <b>${active && play >= 0 ? 'Note ' + active.note : 'Envelope'}</b>
      <span>${sends.size} CC · ${Math.max(0, events.controls.length - state.controls.length)} changes</span>
      ${keyButton(html, { label: 'Clear' }, 'Clear', clear)}
    </div>
    <div class="fc-frame">
      <div class="fc-ports">
        ${sends.size ? [...sends.keys()].map(cc => html`<b>CC ${cc}</b>`) : 'Disconnected'}
        <strong>${p.clock ? p.frequency + ' Hz' : p.duration + ' steps'}</strong>
      </div>
      <div class="fc-glass">
        <div class="fc-water" aria-hidden="true" style=${'clip-path:polygon(3.62% 100%,' + waterline + ',96.38% 100%)'}></div>
        <svg viewBox="0 0 276 122" preserveAspectRatio="none" role="img" aria-label="Controller shape over one cycle"
          @pointerdown=${draw} @pointermove=${draw}>
          ${anchors.map(i => svg`<path d=${'M' + (10 + i * 32) + ' 8v106'} stroke="#bbf8ef6b" vector-effect="non-scaling-stroke" stroke-dasharray="1 3"/>`)}
          ${[13, 37, 61, 85, 109].map(y => svg`<path d=${'M10 ' + y + 'h256'} stroke="#c2fff950" vector-effect="non-scaling-stroke"/>`)}
          ${path.filter((_, i) => i % 4 === 0).map(([x, y]) => svg`<path d=${'M' + x + ' ' + y + 'V109'} stroke="#86ffdf42" vector-effect="non-scaling-stroke"/>`)}
          <polyline points=${trace} stroke="#77ffe959" stroke-width="9" fill="none" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
          <polyline points=${trace} stroke="#afffdf" stroke-width="3" fill="none" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
          ${nodes.map(pin)}
          ${play >= 0 ? svg`<path d=${'M' + (10 + play * 256) + ' 3v116'} stroke="#ffdf8a" stroke-width="2" vector-effect="non-scaling-stroke"/>` : null}
        </svg>
      </div>
    </div>
    <div class="fc-bank">
      <div class="fc-hint">Point levels <b>${nodes.length} / 9</b></div>
      <div class="fc-points">${anchors.map(i => {
        const v = p['point' + i]!
        const action = v < 0 ? 'Insert' : i > 0 && i < 8 ? 'Remove' : 'Invert'
        return keyButton(
          html,
          {
            label: 'Point ' + i + ' ' + (v < 0 ? 'insert' : v + ' percent'),
            hint: action + ' point ' + i,
            data: { empty: Number(v < 0) },
            keydown: e => nudge(e, i, v),
          },
          html`<i style=${'--fill:' + Math.max(0, v) + '%'}></i>${v < 0 ? '+' : v}`,
          () => (v < 0 ? edit(i, 0.5) : i > 0 && i < 8 ? remove(i) : edit(i, 1 - v / 100)),
        )
      })}</div>
      ${
        p.loop
          ? null
          : html`<div class="fc-hint">Hold point
        <b>${p.sustain && !p.loop && nodes.includes(p.sustain) ? p.sustain : 'Off'}</b>
      </div>
      <div class="fc-actions">${slots
        .slice(0, 7)
        .map(i =>
          keyButton(html, { label: 'Hold at point ' + i, pressed: p.sustain === i }, i, () => hold(i)),
        )}</div>`
      }
    </div>
  </div>`
}
export const device: Device = {
  id: 'foamcurve',
  title: 'Foam Curve',
  kind: 'transform',
  accent: '#82f6c3',
  surface: '#063041',
  help: 'Draw a controller contour for each note attack. A target of −1 disconnects its CC. The strongest simultaneous note starts the contour.',
  dials,
  presets: [
    { name: 'Foam line', patch: {} },
    {
      name: 'Surface tension',
      patch: { ...layout([12, -1, 95, -1, -1, -1, 62, -1, 12]), mode: 1, sustain: 6, arc: -45 },
    },
    {
      name: 'Wavelets',
      patch: {
        ...layout([10, 80, 30, 85, 30, 98, 40, 72, 10]),
        loop: 1,
        duration: 2,
        velocity: 0,
      },
    },
    {
      name: 'Undercut',
      patch: {
        ...layout([50, -1, -1, -1, 0, -1, 95, -1, 50]),
        mode: 2,
        arc: 40,
        echo: 40,
        spacing: 1,
      },
    },
    {
      name: 'Drift',
      patch: {
        ...layout([50, 60, 95, -1, 50, -1, 5, 40, 50]),
        clock: 1,
        frequency: 1.5,
        loop: 1,
        jitter: 52,
        smooth: 48,
      },
    },
    {
      name: 'Mirror pool',
      patch: {
        ...layout([50, 100, -1, -1, 20, -1, 75, -1, 50]),
        cc2: 71,
        amount2: -70,
        echo: 48,
        spacing: 2,
      },
    },
  ],
  process,
  face,
}
