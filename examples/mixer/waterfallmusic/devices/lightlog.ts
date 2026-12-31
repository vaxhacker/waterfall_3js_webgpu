import { keyButton } from '@waterfallmusic/sdk/choice'
import type { Device, Dial, Face, Hit } from '@waterfallmusic/sdk/devices/types'

const sharp = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']
const flat = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B']
const triads: [string, number[]][] = [
  ['Major', [0, 4, 7]],
  ['Minor', [0, 3, 7]],
  ['Diminished', [0, 3, 6]],
  ['Augmented', [0, 4, 8]],
  ['7', [0, 4, 7, 10]],
  ['Major 7', [0, 4, 7, 11]],
  ['Minor 7', [0, 3, 7, 10]],
  ['Half diminished', [0, 3, 6, 10]],
  ['Sus2', [0, 2, 7]],
  ['Sus4', [0, 5, 7]],
  ['Fifth', [0, 7]],
]
const pages = ['Keys', 'Log', 'Touch']
const choice = (key: string, label: string, choices: string[], value = 0): Dial => ({
  key,
  label,
  choices,
  min: 0,
  max: choices.length - 1,
  value,
  step: 1,
})
// The longest cycle, 16 bars of 24 steps. Both marks are places in it.
const longest = 384
const dials: Dial[] = [
  { ...choice('page', 'View', pages), advanced: true },
  choice('spelling', 'Names', ['Sharps', 'Flats']),
  { ...choice('logSource', 'Log source', ['At device', 'Channel output']), shown: p => p.page === 1 },
  choice('show', 'Log filter', ['All events', 'Notes', 'Controllers', 'Expression']),
  choice('units', 'Event time', ['Steps', 'Milliseconds']),
  { key: 'rows', label: 'Log rows', min: 3, max: 16, value: 7, step: 1 },
  { key: 'hold', label: 'Freeze at', min: -1, max: longest, step: 0.001, unit: 'steps', value: -1 },
  { key: 'since', label: 'Clear through', min: -1, max: longest, step: 0.001, unit: 'steps', value: -1 },
]
function chord(held: readonly Hit[], names: string[]) {
  const keys = [...new Set(held.map(h => h.note % 12))]
  if (keys.length < 2) return keys.length ? names[keys[0]!]! : '–'
  for (const root of keys) {
    const match = triads.find(
      ([, shape]) => shape.length === keys.length && shape.every(n => keys.includes((root + n) % 12)),
    )
    if (match) return names[root] + ' ' + match[0] + (root === keys[0] ? '' : ' / ' + names[keys[0]!])
  }
  return keys.length + ' tones'
}
const axes = ['bend', 'pressure', 'timbre'] as const
type Axis = (typeof axes)[number]
function sampleIndex(h: Hit, tick: number, count: number) {
  return Math.min(count - 1, Math.max(0, Math.floor(((tick - h.at) * count) / h.length)))
}
function reading(h: Hit, axis: Axis, tick: number) {
  const curve = h.curves?.[axis]
  return curve?.length ? curve[sampleIndex(h, tick, curve.length)] : h[axis]
}
interface Entry {
  at: number
  kind: string
  value: string
  group: number
  priority: number
}
function face(f: Face) {
  const { html, svg, patch: p, notes, controls, change, channel } = f
  const names = p.spelling ? flat : sharp
  const name = (n: number) => names[n % 12]! + (Math.floor(n / 12) - 1)
  const frozen = p.hold! >= 0
  const tick = Math.min(f.length, Math.max(0, frozen ? p.hold! : f.tick))
  const position = (t: number) => Math.round(Math.min(longest, f.length, Math.max(0, t)) * 1000) / 1000
  const capture = () => {
    const current = frozen ? tick : (f.now?.() ?? tick)
    return position(current < 0 ? tick : current)
  }
  const since = p.since! < 0 ? -1 : p.since! + 0.0005
  const limit = Math.round(p.rows!)
  const held = notes.filter(h => h.at <= tick && h.at + h.length > tick).sort((a, b) => a.note - b.note)
  const last = held.reduce<Hit | undefined>((r, h) => (!r || h.at >= r.at ? h : r), undefined)
  const history: Entry[] = []
  const stamp = (t: number) =>
    p.units ? ((15000 * t) / f.tempo).toFixed(0) + ' ms' : Number(t.toFixed(3)) + ' stp'
  const log = (at: number, kind: string, value: string, group: number, priority: number) => {
    if (at <= tick && at > since && (!p.show || p.show === group))
      history.push({ at, kind, value, group, priority })
  }
  const output = p.page === 1 && !!p.logSource
  if (output && f.outputMessages) {
    // The output queue is already ordered, including release/attack ties.
    // Walk it backwards only as far as the visible filtered entries.
    const events = f.outputMessages()
    for (let i = events.length - 1; i >= 0 && history.length < limit; i--) {
      const { seconds, bytes } = events[i]!
      const at = (seconds * f.tempo) / 15
      if (at <= since) break
      const status = bytes[0]!
      if (at > tick || (status & 15) !== channel - 1) continue
      const type = status >> 4
      const key = bytes[1]!
      const value = bytes[2] ?? 0
      if (type === 8 || type === 9)
        log(at, type === 9 && value ? 'On' : 'Off', name(key) + ' · ' + value, 1, i)
      if (type === 10) log(at, 'Poly press', name(key) + ' · ' + value, 3, i)
      if (type === 11) log(at, 'CC ' + key, String(value), 2, i)
      if (type === 12) log(at, 'Program', String(key), 2, i)
      if (type === 13) log(at, 'Press', String(key), 3, i)
      if (type === 14) log(at, 'Bend', String((value << 7) + key - 8192), 3, i)
    }
  } else if (p.page === 1 && !output) {
    for (const h of notes) {
      if (h.at > tick || h.at + h.length <= since) continue
      const key = name(h.note)
      log(h.at, 'On', key + ' · ' + h.velocity, 1, 2)
      log(h.at + h.length, 'Off', key, 1, 0)
      if (p.show && p.show !== 3) continue
      for (const [j, axis] of axes.entries()) {
        const curve = h.curves?.[axis]
        const count = curve?.length || 1
        const latest = sampleIndex(h, tick, count)
        // Only the last visible changes on a lane can reach the event list.
        let remaining = limit
        for (let i = latest; i >= 0 && latest - i < 2048 && remaining > 0; i--) {
          const at = h.at + (h.length * i) / count
          if (at <= since) break
          const v = curve?.[i] ?? h[axis]
          if (v === undefined || (i && v === curve?.[i - 1])) continue
          const label = ['Bend', 'Press', 'Slide'][j]!
          const value = Number(v.toFixed(2)) + (axis === 'bend' ? ' st' : '')
          log(at, label, key + ' · ' + value, 3, j + 3)
          remaining--
        }
      }
    }
    for (const c of controls) log(c.at, 'CC ' + c.cc, String(c.value), 2, 1)
  }
  const rows = history.sort((a, b) => a.at - b.at || a.priority - b.priority).slice(-limit)
  const level = (i: number) => Math.max(0, ...held.filter(h => h.note % 12 === i).map(h => h.velocity))
  const voices = held.slice(0, 16)
  const key = (i: number, x: number, raised: boolean) => {
    const v = level(i),
      w = raised ? 24 : 42,
      h = raised ? 61 : 99
    const body = v ? '#ffd768' : raised ? '#272632' : '#f5efe0'
    const ink = raised && !v ? '#dedced' : '#241b14'
    return svg`<g transform=${`translate(${x},4)`}>
      <rect width=${w} height=${h} rx="3" fill=${raised ? '#090910' : '#a29c89'} stroke="#120e13" stroke-width="1.2"/>
      <rect x="1" y="1" width=${w - 2} height=${h - 5} rx="2" fill=${body}/>
      <path d=${`M2 ${h - 5}V2H${w - 2}`} stroke=${raised ? '#71707d' : 'white'} opacity=".8" fill="none"/>
      <path d=${`M${w - 2} 3V${h - 5}H2`} stroke="#403526" opacity=".35" fill="none"/>
      ${
        v
          ? svg`<rect x="3" y=${h - 7 - ((h - 12) * v) / 127} width=${w - 6} height=${((h - 12) * v) / 127} rx="2" fill="#ff9c45"/>
        <path d=${`M4 ${h - 7 - ((h - 12) * v) / 127}H${w - 4}`} stroke="#fff4b1" stroke-width="2"/>`
          : null
      }
      <text x=${w / 2} y=${h - 12} text-anchor="middle" font-size=${raised ? 11 : 13} font-weight="700" fill=${ink}>${names[i]}</text>
    </g>`
  }
  // Each light represents the strongest note in its time bucket. Scrubbing
  // changes the inspection point only, leaving transport and events intact.
  const lights = new Uint8Array(32)
  for (const hit of notes) {
    const first = Math.max(0, Math.floor((hit.at / f.length) * lights.length))
    const stop = Math.min(lights.length, Math.ceil(((hit.at + hit.length) / f.length) * lights.length))
    for (let i = first; i < stop; i++) lights[i] = Math.max(lights[i]!, hit.velocity)
  }
  function scrub(e: PointerEvent) {
    const el = e.currentTarget as SVGSVGElement
    if (e.type === 'pointerdown') {
      if (e.button !== 0) return
      el.setPointerCapture(e.pointerId)
    } else if (!el.hasPointerCapture(e.pointerId)) return
    const rect = el.getBoundingClientRect()
    change({ hold: position(((e.clientX - rect.left) * f.length) / rect.width) })
  }
  function seek(e: KeyboardEvent) {
    const increment = e.shiftKey ? 1 : 1 / 16
    const time =
      e.key === 'ArrowRight' || e.key === 'ArrowUp'
        ? tick + increment
        : e.key === 'ArrowLeft' || e.key === 'ArrowDown'
          ? tick - increment
          : e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? f.length
              : null
    if (time === null) return
    e.preventDefault()
    change({ hold: position(time) })
  }
  return html`<section class="lightlog" aria-label="MIDI activity monitor">
    <style>
      .lightlog {position:relative;border:1px solid #110f17;border-radius:10px;overflow:hidden;
        padding:clamp(8px,1.6cqi,15px) clamp(10px,2.4cqi,24px);color:#f6f1df;
        font:700 12px/1.35 Arial,sans-serif;font-variant-numeric:tabular-nums;
        box-shadow:inset 0 2px #69676d,inset 0 -4px #141218,0 3px 7px #0006;
        background:repeating-linear-gradient(0deg,#ffffff08 0 1px,#02010610 1px 2px,transparent 2px 4px),
          linear-gradient(125deg,#302f39,#43414a 35%,#24242e 67%,#34313b)}
      .lightlog::before,.lightlog::after {content:"";position:absolute;top:0;bottom:0;width:clamp(5px,1.1cqi,12px);
        box-shadow:inset 0 2px #d4a57488,inset 0 -4px #321412;
        background:repeating-linear-gradient(86deg,#48241622 0 1px,#ee9f6012 1px 2px,transparent 2px 4px),
          linear-gradient(90deg,#442320,#90502c 32%,#6a3624 78%,#331817)}
      .lightlog::before {left:0}
      .lightlog::after {right:0;transform:scaleX(-1)}
      .lightlog * {box-sizing:border-box;min-width:0}
      .lightlog .ll-head,.lightlog .ll-foot,.lightlog .log-status,.lightlog .ll-scale {display:flex;
        flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px}
      .lightlog .ll-head {margin-bottom:8px}
      .lightlog .ll-head strong {font:700 13px/1.3 Georgia,serif;letter-spacing:.13em;color:#ffe293;
        text-shadow:0 1px 2px #1a130f}
      .lightlog .ll-head strong i {display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:7px;
        background:#7cfcab;box-shadow:0 0 5px #44ff80}
      .lightlog .ll-head [data-frozen] i {background:#ffb246;box-shadow:0 0 5px #ff841d}
      .lightlog .ll-head span {font:700 13px/1 monospace;padding:7px 9px;color:#ffcb6e;background:#170f16;
        border-radius:4px;box-shadow:0 1px #c7bda755,inset 0 2px #0a090e;text-shadow:0 0 5px #ffa05266}
      .lightlog .log-tabs {display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;margin:8px 0}
      .lightlog :is(button, music-key) {min-height:37px;border-radius:5px;padding:5px 9px;color:#f0eade;
        font:700 12px/1.2 Arial,sans-serif;
        background:linear-gradient(#626068,#373540 55%,#302f37);border:1px solid #15151c;
        box-shadow:inset 0 2px #ffffff3b,inset 0 -3px #23232c,0 1px 1px #dad5b84f}
      .lightlog :is(button, music-key):hover {border-color:#fbd382;filter:brightness(1.07)}
      .lightlog :is(button, music-key)[aria-pressed=true] {color:#2b1b09;background:linear-gradient(#fff0ad,#f9c361 60%,#dfa143);
        box-shadow:inset 0 2px #ffecc8,inset 0 -3px #af6d31,0 0 5px #ffa63366}
      .lightlog :is(:focus-visible, [data-ring]) {outline:2px solid #9ce3ff;outline-offset:1px}
      .lightlog .ll-board {display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.7fr);gap:8px;
        align-items:start}
      .lightlog .ll-left,.lightlog .log-grid {background:#100e17;
        border:3px solid #1b1923;border-radius:7px;box-shadow:0 1px #b5aba18c,0 -1px #0a0a0d}
      .lightlog .ll-left {display:grid;grid-template-rows:auto 1fr auto;align-self:stretch}
      .lightlog .log-status,.lightlog .ll-scale {color:#ffdb82;padding:6px 8px;font:700 12px/1.3 monospace}
      .lightlog .log-status b {font-size:17px;color:#fff7cd}
      .lightlog .ll-scale {font-size:11px;color:#f3cd99}
      .lightlog .ll-meter {isolation:isolate;position:relative;min-height:119px;background:#8d6131}
      .lightlog .ll-meter::before {content:"";position:absolute;inset:0;z-index:-1;
        background:linear-gradient(to top,#140d1adb,#140d1a60),var(--cascade) 50% 48% / cover;
        filter:grayscale(.64) contrast(1.35);mix-blend-mode:luminosity;opacity:.63}
      .lightlog .ll-meter svg {display:block;position:absolute;inset:0;height:100%;width:100%;cursor:ew-resize;touch-action:none;
        background:repeating-linear-gradient(to bottom,#09081419 0 1px,transparent 1px 4px)}
      .lightlog .ll-meter svg:focus-visible {outline-offset:-3px}
      .lightlog .log-grid {padding:6px;align-self:stretch;display:grid;align-content:center;
        background:linear-gradient(#19151f,#0c0b14);text-align:center;font:700 12px/1.4 monospace}
      .lightlog .ll-keys {display:block;width:100%;max-height:186px;
        filter:drop-shadow(0 3px 2px #0008)}
      .lightlog .ll-voices {color:#ffce7e;text-align:center;font:700 12px monospace;white-space:pre-wrap;padding:5px 1px 2px}
      .lightlog .log-row {display:grid;align-items:center;grid-template-columns:minmax(0,1.1fr) minmax(0,.9fr) minmax(0,1.6fr);
        gap:5px;border-bottom:1px solid #473f4c;padding:5px 3px;font-size:12px;text-align:left}
      .lightlog .log-row:nth-child(odd) {background:#ffffff06}
      .lightlog .log-row span {overflow-wrap:anywhere}
      .lightlog .log-row span:last-child {text-align:right}
      .lightlog .log-row b {color:#9de5ff}
      .lightlog .log-row[data-tag="1"] b {color:#ffcf7a}
      .lightlog .log-row[data-tag="3"] b {color:#e9adf3}
      .lightlog .log-touch {display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,169px),1fr));gap:5px;text-align:left}
      .lightlog .log-touch article {padding:7px;background:#282631;border:1px solid #4b4653;border-radius:4px}
      .lightlog .log-touch article div {display:flex;align-items:center;gap:4px;flex-wrap:wrap;font:600 11px/1.55 monospace}
      .lightlog .log-touch b {color:#ffca74}
      .lightlog .log-touch meter {flex:1;min-width:18px;width:40px;height:15px;accent-color:#ffcb77}
      .lightlog .ll-foot {margin-top:8px;font:700 12px monospace;color:#ffda92}
      @container (width<645px) {
        .lightlog .ll-board {grid-template-columns:1fr}
        .lightlog .ll-meter {min-height:84px}
        .lightlog .ll-head strong {font-size:12px}
        .lightlog .ll-head span {font-size:12px}
        .lightlog .ll-left {align-self:auto}
        .lightlog .ll-foot :is(button, music-key) {flex:1}
      }
      @container (width<365px) {
        .lightlog .log-row {font-size:11px}
        .lightlog .ll-head span {font-size:11px;padding:6px}
        .lightlog :is(button, music-key) {padding:5px 4px}
        .lightlog .ll-foot span {width:100%;order:4;text-align:center}
        .lightlog .log-status b {font-size:15px}
      }
    </style>
    <div class="ll-head"><strong ?data-frozen=${frozen}><i></i>${frozen ? 'FROZEN' : output ? 'OUTPUT' : 'MONITOR'}</strong>
      <span>CH ${channel} · ${stamp(tick)}</span></div>
    <div class="log-tabs">${pages.map((page, i) =>
      keyButton(html, { label: page, pressed: p.page === i }, page, () => change({ page: i })),
    )}</div>
    <div class="ll-board">
      <div class="ll-left">
        <div class="log-status"><b>${chord(held, names)}</b><span>${last ? name(last.note) + ' · Vel ' + last.velocity : 'No held notes'}</span></div>
        <div class="ll-meter">
          <svg role="slider" aria-label="Inspect score position" aria-valuemin="0" aria-valuemax=${f.length}
            aria-valuenow=${tick} aria-valuetext=${stamp(tick)} tabindex="0"
            @pointerdown=${scrub} @pointermove=${scrub} @keydown=${seek}
            viewBox="0 0 320 100" preserveAspectRatio="none">
            ${[20, 40, 60, 80].map(y => svg`<path d=${`M0 ${y}h320`} stroke="#fff1ad" stroke-opacity=".37" stroke-dasharray="2 3"/>`)}
            ${Array.from(lights, (v, i) => {
              const h = (82 * v) / 127
              return svg`<rect x=${i * 10 + 1} y=${92 - h} width="8" height=${h + 1}
                fill=${i / 32 <= tick / f.length ? '#ffc865' : '#ffc86577'} opacity=".78"/>
                <rect x=${i * 10 + 1} y=${90 - h} width="8" height="2" fill="#fff1b4"/>`
            })}
            <path d=${`M${(320 * tick) / f.length} 0v100`} stroke="#fff8eb" stroke-width="2"/>
            <path d=${`M${(320 * tick) / f.length - 6} 0h12l-6 8Z`} fill="#fff8eb"/>
          </svg>
        </div>
        <div class="ll-scale">VELOCITY<span>0 – ${stamp(f.length)}</span></div>
      </div>
      <div class="log-grid">
        ${
          p.page === 0
            ? html`<svg class="ll-keys" viewBox="0 0 298 107" role="img"
          aria-label=${'Folded keyboard, ' + held.map(h => name(h.note) + ' velocity ' + h.velocity).join(', ')}>
          ${[0, 2, 4, 5, 7, 9, 11].map((i, j) => key(i, 2 + 42 * j, false))}
          ${[1, 3, 6, 8, 10].map((i, j) => key(i, 32 + 42 * (j + (j >= 2 ? 1 : 0)), true))}
        </svg><div class="ll-voices">${voices.map(h => name(h.note) + ' · ' + h.velocity).join('   ') || 'All octaves'}</div>`
            : p.page === 1
              ? rows.length
                ? rows.map(
                    row => html`<div class="log-row" data-tag=${row.group}>
              <span>${stamp(row.at)}</span><b>${row.kind}</b><span>${row.value}</span>
            </div>`,
                  )
                : output && !f.outputMessages
                  ? 'Channel output unavailable'
                  : 'Log empty'
              : voices.length
                ? html`<div class="log-touch">${voices.map(
                    h => html`<article>
              <b>${name(h.note)} · ${h.note}</b>
              ${(['velocity', 'pressure', 'timbre', 'bend'] as const).map((axis, j) => {
                const val = axis === 'velocity' ? h.velocity : reading(h, axis, tick)
                const caption = ['Velocity', 'Pressure', 'Slide', 'Bend'][j]!
                return html`<div>${caption} ${
                  val === undefined
                    ? '–'
                    : html`<meter min=${j === 3 ? -48 : 0} max=${j === 3 ? 48 : 127}
                  value=${val} aria-label=${caption}></meter>${Number(val.toFixed(2))}${j === 3 ? ' st' : ''}`
                }</div>`
              })}
            </article>`,
                  )}</div>`
                : 'Waiting for notes'
        }
      </div>
    </div>
    <div class="ll-foot">
      ${keyButton(html, { label: frozen ? 'Resume' : 'Freeze', pressed: frozen }, frozen ? 'Resume' : 'Freeze', () => change({ hold: frozen ? -1 : capture() }))}
      <span>${p.page === 1 ? rows.length + ' rows' : held.length + ' held'}</span>
      ${since >= 0 ? keyButton(html, { label: 'Restore' }, 'Restore', () => change({ since: -1, page: 1 })) : null}
      ${keyButton(html, { label: 'Clear log' }, 'Clear log', () => change({ since: capture(), page: 1 }))}
    </div>
  </section>`
}
export const device: Device = {
  id: 'lightlog',
  title: 'Light Log',
  kind: 'monitor',
  accent: '#f9e587',
  surface: '#181923',
  help: 'Keys fold all octaves. Log shows the input here or the final channel messages, including program and controller resets. Clear hides entries through the current position until Restore.',
  dials,
  face,
  presets: [
    { name: 'Key lights', patch: {} },
    { name: 'Event history', patch: { page: 1, rows: 12, units: 1 } },
    { name: 'Finger detail', patch: { page: 2, spelling: 1 } },
    { name: 'Controller watch', patch: { page: 1, show: 2 } },
  ],
}
