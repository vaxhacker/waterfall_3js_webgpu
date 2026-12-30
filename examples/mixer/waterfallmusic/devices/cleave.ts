import type { Device, Dial, Face, Hit, Patch, Score } from '@waterfallmusic/sdk/devices/types'
import { inputNotes, noteLimit } from '@waterfallmusic/sdk/devices/types'

const manual = 16
const cells = Array.from({ length: 16 }, (_, i) => 'cell' + (i + 1))
const dials: Dial[] = [
  { key: 'parts', label: 'Divisions', min: 2, max: 64, step: 1, value: 8 },
  { key: 'gaps', label: 'Gaps · 16 custom', min: -15, max: manual, step: 1, value: 2 },
  { key: 'stretch', label: 'Stretch', min: 2, max: 8, step: 1, value: 3, unit: '×' },
  { key: 'variation', label: 'Time variation', min: 0, max: 100, step: 1, value: 0, unit: '%' },
  { key: 'seed', label: 'Time seed', min: 1, max: 999, step: 1, value: 77 },
  ...cells.map((key, i) => ({
    key,
    label: 'Custom ' + (i + 1),
    advanced: true,
    min: 0,
    max: 3,
    step: 1,
    value: i % 3 === 2 ? 0 : 1,
    choices: ['Rest', 'Hit', 'Long rest', 'Long hit'],
  })),
]

// Bit zero sounds a cell. Bit one reserves extra time even when the cell is silent.
function pattern(p: Patch) {
  const g = p.gaps!
  return cells.map((key, i) => {
    if (g === manual) return p[key]!
    if (g < 0) return Number(i % (1 - g) === 0)
    return Number(g === 0 || i % (g + 1) !== g)
  })
}

function segments(p: Patch) {
  const mask = pattern(p)
  const n = p.parts!
  let seed = Math.imul(p.seed!, 0x85ebca6b)
  let total = 0
  const steps = Array.from({ length: n }, (_, i) => {
    const state = mask[i % 16]!
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    const weight = (state >= 2 ? p.stretch! : 1) * (1 + (seed / 2147483648 - 1) * p.variation! * 0.008)
    const start = total
    total += weight
    return { state, start, end: total }
  })
  // Scale the shared boundaries once so the last release lands exactly on the input release.
  return steps.map(cell => ({ state: cell.state, start: cell.start / total, end: cell.end / total }))
}

function clippedEnd(h: Hit, length: number) {
  return Math.min(length, h.at + h.length)
}

type Cuts = ReturnType<typeof segments>

// At high densities, give every source note a share before adding repeats.
// Use the same cut indices for chord members so their attacks still line up.
function allocate(cuts: Cuts, s: Score) {
  const hits = cuts.filter(c => c.state & 1)
  const most = noteLimit(s)
  const spans = inputNotes(s)
    .filter(
      h =>
        h.at >= 0 &&
        h.at < s.length &&
        h.length > 0 &&
        Number.isInteger(h.note) &&
        h.note >= 0 &&
        h.note <= 127 &&
        Number.isInteger(h.velocity) &&
        h.velocity >= 1 &&
        h.velocity <= 127,
    )
    .map(h => ({ h, end: clippedEnd(h, s.length), keep: hits }))
  const total = spans.length * hits.length
  if (total <= most) return { spans, total }

  // Always keep the first attack. With two or more places, keep the
  // last as well. Retained hits use the original weighted boundaries.
  const size = spans.length
  const count = Math.floor(most / size)
  const indices = Array.from({ length: count }, (_, i) =>
    Math.round((i * (hits.length - 1)) / Math.max(1, count - 1)),
  )
  const shared = indices.map(i => hits[i]!)
  const extra = hits.filter((_, i) => !indices.includes(i))
  spans.sort((a, b) => a.h.at - b.h.at)
  for (let start = 0, chord = 0; start < size; chord++) {
    let stop = start + 1
    while (stop < size && spans[stop]!.h.at === spans[start]!.h.at) stop++
    const width = stop - start
    const budget = Math.floor((stop * most) / size) - Math.floor((start * most) / size)
    // Rotate any indivisible spare places among simultaneous keys.
    const bonus = extra[chord % extra.length]!
    const extended = [...shared, bonus].sort((a, b) => a.start - b.start)
    for (let i = 0; i < width; i++) {
      spans[start + ((i + chord) % width)]!.keep = i < budget - count * width ? extended : shared
    }
    start = stop
  }
  return { spans, total }
}

