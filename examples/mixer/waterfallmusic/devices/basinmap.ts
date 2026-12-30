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
    hits.push({ ...n, length: Math.min(score.length - n.at, n.length) })
  }
  return hits
}

const names = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B']
const pc = (n: number) => ((n % 12) + 12) % 12
const classes = Array.from({ length: 12 }, (_, i) => i)
const charts = [
  { name: 'Straight', tones: classes },
  { name: 'Major', tones: [0, 2, 4, 5, 7, 9, 11] },
  { name: 'Minor', tones: [0, 2, 3, 5, 7, 8, 10] },
  { name: 'Dorian', tones: [0, 2, 3, 5, 7, 9, 10] },
  { name: 'Pentatonic', tones: [0, 3, 5, 7, 10] },
  { name: 'Whole tone', tones: [0, 2, 4, 6, 8, 10] },
]
const key = (i: number) => 'map' + i
const rest = 12
const dials = [
  choice('tonic', 'Map origin', names),
  range('transpose', 'Transpose', -36, 36, 0, ' st'),
  choice('fold', 'Wide moves', ['Keep', 'Fold'], 1),
  range('lowest', 'Lowest input', 0, 127, 0),
  range('span', 'Input width', 0, 127, 127, ' st'),
  ...classes.map(i => ({
    ...choice(key(i), 'Offset +' + i, [...classes.map(j => '+' + j), 'Rest'], i),
    advanced: true,
  })),
]

// Named charts stamp editable columns. There is only one stored destination per
// input class, so an edit never leaves a second active map behind.
function chart(index: number): Patch {
  const result: Patch = {}
  const tones = charts[index]!.tones
  for (const i of classes) {
    let dest = 0
    for (const n of tones) if (Math.abs(i - n) < Math.abs(i - dest)) dest = n
    result[key(i)] = dest
  }
  return result
}

function route(p: Patch, note: number) {
  if (note < p.lowest! || note > p.lowest! + p.span!) return note
  const column = pc(note - p.tonic!)
  const dest = p[key(column)]!
  if (dest === rest) return null
  const shift = dest - column
  const folded = p.fold && Math.abs(shift) > 6 ? shift - 12 * Math.sign(shift) : shift
  const value = note + folded + p.transpose!
  // Preserve pitch class near the two ends of the keyboard.
  return value > 127 ? 127 - pc(127 - value) : value < 0 ? pc(value) : value
}

