import type { Device, Dial, Patch, Score, Hit } from '@waterfallmusic/sdk/devices/types'

function range(key: string, label: string, min: number, max: number, value: number, unit = ''): Dial {
  return { key, label, min, max, step: 1, value, unit }
}
function choice(key: string, label: string, choices: string[], value = 0): Dial {
  return { ...range(key, label, 0, choices.length - 1, value), choices }
}
function normalize(patch: Patch) {
  const p: Patch = {}
  for (const f of dials) {
    const v = patch[f.key]
    p[f.key] = Number.isFinite(v) ? Math.max(f.min, Math.min(f.max, Math.round(v!))) : f.value
  }
  return p
}
function incoming(score: Score): Hit[] {
  const hits: Hit[] = []
  for (const n of score.notes.slice(0, 512)) {
    if (
      !Number.isFinite(n.at) ||
      n.at < 0 ||
      n.at >= score.length ||
      !Number.isFinite(n.length) ||
      n.length <= 0 ||
      !Number.isInteger(n.note) ||
      n.note < 0 ||
      n.note > 127 ||
      !Number.isInteger(n.velocity) ||
      n.velocity < 1 ||
      n.velocity > 127
    )
      continue
    hits.push({ ...n, length: Math.min((score.until ?? score.length) - n.at, n.length) })
  }
  return hits
}
const names = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B']
const modes = ['Chromatic', 'Major', 'Minor', 'Dorian', 'Minor pentatonic', 'Whole tone']
const degrees = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
  [0, 2, 4, 5, 7, 9, 11],
  [0, 2, 3, 5, 7, 8, 10],
  [0, 2, 3, 5, 7, 9, 10],
  [0, 3, 5, 7, 10],
  [0, 2, 4, 6, 8, 10],
]
const pc = (note: number) => ((note % 12) + 12) % 12

// Count degrees from the next eligible note in the direction of travel.
// An unmoved note stays intact even if it is outside the local scale.
function move(note: number, delta: number, scale: number, tonic: number) {
  if (!scale || !delta) return note + delta
  const steps = degrees[scale]!
  const direction = Math.sign(delta)
  const amount = Math.abs(delta)
  const octaves = Math.floor(amount / steps.length)
  let left = amount % steps.length
  let next = note + 12 * direction * octaves
  if (!left && !steps.includes(pc(next - tonic))) {
    next -= 12 * direction
    left = steps.length
  }
  for (let i = 0; i < 12 && left > 0; i++) {
    next += direction
    if (steps.includes(pc(next - tonic))) left--
  }
  return next
}
// Use independent streams for decisions and values. Editing one parameter
// preserves the other draws, including identical pitches at the same time.
function draw(seed: number, index: number, salt: number) {
  let n = Math.imul(index + 1, 0x9e3779b1) ^ Math.imul(seed + 1, 0x85ebca77) ^ salt
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d)
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}

