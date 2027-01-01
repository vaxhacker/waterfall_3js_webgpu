import { keyButton } from '@waterfallmusic/sdk/choice'
import type { TimedScore } from '@waterfallmusic/sdk/devices/bank'
import type { Device, Dial, Face, Hit, Patch } from '@waterfallmusic/sdk/devices/types'
import { inputNotes, noteLimit } from '@waterfallmusic/sdk/devices/types'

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
// The panel has a button for each of the first twelve echoes. One bit each.
const buttons = 12
const dials: Dial[] = [
  { ...dial('clock', 'Interval', 0, 1), choices: ['Pulse', 'Time'] },
  dial('steps', 'Spacing', 3, 16, 1, 'steps'),
  dial('trim', 'Fine spacing', 0, 75, -75, '%'),
  dial('millis', 'Free time', 215, 2000, 10, 'ms'),
  { ...dial('dry', 'Original', 1, 1), choices: ['Mute', 'Pass'] },
  dial('pitch', 'Step pitch', -2, 24, -24, 'st'),
  dial('strength', 'First echo', 70, 150, 0, '%'),
  dial('feedback', 'Feedback', 46, 100, 0, '%'),
  dial('width', 'Note length', 74, 150, 5, '%'),
  { ...dial('retrigger', 'Same key', 0, 1), choices: ['Layer', 'Restart after one delay'] },
  { ...dial('gateLimit', 'Maximum gate', 0, 1), choices: ['Pattern', 'One delay'] },
  dial('repeats', 'Echo limit', 5, 64, 1),
  { ...dial('wrap', 'Loop end', 1, 1), choices: ['Cut', 'Carry'] },
  { ...dial('skip', 'Skipped taps', 0, 2 ** buttons - 1), advanced: true },
  { ...dial('expression', 'Expression', 2, 2), choices: ['Strip', 'Carry', 'In time'] },
  dial('pressure', 'Pressure kept', 85, 100, 0, '%'),
  dial('timbre', 'Slide kept', 90, 100, 0, '%'),
  { ...dial('centerSlide', 'Slide rest', 0, 1), choices: ['Zero', 'Center'] },
  dial('bend', 'Bend kept', 75, 100, 0, '%'),
]
for (const d of dials) {
  if (d.key === 'millis') d.shown = p => !!p.clock
  if (d.key === 'steps' || d.key === 'trim') d.shown = p => !p.clock
  if (d.key === 'feedback') d.shown = p => p.repeats! > 1
  if (['pressure', 'timbre', 'bend', 'centerSlide'].includes(d.key)) d.shown = p => !!p.expression
}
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
/** The place in the loop of a time past its end. */
function around(at: number, length: number) {
  const rest = at % length
  return timeKey(rest) >= timeKey(length) ? 0 : rest
}
const skipped = (p: Patch, n: number) => n > 0 && n <= buttons && !!(p.skip! & (1 << (n - 1)))
const axes: Axis[] = ['pressure', 'timbre', 'bend']
function repeat(h: Finger, n: number, p: Patch, at: number, note: number, length: number, velocity: number) {
  const out: Finger = { at, note, length, velocity }
  if (h.lane !== undefined) out.lane = h.lane
  if (h.articulation !== undefined) out.articulation = h.articulation
  if (h.releaseVelocity !== undefined) out.releaseVelocity = h.releaseVelocity
  if (!p.expression) return out
  if (h.channelSlide) out.channelSlide = true
  for (const axis of axes) {
    const ratio = (p[axis]! / 100) ** n
    const rest = axis === 'timbre' && p.centerSlide ? 64 : 0
    const follow = (value: number) =>
      axis === 'bend' ? value * ratio : Math.round(rest + (value - rest) * ratio)
    const initial = h[axis]
    if (initial !== undefined) out[axis] = follow(initial)
    const curve = h.curves?.[axis]
    if (curve) {
      out.curves ??= {}
      out.curves[axis] = curve.map(follow)
    }
  }
  return out
}
/** Keep the speed of a gesture when a note is shorter or longer than the one it
 * was played on. The points of a curve are equal slices of its note, so a
 * shorter note takes fewer of them, and a longer one holds the last. */
