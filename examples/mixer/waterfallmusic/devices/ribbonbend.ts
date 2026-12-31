import { soundVersion } from '@waterfallmusic/sdk/devices/types'
import type { Device, Dial, Face, Hit, Patch, Score } from '@waterfallmusic/sdk/devices/types'

const axes = ['pressure', 'timbre', 'bend'] as const
type Axis = (typeof axes)[number]
type Touch = Hit & { curves?: Partial<Record<Axis, number[]>> }
const names = { pressure: 'Pressure', timbre: 'Slide', bend: 'Bend' }
const ink = { pressure: '#ffc588', timbre: '#6ce7df', bend: '#fa8fba' }
const clip = (x: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x))
const knob = (key: string, label: string, value: number, max: number, min = 0, unit = ''): Dial => ({
  key,
  label,
  value,
  min,
  max,
  unit,
  step: 1,
})
const mode = (key: string, label: string, value: number, choices: string[]): Dial => ({
  ...knob(key, label, value, choices.length - 1),
  choices,
})
const dials: Dial[] = [
  mode('pressSource', 'Missing pressure', 1, ['Default', 'Velocity']),
  knob('pressDefault', 'Pressure default', 30, 127),
  mode('pressOut', 'Pressure out', 0, ['Per note', 'To slide', 'Chord peak']),
  knob('slideDefault', 'Slide default', 64, 127),
  mode('slideMode', 'Touch origin', 0, ['Absolute', 'Relative', 'Onset']),
  mode('slideCenter', 'Slide scale', 0, ['Full', 'Centered']),
  mode('slideOut', 'Slide out', 0, ['Per note', 'Wheel CC 1']),
  knob('bendScale', 'Bend scale', 100, 400, -400, '%'),
  mode('bendOut', 'Bend out', 0, ['Per note', 'Chord leader']),
  // The first 128 points of a gesture, stretched over the note, or all of it.
  { ...mode('gesture', 'Gesture', 0, ['First 128', 'Whole']), advanced: true, added: true },
  ...axes.flatMap(axis => {
    const k = names[axis] + ' '
    return [
      { ...mode(axis + 'On', k + 'map', 1, ['Pass', 'Shape']), advanced: true },
      {
        ...mode(axis + 'Curve', k + 'curve', axis === 'pressure' ? 1 : 0, ['Straight', 'S curve']),
        advanced: true,
      },
      knob(axis + 'Min', k + 'start', 0, 100, 0, '%'),
      knob(axis + 'Max', k + 'end', 100, 100, 0, '%'),
      knob(axis + 'X', k + 'pivot X', 50, 98, 2, '%'),
      knob(axis + 'Y', k + 'pivot Y', 50, 100, 0, '%'),
      mode(axis + 'Link', k + 'arcs', 1, ['Split', 'Link']),
      knob(axis + 'First', k + 'lower arc', 60, 100, -80, '%'),
      knob(axis + 'Last', k + 'upper arc', 60, 100, -80, '%'),
      knob(axis + 'Rise', k + 'rise', 0, 500, 0, 'ms'),
      knob(axis + 'Fall', k + 'fall', 0, 500, 0, 'ms'),
    ]
  }),
]
for (const d of dials) {
  const axis =
    axes.find(a => d.key.startsWith(a)) ??
    (d.key.startsWith('slide') ? 'timbre' : d.key.startsWith('press') ? 'pressure' : undefined)
  if (!axis || d.key === axis + 'On') continue
  d.shown = p => {
    if (!p[axis + 'On']) return false
    if (d.key === 'pressDefault') return !p.pressSource
    if (axis === 'timbre' && p.slideMode === 2 && /Rise|Fall/.test(d.key)) return false
    if (/X$|Y$|Link$|First$|Last$/.test(d.key))
      return !!p[axis + 'Curve'] && (!d.key.endsWith('Last') || !p[axis + 'Link'])
    return true
  }
}
function settings(values: Patch) {
  const p: Patch = { soundVersion: values.soundVersion ?? 0 }
  for (const { key, value, min, max } of dials) p[key] = clip(Math.round(values[key] ?? value), min, max)
  return p
}
function shape(p: Patch, a: Axis, x: number) {
  const low = p[a + 'Min']! * 0.01
  const high = p[a + 'Max']! * 0.01
  let y = clip(x)
  if (p[a + 'Curve']) {
    const u = p[a + 'X']! * 0.01,
      v = p[a + 'Y']! * 0.01
    const before = y < u
    const arc = p[a + (before || p[a + 'Link'] ? 'First' : 'Last')]!
    const power = 2 ** (arc / 65)
    y = before ? v * (y / u) ** power : 1 - (1 - v) * ((1 - y) / (1 - u)) ** power
  }
  return low + y * (high - low)
}
function mapValue(p: Patch, a: Axis, n: number) {
  if (!p[a + 'On']) return n
  if (a === 'bend') {
    // The neutral pitch is a fixed point. Shape excursion magnitude on each side.
    const excursion = (shape(p, a, Math.abs(n) / 24) - shape(p, a, 0)) * 24
    return clip(Math.sign(n) * excursion * p.bendScale! * 0.01, -24, 24)
  }
  if (a === 'timbre' && p.slideCenter) {
    const dx = n - 64
    return clip(64 + Math.sign(dx) * 63 * (shape(p, a, Math.abs(dx) / 63) - shape(p, a, 0)), 0, 127)
  }
  return shape(p, a, n / 127) * 127
}
function touch(p: Patch, h: Touch, tempo: number): Touch {
  const result: Touch = { ...h }
  const mapped = { ...h.curves }
  for (const a of axes) {
    if (!p[a + 'On']) continue
    const missing =
      a === 'pressure' ? (p.pressSource ? h.velocity : p.pressDefault!) : a === 'timbre' ? p.slideDefault! : 0
    const input = (p.gesture ?? p.soundVersion) ? h.curves?.[a] : h.curves?.[a]?.slice(0, 128)
    const first = input?.[0] ?? h[a] ?? missing
    const rise = p[a + 'Rise']!,
      fall = p[a + 'Fall']!
    const onset = a === 'timbre' && p.slideMode === 2
    const count = input?.length || (!onset && (rise || fall) ? 33 : 1)
    const dt = (h.length * 15000) / tempo / Math.max(1, count - 1)
    let prior = a === 'timbre' && p.slideCenter ? 64 : 0
    const series = Array.from({ length: count }, (_, i) => {
      const value = onset ? first : (input?.[i] ?? first)
      const raw = a === 'timbre' && p.slideMode === 1 ? 64 + value - first : value
      const target = mapValue(p, a, raw)
      const ms = target >= prior ? rise : fall
      prior = ms && !onset ? prior + (target - prior) * -Math.expm1(-dt / ms) : target
      return a === 'bend' ? prior : Math.round(prior)
    })
    result[a] = count === 1 ? series[0]! : series.reduce((sum, v) => sum + v, 0) / count
    if (a !== 'bend') result[a] = Math.round(result[a]!)
    if (count > 1 || input?.length) mapped[a] = series
  }
  if (p.pressureOn && p.pressOut === 1) {
    result.timbre = result.pressure!
    if (mapped.pressure) mapped.timbre = mapped.pressure.slice()
    else delete mapped.timbre
    delete result.pressure
    delete mapped.pressure
  }
  if (Object.keys(mapped).length) result.curves = mapped
  else delete result.curves
  return result
}
function process(values: Patch, s: Score) {
  const p = settings(values)
  const notes = s.notes
    .slice(0, 512)
    .filter(
      h => h.at >= 0 && h.at < s.length && h.length > 0 && h.note >= 0 && h.note <= 127 && h.velocity > 0,
    )
    .map(h =>
      touch(p, { ...h, length: Math.min(((p.gesture && s.until) || s.length) - h.at, h.length) }, s.tempo),
    )
    .sort((a, b) => a.at - b.at)
  const controls = s.controls.slice(0, 1024)
  for (let start = 0; start < notes.length; ) {
    let end = start + 1
    while (end < notes.length && notes[end]!.at - notes[start]!.at < 1e-7) end++
    const chord = notes.slice(start, end)
    // Strongest pressure or slide wins a shared channel. Equal bend magnitudes
    // retain input order so a reset cannot choose another leading finger.
    const leader = (a: Axis) =>
      chord.reduce((old, n) => (Math.abs(n[a] ?? 0) > Math.abs(old[a] ?? 0) ? n : old))
    const share = (a: Axis) => {
      const winner = leader(a)
      const curve = winner.curves?.[a]
      for (const n of chord) {
        n[a] = winner[a]!
        if (curve) {
          n.curves ??= {}
          n.curves[a] = curve.slice()
        } else if (n.curves) delete n.curves[a]
      }
    }
    if (p.pressureOn && p.pressOut === 2) share('pressure')
    if (p.bendOn && p.bendOut) share('bend')
    if (p.timbreOn && p.slideOut && controls.length < 1024) {
      const max = leader('timbre')
      controls.push({ at: max.at, cc: 1, value: clip(Math.round(max.timbre!), 0, 127) })
    }
    start = end
  }
  return { notes, controls: controls.sort((a, b) => a.at - b.at) }
}
let preview: { key: string; notes: Hit[] } | undefined
function face(state: Face) {
  const { html, svg, patch, change, tick } = state
  const p = settings(patch)
  const key = JSON.stringify([p, state.tempo, state.length, state.until, state.held, state.notes])
  if (preview?.key !== key) {
    const held = p.gesture ? (state.held?.map(h => touch(p, h, state.tempo)) ?? []) : []
    preview = { key, notes: [...held, ...process(p, state).notes] }
  }
  const notes = preview.notes
  const current = notes.findLast(h => h.at <= tick && h.at + h.length > tick)
  const shared = (p.pressureOn && p.pressOut === 2) || (p.bendOn && p.bendOut) || (p.timbreOn && p.slideOut)
  const normalize = (a: Axis, y: number) => clip(a === 'bend' ? 0.5 + y / 48 : y / 127)
  const route = (a: Axis) => {
    if (!p[a + 'On']) return 'Pass'
    if (a === 'pressure') return ['Per note', 'To slide', 'Peak'][p.pressOut!]
    if (a === 'timbre') return p.slideOut ? 'CC 1' : 'Per note'
    return p.bendOut ? 'Leader' : 'Per note'
  }
  const cartridge = (a: Axis) => {
    const on = p[a + 'On']!,
      curved = p[a + 'Curve']!
    const value = current?.[a]
    const amount = value === undefined ? undefined : normalize(a, value)
    const pivots =
      a === 'bend' || (a === 'timbre' && p.slideCenter)
        ? [1, -1].map(sign =>
            a === 'bend' ? (24 * sign * p.bendX!) / 100 : 64 + (63 * sign * p.timbreX!) / 100,
          )
        : [(127 * p[a + 'X']!) / 100]
    // Plot the actual bipolar response, including a reversed or clipped bend.
    const plot = Array.from({ length: 97 }, (_, i) => {
      const raw = a === 'bend' ? i / 2 - 24 : (i * 127) / 96
      return [12 + 192 * normalize(a, raw), 112 - 100 * normalize(a, mapValue(p, a, raw))] as const
    })
    const points = plot.map(pair => pair.join(',')).join(' ')
    const rowKey = a === 'pressure' ? 'P' : a === 'timbre' ? 'S' : 'B'
    return html`<section class="rb-cartridge" style=${'--ink:' + ink[a]}>
        <button type="button" class="rb-arm" aria-pressed=${!!on} aria-label=${'Shape ' + names[a]}
         @click=${() => change({ [a + 'On']: 1 - on })}><i></i>${names[a]}</button>
        <div class="rb-glass">
          <svg role="img" aria-label=${names[a] + ' transfer'} viewBox="0 0 216 124" preserveAspectRatio="none">
            ${Array.from(
              { length: 9 },
              (_, i) => svg`<path d=${'M' + (12 + i * 24) + ' 12v100 M12 ' + (12 + i * 12.5) + 'h192'}
              fill="none" stroke=${i === 4 ? '#c6b4df6b' : '#9587b04a'} stroke-width="1" vector-effect="non-scaling-stroke"/>`,
            )}
            <path d="M12 112L204 12" stroke="#f7f6ff80" stroke-width="1" stroke-dasharray="3 5" fill="none"/>
            <polygon points=${'12,112 ' + points + ' 204,112'} fill=${ink[a]} opacity=".075"/>
            ${plot.filter((_, i) => i % 4 === 0).map(([x, y]) => svg`<path d=${'M' + x + ' ' + y + 'V112'} stroke=${ink[a]} stroke-width="1" opacity=".24" vector-effect="non-scaling-stroke"/>`)}
            <polyline points=${points} stroke=${ink[a]} stroke-linejoin="round" stroke-width="7" opacity=".21" fill="none" vector-effect="non-scaling-stroke"/>
            <polyline class="rb-response" points=${points} stroke=${ink[a]} stroke-linejoin="round" stroke-width="2.6" fill="none" vector-effect="non-scaling-stroke"/>
            ${
              on && curved
                ? pivots.map(raw => {
                    const x = 12 + 192 * normalize(a, raw)
                    const y = 112 - 100 * normalize(a, mapValue(p, a, raw))
                    return svg`<circle cx=${x} cy=${y} r="6" fill="#261a32" stroke=${ink[a]} stroke-width="2"/>
                <circle cx=${x} cy=${y} r="3" fill="#fff"/>`
                  })
                : null
            }
            ${
              amount !== undefined
                ? svg`<path d=${'M3 ' + (112 - 100 * amount) + 'h210'} stroke="#fff" stroke-dasharray="2 3" opacity=".64" fill="none"/>
              <path d=${'M4 ' + (112 - 100 * amount) + 'l-4 -5v10zM212 ' + (112 - 100 * amount) + 'l4 -5v10z'} fill="#fff"/>`
                : null
            }
          </svg>
          <div class="rb-meter" aria-hidden="true">
            ${Array.from({ length: 16 }, (_, i) => html`<i data-signal=${amount !== undefined && (a === 'bend' ? i + 1 > Math.min(8, amount * 16) && i < Math.max(8, amount * 16) : i < amount * 16) ? 1 : 0}></i>`)}
          </div>
          <div class="rb-read">
            <b>${rowKey}</b><output>${value === undefined ? '––' : a === 'bend' ? value.toFixed(2) + ' st' : value}</output>
          </div>
        </div>
        <div class="rb-base">
          <button type="button" ?disabled=${!on} aria-label=${names[a] + ' S curve'} aria-pressed=${!!curved}
           @click=${() => change({ [a + 'Curve']: 1 - curved })}>
            <svg viewBox="0 0 24 16" aria-hidden="true">
              <path d=${curved ? 'M2 14C17 14 7 2 22 2' : 'M2 14L22 2'} fill="none" stroke="currentColor" stroke-width="2.5"/>
            </svg>
            ${curved ? 'S curve' : 'Straight'}
          </button>
          <span>${route(a)}</span>
        </div>
      </section>`
  }
  return html`<style>
    .unit[data-model="ribbonbend"] {--cap:#725074;--rim:#f1e5f0}
    .ribbonbend-face {
      display:grid;
      grid-template-columns:minmax(0,1fr);
      padding:clamp(5px,1.2cqi,12px);
      gap:8px;
      background:
        repeating-linear-gradient(90deg,#fff0 0 3px,#fff1 3px 4px),
        linear-gradient(161deg,#886d8b,#43364f 30%,#2d203a 71%,#624967);
      box-shadow:inset 0 2px #e5cbe38a,inset 0 -3px #180f23a0,0 3px 5px #0006;
      border:1px solid #171023;
      border-radius:10px;
      font:700 12px/1.25 Arial,sans-serif;
      color:#fff4ff;
    }
    .ribbonbend-face *{min-width:0;box-sizing:border-box}
    .ribbonbend-face .rb-meta{
      display:flex;
      align-items:center;
      justify-content:space-between;
      gap:6px;
      padding:6px 9px;
      border-radius:5px 5px 2px 2px;
      min-height:42px;
      background:
        linear-gradient(96deg,#170f21 20%,#2b1438b0 35%,#55236230 49%,#301b3dba 61%,#170f21 80%),
        repeating-linear-gradient(0deg,#18072430 0 1px,#0000 1px 3px),
        var(--cascade) center 45% / cover;
      border:1px solid #0d0713;
      box-shadow:inset 0 3px 5px #0009,0 1px #f2dcff62;
      text-shadow:0 2px 3px #1c0e22;
    }
    .ribbonbend-face .rb-meta b{font:bold 15px monospace;color:#ffb8dd}
    .ribbonbend-face .rb-meta span{font:bold 12px monospace;text-align:right}
    .ribbonbend-face .rb-axis{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:clamp(4px,.8cqi,9px)}
    .ribbonbend-face .rb-cartridge{
      display:grid;
      grid-template-columns:minmax(0,1fr);
      gap:6px;
      border-radius:7px;
      border:1px solid #171121;
      padding:clamp(3px,.8cqi,8px);
      box-shadow:inset 0 2px 1px #f2dfff47,0 1px #d1a5db4a;
      background:linear-gradient(162deg,#62536c,#2b2038 15%,#1f182b 56%,#41304d);
    }
    .ribbonbend-face button{
      display:flex;align-items:center;justify-content:center;gap:6px;
      border:1px solid #0d0814;
      cursor:pointer;
      min-height:34px;
      padding:4px;
      border-radius:5px;
      background:linear-gradient(#64596f,#403749 48%,#34263f 51%,#302338);
      color:#eadff4;
      box-shadow:inset 0 1px #ffedff61,0 2px 2px #080410;
      font:bold 12px/1.2 Arial,sans-serif;
      text-shadow:0 1px #1c1228;
    }
    .ribbonbend-face button[aria-pressed=true]{
      background:linear-gradient(180deg,#ffffff47,transparent 49%,#0001 51%,#0003),var(--ink);
      color:#201629;
      text-shadow:0 1px #ffffff59;
    }
    .ribbonbend-face .rb-arm{letter-spacing:.08em;text-transform:uppercase}
    .ribbonbend-face button.rb-arm[aria-pressed=true]{
      color:var(--ink);
      text-shadow:0 0 6px #0008;
      background:linear-gradient(#423348 0%,#261b33 50%,#1a1024);
      box-shadow:inset 0 1px #fff3,inset 0 -2px var(--ink);
    }
    .ribbonbend-face .rb-arm i{
      width:9px;height:9px;flex:none;border-radius:50%;background:#100e19;
      box-shadow:inset 0 1px #000,0 1px #c2adce66;
    }
    .ribbonbend-face .rb-arm[aria-pressed=true] i{
      background:radial-gradient(circle at 34% 28%,#fff 9%,var(--ink) 42%,#6d435a);
      box-shadow:0 0 8px var(--ink);
    }
    .ribbonbend-face button:hover{filter:brightness(1.15)}
    .ribbonbend-face button:focus-visible{outline:2px solid #fff;outline-offset:1px}
    .ribbonbend-face button:active{transform:translateY(1px)}
    .ribbonbend-face .rb-glass{
      background:
        linear-gradient(144deg,#b899c921 0 34%,#0000 34.6%),
        repeating-linear-gradient(0deg,transparent 0 2px,#06041b50 2px 3px),
        radial-gradient(ellipse at 50% 80%,#392341,#110c20 84%);
      padding:4px clamp(3px,.7cqi,7px);
      border:2px solid #0d0715;
      border-radius:5px;
      box-shadow:inset 0 1px 9px #090310,0 1px #8c779b;
    }
    .ribbonbend-face .rb-glass svg{display:block;width:100%;height:clamp(85px,17cqi,184px)}
    .ribbonbend-face .rb-meter{display:grid;grid-template-columns:repeat(16,minmax(0,1fr));gap:2px;padding:3px 0 5px}
    .ribbonbend-face .rb-meter i{background:#4f405f;height:5px;border-radius:1px}
    .ribbonbend-face .rb-meter i[data-signal="1"]{background:var(--ink);box-shadow:0 0 5px var(--ink)}
    .ribbonbend-face .rb-read,.ribbonbend-face .rb-base{
      display:flex;align-items:center;justify-content:space-between;color:var(--ink);gap:4px;
    }
    .ribbonbend-face .rb-read{font:bold 14px monospace;letter-spacing:.07em;padding:1px 3px}
    .ribbonbend-face .rb-read output{text-shadow:0 0 5px color-mix(in srgb,var(--ink) 51%,transparent)}
    .ribbonbend-face .rb-base button{flex:1}
    .ribbonbend-face .rb-base svg{width:18px;height:14px}
    .ribbonbend-face .rb-base span{font:bold 11px monospace;text-align:center;padding-inline:4px}
    @container (width < 565px) {
      .ribbonbend-face .rb-base{display:grid;grid-template-columns:minmax(0,1fr)}
      .ribbonbend-face .rb-arm{letter-spacing:0;font-size:11px}
      .ribbonbend-face .rb-base svg{display:none}
      .ribbonbend-face .rb-read{font-size:12px;justify-content:center;letter-spacing:0;padding:1px}
      .ribbonbend-face .rb-read b{display:none}
      .ribbonbend-face .rb-meta b,.ribbonbend-face .rb-meta span{font-size:11px;background:#170f21c9;padding:3px}
      .ribbonbend-face .rb-meter{gap:1px}
    }
    @container (width < 315px) {
      .ribbonbend-face .rb-arm{font-size:11px;text-transform:none;gap:3px;padding:2px}
      .ribbonbend-face .rb-arm i{width:5px;height:5px}
    }
    @container (width < 248px) {
      .ribbonbend-face .rb-axis{grid-template-columns:minmax(0,1fr)}
      .ribbonbend-face .rb-base{display:flex}
    }
  </style>
  <div class="ribbonbend-face">
    <div class="rb-meta">
      <b>${current ? 'Note ' + current.note : 'Waiting for notes'}</b>
      <span>${shared ? 'Shared axes · chord peaks' : 'Independent voices'}</span>
    </div>
    <div class="rb-axis">${axes.map(cartridge)}</div>
  </div>`
}
export const device: Device = {
  id: 'ribbonbend',
  title: 'Ribbon Bend',
  kind: 'transform',
  surface: '#241c34',
  accent: '#ff9cc9',
  help: 'Shape each note separately. Slide center is 64. Chord modes share the strongest touch at each attack. Wheel emits one CC 1 per chord.',
  dials: [...dials, soundVersion],
  start: { gesture: 1 },
  presets: [
    { name: 'Silk', patch: { gesture: 1 } },
    {
      name: 'Elastic',
      patch: {
        pressureCurve: 1,
        pressureX: 39,
        pressureY: 77,
        pressureRise: 36,
        bendScale: 200,
        timbreCurve: 1,
        slideCenter: 1,
        gesture: 1,
      },
    },
    {
      name: 'Touch glass',
      patch: {
        pressOut: 1,
        slideOut: 1,
        pressureCurve: 0,
        pressureMin: 10,
        pressureMax: 85,
        bendScale: 50,
        gesture: 1,
      },
    },
    {
      name: 'Reverse bow',
      patch: {
        slideMode: 1,
        timbreFall: 62,
        bendScale: -100,
        pressureLink: 0,
        pressureLast: -60,
        gesture: 1,
      },
    },
  ],
  process,
  face,
}