export const device: Device = {
  id: 'basinmap',
  title: 'Basin Map',
  kind: 'transform',
  surface: '#171833',
  accent: '#bdb4ff',
  help: 'Choose a scale to replace the twelve destinations. Rest removes that key in every affected octave. Fold shortens moves larger than six semitones before transposition.',
  dials,
  presets: [
    { name: 'Open water', patch: chart(0) },
    { name: 'Reed beds', patch: { ...chart(4), tonic: 9, transpose: -12 } },
    { name: 'Salt flats', patch: { ...chart(5), tonic: 2, transpose: 7 } },
    {
      name: 'Hollow keys',
      patch: { ...chart(2), map1: rest, map6: rest, map11: rest, lowest: 36, span: 47 },
    },
  ],
  process(patch, score) {
    const p = normalize(patch)
    const notes: Hit[] = []
    for (const h of incoming(score)) {
      const note = route(p, h.note)
      if (note !== null) notes.push({ ...h, note })
    }
    return { notes }
  },
  face(frame) {
    const { html, change, tick, svg } = frame
    const p = normalize(frame.patch)
    const label = (i: number) => names[pc(p.tonic! + i)]!
    const sources = incoming(frame).filter(h => h.note >= p.lowest! && h.note <= p.lowest! + p.span!)
    const running = (frame.now?.() ?? tick) >= 0
    const lit = new Set(
      sources.filter(h => running && h.at <= tick && h.at + h.length > tick).map(h => pc(h.note - p.tonic!)),
    )
    const match = charts.findIndex((_, j) => {
      const pattern = chart(j)
      return classes.every(i => pattern[key(i)] === p[key(i)])
    })
    const x = (i: number) => 15 + i * 30
    const silent = sources.filter(h => route(p, h.note) === null).length
    const mapped = new Set([...lit].map(i => p[key(i)]!))
    const sockets = (input: boolean) => html`<div class="bm-sockets" aria-hidden="true">
      ${classes.map(
        i => html`<span ?data-lit=${input ? lit.has(i) : mapped.has(i)}
        ?data-rest=${input && p[key(i)] === rest}>${label(i)}</span>`,
      )}
    </div>`
    const line = (i: number) => {
      const dest = p[key(i)]!
      const color = lit.has(i) ? '#8ffff2' : i % 2 ? '#c3a4ff' : '#87b9ff'
      if (dest === rest)
        return svg`<g transform=${'translate(' + x(i) + ' 16)'}>
        <path d="M0 -16V-6" stroke="#ff9196" stroke-width="2"/>
        <circle r="5.6" fill="#2f0e26" stroke="#ff8a97"/>
        <path d="M-2.4 -2.4L2.4 2.4M-2.4 2.4L2.4 -2.4" stroke="#ffabb3" stroke-width="1.6"/>
      </g>`
      const route = `M${x(i)} 0V10C${x(i)} 52 ${x(dest)} 40 ${x(dest)} 82V92`
      return svg`<g class=${lit.has(i) ? 'bm-current' : ''} fill="none" stroke-linecap="round">
        <path d=${route} stroke="#0b101c" stroke-width="6" vector-effect="non-scaling-stroke"/>
        <path d=${route} stroke=${color} stroke-opacity=".49" stroke-width="4.4" vector-effect="non-scaling-stroke"/>
        <path d=${route} stroke=${color} stroke-width=${lit.has(i) ? 3.2 : 1.7} vector-effect="non-scaling-stroke"/>
        <path d=${route} stroke="#ffffff99" stroke-width=".8" stroke-dasharray="8 18" vector-effect="non-scaling-stroke"/>
        ${[x(i), x(dest)].map(
          (column, n) => svg`<g transform=${`translate(${column} ${n ? 86 : 6})`}>
          <rect x="-4.5" y="-6" width="9" height="12" fill="#121c33" stroke="#657999" rx="1.4" />
          <rect x="-3.4" y="-2.9" width="6.8" height="5.8" fill=${color} />
          <path d="M-3 -1.5h6" stroke="#fff" stroke-opacity=".75" />
        </g>`,
        )}
      </g>`
    }
    return html`<style>
      .unit[data-model="basinmap"] .basinmap-face {
        container-type:inline-size;
        min-width:0;
        color:#f8faff;
        padding:clamp(6px,1cqi,13px);
        background:
          linear-gradient(104deg,#bdc9ff1c,transparent 30%,#46689b1a 56%,#7ea4fe0f),
          repeating-linear-gradient(#fff1 0 1px,transparent 1px 3px),
          linear-gradient(#424b69,#222942 9%,#172235 56%,#313951 93%,#121526);
        border-radius:8px;
        box-shadow:inset 0 1px 1px #e5edff99,inset 0 -2px 1px #0a0913,0 2px 5px #090a16;
        border:1px solid #0d1825;
        font:650 12px/1.25 system-ui,sans-serif;
      }
      .basinmap-face * {box-sizing:border-box;min-width:0}
      .bm-head {display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;padding-bottom:7px}
      .bm-head strong {
        display:flex;align-items:center;gap:8px;
        font:800 14px/1.1 system-ui,sans-serif;color:#e9f6ff;text-shadow:0 1px 1px #0f1634;
      }
      .bm-head strong::before {
        content:"";display:block;width:30px;height:13px;
        background:repeating-linear-gradient(112deg,#b9a9ff 0 4px,transparent 4px 7px);
        clip-path:polygon(20% 0,100% 0,80% 100%,0 100%)
      }
      .bm-head output {
        font:600 11px/1.15 monospace;color:#c5d9ff;padding:5px 8px;
        border:1px solid #121324;background:#0a1124;
        border-radius:4px;box-shadow:inset 0 1px 3px #000,0 1px #c9d5ff44;
      }
      .bm-rack {
        isolation:isolate;position:relative;
        border:1px solid #060d25;
        border-radius:6px;overflow:hidden;
        background:#091122;
        box-shadow:0 1px #aebfea80,0 -1px 3px #0006
      }
      .bm-sockets {display:grid;grid-template-columns:repeat(12,minmax(0,1fr));text-align:center}
      .bm-sockets span {
        display:grid;align-items:center;
        min-height:26px;
        font:750 clamp(10px,2.4cqi,13px)/1.1 system-ui,sans-serif;
        color:#e6e7ff;border-left:1px solid #010419;
        background:linear-gradient(#576493,#313c64 45%,#1d2948 52%,#293257);
        box-shadow:inset 0 1px #f0f9ff4d,inset 0 -1px #273148;
      }
      .bm-sockets span[data-lit] {
        background:linear-gradient(#c0fff5,#62e9cf 45%,#30bead 52%,#86ffe0);
        color:#0c353a;box-shadow:0 0 7px #3ee6f196
      }
      .bm-sockets span[data-rest] {background:#6c263e;color:#ffd7df}
      .bm-window {
        position:relative;
        background:
         repeating-linear-gradient(90deg,#b5a5fe15 0 1px,transparent 1px calc(100% / 12)),
         linear-gradient(118deg,#d1e8ff1f 0 23%,transparent 23.2% 51%,#686baa13 51.4% 70%,transparent 70.2%),
         linear-gradient(90deg,#101126cf,#04122a96 54%,#100b27c9),var(--cascade) center 46% / cover;
        box-shadow:inset 0 3px 15px #030514be
      }
      .bm-window svg {display:block;width:100%;height:clamp(90px,20cqi,155px)}
      .bm-current {filter:drop-shadow(0 0 3px #67ffe0)}
      .bm-scales,.bm-keys {display:grid;gap:4px;grid-template-columns:repeat(6,minmax(0,1fr));margin-top:9px}
      .bm-scales button {
        display:flex;align-items:center;gap:6px;justify-content:center;
        border:1px solid #0a0f25;border-radius:4px;
        background:linear-gradient(#596486,#404a65 44%,#303954 46%,#202941 93%);
        box-shadow:inset 0 1px #f1ffff66,inset 0 -3px 1px #192132,0 1px #e7ffff2b;
        color:#edf5ff;padding:5px 2px 7px;min-height:44px;
        text-shadow:0 -1px #0c0f2399;
        font:700 12px/1.15 system-ui,sans-serif;
        cursor:pointer;touch-action:manipulation;
      }
      .bm-scales button::before {
        content:"";width:6px;height:6px;border-radius:50%;
        background:#111429;box-shadow:0 1px #dedefb55,inset 0 1px 2px #000
      }
      .bm-scales button[aria-pressed=true] {
        color:#fff;background:linear-gradient(#8179bb,#5a589a 45%,#383c85 47%,#504a93);
        border-color:#babaff;box-shadow:0 0 6px #b4b3ff59,inset 0 1px 2px #100f27
      }
      .bm-scales button[aria-pressed=true]::before {background:#a2fff2;box-shadow:0 0 8px 1px #78fcff}
      .bm-scales button:hover,.bm-keys label:hover {outline:1px solid #fff}
      .bm-scales button:focus-visible,.bm-keys label:focus-within {outline:2px solid #ffe59e;outline-offset:1px}
      .bm-keys {grid-template-columns:repeat(12,minmax(0,1fr));gap:2px;padding:3px;background:#0a0a13;border-radius:6px;box-shadow:0 1px #e3f2ff55}
      .bm-keys label {
        position:relative;display:grid;align-items:center;justify-items:center;
        background:linear-gradient(90deg,#adb6bd,#e7edfa 9%,#fcfaf3 52%,#e0dee1 94%,#a1afb6);
        border-radius:2px 2px 4px 4px;
        box-shadow:inset 0 2px 5px #262d4d65,inset 0 -4px #b4bac7;
        color:#27374a;font-weight:850;min-height:61px;gap:4px;padding:4px 3px 8px
      }
      .bm-keys label[data-accidental] {
        background:linear-gradient(100deg,#2e3754,#0b1726 65%,#242c44);
        color:#eff5ff;box-shadow:inset 0 1px #687690,inset 0 -3px #040612;
      }
      .bm-keys label[data-lit] {box-shadow:inset 0 -4px #45f9df,inset 0 0 6px 2px #37fded}
      .bm-keys label span {
        display:flex;align-items:center;justify-content:center;
        width:100%;font:700 13px/1.15 system-ui,sans-serif;color:#d2dfff;
        padding:5px 1px;border-radius:4px;
        background:linear-gradient(#050912,#19233c);
        border:1px solid #07080f;box-shadow:0 1px 1px #ffffff59;
      }
      .bm-keys label span::after {content:"";margin-left:5px;border:3px solid transparent;border-top:4px solid #af9fff;transform:translateY(3px)}
      .bm-keys label[data-rest] span {color:#ffcfdb;background:#4d1730}
      .bm-keys label select {position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;touch-action:manipulation}
      @container (width < 700px) {
        .bm-keys {grid-template-columns:repeat(6,minmax(0,1fr))}
        .bm-scales {grid-template-columns:repeat(3,minmax(0,1fr))}
      }
      @container (width < 340px) {
        .bm-keys {grid-template-columns:repeat(4,minmax(0,1fr))}
        .bm-scales {grid-template-columns:repeat(2,minmax(0,1fr))}
      }
    </style>
    <section class="basinmap-face" aria-label="Pitch class routes">
      <div class="bm-head">
        <strong>${label(0)} · ${charts[match]?.name ?? 'Custom'}</strong>
        <output>${silent} silenced · ${sources.length} in range</output>
      </div>
      <div class="bm-rack">
        ${sockets(true)}
        <div class="bm-window">
          <svg viewBox="0 0 360 92" preserveAspectRatio="none" role="img"
            aria-label="Input classes above connect to output classes below before transposition. Crosses mark rests.">
            ${classes.filter(i => !lit.has(i)).map(line)}
            ${classes.filter(i => lit.has(i)).map(line)}
          </svg>
        </div>
        ${sockets(false)}
      </div>
      <div class="bm-scales" role="group" aria-label="Replace all destinations">
        ${charts.map(
          (c, i) => html`<button type="button" aria-pressed=${String(match === i)}
          @click=${() => change(chart(i))}>${c.name}</button>`,
        )}
      </div>
      <div class="bm-keys">
        ${classes.map(i => {
          const value = p[key(i)]!
          return html`<label ?data-lit=${lit.has(i)} ?data-accidental=${[1, 3, 6, 8, 10].includes(pc(i + p.tonic!))}
              ?data-rest=${value === rest}>
            ${label(i)}
            <span aria-hidden="true">${value === rest ? 'Rest' : label(value)}</span>
            <select aria-label=${'Destination for ' + label(i)}
              @change=${(e: Event) => change({ [key(i)]: (e.currentTarget as HTMLSelectElement).selectedIndex })}>
              ${[...classes, rest].map(j => html`<option value=${j} .selected=${value === j}>${j === rest ? 'Rest' : label(j)}</option>`)}
            </select>
          </label>`
        })}
      </div>
    </section>`
  },
}
