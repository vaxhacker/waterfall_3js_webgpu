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
const dials: Dial[] = [
  choice('page', 'View', pages),
  choice('spelling', 'Names', ['Sharps', 'Flats']),
  choice('show', 'Log filter', ['All events', 'Notes', 'Controllers', 'Expression']),
  choice('units', 'Event time', ['Steps', 'Milliseconds']),
  { key: 'rows', label: 'Log rows', min: 3, max: 16, value: 7, step: 1 },
  { key: 'hold', label: 'Freeze at', min: -1, max: 24, step: 0.001, unit: 'steps', value: -1 },
  { key: 'since', label: 'Clear through', min: -1, max: 24, step: 0.001, unit: 'steps', value: -1 },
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
  const capture = Math.round(tick * 1000) / 1000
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
  if (p.page === 1) {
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
      width = raised ? 24 : 42,
      height = raised ? 60 : 99
    return svg`<g transform=${'translate(' + x + ',4)'}>
     <rect width=${width} height=${height} rx="4" stroke="#1c1c23" stroke-width="2" fill=${v ? '#ffe98b' : raised ? '#282935' : '#e4e4d7'}/>
     ${v ? svg`<rect x="3" y=${height - 6 - ((height - 14) * v) / 127} width=${width - 6} height=${((height - 14) * v) / 127} rx="2" fill="#ff9c53"/>` : null}
     <text x=${width / 2} y=${height - 10} text-anchor="middle" font-size="12" fill=${raised && !v ? '#e1e8fe' : '#27212f'}>${names[i]}</text>
   </g>`
  }
  return html`<section class="lightlog">
 <style>
 .lightlog{background:#181923;border:1px solid #45455a;border-radius:10px;color:#eff2fc;padding:11px;font:12px/1.45 ui-monospace,monospace;container-type:inline-size;font-variant-numeric:tabular-nums}
 .lightlog header,.lightlog footer,.lightlog .log-status{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px}
 .lightlog header strong{font:800 14px system-ui;letter-spacing:.18em;color:#f9e587}
 .lightlog .log-tabs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;margin:10px 0}
 .lightlog button{font:600 12px system-ui;min-height:44px;padding:4px 9px;min-width:0;background:#302f40;color:#f2effc;border:1px solid #545569;border-radius:6px}
 .lightlog button[aria-pressed=true]{background:#f9e587;color:#211f2b;border-color:#f9e587}
 .lightlog button:focus-visible{outline:2px solid #98ecfa;outline-offset:1px}
 .lightlog .log-status{min-height:26px;color:#f9e587}
 .lightlog .log-status b{font:bold 17px system-ui}
 .lightlog .log-grid{background:#0e1018;border-radius:6px;padding:6px;margin:8px 0}
 .lightlog .log-grid svg{display:block;width:100%;max-height:190px}
 .lightlog .log-row{display:grid;grid-template-columns:1.15fr .9fr 1.5fr;gap:5px;border-bottom:1px solid #303142;padding:5px 2px;font-size:11px}
 .lightlog .log-row span{overflow-wrap:anywhere;min-width:0}
 .lightlog .log-row span:last-child{text-align:right}
 .lightlog .log-row b{color:#95dffa}
 .lightlog .log-row[data-tag="1"] b{color:#ffcf7a}
 .lightlog .log-row[data-tag="3"] b{color:#e9adf3}
 .lightlog .log-touch{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,160px),1fr));gap:5px}
 .lightlog .log-touch article{padding:8px;background:#222330;border-radius:5px}
 .lightlog .log-touch article div{display:flex;align-items:center;gap:4px;font-size:11px}
 .lightlog .log-touch b{color:#ffca74}
 .lightlog .log-touch meter{flex:1;min-width:18px;width:52px}
 .lightlog footer span{color:#a7cedd}
 </style>
 <header><strong>LIGHT LOG</strong><span>CH ${channel} · ${stamp(tick)}</span></header>
 <div class="log-tabs">${pages.map((page, i) => html`<button type="button" aria-pressed=${p.page === i} @click=${() => change({ page: i })}>${page}</button>`)}</div>
 <div class="log-status"><b>${chord(held, names)}</b><span>${last ? name(last.note) + ' · Vel ' + last.velocity : 'No held notes'}</span></div>
 <div class="log-grid">
 ${
   p.page === 0
     ? html`<svg viewBox="0 0 298 107" role="img" aria-label=${'Folded keyboard, ' + held.map(h => name(h.note) + ' velocity ' + h.velocity).join(', ')}>
 ${[0, 2, 4, 5, 7, 9, 11].map((i, k) => key(i, 2 + 42 * k, false))}
 ${[1, 3, 6, 8, 10].map((i, k) => key(i, 32 + 42 * (k + (k >= 2 ? 1 : 0)), true))}
 </svg><div>${voices.map(h => name(h.note) + ' · ' + h.velocity).join('   ') || 'All octaves'}</div>`
     : p.page === 1
       ? rows.length
         ? rows.map(
             row =>
               html`<div class="log-row" data-tag=${row.group}><span>${stamp(row.at)}</span><b>${row.kind}</b><span>${row.value}</span></div>`,
           )
         : 'Log empty'
       : voices.length
         ? html`<div class="log-touch">${voices.map(
             h => html`<article><b>${name(h.note)} · ${h.note}</b>
 ${(['velocity', 'pressure', 'timbre', 'bend'] as const).map((k, j) => {
   const v = k === 'velocity' ? h.velocity : reading(h, k, tick),
     name = ['Velocity', 'Pressure', 'Slide', 'Bend'][j]!
   return html`<div>${name} ${v === undefined ? '–' : html`<meter min=${j === 3 ? -48 : 0} max=${j === 3 ? 48 : 127} value=${v} aria-label=${name}></meter>${Number(v.toFixed(2))}${j === 3 ? ' st' : ''}`}</div>`
 })}</article>`,
           )}</div>`
         : 'Waiting for notes'
 }
 </div>
 <footer><button type="button" aria-pressed=${frozen} @click=${() => change({ hold: frozen ? -1 : capture })}>${frozen ? 'Resume' : 'Freeze'}</button><span>${p.page === 1 ? rows.length + ' rows' : held.length + ' held'}</span>
 ${since >= 0 ? html`<button type="button" title="Restore earlier entries" @click=${() => change({ since: -1, page: 1 })}>Restore</button>` : null}
 <button type="button" title="Hide log entries through this step on every loop" @click=${() => change({ since: capture, page: 1 })}>Clear log</button></footer>
 </section>`
}
export const device: Device = {
  id: 'lightlog',
  title: 'Light Log',
  kind: 'monitor',
  accent: '#f9e587',
  surface: '#181923',
  help: 'Keys fold all octaves. Freeze holds a score position. Clear log hides entries through that point on every loop until you press Restore.',
  dials,
  face,
  presets: [
    { name: 'Key lights', patch: {} },
    { name: 'Event history', patch: { page: 1, rows: 12, units: 1 } },
    { name: 'Finger detail', patch: { page: 2, spelling: 1 } },
    { name: 'Controller watch', patch: { page: 1, show: 2 } },
  ],
}
