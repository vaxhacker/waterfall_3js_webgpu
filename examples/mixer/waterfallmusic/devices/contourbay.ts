import type { Device, Dial, Hit, Patch, Score } from '@waterfallmusic/sdk/devices/types'

const control = (key: string, label: string, min: number, max: number, value: number, unit = ''): Dial => ({
  key,
  label,
  min,
  max,
  value,
  unit,
  step: 1,
})
const menu = (key: string, label: string, choices: string[], value: number): Dial => ({
  ...control(key, label, 0, choices.length - 1, value),
  choices,
})

function patchFor(input: Patch) {
  const p: Patch = {}
  for (const d of dials) {
    const raw = input[d.key]
    p[d.key] =
      raw !== undefined && Number.isFinite(raw) ? Math.min(d.max, Math.max(d.min, Math.round(raw))) : d.value
  }
  return p
}

// Keep all untouched pitches and times. A crossing note gives up only its
// occupied intervals, retaining its original velocity and expression.
function combine(score: Score, generated: Hit[]) {
  const source = new Map<number, Hit[]>()
  let count = 0
  for (const input of score.notes.slice(0, 512)) {
    const from = input.at
    const end = Math.min(score.until ?? score.length, from + input.length)
    if (
      !(
        from >= 0 &&
        from < score.length &&
        from < end &&
        input.velocity >= 1 &&
        input.velocity <= 127 &&
        Number.isInteger(input.velocity) &&
        Number.isInteger(input.note) &&
        input.note >= 0 &&
        input.note <= 127
      )
    )
      continue
    const pitches = source.get(input.note) ?? []
    pitches.push({ ...input, length: end - from })
    source.set(input.note, pitches)
    count++
  }
  // Commit a cut and its replacement together. If the split would exceed
  // the host budget, the original note and its expression remain intact.
  const notes: Hit[] = []
  for (const hit of generated) {
    // A generated attack must not steal a key from an earlier bar or
    // displace a sustained remainder outside this bar's attack window.
    if (score.held?.some(h => h.note === hit.note && h.at + h.length > hit.at)) continue
    const held = source.get(hit.note)
    if (!held?.length) {
      if (count < 512) {
        notes.push(hit)
        count++
      }
      continue
    }
    const remainder: Hit[] = []
    const release = hit.at + hit.length
    if (release >= score.length && held.some(h => h.at + h.length > release)) continue
    for (const old of held) {
      const end = old.at + old.length
      if (old.at >= release || end <= hit.at) {
        remainder.push(old)
      } else {
        if (old.at < hit.at) remainder.push({ ...old, length: hit.at - old.at })
        if (end > release) remainder.push({ ...old, at: release, length: end - release })
      }
    }
    const next = count + 1 + remainder.length - held.length
    if (next > 512) continue
    source.set(hit.note, remainder)
    notes.push(hit)
    count = next
  }
  for (const row of source.values()) notes.push(...row)
  return { notes: notes.sort((a, b) => a.at - b.at || a.note - b.note) }
}

