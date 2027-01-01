import type { Device, Hit, Patch, Score } from '@waterfallmusic/sdk/devices/types'

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
const nearest = (n: number) => Math.round(n * 100) / 100
const steps = [0, 0.25, 0.5, 1, 2]
const letters = ['A', 'B', 'C']
type Anchor = { name: string; time: number; speed: number }

function anchors(p: Patch): Anchor[] {
  const names = p.points! < 1.5 ? ['B'] : p.points! < 2.5 ? ['A', 'C'] : letters
  return names
    .map(name => ({ name, time: p['time' + name]! / 100, speed: p['speed' + name]! / 100 }))
    .sort((a, b) => a.time - b.time)
}

// Linear speed between anchors means elapsed time is the integral of
// reciprocal speed. Positive rates keep the note order monotonic.
function clock(p: Patch, length: number) {
  const start = Math.min(length, p.start!)
  const span = p.span! ? Math.min(length - start, p.span!) : length - start
  const points = anchors(p)
  const knots: Anchor[] = []
  for (const a of points) {
    const last = knots.at(-1)
    if (last && last.time === a.time) knots.pop()
    knots.push(a)
  }
  if (knots[0]!.time > 0) knots.unshift({ name: '', time: 0, speed: 1 })
  if (knots.at(-1)!.time < 1) knots.push({ name: '', time: 1, speed: 1 })
  const elapsed = (phase: number) => {
    let sum = 0
    for (let i = 1; i < knots.length; i++) {
      const a = knots[i - 1]!,
        b = knots[i]!
      const width = Math.min(phase, b.time) - a.time
      if (width <= 0) break
      const slope = (b.speed - a.speed) / (b.time - a.time)
      sum += Math.abs(slope) < 1e-9 ? width / a.speed : Math.log1p((slope * width) / a.speed) / slope
    }
    return sum
  }
  const total = elapsed(1)
  const outSpan = p.fit ? span : span * total
  const end = start + span
  const grid = steps[Math.round(p.snap!)]!
  const fixed = knots.every(a => a.speed === 1) || (!!p.fit && knots.every(a => a.speed === knots[0]!.speed))
  const project = (t: number) => {
    if (t <= start || !span) return t
    if (t >= end) return start + outSpan + (t - end)
    if (fixed) return t
    const offset = (elapsed((t - start) / span) * outSpan) / total
    return start + offset
  }
  const map = (t: number, isEnd: boolean) => {
    const warped = project(t)
    if (!grid || t > end || (isEnd && t === end)) return warped
    const snapped = Math.round((warped - start) / grid) * grid
    // Keep snapped attacks inside the edited interval even if the nearest
    // line coincides with its exclusive right edge.
    const last = isEnd
      ? outSpan
      : Math.max(0, (Math.ceil(Math.min(length - start, outSpan) / grid) - 1) * grid)
    return start + Math.min(last, snapped)
  }
  return { start, end, outSpan, span, points, knots, map, project }
}

function process(p: Patch, s: Score) {
  const lane = clock(p, s.length)
  const notes: Hit[] = []
  for (const n of s.notes.slice(0, 512)) {
    if (n.at < lane.start || n.at >= lane.end) {
      notes.push({ ...n })
      continue
    }
    const shortest = Math.min(n.length, 1 / 192)
    const at = Math.min(s.length - shortest, lane.map(n.at, false))
    const release = p.ends ? lane.map(n.at + n.length, true) : at + n.length
    const length = Math.min((s.until ?? s.length) - at, Math.max(shortest, p.ends ? release - at : n.length))
    if (length > 0) notes.push({ ...n, at, length })
  }
  return { notes: notes.sort((a, b) => a.at - b.at) }
}

