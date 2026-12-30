import type { Device, Dial, Face, Hit, Patch, Score } from '@waterfallmusic/sdk/devices/types'
import { noteLimit } from '@waterfallmusic/sdk/devices/types'

type Axis = 'pressure' | 'timbre' | 'bend'
type Finger = Hit & { curves?: Partial<Record<Axis, number[]>> }
const dial = (key: string, label: string, value: number, max: number, min = 0, unit = ''): Dial => ({
  key,
  label,
  value,
  max,
  min,
  step: 1,
  unit,
})
const dials: Dial[] = [
  { ...dial('clock', 'Interval', 0, 1), choices: ['Pulse', 'Time'] },
  dial('steps', 'Spacing', 3, 16, 1, 'steps'),
  dial('trim', 'Fine spacing', 0, 75, -75, '%'),
  dial('millis', 'Free time', 215, 2000, 10, 'ms'),
  { ...dial('dry', 'Original', 1, 1), choices: ['Mute', 'Pass'] },
  dial('pitch', 'Step pitch', -2, 24, -24, 'st'),
  dial('strength', 'First echo', 70, 150, 0, '%'),
  dial('feedback', 'Feedback', 68, 100, 0, '%'),
  dial('width', 'Note length', 74, 150, 5, '%'),
  dial('repeats', 'Echo limit', 5, 12, 1),
  dial('skip', 'Skipped taps', 0, 4095),
  { ...dial('expression', 'Expression', 1, 1), choices: ['Strip', 'Carry'] },
  dial('pressure', 'Pressure kept', 85, 100, 0, '%'),
  dial('timbre', 'Slide kept', 90, 100, 0, '%'),
  dial('bend', 'Bend kept', 75, 100, 0, '%'),
]
function settings(p: Patch) {
  const out: Patch = {}
  for (const f of dials) out[f.key] = Math.min(f.max, Math.max(f.min, Math.round(p[f.key] ?? f.value)))
  return out
}
function interval(p: Patch, tempo: number, tap = 1) {
  return p.clock ? (p.millis! * tempo * tap) / 15000 : (p.steps! * (100 + p.trim!) * tap) / 100
}
// Compare coincident taps on a common grid without rounding the source notes.
function timeKey(at: number) {
  return Math.round(at * 1e9)
}
const axes: Axis[] = ['pressure', 'timbre', 'bend']
function repeat(h: Finger, n: number, p: Patch, at: number, note: number, length: number, velocity: number) {
  const out: Finger = { at, note, length, velocity }
  if (h.lane !== undefined) out.lane = h.lane
  if (h.articulation !== undefined) out.articulation = h.articulation
  if (!p.expression) return out
  for (const axis of axes) {
    const ratio = (p[axis]! / 100) ** n
    const follow = (value: number) => (axis === 'bend' ? value * ratio : Math.round(value * ratio))
    const initial = h[axis]
    if (initial !== undefined) out[axis] = follow(initial)
    const curve = h.curves?.[axis]
    if (curve) {
      out.curves ??= {}
      out.curves[axis] = curve.slice(0, 128).map(follow)
    }
  }
  return out
}