// Each draw is addressed by its position. A changed earlier result cannot
// advance the random stream for later cells.
function draw(seed: number, i: number, lane: number) {
  let n = Math.imul(seed + 1, 0x9e3779b1) ^ Math.imul(i + 1, 0x85ebca6b) ^ Math.imul(lane + 1, 0xc2b2ae35)
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d)
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}
const pitchNames = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B']
const pitchName = (n: number) => pitchNames[n % 12]! + (Math.floor(n / 12) - 1)
const scales = ['All keys', 'Major', 'Minor', 'Dorian', 'Pentatonic', 'From notes']
function pitches(p: Patch, score: Score) {
  const low = Math.min(p.low!, p.high!),
    high = Math.max(p.low!, p.high!)
  const classes = [
    [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
    [0, 2, 4, 5, 7, 9, 11],
    [0, 2, 3, 5, 7, 8, 10],
    [0, 2, 3, 5, 7, 9, 10],
    [0, 2, 4, 7, 9],
  ][p.scale!]
  const allowed = new Set(
    classes ? classes.map(n => (n + p.tonic!) % 12) : score.notes.slice(0, 512).map(n => n.note % 12),
  )
  const keys = Array.from({ length: high - low + 1 }, (_, i) => i + low).filter(
    n => low === high || allowed.has(n % 12),
  )
  return { low, high, keys }
}

const points = Array.from({ length: 16 }, (_, i) => 'point' + (i + 1))
const grids = [0.125, 0.25, 0.5, 1, 2, 4, 8, 16]
const contour = (fn: (x: number) => number): Patch =>
  Object.fromEntries(points.map((k, i) => [k, Math.round(fn(i / 15) * 100)]))
const rise = contour(x => x)
const fall = contour(x => 1 - x)
const arch = contour(x => 4 * x * (1 - x))
const swell = contour(x => 0.5 - 0.4 * Math.cos(3 * Math.PI * x))
const dials: Dial[] = [
  control('low', 'Low key', 0, 127, 48, 'MIDI'),
  control('high', 'High key', 0, 127, 72, 'MIDI'),
  menu('scale', 'Pitch pool', scales, 2),
  menu('tonic', 'Tonic', pitchNames, 0),
  menu('rate', 'Minimum note', ['1/128', '1/64', '1/32', '1/16', '1/8', '1/4', '1/2', '1/1'], 3),
  control('density', 'Density', 0, 100, 87, '%'),
  control('tie', 'Tie chance', 0, 100, 14, '%'),
  control('jitter', 'Pitch jitter', 0, 100, 8, '%'),
  control('seed', 'Variation', 1, 9999, 423),
  control('velocity', 'Velocity', 1, 127, 92),
  control('first', 'Start step', 1, 24, 1),
  control('span', 'Span', 1, 24, 24, '× 1/16'),
  menu('curve', 'Between points', ['Linear', 'Round', 'Stepped'], 0),
  ...points.map((k, i) => ({ ...control(k, 'Point ' + (i + 1), 0, 100, swell[k]!, '%'), advanced: true })),
]
function trace(p: Patch, t: number) {
  const slot = t * (points.length - 1)
  const i = Math.floor(slot)
  const a = p[points[i]!]!
  const b = p[points[Math.min(points.length - 1, i + 1)]!]!
  const u = slot - i
  const blend = p.curve === 2 ? 0 : p.curve === 1 ? u * u * (3 - 2 * u) : u
  return a + (b - a) * blend
}
function line(p: Patch, score: Score) {
  const { low, high, keys } = pitches(p, score)
  const unit = grids[p.rate!]!
  const begin = p.first! - 1,
    end = Math.min(score.length, begin + p.span!)
  const steps = Math.min(192, Math.max(0, Math.ceil((end - begin) / unit)))
  const events: Hit[] = []
  // Time samples the contour independently of any rests. A tie keeps the
  // previous pitch through one occupied cell and can never cross a gap.
  if (keys.length)
    for (let i = 0; i < steps; i++) {
      if (100 * draw(p.seed!, i, 0) >= p.density!) continue
      const at = begin + unit * i,
        length = Math.min(unit, end - at)
      const previous = events.at(-1)
      if (previous && previous.at + previous.length === at && draw(p.seed!, i, 1) * 100 < p.tie!) {
        previous.length += length
        continue
      }
      const value = trace(p, steps === 1 ? 0 : i / (steps - 1)) + (draw(p.seed!, i, 2) * 2 - 1) * p.jitter!
      const target = low + ((high - low) * Math.min(100, Math.max(0, value))) / 100
      const note = keys.reduce((best, n) => (Math.abs(n - target) < Math.abs(best - target) ? n : best))
      events.push({ at, length, note, velocity: p.velocity! })
    }
  return { events, low, high, keys, begin, end }
}

export const device: Device = {
  id: 'contourbay',
  title: 'Contour Bay',
  kind: 'generator',
  surface: '#211c3b',
  accent: '#ebbbff',
  help: 'Draw the pitch path across the selected span. Ties hold through adjacent attacks. Rests always break a tie.',
  dials,
  presets: [
    { name: 'Lift', patch: { ...rise, density: 100, tie: 0, jitter: 0, scale: 4 } },
    {
      name: 'Shelf',
      patch: { ...fall, rate: 2, low: 36, high: 65, tie: 50, jitter: 7, density: 88, curve: 2 },
    },
    {
      name: 'Evening arc',
      patch: { ...arch, rate: 3, low: 56, high: 83, scale: 3, jitter: 13, tie: 22, density: 95, curve: 1 },
    },
    {
      name: 'Sea glass',
      patch: { ...swell, rate: 1, density: 46, jitter: 38, tie: 5, high: 94, scale: 4, seed: 6391 },
    },
  ],
  process: (patch, score) => combine(score, line(patchFor(patch), score).events),
  face(state) {
    const { html, svg, change } = state
    const tick = state.now?.() ?? state.tick
    const p = patchFor(state.patch)
    const { events: proposed, low, high, keys, begin, end } = line(p, state)
    const accepted = new Set(state.notes.length ? combine(state, proposed).notes : proposed)
    const events = proposed.filter(hit => accepted.has(hit))
    const duration = Math.max(1, end - begin)
    const x = (fraction: number) => 10 + 380 * fraction
    const y = (height: number) => 128 - 1.17 * height
    // Use a vertical edge at each step, including the final height.
    // The photographic mask and the drawing use identical coordinates.
    const samples =
      p.curve === 2
        ? points.flatMap((key, i) => {
            const pos = x(i / 15)
            return i
              ? [
                  [pos, y(p[points[i - 1]!]!)],
                  [pos, y(p[key]!)],
                ]
              : [[pos, y(p[key]!)]]
          })
        : Array.from({ length: 121 }, (_, i) => [x(i / 120), y(trace(p, i / 120))])
    const path = samples.map(([a, b], i) => (i ? 'L' : 'M') + a + ' ' + b).join(' ')
    const outline = samples
      .map(([a, b]) => (a! / 4).toFixed(3) + '% ' + (b! / 1.4).toFixed(3) + '%')
      .join(',')
    const key = state.notes[0]?.note ?? keys[Math.floor(keys.length / 2)] ?? low
    function drawMap(e: PointerEvent) {
      const pad = e.currentTarget as HTMLElement
      const bounds = pad.getBoundingClientRect()
      if (bounds.width <= 0 || bounds.height <= 0) return
      const index = Math.min(
        15,
        Math.max(0, Math.round((15 * (((e.clientX - bounds.left) * 400) / bounds.width - 10)) / 380)),
      )
      const value = Math.min(
        100,
        Math.max(0, Math.round((128 - (140 * (e.clientY - bounds.top)) / bounds.height) / 1.17)),
      )
      if (e.type === 'pointerdown') {
        if (!e.isPrimary || e.button !== 0) return
        pad.setPointerCapture(e.pointerId)
        pad.dataset.index = String(index)
        pad.dataset.height = String(value)
      } else if (!pad.hasPointerCapture(e.pointerId)) return
      const start = Number(pad.dataset.index),
        prior = Number(pad.dataset.height)
      const edits: Patch = {}
      // Interpolate missed columns on fast strokes in both directions.
      for (let step = 1; step < Math.abs(index - start); step++) {
        edits[points[start + Math.sign(index - start) * step]!] = Math.round(
          prior + ((value - prior) * step) / Math.abs(index - start),
        )
      }
      edits[points[index]!] = value
      pad.dataset.index = String(index)
      pad.dataset.height = String(value)
      change(edits)
    }
    const choices: [string, Patch][] = [
      ['Rise', rise],
      ['Fall', fall],
      ['Arch', arch],
      ['Swell', swell],
    ]
    const shape = p.curve === 2 ? 'Stepped' : p.curve === 1 ? 'Round' : 'Linear'
    const scale =
      low === high
        ? 'Pinned'
        : p.scale! > 0 && p.scale! < 5
          ? pitchNames[p.tonic!] + ' ' + scales[p.scale!]
          : scales[p.scale!]
    const live = events.find(note => note.at <= tick && note.at + note.length > tick)
    const count = !keys.length
      ? 'No matching keys'
      : end <= begin
        ? 'Outside span'
        : events.length + ' attacks'
    const stamps = choices.map(([name, values]) => {
      const profile = points.map((k, i) => i * 4 + 2 + ',' + (23 - values[k]! * 0.2)).join(' ')
      return html`<button type="button" aria-pressed=${String(points.every(k => values[k] === p[k]))} @click=${() => change({ ...values })}>
        <svg viewBox="0 0 64 26" aria-hidden="true">
          <path d="M1 22H63 M1 4H63" stroke="currentColor" opacity=".24" stroke-dasharray="4 2"/>
          <polyline points=${profile} stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="2.4" fill="none"/>
        </svg>
        ${name}
      </button>`
    })
    return html`
      <style>
        .contourbay-ink {
          container-type:inline-size; font:650 12px/1.25 system-ui,sans-serif;
          color:#f3eeff; font-variant-numeric:tabular-nums;
          padding:clamp(9px,1.65cqi,17px);
          border-radius:13px 25px 13px 25px; border:1px solid #171129;
          background:repeating-linear-gradient(0deg,#ffffff08 0 1px,transparent 1px 3px),
            linear-gradient(143deg,#81709c,#3f3163 21%,#2c2651 69%,#524172 87%,#8b7fa6);
          box-shadow:inset 0 2px 1px #f3edff9c,inset 0 -3px 2px #1b133e,1px 4px 8px #09071d88;
        }
        .contourbay-ink .ct-body { display:grid; grid-template-columns:minmax(0,1fr) minmax(120px,18%); gap:12px }
        .contourbay-ink .ct-main { min-width:0; padding:8px; background:linear-gradient(#160f32,#27204c); border-radius:9px 9px 9px 21px; box-shadow:0 1px #dbc5ff80,inset 0 2px 3px #131021 }
        .contourbay-ink .ct-head,.contourbay-ink .ct-tail {
          display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:6px; padding-inline:4px;
          font:700 12px/1.25 ui-monospace,monospace; color:#e2d1f8;
        }
        .contourbay-ink .ct-head output { color:#ffe3a4; font:800 14px ui-monospace,monospace; min-width:3ch; text-align:right }
        .contourbay-ink .ct-head b { color:#fff8fc; font-weight:700 }
        .contourbay-ink .ct-tail { font:650 12px system-ui,sans-serif }
        .contourbay-ink .ct-tail span { display:flex; gap:5px; align-items:center }
        .contourbay-ink .ct-tail span:before {
          content:""; width:8px; height:8px; border:1px solid #f8d6ff; background:#b74eae; border-radius:50%;
          box-shadow:0 0 5px #ff8ce576;
        }
        .contourbay-ink .ct-tail span + span { color:#aef7f9 }
        .contourbay-ink .ct-tail span + span:before { border:none; width:14px; height:6px; background:#79fff3; border-radius:2px; box-shadow:0 0 4px #6ef9ff66 }
        .contourbay-ink .ct-map {
          background:radial-gradient(ellipse at 65% 110%,#633b91,#211847 56%,#171534);
          box-shadow:0 0 0 1px #635790,inset 0 2px 8px #090627;
          border-radius:6px; margin:8px 0; cursor:crosshair; touch-action:none; position:relative;
          height:clamp(179px,33cqi,249px); overflow:hidden; user-select:none;
        }
        .contourbay-ink .ct-water {
          position:absolute; inset:0; pointer-events:none;
          background:linear-gradient(178deg,#19113c0a,#251c4e88 66%,#161839de),var(--cascade,none) 50% 58%/cover no-repeat,#3a6684;
          filter:saturate(.7) brightness(.91); opacity:.9;
        }
        .contourbay-ink .ct-map svg { position:absolute; inset:0; height:100%; width:100%; display:block; pointer-events:none }
        .contourbay-ink .ct-columns { position:absolute; inset:0 }
        .contourbay-ink .ct-columns span {
          position:absolute; top:0; bottom:0; left:var(--ct-x); transform:translateX(-50%); width:6.333333%;
        }
        .contourbay-ink .ct-columns span:before {
          position:absolute; content:""; width:clamp(8px,1.4cqi,14px); aspect-ratio:1; top:var(--ct-y); left:50%;
          transform:translate(-50%,-50%); border:1px solid #411437; border-radius:50%;
          background:radial-gradient(circle at 34% 25%,#fffef7,#ffd2ff 27%,#fb8ccf 54%,#80356c 82%);
          box-shadow:0 1px 2px #180718,0 0 4px #ff80ff;
        }
        .contourbay-ink .ct-columns span:is(:focus-visible,:hover) {
          outline:1px solid #ffd7ff88; outline-offset:-1px; background:#f7d3ff14; z-index:1;
        }
        .contourbay-ink .ct-columns span:is(:focus-visible,:hover):after {
          content:attr(data-value); position:absolute; left:50%; top:var(--ct-tip); transform:translate(-50%,-50%);
          font:bold 11px ui-monospace,monospace; color:#ffebfb; background:#271137; border:1px solid #ffbdf0;
          padding:3px 4px; border-radius:4px; pointer-events:none; white-space:nowrap;
        }
        .contourbay-ink .ct-columns span:first-child:is(:focus-visible,:hover):after { left:4px; transform:translateY(-50%) }
        .contourbay-ink .ct-columns span:last-child:is(:focus-visible,:hover):after { left:auto; right:4px; transform:translateY(-50%) }
        .contourbay-ink .ct-columns span:focus-visible { outline:2px solid #fff6c8; outline-offset:-2px }
        .contourbay-ink .ct-bank { display:grid; align-content:center; gap:12px }
        .contourbay-ink .ct-shapes,.contourbay-ink .ct-tools {
          display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:6px;
        }
        .contourbay-ink .ct-tools { grid-template-columns:1fr }
        .contourbay-ink button {
          cursor:pointer; min-height:44px; min-width:0; padding:7px 3px; border-radius:8px;
          color:#f8eefc; border:1px solid #1a1031; text-shadow:0 1px #130927; font:700 12px system-ui;
          background:linear-gradient(#776497,#584675 48%,#342951 50%,#42315b);
          box-shadow:inset 0 1px 1px #efe7ff8f,inset 0 -2px 1px #291c39,0 2px 3px #090722b3;
        }
        .contourbay-ink .ct-shapes button { padding:5px 3px 8px; min-height:73px }
        .contourbay-ink button[aria-pressed=true] {
          color:#340e45; text-shadow:0 1px #fff5;
          background:linear-gradient(#fff2ff,#efc6ff 48%,#cf96db 50%,#e6a3ed);
          box-shadow:inset 0 1px white,inset 0 -3px 2px #9758a7,0 0 8px #f5c0ff8f;
        }
        .contourbay-ink button svg {
          width:min(100%,76px); height:29px; display:block; margin:0 auto 4px; color:#ffb6fa;
        }
        .contourbay-ink button[aria-pressed=true] svg { color:#51135d }
        .contourbay-ink .ct-tools button {
          border-radius:21px; color:#132636;
          background:linear-gradient(#f4fbff,#b9b6d2 42%,#9599bb 50%,#e1daf6);
          box-shadow:inset 0 1px #fff,inset 0 -2px 1px #40395f,0 2px 3px #140a2766;
          text-shadow:0 1px #fff7;
        }
        .contourbay-ink .ct-tools button:last-child { background:linear-gradient(#c8f7f8,#92d6e0 42%,#72b4c4 50%,#b2edef) }
        .contourbay-ink button:hover { filter:brightness(1.13) }
        .contourbay-ink button:active { transform:translateY(1px) }
        .contourbay-ink button:focus-visible { outline:3px solid #fff6b6; outline-offset:1px }
        @container (width < 625px) {
          .contourbay-ink .ct-body { grid-template-columns:minmax(0,1fr); gap:9px }
          .contourbay-ink .ct-bank { grid-template-columns:minmax(0,1fr); gap:7px }
          .contourbay-ink .ct-shapes { grid-template-columns:repeat(4,minmax(0,1fr)) }
          .contourbay-ink .ct-tools { grid-template-columns:repeat(2,minmax(0,1fr)) }
          .contourbay-ink .ct-shapes button { min-height:59px; padding-block:4px 6px }
          .contourbay-ink .ct-shapes svg { margin-bottom:1px }
          .contourbay-ink .ct-tail,.contourbay-ink .ct-head { font-size:11px; padding-inline:1px }
          .contourbay-ink .ct-head output { font-size:12px }
        }
        @container (width < 328px) {
          .contourbay-ink .ct-main { padding-inline:5px }
          .contourbay-ink .ct-columns span:before { width:7px }
          .contourbay-ink .ct-shapes { gap:4px }
          .contourbay-ink .ct-tail { padding-left:6px }
        }
      </style>
      <section class="contourbay-ink" aria-label="Contour Bay editor">
        <div class="ct-body">
          <div class="ct-main">
            <div class="ct-head">
              <b>${pitchName(low)} – ${pitchName(high)}</b>
              <span>${scale}</span>
              <output aria-label="Current pitch">${live ? pitchName(live.note) : '––'}</output>
            </div>
            <div class="ct-map" @pointerdown=${drawMap} @pointermove=${drawMap}>
              <div class="ct-water" aria-hidden="true" style=${'clip-path:polygon(' + outline + ',97.5% 100%,2.5% 100%)'}></div>
              <svg viewBox="0 0 400 140" preserveAspectRatio="none" aria-hidden="true">
                ${points.map(
                  (_, i) => svg`<path d=${'M' + x(i / 15) + ' 7v126'} stroke="#efcfff"
                  opacity=${i % 5 ? '.17' : '.45'} stroke-dasharray=${i % 5 ? '2 2' : 'none'} vector-effect="non-scaling-stroke"/>`,
                )}
                ${[0, 25, 50, 75, 100].map(
                  h => svg`<path d=${'M10 ' + y(h) + 'h380'} stroke="#fff0ff"
                  stroke-width=${h === 50 ? 1.5 : 1} opacity=".24" vector-effect="non-scaling-stroke"/>`,
                )}
                ${[7, 14, 21].map(
                  dy => svg`<path d=${path} fill="none" stroke="#ffbeff" opacity=${0.29 - dy * 0.01}
                  transform=${'translate(0 ' + dy + ')'} vector-effect="non-scaling-stroke"/>`,
                )}
                <path d=${path} fill="none" stroke="#311638" stroke-width="5" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
                <path d=${path} fill="none" stroke="#ffbcfa" stroke-width="2.4" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
                ${events.map(hit => {
                  const left = x((hit.at - begin) / duration)
                  const h = y(low === high ? 50 : ((hit.note - low) / (high - low)) * 100)
                  const width = Math.max(1, (380 * hit.length) / duration - 0.9)
                  return svg`<rect x=${left} y=${h - 2.4} width=${width} height="4.8" rx=".9" fill=${hit === live ? '#fff3a7' : '#78f2e7'}
                    stroke="#103d4f" vector-effect="non-scaling-stroke"/>
                    <path d=${'M' + left + ' ' + (h - 1) + 'h' + width} stroke="#fcfff6" opacity=".7" vector-effect="non-scaling-stroke"/>`
                })}
                ${tick >= begin && tick < end ? svg`<path stroke="#fff5bd" stroke-width="1.5" d=${'M' + x((tick - begin) / duration) + ' 4v132'} vector-effect="non-scaling-stroke"/>` : null}
              </svg>
              <div class="ct-columns" role="group" aria-label="Curve point heights">
                ${points.map((k, i) => {
                  const pos = y(p[k]!) / 1.4
                  return html`<span role="slider" tabindex="0" aria-label=${'Point ' + (i + 1)} aria-orientation="vertical"
                    aria-valuemin="0" aria-valuemax="100" aria-valuenow=${p[k]} aria-valuetext=${p[k] + '%'}
                    data-value=${p[k] + '%'} style=${'--ct-x:' + x(i / 15) / 4 + '%;--ct-y:' + pos + '%;--ct-tip:' + (pos + (pos < 50 ? 17 : -17)) + '%'}
                    @keydown=${(e: KeyboardEvent) => {
                      const inc = e.shiftKey ? 1 : 5
                      const values: Patch = {
                        ArrowUp: p[k]! + inc,
                        ArrowRight: p[k]! + inc,
                        ArrowDown: p[k]! - inc,
                        ArrowLeft: p[k]! - inc,
                        Home: 0,
                        End: 100,
                      }
                      if (!Object.hasOwn(values, e.key)) return
                      e.preventDefault()
                      e.stopPropagation()
                      change({ [k]: Math.max(0, Math.min(100, values[e.key]!)) })
                    }}></span>`
                })}
              </div>
            </div>
            <div class="ct-tail"><span>${shape} · 16 points</span><span>${count}</span></div>
          </div>
          <div class="ct-bank">
            <div class="ct-shapes" role="group" aria-label="Contour stamps">${stamps}</div>
            <div class="ct-tools">
              <button type="button" @click=${() => change({ low: key, high: key })}>Pin ${pitchName(key)}</button>
              <button type="button" @click=${() => change({ seed: (p.seed! % 9999) + 1 })}>Reseed</button>
            </div>
          </div>
        </div>
      </section>`
  },
}
