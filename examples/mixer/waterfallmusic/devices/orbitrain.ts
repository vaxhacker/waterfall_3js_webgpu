import { keyButton } from '@waterfallmusic/sdk/choice'
import type { Device, Dial, Hit, Patch } from '@waterfallmusic/sdk/devices/types'
import { patternBars, patternRun } from '@waterfallmusic/sdk/devices/types'

// Use binary fractions of a sixteenth. An exact boundary stays put after pulling,
// and a shortened release lands exactly on the next attack of the same note.
const ticks = 4096
const beats = [1, 2, 3, 4, 6, 8, 12, 16]
const grids = [ticks / 2, ticks, ticks * 2, ticks * 4]
const names = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B']
const scales = [
  [0, 2, 3, 5, 7, 8, 10],
  [0, 2, 4, 5, 7, 9, 11],
  [0, 2, 3, 5, 7, 9, 10],
  [0, 3, 5, 7, 10],
  [0, 2, 4, 6, 8, 10],
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
]
const colors = ['#74efd8', '#ffd883', '#c5a4ff', '#84d8ff', '#ffac93', '#b5f49d', '#ffaddd', '#a5afff']

function range(key: string, label: string, min: number, max: number, value: number, unit = ''): Dial {
  return { key, label, min, max, step: 1, value, unit }
}
function choice(key: string, label: string, choices: string[], value: number): Dial {
  return { ...range(key, label, 0, choices.length - 1, value), choices }
}

const dials: Dial[] = [
  range('drops', 'Drops', 1, 8, 5),
  { ...patternRun, value: 2 },
  choice('orbit', 'Orbit', ['1/16', '1/8', '3/16', '1/4', '3/8', '1/2', '3/4', '1/1'], 3),
  range('spacing', 'Entry spacing', 0, 7, 3, '/8'),
  range('rateSpan', 'Rate spread', 0, 100, 54, '%'),
  range('rateStep', 'Rate step', -4, 4, 2),
  range('rateStart', 'First rate', -4, 4, 1),
  choice('grid', 'Grid', ['1/32', '1/16', '1/8', '1/4'], 1),
  range('pull', 'Pull', 0, 100, 56, '%'),
  range('gate', 'Gate', 5, 200, 62, '%'),
  choice('tonic', 'Key', names, 2),
  choice('scale', 'Scale', ['Minor', 'Major', 'Dorian', 'Minor pentatonic', 'Whole tone', 'Chromatic'], 3),
  range('octave', 'Octave', 1, 6, 4),
  range('pitchSpan', 'Pitch spread', 0, 24, 12, ' st'),
  range('pitchStep', 'Pitch step', -12, 12, 7, ' st'),
  range('pitchStart', 'First pitch', -24, 24, -5, ' st'),
  range('strike', 'Velocity', 1, 127, 78),
  range('strikeSpan', 'Velocity spread', 0, 63, 25),
  range('strikeStep', 'Velocity step', -48, 48, 19),
  range('strikeStart', 'First velocity', -63, 63, 10),
  range('accents', 'Accent mask', 0, 255, 73),
].map(d => (['spacing', 'pull', 'accents'].includes(d.key) ? { ...d, advanced: true } : d))

for (const d of dials) {
  if (d.key === 'rateStart' || d.key === 'rateStep') d.shown = p => !!p.rateSpan
  if (d.key === 'pitchStart' || d.key === 'pitchStep') d.shown = p => !!p.pitchSpan
  if (d.key === 'strikeStart' || d.key === 'strikeStep') d.shown = p => !!p.strikeSpan
}
function resolve(patch: Patch) {
  const p: Patch = {}
  for (const dial of dials) {
    const n = patch[dial.key]
    p[dial.key] = Number.isFinite(n) ? Math.max(dial.min, Math.min(dial.max, Math.round(n!))) : dial.value
  }
  return p
}

// Reflect a signed progression at both limits, including steps wider than its range.
function reflect(start: number, travel: number, span: number) {
  if (span === 0) return 0
  const x = Math.max(-span, Math.min(span, start)) + travel
  const cycle = 4 * span
  return span - Math.abs(((((x + span) % cycle) + cycle) % cycle) - 2 * span)
}