const dials = [
  range('chance', 'Chance', 0, 100, 65, '%'),
  range('choices', 'Choices', 1, 24, 5),
  range('interval', 'Interval', 1, 24, 2),
  choice('mode', 'Draw', ['Random', 'Cycle']),
  choice('direction', 'Motion', ['Up', 'Down', 'Both']),
  choice('scale', 'Interval scale', modes),
  choice('tonic', 'Local key', names),
  range('seed', 'Seed', 0, 65535, 451),
]
function roll(p: Patch, score: Score) {
  let turn = 0
  const notes = incoming(score)
  return notes.map((h, i) => {
    if (draw(p.seed!, i, 13) >= p.chance! / 100) return { hit: h, delta: 0 }
    const pick = p.mode === 1 ? turn++ % p.choices! : 1 + Math.floor(draw(p.seed!, i, 63) * p.choices!)
    const direction = p.direction === 0 ? 1 : p.direction === 1 ? -1 : draw(p.seed!, i, 197) < 0.5 ? -1 : 1
    const steps = direction * pick * p.interval!
    const candidate = move(h.note, steps, p.scale!, p.tonic!)
    // Walk back by octaves to preserve the chosen scale at the MIDI limits.
    // Retain the original note if no octave fits in the requested direction.
    const fit = candidate > 127 ? 127 - pc(127 - candidate) : candidate < 0 ? pc(candidate) : candidate
    const note = (fit - h.note) * direction < 0 ? h.note : fit
    return { hit: { ...h, note }, delta: note - h.note }
  })
}
export const device: Device = {
  id: 'dicefall',
  title: 'Dicefall',
  kind: 'transform',
  accent: '#b4fc89',
  surface: '#152921',
  help: 'Random draws one to the full choice count. Cycle starts at zero and advances only on accepted rolls. A missed roll leaves the note intact.',
  dials,
  presets: [
    { name: 'Meadow hops', patch: {} },
    { name: 'Two ledges', patch: { mode: 1, chance: 100, interval: 12, choices: 2, direction: 1 } },
    {
      name: 'Tidal bowl',
      patch: { scale: 4, tonic: 9, direction: 2, chance: 84, choices: 4, interval: 1, seed: 6719 },
    },
    { name: 'Rare drop', patch: { chance: 28, choices: 1, direction: 1, interval: 7, seed: 76 } },
  ],
  process(patch, score) {
    return { notes: roll(normalize(patch), score).map(r => r.hit) }
  },
  face(frame) {
    const { html, svg, change, tick } = frame
    const p = normalize(frame.patch)
    const outcomes = roll(p, frame)
    const up = outcomes.filter(r => r.delta > 0).length
    const down = outcomes.filter(r => r.delta < 0).length
    const flat = outcomes.length - up - down
    const high = Math.max(0, ...outcomes.map(r => Math.abs(r.delta)))
    const seed = p.seed!
    const cell = 100 / Math.max(1, outcomes.length)
    const active = (frame.now?.() ?? tick) >= 0
    const sounding = outcomes.findLast(r => active && r.hit.at <= tick && r.hit.at + r.hit.length > tick)
    const toss = (seed % 6) + 1
    const dots = (face: number, transform: string) => {
      const positions = [[4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]][face - 1]!
      return svg`<g transform=${transform}>
        ${positions.map(
          i => svg`<circle cx=${10 + 10 * (i % 3)} cy=${10 + 10 * Math.floor(i / 3)}
          r="3.2" stroke="#eefee2" stroke-width=".8" fill="#28312a"/>`,
        )}
      </g>`
    }
    return html`<style>
      .unit[data-model="dicefall"] .dicefall-face {
        container-type:inline-size;
        --df-chrome:#e4c797;
        padding:clamp(7px,1.2cqi,14px);
        border:1px solid #090d0c;
        border-radius:14px;
        background:
          linear-gradient(128deg,#ffffff18,transparent 28%,#fff1 40%,transparent 63%),
          repeating-linear-gradient(#15282055 0 1px,transparent 1px 3px),
          linear-gradient(#798471,#303c32 9%,#232e2b 53%,#0c1715);
        box-shadow:inset 0 2px #e9f9d586,inset 0 -3px 3px #050807,0 2px 6px #0009;
        font:650 12px/1.25 system-ui,sans-serif;
        font-variant-numeric:tabular-nums;
        color:#ecf5d6;
      }
      .dicefall-face * {box-sizing:border-box;min-width:0}
      .dicefall-console {display:grid;grid-template-columns:minmax(135px,20%) minmax(0,1fr);gap:10px}
      .dicefall-roller {
        position:relative;display:grid;justify-items:center;gap:6px;align-content:center;
        border-radius:11px;border:1px solid #090c07;padding:8px;
        background:repeating-linear-gradient(130deg,#c5ffcc06 0 1px,transparent 1px 3px),radial-gradient(#2b6343,#0e3426);
        box-shadow:inset 0 1px 6px #000c,0 1px #d8e4cc44
      }
      .dicefall-roller::before,.dicefall-roller::after {
        content:"";position:absolute;width:8px;height:8px;top:8px;left:8px;
        border-radius:50%;background:linear-gradient(135deg,#ddd6bd,#e2e4b0 42%,#554432 44% 55%,#b59764 57%,#59462e);
        box-shadow:0 1px 2px #0008
      }
      .dicefall-roller::after {left:auto;right:8px}
      .dicefall-roller output {display:grid;justify-items:center;gap:4px;color:var(--df-chrome);font:700 11px/1.1 monospace;letter-spacing:.13em;text-transform:uppercase}
      .dicefall-number {display:flex;gap:2px;border-radius:5px;padding:3px;background:#111e19;box-shadow:inset 0 1px 4px #000,0 1px #d2f5d15c}
      .dicefall-number b {
        font:700 19px/1.22 ui-monospace,monospace;padding:1px 3px;color:#ffe5af;
        text-shadow:0 0 4px #f3da76aa;
        border-radius:3px;background:linear-gradient(#162018,#38443a 46%,#080d08 49% 52%,#202c20 54%,#2c382d)
      }
      .dicefall-face button {
        display:grid;justify-items:center;align-content:center;gap:2px;
        color:#30240f;font:800 13px/1.2 system-ui,sans-serif;
        min-height:46px;padding:0 4px 7px;width:100%;max-width:138px;
        border-radius:12px;border:1px solid #170f09;
        background:radial-gradient(ellipse at 50% 25%,#fff2ad90,transparent 63%),linear-gradient(#d8b563,#ba813b 65%,#f1c182);
        box-shadow:inset 0 1px #fffee1,inset 0 -3px 2px #79512a,0 3px 4px #08120e;
        touch-action:manipulation;cursor:pointer;
      }
      .dicefall-face button:hover {border-color:#fff5c8;filter:brightness(1.09)}
      .dicefall-face button:active {box-shadow:inset 0 2px 5px #390f02}
      .dicefall-face button:focus-visible {outline:2px solid #ffffb4;outline-offset:2px}
      .dicefall-face button svg {display:block;width:74px;height:70px;filter:drop-shadow(1px 3px 2px #2c150777)}
      .dicefall-scope {display:grid;grid-template-rows:auto 1fr auto;gap:5px}
      .dicefall-summary {display:grid;grid-template-columns:repeat(3,1fr);gap:4px;text-align:center}
      .dicefall-summary span {
        border-radius:5px;border:1px solid #080e0f;
        padding:7px 2px;font:700 13px/1.1 ui-monospace,monospace;
        color:var(--df-lamp);background:linear-gradient(#162620,#07140f 50%,#11221b);
        box-shadow:inset 0 1px 3px #000,0 1px #dcffe54d;text-shadow:0 0 6px currentColor
      }
      .dicefall-graph {
        display:block;position:relative;overflow:hidden;min-height:145px;
        box-shadow:inset 0 2px 12px #000,0 1px #eeffee66;
        border:2px solid #0b1211;border-radius:9px;
        background:
          linear-gradient(112deg,#a4fff316 0 24%,transparent 24.5%),
          repeating-linear-gradient(#12372930 0 1px,transparent 1px 4px),
          linear-gradient(90deg,#071a14f0,#0b251aba 62%,#15221687),var(--cascade) center 40% / cover;
      }
      .dicefall-grid {position:absolute;inset:0;width:100%;height:100%}
      .dicefall-bar {
        position:absolute;left:var(--df-x);width:min(22px,var(--df-w));top:var(--df-y);height:var(--df-h);min-height:4px;
        color:var(--df-c);border-radius:3px;
        background:repeating-linear-gradient(0deg,#00160755 0 1px,transparent 1px 5px),linear-gradient(90deg,#fffa,transparent 26%,#011b2226),currentColor;
        box-shadow:0 0 5px color-mix(in srgb,currentColor,transparent 52%);transform:translateX(-50%)
      }
      .dicefall-bar::after {
        content:"";position:absolute;left:50%;bottom:var(--df-end);
        width:clamp(3px,87%,14px);aspect-ratio:1;border-radius:50%;
        background:radial-gradient(circle at 36% 28%,#fff,currentColor 49%,#0007 85%);
        box-shadow:0 1px 3px #00170f,0 0 4px currentColor;transform:translate(-50%,50%)
      }
      .dicefall-bar[data-current]::after {outline:2px solid #fff;outline-offset:2px;box-shadow:0 0 12px #fff}
      .dicefall-empty {position:absolute;inset:0;display:grid;place-items:center}
      .dicefall-empty span {background:#07160fee;border-radius:4px;padding:5px 9px}
      .dicefall-legend {display:flex;gap:5px;align-items:center;justify-content:space-between;flex-wrap:wrap;color:#e3e6d0;font:600 11px/1.2 ui-monospace,monospace}
      .dicefall-legend output {color:#d6ffa8}
      @container (width < 500px) {
        .dicefall-console {grid-template-columns:minmax(0,1fr);gap:7px}
        .dicefall-roller {grid-template-columns:1fr 1fr;align-items:center;padding:6px}
        .dicefall-roller::before,.dicefall-roller::after {display:none}
        .dicefall-face button {display:flex;align-items:center;justify-content:center;padding:2px 3px;font-size:12px}
        .dicefall-face button svg {width:42px;height:43px}
        .dicefall-number b {font-size:16px;padding-inline:2px}
        .dicefall-summary span {font-size:11px}
        .dicefall-graph {min-height:115px}
      }
    </style>
    <section class="dicefall-face" aria-label="Pitch decisions">
      <div class="dicefall-console">
        <div class="dicefall-roller">
          <output aria-label=${'Seed ' + seed}>Seed
            <span class="dicefall-number">${String(seed)
              .padStart(5, '0')
              .split('')
              .map(n => html`<b>${n}</b>`)}</span>
          </output>
          <button type="button" @click=${() => change({ seed: (Math.imul(seed, 25173) + 13849) & 65535 })}>
            <svg viewBox="0 0 88 82" aria-hidden="true">
              <path d="M7 20L45 4Q47 3 51 5L80 19Q83 20 82 25L79 59Q79 63 76 64L42 79Q39 80 36 78L7 60Q5 58 5 56V24Q5 21 7 20Z" fill="#a9956b" stroke="#5e4827" stroke-width="1.4"/>
              <path d="M8 22L46 6Q48 5 51 7L78 20L40 37Z" fill="#fffce6"/>
              <path d="M8 25L38 40V76L9 58Z" fill="#dccdab"/>
              <path d="M42 40L79 23L76 61L42 76Z" fill="#f8eed0"/>
              <path d="M8 22L40 38L79 21M40 38V76" stroke="#fffbe5" stroke-width="2" fill="none"/>
              ${dots(toss, 'matrix(.9 -.38 .77 .36 10 22)')}
              ${dots([2, 3, 1, 1, 3, 2][toss - 1]!, 'matrix(.73 .38 0 .84 8 26)')}
              ${dots([3, 1, 2, 5, 6, 4][toss - 1]!, 'matrix(.86 -.39 -.025 .87 44 41)')}
            </svg>
            New seed
          </button>
        </div>
        <div class="dicefall-scope">
          <div class="dicefall-summary">
            <span style="--df-lamp:#b6ff8f">${up} up</span>
            <span style="--df-lamp:#eee9cc">${flat} held</span>
            <span style="--df-lamp:#ffae88">${down} down</span>
          </div>
          <div class="dicefall-graph" role="img" aria-label=${'Pitch changes in attack order, largest interval ' + high + ' semitones'}>
            <svg class="dicefall-grid" viewBox="0 0 320 120" preserveAspectRatio="none" aria-hidden="true">
              ${[12, 36, 60, 84, 108].map(
                y => svg`<path d=${`M0 ${y}H320`}
                stroke=${y === 60 ? '#ddf2c6' : '#a2edc755'} stroke-dasharray=${y === 60 ? '0' : '1 3'} vector-effect="non-scaling-stroke"/>`,
              )}
              ${Array.from({ length: 15 }, (_, i) => svg`<path d=${`M${(i + 1) * 20} 0V120`} stroke="#9aded52b" stroke-width=".5"/>`)}
            </svg>
            ${
              outcomes.length
                ? outcomes.map(({ delta, hit }, i) => {
                    const extent = (40 * Math.abs(delta)) / Math.max(1, high)
                    const color = delta > 0 ? '#adff86' : delta < 0 ? '#ffa17f' : '#dddabe'
                    const top = delta > 0 ? 50 - extent : 50
                    return html`<i class="dicefall-bar" ?data-current=${active && hit.at <= tick && hit.at + hit.length > tick}
                title=${'Note ' + (i + 1) + ' · ' + (delta > 0 ? '+' : '') + delta + ' st'}
                style=${`--df-x:${(i + 0.5) * cell}%;--df-y:${top}%;--df-h:${extent}%;--df-w:${cell * 0.61}%;--df-c:${color};--df-end:${delta >= 0 ? 100 : 0}%`}></i>`
                  })
                : html`<div class="dicefall-empty"><span>Waiting for notes</span></div>`
            }
          </div>
          <div class="dicefall-legend">
            <span>${outcomes.length} notes · ±${high} st</span>
            <output>${sounding ? 'MIDI ' + (sounding.hit.note - sounding.delta) + ' → ' + sounding.hit.note : p.chance + '% chance'}</output>
          </div>
        </div>
      </div>
    </section>`
  },
}