function process(values: Patch, score: Score) {
  const p = settings(values)
  const end = timeKey(score.length)
  const candidates: { hit: Finger; pass: number }[] = []
  const input = score.notes
    .slice(0, noteLimit(score))
    .filter(h => h.at >= 0 && h.at < score.length && h.length > 0 && h.velocity > 0)
  // Keep dry events first in the budget. One generation at a time prevents a
  // single long feedback chain from consuming every available voice.
  for (let n = p.dry ? 0 : 1; n <= p.repeats! && candidates.length < noteLimit(score); n++) {
    if (n && p.skip! & (1 << (n - 1))) continue
    const level = n ? p.strength! * 0.01 * (p.feedback! * 0.01) ** (n - 1) : 1
    if (!level) break
    const offset = interval(p, score.tempo, n)
    for (const source of input) {
      const at = source.at + offset
      const note = source.note + n * p.pitch!
      const velocity = Math.min(127, Math.round(source.velocity * level))
      if ((n > 0 && timeKey(at) >= end) || note < 0 || note > 127 || velocity < 1) continue
      const length = Math.min(score.length - at, source.length * (n ? p.width! * 0.01 : 1))
      candidates.push({
        pass: n,
        hit: n ? repeat(source, n, p, at, note, length, velocity) : { ...source, length },
      })
      if (candidates.length === noteLimit(score)) break
    }
  }
  // Same-key attacks share a MIDI channel. Prefer the original if taps coincide,
  // then trim each earlier release to the next attack to avoid stuck notes.
  candidates.sort(
    (a, b) => timeKey(a.hit.at) - timeKey(b.hit.at) || a.pass - b.pass || b.hit.velocity - a.hit.velocity,
  )
  const last = new Map<number, Hit>()
  const notes: Hit[] = []
  for (const { hit } of candidates) {
    const old = last.get(hit.note)
    if (old) {
      if (timeKey(hit.at) === timeKey(old.at)) continue
      old.length = Math.min(old.length, hit.at - old.at)
    }
    last.set(hit.note, hit)
    notes.push(hit)
  }
  return { notes: notes.sort((a, b) => a.at - b.at) }
}
function face({ html, svg, change, patch, tempo, length, tick, notes, controls, channel }: Face) {
  const p = settings(patch)
  const span = interval(p, tempo)
  const ms = (span * 15000) / tempo
  const count = p.repeats!
  const taps = Array.from({ length: count }, (_, i) => i + 1)
  const output = process(p, { tempo, length, notes, controls, channel }).notes
  const origin = notes[0]?.at ?? 0
  const volume = (n: number) => p.strength! * 0.01 * (p.feedback! * 0.01) ** (n - 1)
  const active = (n: number) => !(p.skip! & (1 << (n - 1)))
  return html`<style>
 .rockecho-face{font:600 12px/1.4 system-ui,sans-serif; border:1px solid #655680;border-radius:10px;background:linear-gradient(#362945,#201f39 75%);overflow:hidden;color:#fbe5cc}
 .rockecho-face .re-top{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:4px;padding:9px 12px}
 .rockecho-face .re-top strong{font:700 17px/1.2 Georgia,serif;color:#ffbe85}
 .rockecho-face svg{display:block;width:100%;height:auto;background:#19172f}
 .rockecho-face .re-taps{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(48px,100%),1fr));gap:5px;padding:9px}
 .rockecho-face button{color:#cfc5df;border-radius:5px;border:1px solid #655680;background:#282540;font:600 12px/1.25 ui-monospace,monospace;min-height:42px;min-width:0;cursor:pointer;padding:3px}
 .rockecho-face button[aria-pressed=true]{background:#563949;border-color:#e79872;color:#ffeace}
 .rockecho-face button:focus-visible,.rockecho-face button:hover{outline:2px solid #ffdf86;outline-offset:1px}
 .rockecho-face small{display:block;font:500 10px/1.4 system-ui,sans-serif;color:inherit}
 </style>
 <div class="rockecho-face">
   <div class="re-top"><strong>${Number(ms.toFixed(1))} ms</strong>
    <span>${p.dry ? 'With original' : 'Echoes only'} · ${output.length} notes</span></div>
   <svg viewBox="0 0 360 118" role="img" aria-label="First attack and scheduled echoes. Height shows velocity and the upright marks show pitch direction.">
    ${[24, 48, 72, 96].map(y => svg`<path d=${'M0 ' + y + ' H360'} stroke="#393253" stroke-dasharray="3 4"/>`)}
    ${[0, ...taps].map(n => {
      const x = 12 + (332 * n) / count
      const ready = n ? active(n) : !!p.dry
      const h = (n ? Math.min(1.5, volume(n)) : 1) * 52
      const target = origin + interval(p, tempo, n)
      const live = notes.length > 0 && tick >= target && tick < target + Math.min(span, 0.5)
      const pitch = 58 - Math.max(-48, Math.min(48, p.pitch! * n * 1.5))
      return svg`<g opacity=${ready ? (timeKey(target) < timeKey(length) ? 1 : 0.45) : 0.18}>
       <path d=${'M' + (x - 36) + ' 115 L' + x + ' ' + (110 - h) + ' L' + (x + 21) + ' 115 Z'} fill=${live ? '#ffcf80' : n % 2 ? '#d18a76' : '#8c77be'} stroke="#ffe2b2" stroke-width=".5"/>
       <path d=${'M' + x + ' 110 V' + pitch} stroke="#f7dfce" stroke-width="1" stroke-dasharray="2 2"/>
       <circle cx=${x} cy=${pitch} r=${live ? 5 : 3} fill="#ffe7ad"/></g>`
    })}
   </svg>
   <div class="re-taps">${taps.map(
     n => html`
    <button type="button" aria-label=${'Echo ' + n + ' at ' + Math.round(n * ms) + ' milliseconds'} aria-pressed=${active(n)}
      @click=${() => change({ skip: p.skip! ^ (1 << (n - 1)) })}>${n}<small>${active(n) ? Math.round(volume(n) * 100) + '%' : 'Skip'}</small></button>`,
   )}</div>
 </div>`
}
export const device: Device = {
  id: 'rockecho',
  title: 'Rock Echo',
  kind: 'transform',
  surface: '#201b33',
  accent: '#ffbf81',
  help: 'Each tap repeats a note. Skip a tap without changing the timing or decay of later echoes. Faint peaks fall beyond the pattern.',
  dials,
  presets: [
    { name: 'Strata', patch: {} },
    {
      name: 'Pumice',
      patch: {
        dry: 0,
        clock: 1,
        millis: 89,
        pitch: 3,
        repeats: 8,
        strength: 94,
        feedback: 79,
        width: 31,
        skip: 18,
      },
    },
    {
      name: 'Overhang',
      patch: { steps: 4, trim: -10, pitch: -12, repeats: 3, strength: 55, feedback: 47, width: 116 },
    },
    {
      name: 'Limestone',
      patch: {
        steps: 1,
        pitch: 0,
        repeats: 12,
        strength: 65,
        feedback: 87,
        width: 28,
        skip: 650,
        expression: 0,
      },
    },
  ],
  process,
  face,
}