function degree(offset: number, span: number, scale: number[]) {
  // Find the nearest in-range scale tone, preferring the lower on a tie.
  for (let d = 0; d <= span; d++) {
    for (const n of [offset - d, offset + d]) {
      if (Math.abs(n) <= span && scale.includes(((n % 12) + 12) % 12)) return n
    }
  }
  return 0
}

function orbit(p: Patch, i: number, end: number) {
  const speed = 1 + (reflect(p.rateStart!, i * p.rateStep!, 4) * p.rateSpan!) / 400
  // On a short run the slowest orbit must still cross the line once.
  const period = Math.min(end, Math.round((ticks * beats[p.orbit!]!) / Math.max(0.125, speed)))
  const phase = ((i * p.spacing!) % 8) / 8
  const first = Math.round(phase * period)
  const offset = reflect(p.pitchStart!, i * p.pitchStep!, p.pitchSpan!)
  const note = (p.octave! + 1) * 12 + p.tonic! + degree(offset, p.pitchSpan!, scales[p.scale!]!)
  const velocity = p.strike! + reflect(p.strikeStart!, i * p.strikeStep!, p.strikeSpan!)
  return { period, first, note, velocity }
}

function plan(p: Patch, length: number, first = false, until = length) {
  const end = ticks * length
  const grid = grids[p.grid!]!
  const gate = Math.round((ticks * p.gate!) / 100)
  const pending: Hit[] = []
  const lanes = Array.from({ length: p.drops! }, (_, i) => {
    const lane = orbit(p, i, end)
    const marks: { raw: number; target: number; velocity: number }[] = []
    // Absolute crossing times reset with every run. The shortest orbit is
    // half a sixteenth, so eight lanes over 24 steps produce at most 384 hits a bar.
    // A drop on the line needs a full orbit before it can strike. A
    // strike due exactly at the end belongs to the repeating pass.
    for (let t = lane.first || lane.period; t <= end; t += lane.period) {
      const next = Math.min(end, Math.ceil(t / grid) * grid)
      const target = t + Math.round(((next - t) * p.pull!) / 100)
      // The loop seam is itself the next grid line on a truncated final beat.
      if (first && target === end) continue
      const start = target === end ? 0 : target
      const accent = (p.accents! >> (Math.floor(start / ticks) % 8)) & 1
      const velocity = Math.max(1, Math.min(127, lane.velocity + accent * 18))
      // Store both endpoints relative to the bar of the audible strike.
      marks.push({ raw: (t + start - target) / ticks, target: start / ticks, velocity })
      pending.push({
        at: start / ticks,
        length: Math.min(gate, until * ticks - start) / ticks,
        note: lane.note,
        velocity,
      })
    }
    return { ...lane, marks }
  })
  pending.sort((a, b) => a.at - b.at || a.note - b.note)
  const notes: Hit[] = []
  const latest = new Map<number, Hit>()
  for (const hit of pending) {
    const prev = latest.get(hit.note)
    if (prev && prev.at === hit.at) {
      prev.velocity = Math.max(prev.velocity, hit.velocity)
      prev.length = Math.max(prev.length, hit.length)
      continue
    }
    if (prev && prev.at + prev.length > hit.at) prev.length = hit.at - prev.at
    notes.push(hit)
    latest.set(hit.note, hit)
  }
  return { lanes, notes }
}

// The orbits are independent of the incoming notes and the playhead.
let preview: { key: string; plan: ReturnType<typeof plan> } | undefined