function retime(h: Finger, played: number) {
  if (!h.curves || Math.abs(h.length - played) < 1e-9) return
  const curves: NonNullable<Finger['curves']> = {}
  for (const axis of axes) {
    const curve = h.curves[axis]
    if (!curve?.length) continue
    const last = curve.length - 1
    const span = (last * h.length) / played
    const intervals = Math.max(1, Math.ceil(span))
    // The receiver interpolates between points across the original note.
    // Even a very short child needs both endpoints of that interval.
    const samples = Array.from({ length: intervals + 1 }, (_, i) => {
      const t = Math.min(last, (i * span) / intervals)
      const lo = Math.floor(t)
      return curve[lo]! + (curve[Math.ceil(t)]! - curve[lo]!) * (t - lo)
    })
    curves[axis] = samples
    const mean =
      (samples.reduce((sum, v) => sum + v, 0) - 0.5 * (samples[0]! + samples[intervals]!)) / intervals
    h[axis] = axis === 'bend' ? mean : Math.round(mean)
  }
  h.curves = curves
}

// Each echo feeds the previous whole MIDI velocity back through a power gain. At
// 50 % feedback it is 3 dB softer. Even a skipped tap feeds the next one.
function velocityAt(p: Patch, source: number, tap: number) {
  if (!tap) return source
  let value = Math.min(127, Math.round(source * (p.strength! * 0.01)))
  const scale = Math.sqrt(p.feedback! * 0.01)
  for (let i = 1; i < tap && value; i++) value = Math.trunc(value * scale)
  return value
}
function process(values: Patch, score: TimedScore) {
  const p = settings(values)
  const end = timeKey(score.length)
  // `played` is how long the note was that a gesture belongs to.
  const candidates: { hit: Finger; pass: number; played: number }[] = []
  const most = noteLimit(score)
  // A stand-alone preview sees either the opening or the settled pattern.
  const strikes = (
    score.strikes ?? [{ notes: inputNotes(score), includes: (age: number) => !age || !score.first }]
  ).map(({ notes, includes }) => ({
    notes: notes.filter(h => h.at >= 0 && h.at < score.length && h.length > 0 && h.velocity > 0),
    includes,
  }))
  const delay = interval(p, score.tempo)
  // Index the actual source laps. Transposition can move a tap far away
  // from its source pitch, and the preceding lap need not match this one.
  const byKey = new Map<readonly Hit[], Map<number, number[]>>()
  function restarted(key: number, at: number, age: number, firstTap: number) {
    for (let lap = 0; lap <= age; lap++) {
      const floor = timeKey(firstTap - (age - lap) * score.length)
      if (floor >= end) break
      const source = strikes.find(s => s.includes(lap))
      if (!source) continue
      let lookup = byKey.get(source.notes)
      if (!lookup) {
        lookup = new Map()
        for (const hit of source.notes) {
          const times = lookup.get(hit.note) ?? []
          times.push(timeKey(hit.at))
          lookup.set(hit.note, times)
        }
        for (const times of lookup.values()) times.sort((a, b) => a - b)
        byKey.set(source.notes, lookup)
      }
      const times = lookup.get(key)
      if (!times) continue
      // Strikes inside the first delay layer. Only a subsequent strike
      // strictly beyond that boundary cancels the old train.
      let lo = 0,
        hi = times.length
      while (lo < hi) {
        const mid = (lo + hi) >> 1
        if (times[mid]! <= floor) lo = mid + 1
        else hi = mid
      }
      if (lo < times.length && (lap || times[lo]! <= timeKey(at))) return true
    }
    return false
  }
  // Keep dry events first in the budget. One generation at a time prevents a
  // single long feedback chain from consuming every available voice.
  for (let n = p.dry ? 0 : 1; n <= p.repeats! && candidates.length < most; n++) {
    if (skipped(p, n)) continue
    if (n && (!p.strength || (n > 1 && !p.feedback))) break
    const offset = interval(p, score.tempo, n)
    for (const { notes, includes } of strikes) {
      for (const source of notes) {
        const note = source.note + n * p.pitch!
        const velocity = velocityAt(p, source.velocity, n)
        if (note < 0 || note > 127 || velocity < 1) continue
        // Keep the due date until we have checked the source lap. Rounding
        // here is the same as for two coincident taps at the loop point.
        const due = source.at + offset
        const age = n ? Math.floor(timeKey(due) / end) : 0
        if ((age && !p.wrap) || !includes(age)) continue
        const at = age ? around(due, score.length) : due
        if (p.retrigger && n > 1 && restarted(source.note, at, age, source.at + delay)) continue
        const length = Math.min(
          p.gateLimit ? delay : Infinity,
          (score.until ?? score.length) - at,
          source.length * (n ? p.width! * 0.01 : 1),
        )
        candidates.push({
          pass: n,
          played: source.length,
          hit: n ? repeat(source, n, p, at, note, length, velocity) : { ...source, length },
        })
        if (candidates.length === most) break
      }
      if (candidates.length === most) break
    }
  }
  // Same-key attacks share a MIDI channel. Prefer the original if taps coincide,
  // then trim each earlier release to the next attack to avoid stuck notes.
  candidates.sort(
    (a, b) => timeKey(a.hit.at) - timeKey(b.hit.at) || a.pass - b.pass || b.hit.velocity - a.hit.velocity,
  )
  const last = new Map<number, Hit>()
  const kept: typeof candidates = []
  for (const candidate of candidates) {
    const { hit } = candidate
    const old = last.get(hit.note)
    if (old) {
      if (timeKey(hit.at) === timeKey(old.at)) continue
      old.length = Math.min(old.length, hit.at - old.at)
    }
    last.set(hit.note, hit)
    kept.push(candidate)
  }
  if (p.expression === 2) for (const { hit, played } of kept) retime(hit, played)
  return { notes: kept.map(({ hit }): Hit => hit).sort((a, b) => a.at - b.at) }
}
// The tap display only needs attack times and pitches. The host supplies
// fresh patch and note objects on each draw, even when only tick changed.
let preview: { key: string; attacks: Set<string> } | undefined
function face(state: Face) {
  const { html, svg, change, patch, tempo, length, tick, notes } = state
  const p = settings(patch)
  const span = interval(p, tempo)
  const ms = (span * 15000) / tempo
  const count = p.repeats!
  const taps = Array.from({ length: count }, (_, i) => i + 1)
  const key = JSON.stringify([
    p,
    tempo,
    length,
    state.bars,
    state.first,
    notes.map(h => [h.at, h.note, h.length, h.velocity]),
  ])
  if (preview?.key !== key) {
    const attacks = process({ ...p, expression: 0 }, state).notes
    preview = { key, attacks: new Set(attacks.map(h => h.note + '/' + timeKey(h.at))) }
  }
  const output = preview.attacks
  const first = notes.find(h => h.at >= 0 && h.at < length && h.length > 0 && h.velocity > 0)
  const volume = (n: number) => velocityAt(p, 100, n) / 100
  const active = (n: number) => (n ? !skipped(p, n) : !!p.dry)
  const dx = 400 / (count + 1)
  const steps = [0, ...taps].map(n => {
    const aim = (first?.at ?? 0) + interval(p, tempo, n)
    const target = p.wrap && !state.first && timeKey(aim) >= timeKey(length) ? around(aim, length) : aim
    const key = (first?.note ?? 60) + n * p.pitch!
    const velocity = velocityAt(p, first?.velocity ?? 100, n)
    const timely = timeKey(target) < timeKey(length)
    const scheduled = first ? output.has(key + '/' + timeKey(target)) : false
    const ready = active(n)
    const playable = first ? scheduled : velocity > 0
    const live = ready && scheduled && tick >= target && tick < target + Math.min(span, 0.5)
    const status = !ready
      ? 'Skip'
      : !timely
        ? 'Late'
        : !playable
          ? 'Silent'
          : Math.round(volume(n) * 100) + '%'
    return {
      n,
      x: 8 + (n + 0.5) * dx,
      pitch: 54 - Math.max(-43, Math.min(43, p.pitch! * n * 1.4)),
      height: (velocity * 67) / 127,
      ready,
      playable,
      live,
      timely,
      status,
    }
  })
  const spacing = p.clock ? 'Time' : 'Pulse'
  const hike = steps.map(e => [e.x, e.pitch].join(',')).join(' ')
  const peak = (e: (typeof steps)[number]) => {
    const { x, pitch: y, height: h, ready, live, timely, playable } = e
    const radius = Math.min(32, dx * 0.46)
    const base = 106
    const line = (amount: number) => {
      const height = h * amount
      return (
        'M' +
        (x - radius) +
        ' ' +
        base +
        'l' +
        radius * 0.24 +
        ' ' +
        -height * 0.23 +
        ' v' +
        -height * 0.22 +
        ' l' +
        radius * 0.4 +
        ' ' +
        -height * 0.11 +
        ' v' +
        -height * 0.3 +
        ' L' +
        x +
        ' ' +
        (base - height) +
        ' l' +
        radius * 0.31 +
        ' ' +
        height * 0.05 +
        ' v' +
        height * 0.37 +
        ' l' +
        radius * 0.32 +
        ' ' +
        height * 0.08 +
        ' v' +
        height * 0.26 +
        ' L' +
        (x + radius) +
        ' ' +
        base
      )
    }
    return svg`<g opacity=${ready ? (timely && playable ? 1 : 0.45) : 0.18}>
      <path d=${line(1) + 'Z'} fill=${live ? '#ffcf81' : '#a05c3b'} stroke="#ffca8c" stroke-width="1" vector-effect="non-scaling-stroke"/>
      <path d=${'M' + x + ' ' + (base - h) + 'L' + (x + radius * 0.31) + ' ' + (base - h * 0.95) + 'V' + (base - h * 0.58) + 'L' + (x + radius * 0.63) + ' ' + (base - h * 0.5) + 'V' + (base - h * 0.24) + 'L' + (x + radius) + ' ' + base + 'H' + (x - radius * 0.19) + 'Z'} fill="#362b2c" opacity=".64"/>
      ${[0.78, 0.57, 0.35, 0.16].map(r => svg`<path d=${line(r)} fill="none" stroke="#f4af7e" stroke-width=".84" vector-effect="non-scaling-stroke" opacity=".74"/>`)}
      <path d=${'M' + x + ' ' + base + 'V' + y} fill="none" stroke="#ffecc2" stroke-width="1" stroke-dasharray="3 2" vector-effect="non-scaling-stroke"/>
      <circle cx=${x} cy=${y} r=${live ? 6 : 4} fill="#101e1f" stroke="#ffcd86" stroke-width="1"/>
      <circle cx=${x} cy=${y} r=${live ? 4 : 2} fill=${live ? '#fffce5' : '#ffc579'}/>
      <rect x=${x - radius * 0.32} y="109" width=${radius * 0.64} height="2" rx="1" fill=${live ? '#bfffe4' : '#d2976c'}/>
    </g>`
  }
  return html`<style>
    .unit[data-model="rockecho"]{--cap:#886548;--rim:#f8dfac}
    .rockecho-face {
      border-radius:7px;
      border:1px solid #190f0c;
      padding:clamp(6px,1.1cqi,12px);
      color:#fff1d9;
      background:
        repeating-linear-gradient(0deg,#fff1 0 1px,#0000 1px 3px),
        linear-gradient(150deg,#c48055,#814b35 21%,#523120 73%,#89513a);
      box-shadow:inset 0 2px 1px #ffd4a48f,inset 1px -4px 2px #21100a99,0 3px 5px #09030166;
      font:700 12px/1.3 Arial,sans-serif;
      display:grid;
      grid-template-columns:minmax(0,1fr);
      gap:7px;
    }
    .rockecho-face *{box-sizing:border-box;min-width:0}
    .rockecho-face .re-display {
      background:
        linear-gradient(118deg,#a7c7b31f,#a7c7b305 38%,#05100d40 38.3%),
        repeating-linear-gradient(0deg,#040f0e4d 0 1px,#0000 1px 3px),
        linear-gradient(0deg,#0f1d19 5%,#122823c9 44%,#1c302d91 70%,#081411db),
        var(--cascade) center 56% / cover;
      border:4px solid #201815;
      border-radius:5px;
      box-shadow:inset 1px 2px 9px #090b09,0 1px #ffd1a17d;
      padding:0 5px;
    }
    .rockecho-face .re-top{
      display:flex;
      flex-wrap:wrap;
      justify-content:space-between;
      align-items:center;
      gap:5px;
      padding:5px 4px;
      color:#ffdaa4;
      border-bottom:1px solid #ecbe854d;
      font:bold 12px monospace;
      text-shadow:0 1px 2px #08100e;
    }
    .rockecho-face .re-top strong{
      font:bold clamp(17px,2.5cqi,26px) monospace;
      letter-spacing:.03em;
      color:#ffcf85;
      text-shadow:0 0 7px #ffa75466;
    }
    .rockecho-face .re-top b{
      color:#c3f1d9;
      font-size:12px;
      text-transform:uppercase;
      letter-spacing:.08em;
      border:1px solid #bfebcf77;
      padding:2px 5px;
      border-radius:2px;
    }
    .rockecho-face .re-top span{text-align:right}
    .rockecho-face .re-scope{display:block;width:100%;height:clamp(114px,23cqi,221px)}
    .rockecho-face .re-label {
      display:flex;
      align-items:center;
      gap:13px;
      padding:4px 5px;
      border-top:1px solid #ecbe8555;
      font:bold 11px Arial,sans-serif;
      color:#e5d8bd;
      text-transform:uppercase;
      letter-spacing:.08em;
      text-shadow:0 1px #000;
    }
    .rockecho-face .re-label span{display:inline-flex;align-items:center;gap:6px}
    .rockecho-face .re-label i{display:inline-block;width:12px;height:9px;background:#ce7f54;clip-path:polygon(0 100%,0 75%,25% 75%,25% 40%,50% 40%,50% 0,80% 0,80% 60%,100% 60%,100% 100%)}
    .rockecho-face .re-label b{width:8px;height:8px;border-radius:50%;background:#ffd899;box-shadow:0 0 3px #ffd899}
    .rockecho-face .re-label em{font:inherit;color:#a0dfbc;margin-left:auto}
    .rockecho-face .re-taps{
      display:grid;
      grid-template-columns:repeat(auto-fit,minmax(min(57px,100%),1fr));
      gap:5px;
      padding:4px;
      background:#281b14;
      box-shadow:inset 0 2px 5px #080403c7,0 1px #f7bb8f55;
      border-radius:4px;
    }
    .rockecho-face :is(button, music-key){
      display:grid;
      justify-items:center;
      align-content:center;
      gap:4px;
      padding:5px 3px;
      font:bold 14px/1.2 monospace;
      min-height:54px;
      color:#dacdbf;
      text-shadow:0 1px #130f0b;
      background:linear-gradient(#66574c,#403730 58%,#302722 62%,#40332e);
      border-radius:4px;
      border:1px solid #180f0b;
      box-shadow:inset 0 1px #ebd9c65c,inset 0 -2px #0f0b0775,0 1px 2px #0008;
      cursor:pointer;
    }
    .rockecho-face :is(button, music-key) small{font:bold 11px monospace}
    .rockecho-face :is(button, music-key) span{display:flex;gap:5px;align-items:center}
    .rockecho-face :is(button, music-key) i{
      display:inline-block;
      width:8px;
      height:8px;
      border-radius:50%;
      box-shadow:inset 0 1px 2px #050503,0 1px #fff4;
      background:#2d2522;
    }
    .rockecho-face :is(button, music-key)[aria-pressed=true]{
      color:#301c10;
      text-shadow:0 1px #fff3c8;
      background:linear-gradient(#ffdb9b,#e2b47f 58%,#b78655 62%,#d5ac7f);
      box-shadow:inset 0 2px #ffe1ad,inset 0 -2px #996744,0 2px 1px #0d0604;
    }
    .rockecho-face :is(button, music-key)[aria-pressed=true] i{background:#ff9027;box-shadow:inset 0 1px #ffdeb0,0 0 0 1px #87501e,0 0 6px #ff991e}
    .rockecho-face :is(button, music-key)[data-live="1"] i{background:#99ffbb;box-shadow:0 0 0 1px #2b7554,0 0 5px #99ffbb}
    .rockecho-face :is(button, music-key):hover{filter:brightness(1.14)}
    .rockecho-face :is(button:focus-visible, music-key[data-ring]){outline:2px solid #b7ffd9;outline-offset:1px}
    .rockecho-face :is(button, music-key):is(:active, [data-down]){transform:translateY(1px)}
    @container (width < 490px) {
      .rockecho-face .re-top span{flex:1 0 100%;text-align:left}
      .rockecho-face .re-label{gap:7px;letter-spacing:0}
      .rockecho-face .re-taps{grid-template-columns:repeat(auto-fit,minmax(min(48px,100%),1fr));gap:3px}
    }
    @container (width < 286px) {
      .rockecho-face .re-label em{display:none}
      .rockecho-face .re-taps{grid-template-columns:repeat(auto-fit,minmax(min(42px,100%),1fr))}
      .rockecho-face :is(button, music-key) small{font-size:10px}
    }
  </style>
  <div class="rockecho-face">
    <div class="re-display">
      <div class="re-top">
        <strong>${Number(ms.toFixed(1))} ms</strong>
        <b>${spacing}</b>
        <span>${p.dry ? 'With original' : 'Echoes only'} · ${output.size} notes</span>
      </div>
      <svg class="re-scope" viewBox="0 0 416 114" preserveAspectRatio="none" role="img"
        aria-label="First attack and scheduled echoes. Height shows velocity and the upright marks show pitch direction.">
        ${[14, 34, 54, 74, 94].map(y => svg`<path d=${'M8 ' + y + 'h400'} stroke="#e6f8d75e" stroke-dasharray="3 4" vector-effect="non-scaling-stroke"/>`)}
        ${Array.from({ length: 41 }, (_, n) => svg`<path d=${'M' + (8 + n * 10) + ' 106v-' + (n % 5 === 0 ? 7 : 3)} stroke="#edcc9c88" vector-effect="non-scaling-stroke"/>`)}
        <polyline points=${hike} fill="none" stroke="#ffd990" stroke-dasharray="2 2" stroke-width="1" vector-effect="non-scaling-stroke"/>
        ${steps.map(peak)}
      </svg>
      <div class="re-label"><span><i></i>Velocity</span><span><b></b>Pitch</span>
        <em>${p.pitch! > 0 ? '+' : ''}${p.pitch} st / tap</em>
      </div>
    </div>
    <div class="re-taps">${taps.slice(0, buttons).map(n =>
      keyButton(
        html,
        {
          label: 'Echo ' + n + ' at ' + Math.round(n * ms) + ' milliseconds',
          hint: 'Tap ' + n + ' · ' + Math.round(n * ms) + ' ms · ' + steps[n]!.status,
          pressed: active(n),
          data: { live: Number(steps[n]!.live) },
        },
        html`<span><i></i>${String(n).padStart(2, '0')}</span>
        <small>${steps[n]!.status}</small>`,
        () => change({ skip: p.skip! ^ (1 << (n - 1)) }),
      ),
    )}
    </div>
  </div>`
}
export const device: Device = {
  id: 'rockecho',
  title: 'Rock Echo',
  kind: 'transform',
  surface: '#382924',
  accent: '#ffbf81',
  help: 'Each tap repeats a note. Skip a tap without changing the timing or decay of later echoes. Faint peaks mark silent taps or echoes beyond the pattern.',
  dials,
  wraps: p => !!p.wrap,
  presets: [
    { name: 'Strata', patch: { wrap: 1, expression: 2, feedback: 46 } },
    {
      name: 'Pumice',
      patch: {
        dry: 0,
        clock: 1,
        millis: 89,
        pitch: 3,
        repeats: 8,
        strength: 94,
        feedback: 62,
        width: 31,
        skip: 18,
        wrap: 1,
        expression: 2,
      },
    },
    {
      name: 'Overhang',
      patch: {
        steps: 4,
        trim: -10,
        pitch: -12,
        repeats: 3,
        strength: 55,
        feedback: 22,
        width: 116,
        wrap: 1,
        expression: 2,
      },
    },
    {
      name: 'Limestone',
      patch: {
        steps: 1,
        pitch: 0,
        repeats: 12,
        strength: 65,
        feedback: 76,
        width: 28,
        skip: 650,
        expression: 0,
        wrap: 1,
      },
    },
    {
      // One pitch, a strong first echo, and as many as can be heard.
      name: 'Long valley',
      patch: {
        steps: 2,
        pitch: 0,
        repeats: 64,
        strength: 100,
        feedback: 50,
        width: 100,
        wrap: 1,
        expression: 2,
      },
    },
  ],
  process,
  face,
}