const makeDial = (key: string, label: string, min: number, max: number, value: number, unit = '') => ({
  key,
  label,
  min,
  max,
  value,
  unit,
  advanced: key === 'points' || /^(time|speed)[ABC]$/.test(key),
  step: 1,
})
const plotX = (time: number) => 14 + time * 332
const plotY = (speed: number) => 60 - 23 * Math.log2(speed)
export const device: Device = {
  id: 'sandclock',
  title: 'Sand Clock',
  kind: 'transform',
  accent: '#ffcf7c',
  surface: '#143438',
  help: 'Bend timing inside a region. Drag a bead to set speed and position. Fit keeps the region length. A zero span reaches the end of the pattern.',
  dials: [
    makeDial('start', 'Start offset', 0, 23, 0, 'steps'),
    makeDial('span', 'Span', 0, 24, 0, 'steps'),
    makeDial('points', 'Beads', 1, 3, 3),
    ...letters.flatMap((name, i) => [
      makeDial('time' + name, name + ' position', 0, 100, 50 * i, '%'),
      makeDial('speed' + name, name + ' speed', 25, 400, [100, 180, 75][i]!, '%'),
    ]),
    { ...makeDial('snap', 'Snap', 0, 4, 0), choices: ['Free', '1/64', '1/32', '1/16', '1/8'] },
    { ...makeDial('fit', 'Region', 0, 1, 1), choices: ['Allow drift', 'Fit'] },
    { ...makeDial('ends', 'Note ends', 0, 1, 1), choices: ['Keep duration', 'Move ends'] },
  ],
  presets: [
    { name: 'Dune crest', patch: {} },
    { name: 'Drawn out', patch: { points: 1, timeB: 68, speedB: 40, ends: 0 } },
    { name: 'Accelerando', patch: { points: 2, speedA: 80, speedC: 290, fit: 0 } },
    {
      name: 'Sand steps',
      patch: { timeA: 20, timeB: 45, timeC: 83, speedA: 55, speedB: 270, speedC: 120, snap: 2 },
    },
  ],
  process,
  face(state) {
    const { html, svg, patch: p, length, tick, change } = state
    const lane = clock(p, length)
    const out = process(p, state).notes
    const fraction = (t: number) => 14 + (332 * t) / length
    // Sample the rate curve before projecting it onto the logarithmic ruler.
    const path = lane.knots
      .flatMap((a, i) => {
        const b = lane.knots[i + 1]
        if (!b) return [plotX(a.time) + ',' + plotY(a.speed)]
        return Array.from({ length: 24 }, (_, j) => {
          const r = j / 24
          return plotX(a.time + (b.time - a.time) * r) + ',' + plotY(a.speed + (b.speed - a.speed) * r)
        })
      })
      .join(' ')
    const move = (e: PointerEvent) => {
      const panel = e.currentTarget as HTMLElement
      if (!panel.hasPointerCapture(e.pointerId)) return
      const box = panel.getBoundingClientRect()
      if (!box.width || !box.height) return
      const x = ((e.clientX - box.left) * 360) / box.width
      const y = ((e.clientY - box.top) * 122) / box.height
      if (e.type === 'pointerdown') {
        const distance = (a: Anchor) =>
          Math.hypot(((plotX(a.time) - x) * box.width) / 360, ((plotY(a.speed) - y) * box.height) / 122)
        // A coincident pair is drawn in letter order. Pick the visible bead,
        // which is also the one that wins the tied speed calculation.
        panel.dataset.bead =
          (e.target as HTMLElement | null)?.dataset?.anchor ??
          lane.points.reduce((best, a) => (distance(a) <= distance(best) ? a : best)).name
      }
      const name = panel.dataset.bead
      if (!name) return
      const time = Math.round(100 * clamp((x - 14) / 332, 0, 1))
      const speed = Math.round(100 * 2 ** clamp((60 - y) / 23, -2, 2))
      if (p['time' + name] !== time || p['speed' + name] !== speed)
        change({ ['time' + name]: time, ['speed' + name]: speed })
    }
    const grab = (e: PointerEvent) => {
      if (!e.isPrimary || e.button !== 0) return
      const panel = e.currentTarget as HTMLElement
      panel.setPointerCapture(e.pointerId)
      move(e)
    }
    const marks = Array.from({ length: 17 }, (_, i) => {
      const t = lane.start + (lane.span * i) / 16
      return { source: fraction(t), target: fraction(Math.min(length, lane.project(t))) }
    })
    const drift = lane.start + lane.outSpan > length + 1e-7
    const progress = lane.outSpan ? clamp((tick - lane.start) / lane.outSpan, 0, 1) : 0
    const falling = (state.now?.() ?? tick) >= lane.start && progress < 1 && lane.outSpan > 0
    const remaining = Math.sqrt(1 - progress)
    const top = 63 - 47 * remaining
    const bottom = 72 + 47 * remaining
    const width = 24 * remaining
    const speedLabel = (a: Anchor) => nearest(a.speed) + '×'
    // Keep DOM order by letter so keyboard focus follows the same bead
    // when two anchors pass one another on the time axis.
    const handles = lane.points.slice().sort((a, b) => a.name.localeCompare(b.name))
    const nudge = (e: KeyboardEvent, a: Anchor) => {
      const y = e.key === 'ArrowUp' ? 1 : e.key === 'ArrowDown' ? -1 : 0
      const x = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
      if (!x && !y) return
      e.preventDefault()
      e.stopPropagation()
      const distance = e.shiftKey ? 10 : 1
      const key = (x ? 'time' : 'speed') + a.name
      change({ [key]: clamp(p[key]! + (x || y) * distance, x ? 0 : 25, x ? 100 : 400) })
    }
    return html`<div class="sandclock-case">
   <style>
    .unit[data-model="sandclock"] .sandclock-case{
      container-type:inline-size;min-width:0;padding:clamp(8px,1.35cqi,14px);border:1px solid #041012;border-radius:14px;
      background:repeating-linear-gradient(178deg,transparent 0 2px,#fff1 2px 3px),
        linear-gradient(141deg,#426669 0%,#143331 42%,#1a494a 67%,#133438);
      box-shadow:inset 0 2px #b5d7bd89,inset 0 -3px #071b1f,0 3px 6px #031214aa;
      color:#fff4cc;font:700 12px/1.25 Arial,sans-serif
    }
    .sandclock-case *{min-width:0;box-sizing:border-box}
    .sandclock-case .sc-shell{display:grid;gap:11px;grid-template-columns:clamp(148px,21cqi,212px) minmax(0,1fr)}
    .sandclock-case .sc-time{
      display:grid;align-content:space-between;justify-items:center;gap:7px;
      padding:9px 6px;border:1px solid #170f08;border-radius:9px;
      background:linear-gradient(95deg,#372314,#744729 11%,transparent 26% 74%,#624524 89%,#382316),
        linear-gradient(15deg,#06191c,#08252ad6 40%,#082522a3 66%,#041c1fd9),var(--cascade) center 48%/cover;
      box-shadow:inset 0 1px #ffefad80,0 1px #ebdbb572,inset 0 0 8px #000b
    }
    .sandclock-case .sc-dial{
      display:block;width:100%;height:clamp(134px,18cqi,184px);max-width:152px;
      filter:drop-shadow(0 3px 4px #001214)
    }
    .sandclock-case .sc-clock{
      color:#f8ebc0;text-align:center;text-shadow:0 1px #07161a;display:grid;gap:3px
    }
    .sandclock-case .sc-clock b{font:italic 700 17px/1.12 Georgia,serif;color:#ffd681}
    .sandclock-case .sc-clock output{display:block;color:#bdfff2;font:700 12px/1.4 monospace}
    .sandclock-case .sc-mode{display:flex;gap:4px;align-items:center;justify-content:center}
    .sandclock-case .sc-mode button{
      width:clamp(38px,5.4cqi,51px);padding:0;min-height:43px;border-radius:6px;
      font:700 15px/1 monospace;color:#deefe4;background:linear-gradient(#386467,#224346 47%,#102b2e 51%,#1a383d);
      box-shadow:inset 0 1px #d8fffc77,0 2px 2px #0009,inset 0 -2px #051617;border:1px solid #090f0e
    }
    .sandclock-case .sc-mode button[aria-pressed=true]{
      color:#392108;background:linear-gradient(#ffe5a0,#f2c069 43%,#db9f46 47%,#ffd98b);
      box-shadow:inset 0 1px #ffffc4,inset 0 -3px #885123,0 0 9px #ffb2454d
    }
    .sandclock-case .sc-mode button:hover{border-color:#ffe28f}
    .sandclock-case .sc-plot{
      display:grid;grid-template-rows:auto 1fr auto auto;align-items:stretch;
      border:1px solid #020e0f;background:#04191c;box-shadow:inset 0 2px 7px #001110,0 1px #d2ffeb52;
      border-radius:8px;padding:8px 9px;gap:5px
    }
    .sandclock-case .sc-strip{
      display:flex;align-items:center;justify-content:space-between;gap:5px 10px;flex-wrap:wrap;
      color:#e2ffef;font:700 12px/1.3 monospace
    }
    .sandclock-case .sc-strip b{color:#ffdf9e;font:800 12px Arial,sans-serif;letter-spacing:.13em;text-transform:uppercase}
    .sandclock-case .sandclock-curve{
      touch-action:none;cursor:crosshair;user-select:none;
      border-radius:5px;position:relative;min-height:clamp(152px,22cqi,228px);
      background:linear-gradient(160deg,#d2fff516 0%,#9fffe216 36%,transparent 36.3%),
        radial-gradient(ellipse at 45% 52%,#154e4f,#022126 78%);
      box-shadow:inset 0 4px 10px #00171a,inset 0 0 0 1px #244d50
    }
    .sandclock-case .sc-plot svg{
      display:block;width:100%;height:100%;pointer-events:none;position:absolute;inset:0
    }
    .sandclock-case .sc-bead{
      position:absolute;transform:translate(-50%,-50%);display:grid;place-items:center;
      width:clamp(24px,4.2cqi,35px);aspect-ratio:1;cursor:grab;
      border:1px solid #512a09;border-radius:50%;color:#3d2405;font:900 13px Arial,sans-serif;
      background:radial-gradient(circle at 32% 24%,#fff7ce 6%,#ffdc83 23%,#df9a42 62%,#976123 75%,#fbd787);
      box-shadow:0 0 0 1px #ffeaba,0 3px 3px #051510d9,inset 0 -2px #9a5d2473,0 0 10px #ffce6b70
    }
    .sandclock-case :focus-visible{outline:2px solid #adfff2;outline-offset:3px;z-index:3}
    .sandclock-case .sc-bead:hover{box-shadow:0 0 0 2px #fff6ca,0 0 13px #ffbd70}
    .sandclock-case .sandclock-track{
      height:clamp(42px,7cqi,68px);position:relative;
      background:linear-gradient(#092b2d,#061e21);box-shadow:inset 0 1px #b6894a75,inset 0 -1px #56b7a55c
    }
    .sandclock-case .sc-values{display:grid;grid-auto-columns:1fr;grid-auto-flow:column;gap:4px}
    .sandclock-case .sc-values span{
      display:flex;flex-wrap:wrap;justify-content:center;gap:3px 7px;color:#b2f6ea;
      background:#0d3032;border-radius:3px;box-shadow:inset 0 1px #33717288;
      padding:5px 2px;font:700 12px monospace;text-align:center
    }
    .sandclock-case .sc-values b{color:#ffe0a5}
    @container (width < 564px){
      .sandclock-case .sc-shell{grid-template-columns:minmax(0,1fr);gap:7px}
      .sandclock-case .sc-time{grid-template-columns:auto 1fr;align-items:center;padding:6px;gap:4px}
      .sandclock-case .sc-dial{height:96px;width:clamp(66px,25cqi,116px);grid-row:span 2}
      .sandclock-case .sc-clock{grid-column:2;grid-row:1}
      .sandclock-case .sc-mode button{width:clamp(38px,14cqi,52px)}
      .sandclock-case .sc-values span{font-size:11px}
      .sandclock-case .sc-plot{padding-inline:7px}
    }
   </style>
   <div class="sc-shell">
   <div class="sc-time">
     <div class="sc-clock"><b>Region · ${p.fit ? 'Fit' : 'Drift'}</b>
       <output>${lane.span ? `${lane.span} in · ${nearest(lane.outSpan)} out` : 'Outside pattern'}</output>
     </div>
     <svg class="sc-dial" viewBox="0 0 96 136" role="img" aria-label=${Math.round(progress * 100) + ' percent of the region played'}>
       <path d="M12 13V123M84 13V123" stroke="#885626" stroke-width="6"/>
       <path d="M11 13V123M83 13V123" stroke="#e6b05b" stroke-width="1.6"/>
       <path d="M20 13H76 Q76 39 52 63 Q47 68 52 73 Q76 97 76 123H20 Q20 97 44 73 Q49 68 44 63 Q20 39 20 13Z"
         fill="#3faca852" stroke="#ffd79b" stroke-width="1.5"/>
       <path d=${`M48 63L${48 - width} ${top}H${48 + width}Z`} fill="#fdd481"/>
       <path d=${`M24 119H72L${48 + width} ${bottom}H${48 - width}Z`} fill="#edac50"/>
       ${falling ? svg`<path d=${`M48 62V${bottom}`} stroke="#ffed9a" stroke-width="1.6" stroke-dasharray="3 2"/>` : null}
       <path d="M25 18Q26 37 41 55M27 113Q28 95 43 81" stroke="#fff8d8" fill="none" stroke-width="2.4" opacity=".72"/>
       <path d="M8 8H88M8 128H88" stroke="#593214" stroke-width="10" stroke-linecap="round"/>
       <path d="M8 7H88M8 127H88" stroke="#eebd69" stroke-width="6" stroke-linecap="round"/>
       <path d="M9 5H87M9 125H87" stroke="#fff2bd" stroke-width="1.3"/>
     </svg>
     <div class="sc-mode" role="group" aria-label="Speed beads">
       ${[1, 2, 3].map(n => html`<button type="button" aria-label=${`${n} speed beads`} aria-pressed=${n === Math.round(p.points!)} @click=${() => change({ points: n })}>${n}</button>`)}
     </div>
   </div>
   <div class="sc-plot">
    <div class="sc-strip"><b>Speed ×</b><span>${drift ? 'Tail clipped' : nearest(lane.start) + '–' + nearest(lane.end) + ' steps'}</span></div>
    <div class="sandclock-curve" role="group" aria-label="Position and speed" @pointerdown=${grab} @pointermove=${move}>
     <svg viewBox="0 0 360 122" preserveAspectRatio="none" aria-hidden="true">
       ${[14, 37, 60, 83, 106].map(y => svg`<path d=${`M14 ${y}H346`} stroke=${y === 60 ? '#d6fcf0' : '#65918c'} stroke-dasharray=${y === 60 ? '5 4' : '1 2'}/>`)}
       ${Array.from({ length: 33 }, (_, i) => svg`<path d=${`M${plotX(i / 32)} 14v92`} stroke="#d4fbeb" opacity=${i % 8 === 0 ? 0.34 : 0.1}/>`)}
       <polygon points=${`14,60 ${path} 346,60`} fill="#eab155" opacity=".29"/>
       <polyline points=${path} stroke="#402d14" stroke-width="4.2" fill="none"/>
       <polyline points=${path} stroke="#ffd575" stroke-width="2.2" fill="none"/>
     </svg>
     ${handles.map(
       a => html`<div class="sc-bead" role="slider" tabindex="0" data-anchor=${a.name}
       style=${`left:${(100 * plotX(a.time)) / 360}%;top:${(100 * plotY(a.speed)) / 122}%`}
       aria-label=${'Bead ' + a.name + ' position. Up and down change speed.'}
       aria-valuemin="0" aria-valuemax="100" aria-valuenow=${nearest(a.time * 100)}
       aria-valuetext=${nearest(a.time * 100) + ' percent, ' + speedLabel(a)}
       @keydown=${(event: KeyboardEvent) => nudge(event, a)}>${a.name}</div>`,
     )}
    </div>
    <div class="sandclock-track"><svg viewBox="0 0 360 50" preserveAspectRatio="none" aria-hidden="true">
      ${marks.map(m => svg`<path d=${`M${m.source} 4 L${m.target} 33`} stroke="#f4bc73" stroke-width="1.2" opacity=".76"/>`)}
      ${out.slice(0, 96).map(n => svg`<rect x=${fraction(n.at)} y="37" width=${Math.max(0.8, (332 * n.length) / length)} height="7" rx="2" fill="#a6efdf"/>`)}
      <path d=${`M${fraction(tick)} 0V50`} stroke="#fff" stroke-width="1.3"/>
    </svg></div>
    <div class="sc-values">
      ${handles.map(a => html`<span><b>${a.name} ${nearest(a.time * 100)}%</b>${speedLabel(a)}</span>`)}
    </div>
   </div>
   </div>
  </div>`
  },
}