export const device: Device = {
  id: 'orbitrain',
  retriggerKey: (_, hit) => hit.note,
  title: 'Orbit Rain',
  kind: 'generator',
  help: 'Turn the wheel to space the drops. They cross the gold line to play notes. Pull delays strikes toward the next grid line. The eight accents repeat.',
  surface: '#131f3e',
  accent: '#94dfff',
  dials,
  cycle: patternBars,
  wraps: () => true,
  presets: [
    { name: 'Glass ferry', patch: { repeats: 2 } },
    {
      name: 'Copper hail',
      patch: {
        repeats: 2,
        drops: 7,
        orbit: 1,
        rateSpan: 73,
        rateStep: -3,
        spacing: 5,
        grid: 0,
        pull: 88,
        gate: 22,
        tonic: 7,
        scale: 2,
        octave: 3,
        pitchSpan: 17,
        pitchStart: -1,
        pitchStep: 5,
        strike: 69,
        strikeStep: -24,
        accents: 37,
      },
    },
    {
      name: 'High mist',
      patch: {
        repeats: 2,
        drops: 4,
        orbit: 6,
        rateSpan: 36,
        rateStart: -2,
        rateStep: 3,
        spacing: 1,
        pull: 0,
        gate: 192,
        scale: 4,
        octave: 5,
        pitchSpan: 9,
        pitchStep: 4,
        pitchStart: 0,
        strike: 52,
        strikeSpan: 13,
        accents: 0,
      },
    },
    {
      name: 'Low lanterns',
      patch: {
        repeats: 2,
        drops: 3,
        orbit: 2,
        spacing: 4,
        rateSpan: 42,
        rateStep: 4,
        rateStart: 0,
        grid: 1,
        pull: 100,
        gate: 82,
        tonic: 5,
        scale: 0,
        octave: 2,
        pitchSpan: 12,
        pitchStart: 0,
        pitchStep: 5,
        strike: 87,
        strikeStart: 0,
        strikeStep: 25,
        accents: 17,
      },
    },
  ],
  process(patch, score) {
    return { notes: plan(resolve(patch), score.length, score.first, score.until).notes }
  },
  face({ html, svg, patch, length, bars = 1, tempo, tick, change, first, until }) {
    const p = resolve(patch)
    const key = JSON.stringify([p, length, first, until])
    if (preview?.key !== key) preview = { key, plan: plan(p, length, first, until) }
    const { lanes, notes } = preview.plan
    const phase = Number.isFinite(tick) && tick >= 0 ? tick % length : 0
    // The lines show the bar that plays.
    const bar = length / bars
    const from = Math.min(bars - 1, Math.floor(phase / bar + 1e-9)) * bar
    const position = (t: number) => (100 * (t - from)) / bar + '%'
    const grid = grids[p.grid!]! / ticks
    const lines = Array.from(
      { length: Math.ceil(bar / grid) + 1 },
      (_, i) => (Math.floor(from / grid + 1e-9) + i) * grid,
    ).filter(t => t >= from && t < from + bar)
    const slots = Array.from({ length: 8 }, (_, i) => i)
    function aim(e: PointerEvent) {
      const target = e.currentTarget as HTMLElement
      const rect = target.getBoundingClientRect()
      const x = (e.clientX - rect.left) / rect.width - 0.5
      const y = (e.clientY - rect.top) / rect.height - 0.5
      if (Math.hypot(x, y) < 0.09) return
      const spacing = (8 + Math.round((Math.atan2(x, -y) * 4) / Math.PI)) % 8
      target.style.setProperty('--preview', spacing * 45 + 'deg')
      target.dataset.spacing = String(spacing)
    }
    function touch(e: PointerEvent) {
      if (e.button !== 0 || !e.isPrimary) return
      const target = e.currentTarget as HTMLElement
      target.setPointerCapture(e.pointerId)
      aim(e)
    }
    function move(e: PointerEvent) {
      if ((e.currentTarget as HTMLElement).hasPointerCapture(e.pointerId)) aim(e)
    }
    function release(e: PointerEvent) {
      const target = e.currentTarget as HTMLElement
      if (e.type === 'pointerup' && target.hasPointerCapture(e.pointerId)) {
        aim(e)
        if (target.dataset.spacing)
          change({ spacing: Number(target.dataset.spacing) }, { spacing: p.spacing! })
      }
      target.style.removeProperty('--preview')
      delete target.dataset.spacing
    }
    function nudge(e: KeyboardEvent) {
      const direction = ['ArrowUp', 'ArrowRight'].includes(e.key)
        ? 1
        : ['ArrowDown', 'ArrowLeft'].includes(e.key)
          ? -1
          : 0
      if (!direction) return
      e.preventDefault()
      e.stopPropagation()
      change({ spacing: (p.spacing! + direction + 8) % 8 })
    }
    const pull = (e: Event) => change({ pull: (e.currentTarget as HTMLInputElement).valueAsNumber })
    return html`
    <style>
      .orbitrain-face{
        container-type:inline-size;min-width:0;padding:clamp(8px,1.6cqi,18px);border:1px solid #020816;
        border-radius:17px;color:#f1f7ff;font:12px/1.35 ui-monospace,monospace;font-variant-numeric:tabular-nums;
        background:radial-gradient(ellipse at 18% 24%,#355e8b,#0d1e3d 50%,#101933 77%,#293357),
          #0a1323;box-shadow:inset 0 1px 2px #acc9eea6,inset 0 -3px #081126,0 4px 8px #050919;
      }
      .orbitrain-face .orbitrain-sky{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,3.5fr);gap:14px;align-items:center}
      .orbitrain-face .orbitCompass{display:grid;justify-items:center;gap:10px;min-width:0}
      .orbitrain-face .orbitWheel {
        position:relative;width:100%;max-width:326px;aspect-ratio:1;cursor:grab;touch-action:none;border-radius:50%;
        box-shadow:0 3px 10px #020813,inset 0 -3px 4px #000a,inset 0 2px 1px #fff9;
        background:conic-gradient(#6886b0,#b0d7ee 8%,#455279 21%,#b5deef 36%,#233358 51%,#819cb0 67%,#273b62 85%,#6685ad);
      }
      .orbitrain-face .orbitWheel::before {
        position:absolute;content:'';inset:5.5%;border-radius:50%;pointer-events:none;
        background:radial-gradient(#2c436c73,#0f1e4480 56%,#040d21ce 95%),var(--cascade) center/cover;
        box-shadow:inset 0 2px 11px 2px #000c,0 1px #eefbffc2;
      }
      .orbitrain-face .orbitWheel::after {
        content:'';position:absolute;inset:0;pointer-events:none;border-radius:50%;
        background:conic-gradient(from -5deg,#91e9ff,#fff 5deg,#73cbff 10deg,transparent 10deg);
        mask-image:radial-gradient(closest-side,transparent 89%,#000 90% 98%,transparent 99%);
        transform:rotate(var(--preview,var(--entry)));
      }
      .orbitrain-face .orbitWheel[data-spacing]{cursor:grabbing}
      .orbitrain-face .orbitrain-orbits{display:block;width:100%;height:100%;position:absolute;inset:0;pointer-events:none}
      .orbitrain-face .orbitCompass output{font-weight:bold;color:#c3eaff;text-transform:uppercase;letter-spacing:.08em}
      .orbitrain-face .orbitrain-score{
        min-width:0;display:grid;gap:6px;padding:10px 12px;border-radius:8px;border:1px solid #060914;
        background:repeating-linear-gradient(0deg,#9ed0ff0a 0 1px,transparent 1px 3px),linear-gradient(145deg,#0d2440,#040d1e);
        box-shadow:0 1px #b3ceff60,inset 0 2px 8px #020616;
      }
      .orbitrain-face .orbitrain-readout{display:flex;justify-content:space-between;gap:6px;flex-wrap:wrap;align-items:center;color:#d2deef}
      .orbitrain-face .orbitrain-readout strong{color:#ffdb8a;letter-spacing:.055em;text-transform:uppercase}
      .orbitrain-face .orbitrain-line{display:grid;grid-template-columns:4ch minmax(0,1fr);gap:7px;align-items:center}
      .orbitrain-face .orbitrain-line svg{display:block;width:100%;overflow:visible}
      .orbitrain-face .orbitrain-line span{white-space:nowrap;font-weight:700}
      .orbitrain-face .orbitPull{display:flex;align-items:center;gap:10px;color:#ffe3a7}
      .orbitrain-face .orbitPull input {
        flex:1;width:100%;min-width:0;margin:0;height:34px;cursor:ew-resize;appearance:none;
        background:linear-gradient(90deg,#ffb542 var(--pull),#172e50 var(--pull)) center/100% 5px no-repeat,
          repeating-linear-gradient(90deg,#75a4dca8 0 1px,transparent 1px 5%) center/100% 14px no-repeat;
      }
      .orbitrain-face .orbitPull input::-webkit-slider-thumb {
        appearance:none;width:17px;height:26px;border-radius:5px;border:1px solid #0b1524;
        background:linear-gradient(90deg,#71859e,#fff 31%,#3c5978 44%,#142644 55%,#a5c5db 61%,#577694);
        box-shadow:0 2px 3px #0009,inset 0 1px #fff
      }
      .orbitrain-face .orbitPull output {min-width:4ch;text-align:right}
      .orbitrain-face .orbitrain-accents{border-top:1px solid #6688aa7a;padding-top:9px;margin-top:12px}
      .orbitrain-face .orbitrain-pads{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:6px;margin-top:7px}
      .orbitrain-face .orbitrain-pads :is(button, music-key){
        width:100%;min-width:0;min-height:48px;display:grid;place-content:center;gap:7px;
        padding:4px 0;border:1px solid #030813;border-radius:11px;background:linear-gradient(#47658e,#193053 64%,#15254c);
        color:#e4ecff;font:700 14px/1 ui-monospace,monospace;cursor:pointer;touch-action:manipulation;
        box-shadow:0 2px 3px #0009,inset 0 1px 2px #b5d3fa99,inset 0 -3px #0a1732;
      }
      .orbitrain-face .orbitrain-pads :is(button, music-key)::before{content:"";height:6px;width:20px;background:#091936;border-radius:5px;box-shadow:inset 0 1px 3px #000}
      .orbitrain-face .orbitrain-pads :is(button, music-key)[aria-pressed="true"]{color:#fff;background:linear-gradient(#3475a0,#20577e 62%,#154569)}
      .orbitrain-face .orbitrain-pads :is(button, music-key)[aria-pressed="true"]::before{background:#aeffff;box-shadow:0 0 3px #9ff,0 0 9px #19d2ff}
      .orbitrain-face .orbitrain-pads :is(button, music-key)[aria-current="step"]{border-color:#ffb750;box-shadow:inset 0 -4px #ffb74c,0 0 9px #ffb74c5a}
      .orbitrain-face .orbitrain-pads :is(button, music-key):hover{border-color:#fff}
      .orbitrain-face :is(:focus-visible, [data-ring]){outline:2px solid #ffdc91;outline-offset:2px}
      @container (width < 580px){
        .orbitrain-face .orbitrain-sky{grid-template-columns:minmax(0,1fr);gap:10px}
        .orbitrain-face .orbitWheel{max-width:224px}
        .orbitrain-face .orbitrain-score{padding:7px 9px;gap:4px}
      }
      @container (width < 400px){
        .orbitrain-face .orbitrain-pads{grid-template-columns:repeat(4,minmax(0,1fr))}
      }
    </style>
    <section class="orbitrain-face" aria-label="Orbit Rain timing">
      <div class="orbitrain-sky">
        <div class="orbitCompass">
          <div class="orbitWheel" tabindex="0" role="slider" aria-label="Entry spacing" aria-valuemin="0" aria-valuemax="7"
            aria-valuenow=${p.spacing} aria-valuetext=${p.spacing + ' eighths of an orbit'}
            style=${'--entry:' + p.spacing! * 45 + 'deg'}
            @pointerdown=${touch} @pointermove=${move} @pointerup=${release} @lostpointercapture=${release} @keydown=${nudge}>
        <svg class="orbitrain-orbits" viewBox="-110 -110 220 220" role="img" aria-label=${`${lanes.length} drops crossing the gold line. ${notes.length} MIDI notes per loop.`}>
          <circle r="96" fill="none" stroke="#060e21" stroke-width="1.5"/>
          <circle r="92" fill="none" stroke="#a1c9ec" stroke-dasharray="1 8.03" stroke-width="3"/>
          ${slots.map(i => svg`<path d="M0 -97 V-89" transform=${'rotate(' + i * 45 + ')'} stroke="#bfd7ea" stroke-width="1.5"/>`)}
          <path d="M0 -88V-20" stroke="#ffd883" stroke-width="1.6"/>
          <path d="M-5 -101 H5 L0 -93 Z" fill="#ffd883"/>
          ${lanes.map((lane, i) => {
            const r = lanes.length === 1 ? 65 : 30 + (54 * i) / (lanes.length - 1)
            const angle = (360 * (phase * ticks - lane.first)) / lane.period
            const color = colors[i]!
            const flash = lane.marks.some(m => {
              const elapsed = phase - m.target
              return elapsed >= 0 && elapsed < 0.24
            })
            return svg`
              <circle r=${r} stroke="#051536" stroke-width="2.4" stroke-opacity=".6" fill="none"/>
              <circle r=${r} stroke=${color} stroke-opacity=".7" fill="none"/>
              <g transform=${'rotate(' + angle + ')'} fill=${color}>
                <circle cy=${-r} r="8" opacity=".34"/>
                <path transform=${'translate(0 ' + (-r) + ')'} stroke="#041736" stroke-width=".65" d="M-15 0 Q-1 -5 2 -4 A4.15 4.15 0 1 1 2 4 Q-1 5 -15 0Z"/>
                <circle cx="2" cy=${-r - 1} r="1.35" fill="white"/>
              </g>
              ${flash ? svg`<circle cy=${-r} r="6" fill="#ffe6a8" stroke="white"/>` : null}
            `
          })}
          <circle r="18" stroke="#8daac8" fill="#122842"/>
          <text text-anchor="middle" y="4" fill="#ffdf9d" font-size="12" font-weight="bold">${names[p.tonic!]}</text>
        </svg>
          </div>
          <output>Entry spacing · ${p.spacing}/8</output>
        </div>
        <div class="orbitrain-score">
          <div class="orbitrain-readout"><strong>${notes.length} ${notes.length === 1 ? 'note' : 'notes'}</strong><span>${tempo} BPM</span></div>
          ${lanes.map((lane, i) => {
            const name = names[lane.note % 12]! + (Math.floor(lane.note / 12) - 1)
            const color = colors[i]!
            return html`
              <div class="orbitrain-line" style=${'color:' + color}>
                <span>${name}</span>
                <svg height="26" aria-label=${`${name}, period ${(lane.period / ticks).toFixed(2)} sixteenths, ${lane.marks.length} crossings`} role="img">
                  <rect width="100%" height="26" rx="4" fill="#030b1b"/>
                  ${lines.map(
                    t => svg`
                    <line x1=${position(t)} x2=${position(t)} y1="1" y2="25" stroke="#405875"/>
                  `,
                  )}
                  ${lane.marks
                    .filter(m => m.target >= from && m.target < from + bar)
                    .map(
                      m => svg`
                    <line x1=${position(m.raw)} x2=${position(m.target)} y1="18" y2="8" stroke=${color} stroke-opacity=".78"/>
                    <circle cx=${position(m.raw)} cy="18" r="2.8" fill="#07101e" stroke=${color}/>
                    <circle cx=${position(m.target)} cy="8" r=${1.95 + m.velocity / 40} fill=${color}/>
                  `,
                    )}
                  <line x1=${position(phase)} x2=${position(phase)} y2="26" stroke="#ffdb8a" stroke-width="1.6"/>
                </svg>
              </div>
            `
          })}
          <div class="orbitrain-readout"><span>○ Crossing</span><span>● Strike</span></div>
          <label class="orbitPull" style=${'--pull:' + p.pull + '%'}>Pull
            <input aria-label="Orbit Rain pull" type="range" min="0" max="100" step="1" .value=${String(p.pull)} @input=${pull}>
            <output>${p.pull}%</output>
          </label>
        </div>
      </div>
      <div class="orbitrain-accents">
        <div class="orbitrain-readout"><strong>Accents</strong><span>+18 velocity · 1/16</span></div>
        <div class="orbitrain-pads" role="group" aria-label="Repeating accents">
          ${slots.map(i =>
            keyButton(
              html,
              {
                label: 'Accent sixteenth ' + (i + 1),
                pressed: Boolean(p.accents! & (1 << i)),
                current: tick >= 0 && Math.floor(phase) % 8 === i ? 'step' : false,
              },
              i + 1,
              () => change({ accents: p.accents! ^ (1 << i) }),
            ),
          )}
        </div>
      </div>
    </section>`
  },
}