function process(p: Patch, s: Score) {
  const { spans } = allocate(segments(p), s)
  const notes: Hit[] = []
  for (const { h, end, keep } of spans) {
    for (const cut of keep) {
      const at = h.at + (end - h.at) * cut.start
      const release = cut.end === 1 ? end : Math.min(end, h.at + (end - h.at) * cut.end)
      if (release > at) notes.push({ ...h, at, length: release - at })
    }
  }
  notes.sort((a, b) => a.at - b.at)
  return { notes }
}

function face(s: Face) {
  const { patch: p, html, svg, change } = s
  // Editing an automatic pattern must preserve custom cells outside this view.
  const visible = pattern(p).slice(0, p.parts),
    cuts = segments(p)
  const custom = p.gaps === manual
  const hits = cuts.filter(c => c.state & 1).length
  const gap = custom ? 0 : p.gaps!
  const description = custom
    ? 'Hand cut'
    : gap < 0
      ? 'Rest ' + -gap + ' after each hit'
      : gap > 0
        ? 'Rest after ' + gap
        : 'No gaps'
  function flip(i: number, bit: number) {
    const values: Patch = { gaps: manual }
    visible.forEach((state, j) => {
      values[cells[j]!] = i === j ? state ^ bit : state
    })
    change(values)
  }
  const { spans, total } = allocate(cuts, s)
  const playing = spans.find(span => s.tick >= span.h.at && s.tick < span.end)
  const active = playing?.h
  const kept = playing?.keep ?? spans[0]?.keep
  // Compare in score time so an exact MIDI onset always lights its new cell.
  let current = -1
  if (active) {
    const duration = clippedEnd(active, s.length) - active.at
    current = cuts.findIndex(c => s.tick < active.at + duration * c.end)
  }
  return html`
   <style>
   .cleave-frame{container-type:inline-size;min-width:0;border-radius:11px;padding:clamp(8px,1.5cqi,15px);
     background:repeating-linear-gradient(0deg,#2919090f 0 1px,#fff3bf13 1px 2px,transparent 2px 4px),
      linear-gradient(108deg,#6c3924,#df925a 18%,#93522e 35%,#edac6e 67%,#7c472d 89%,#cf9059);
     color:#ffedda;font:bold 12px/1.18 monospace;border:1px solid #251309;
     box-shadow:0 3px 5px #09060590,inset 0 1px 1px #fff1cd,inset 0 -4px 1px #3e1e0e,inset 0 -5px #f6be8c}
   .cleave-frame .cleave-head{display:flex;gap:8px;align-items:center;padding:0 3px 7px;
     justify-content:space-between;flex-wrap:wrap;color:#281508;text-shadow:0 1px #fff4da80}
   .cleave-frame .cleave-head strong{font:900 12px/1.2 Arial,sans-serif;letter-spacing:.06em;text-transform:uppercase}
   .cleave-frame .cleave-head strong:before,.cleave-frame .cleave-head b:after{content:"";display:inline-block;
     width:9px;height:9px;border-radius:50%;background:linear-gradient(45deg,#f7bb7d,#a75c32 42%,#34190b 43% 56%,#ffdaa3 57%,#a95122);
     box-shadow:inset 0 1px 2px #291609,0 1px 1px #ffdab4;margin-right:7px;border:1px solid #472714}
   .cleave-frame .cleave-head b:after{margin:0 0 0 7px}
   .cleave-frame .cleave-screen{display:grid;grid-template-columns:min(21%,111px) minmax(0,1fr);
     align-items:center;background:linear-gradient(#381e0f,#16100c);border:2px solid #1d120b;
     box-shadow:0 1px 1px #fff8cc99,0 -1px #3d1e0a,inset 0 1px #f7be8247;border-radius:7px;padding:3px;gap:4px}
   .cleave-frame .cleave-gauge{width:100%;display:block;filter:drop-shadow(0 2px 2px #000)}
   .cleave-frame .cleave-cuts{width:100%;height:clamp(86px,14cqi,112px);display:block;
     background:linear-gradient(#170d0696,#1915105c 40%,#110e0ebd),var(--cascade) center 51%/cover no-repeat,#241914;
     box-shadow:inset 0 0 7px #060403;border-radius:3px}
   .cleave-frame .cleave-keys{display:grid;grid-template-columns:repeat(var(--keys),minmax(0,1fr));
     padding:6px;gap:7px 5px;background:linear-gradient(#2b1e19,#231a15);border:1px solid #26130d;
     border-radius:7px;margin:9px 0;box-shadow:inset 0 1px 3px #100706,0 1px #ffe3b2}
   .cleave-frame .cleave-key{display:grid;gap:4px;border-radius:7px;padding:1px;min-width:0}
   .cleave-frame .cleave-key[data-active=true]{outline:2px solid white;outline-offset:1px;box-shadow:0 0 8px #ffd08d}
   .cleave-frame button{box-sizing:border-box;position:relative;display:flex;justify-content:center;align-items:center;
     flex-direction:column;gap:3px;min-height:44px;min-width:0;padding:4px;
     color:#fff3e5;background:linear-gradient(#74635b,#473932 46%,#342a25 48%,#4b3d36);border:1px solid #120c09;
     border-radius:5px;font:bold 12px/1.1 monospace;cursor:pointer;touch-action:manipulation;
     box-shadow:inset 0 1px 1px #ffffff56,inset 0 -3px 1px #201813,0 1px 1px #000}
   .cleave-frame button span:first-child{font:900 15px/1 Arial,sans-serif}
   .cleave-frame button span:last-child{text-transform:uppercase;font-size:10px;letter-spacing:.08em}
   .cleave-frame .cleave-key button:first-child[aria-pressed=true]{
     background:linear-gradient(#ffc78b,#fc973e 48%,#e88132 51%,#ffa858);color:#361600;border-color:#2a1408;
     box-shadow:0 1px 2px #000b,inset 0 2px 2px #833b13,inset 0 -2px 0 #c06121,0 0 5px #fe8f3f61}
   .cleave-frame .cleave-key button:last-child{min-height:34px;flex-direction:row;gap:5px;font-size:13px;background:linear-gradient(#403c38,#242423)}
   .cleave-frame .cleave-key button:last-child:before{content:"";display:block;width:6px;height:12px;
     background:#181919;border-radius:2px;box-shadow:0 1px #fff4,inset 0 2px 2px #0007}
   .cleave-frame .cleave-key button:last-child[aria-pressed=true]{color:#a3fff0;box-shadow:inset 0 2px 4px #0009,0 1px #ffffff4a}
   .cleave-frame .cleave-key button:last-child[aria-pressed=true]:before{background:#8effe1;box-shadow:0 0 7px #8effe1}
   .cleave-frame .cleave-tools{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin-bottom:2px}
   .cleave-frame .cleave-tools button{font:bold 12px/1.14 Arial,sans-serif;min-height:38px;padding:2px;
     border-radius:4px 4px 9px 9px;color:#261408;background:linear-gradient(#fff1cc,#c1a783 49%,#ab8d68 50%,#dbbd91);
     box-shadow:inset 0 1px #fff,inset 0 -3px #8c6d50,0 2px 2px #2a150b}
   .cleave-frame button:disabled{cursor:default}
   .cleave-frame .cleave-tools button:disabled{color:#ffddab;background:linear-gradient(#422b1b,#5c4029);box-shadow:inset 0 2px 3px #160c04,0 1px #ffdba7}
   .cleave-frame .cleave-key button:disabled:after{content:"";position:absolute;inset:0;
     background:repeating-linear-gradient(130deg,#0002 0 1px,transparent 1px 5px);border-radius:inherit}
   .cleave-frame button:enabled:hover{filter:brightness(1.14)}
   .cleave-frame button:enabled:active{transform:translateY(1px)}
   .cleave-frame button:focus-visible{outline:3px solid #84ffee;outline-offset:1px}
   @container(max-width:453px){.cleave-frame .cleave-keys{grid-template-columns:repeat(var(--narrow),minmax(0,1fr))}
     .cleave-frame .cleave-tools{gap:3px}.cleave-frame .cleave-tools button{font-size:11px}
     .cleave-frame .cleave-screen{grid-template-columns:62px minmax(0,1fr)}
     .cleave-frame .cleave-head{font-size:11px;gap:3px}
     .cleave-frame .cleave-head strong{font-size:11px;letter-spacing:0}}
   @media(pointer:coarse){.cleave-frame .cleave-key button:last-child,.cleave-frame .cleave-tools button{min-height:44px}}
   </style>
   <section class="cleave-frame" aria-label="Slice pattern">
   <div class="cleave-head"><strong>${description}</strong>
     <b>${total > noteLimit(s) ? (kept?.length ?? 0) + ' of ' + hits + ' hits · ' + noteLimit(s) + ' limit' : hits + ' / ' + cuts.length + ' hits'}</b>
   </div>
   <div class="cleave-screen">
   <svg class="cleave-gauge" viewBox="0 0 100 100" role="img" aria-label=${current >= 0 ? 'Division ' + (current + 1) : cuts.length + ' divisions'}>
     <circle cx="50" cy="50" r="46" fill="#130e09" stroke="#ab7248" stroke-width="3"/>
     <path d="M6 50A44 44 0 0 1 94 50" stroke="#ffcc92" fill="none" stroke-width="1.4"/>
     ${cuts.map(
       (
         c,
         i,
       ) => svg`<circle cx="50" cy="50" r="37" pathLength="100" stroke-dasharray=${84 / cuts.length + ' 100'}
        transform=${'rotate(' + ((i * 360) / cuts.length - 90) + ' 50 50)'} fill="none" stroke-width=${i === current ? 11 : 7}
        stroke=${i === current ? '#ffffff' : c.state & 1 ? '#ffa755' : '#593b2d'}/>`,
     )}
     <text x="50" y="55" fill="#ffc28c" text-anchor="middle" font-size="27">${String(current < 0 ? cuts.length : current + 1).padStart(2, '0')}</text>
     <text x="50" y="69" fill="#ffe4ba" text-anchor="middle" font-size="10">${current < 0 ? 'PARTS' : 'CELL'}</text>
   </svg>
   <svg class="cleave-cuts" viewBox="0 0 480 60" preserveAspectRatio="none" role="img" aria-label="Relative duration of hits and rests">
     ${Array.from({ length: 33 }, (_, i) => svg`<path d=${'M' + i * 15 + ' 2v' + (i % 4 === 0 ? 7 : 3)} fill="none" stroke="#fff7ce" stroke-opacity=".74" vector-effect="non-scaling-stroke"/>`)}
   ${cuts.map((c, i) => {
     const on = Boolean(c.state & 1) && (!kept || kept.includes(c))
     const x = 480 * c.start,
       w = Math.max(0.25, 480 * (c.end - c.start) - 0.9)
     const skipped = Boolean(c.state & 1) && !on
     const color = i === current ? '#fffde8' : on ? '#ffb45e' : skipped ? '#c69e7d' : '#815843'
     const top = on ? 14 : 38
     return svg`<rect x=${x} y=${top} width=${w} height=${48 - top} fill=${color} fill-opacity=${on ? 0.52 : 0.74} rx=".8"/>
       <path d=${`M${x} 48V${top}h${w}v${48 - top}`} fill="none" stroke=${color} stroke-width="1.7" stroke-dasharray=${skipped ? '2 2' : 'none'} vector-effect="non-scaling-stroke"/>
       ${c.state >= 2 ? svg`<rect x=${x} y="51" width=${w} height="4" fill="#87f8e0"/>` : null}`
   })}
   </svg></div>
   <div class="cleave-keys" style=${'--keys:' + Math.min(8, visible.length) + ';--narrow:' + Math.min(4, visible.length)}>${visible.map(
     (state, i) => {
       const long = state >= 2,
         on = Boolean(state & 1)
       return html`<div class="cleave-key" data-active=${String(i === current % 16)}>
       <button type="button" aria-label=${'Hit ' + (i + 1) + (long ? ' locked by stretch' : '')} aria-pressed=${String(on)} ?disabled=${long} @click=${() => flip(i, 1)}>
       <span>${i + 1}</span><span>${on ? 'Hit' : 'Rest'}</span></button>
       <button type="button" aria-label=${'Stretch cell ' + (i + 1)} aria-pressed=${String(long)} @click=${() => flip(i, 2)}>${long ? p.stretch : 1}×</button>
     </div>`
     },
   )}</div>
   <div class="cleave-tools">
     <button type="button" ?disabled=${gap === -15} @click=${() => change({ gaps: gap - 1 })}>Gap −</button>
     <button type="button" @click=${() => change({ gaps: 0 })}>All hits</button>
     <button type="button" ?disabled=${gap === 15} @click=${() => change({ gaps: gap + 1 })}>Gap +</button>
     <button type="button" ?disabled=${custom} @click=${() => change({ gaps: manual })}>Custom</button>
   </div>
   </section>`
}

export const device: Device = {
  id: 'cleave',
  title: 'Cleave',
  kind: 'transform',
  accent: '#ffb67c',
  surface: '#241814',
  help: 'Slice notes into hits and rests. The pattern repeats after 16 cells. Stretch locks a cell until it returns to 1×. Dense patterns share 512 hits per bar.',
  dials,
  process,
  face,
  presets: [
    { name: 'Double cut', patch: { parts: 8, gaps: 2 } },
    { name: 'Hollow teeth', patch: { parts: 12, gaps: -2, variation: 38, seed: 19 } },
    {
      name: 'Bent copper',
      patch: {
        parts: 16,
        gaps: manual,
        cell1: 3,
        cell3: 2,
        cell6: 1,
        cell11: 3,
        cell16: 0,
        stretch: 4,
        variation: 16,
      },
    },
    { name: 'Thread rain', patch: { parts: 32, gaps: 5, variation: 76, seed: 280 } },
  ],
}
