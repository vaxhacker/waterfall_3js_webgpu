import type { Device, Dial, Face, Hit, Patch, Score } from '@waterfallmusic/sdk/devices/types'
import { noteLimit } from '@waterfallmusic/sdk/devices/types'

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

function process(p: Patch, s: Score) {
  const cuts = segments(p).filter(c => c.state & 1)
  const notes: Hit[] = []
  if (!cuts.length) return { notes }
  const inputs = s.notes
    .slice(0, noteLimit(s))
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
  // Share the budget between the notes, so a busy pass gets coarser cuts instead of a silent end.
  const share = Math.max(1, Math.floor(noteLimit(s) / inputs.length))
  const picks =
    cuts.length > share
      ? Array.from({ length: share }, (_, i) => cuts[Math.floor((i * cuts.length) / share)]!)
      : cuts
  const spans = inputs.map(h => ({ h, end: clippedEnd(h, s.length), i: 0 }))
  // Merge by actual subdivision time so a dense chord cannot exhaust the budget on its first key.
  while (notes.length < noteLimit(s)) {
    let at = Infinity
    let selected: (typeof spans)[number] | undefined
    for (const span of spans) {
      const cut = picks[span.i]
      if (!cut) continue
      const onset = span.h.at + (span.end - span.h.at) * cut.start
      if (onset < at) {
        at = onset
        selected = span
      }
    }
    if (!selected) break
    const { h, end } = selected
    const cut = picks[selected.i++]!
    const release = cut.end === 1 ? end : Math.min(end, h.at + (end - h.at) * cut.end)
    if (release > at) notes.push({ ...h, at, length: release - at })
  }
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
  const active = s.notes.find(h => s.tick >= h.at && s.tick < clippedEnd(h, s.length))
  // Compare in score time so an exact MIDI onset always lights its new cell.
  let current = -1
  if (active) {
    const duration = clippedEnd(active, s.length) - active.at
    current = cuts.findIndex(c => s.tick < active.at + duration * c.end)
  }
  return html`
   <style>
   .cleave-frame{container-type:inline-size;border-radius:9px;background:#211916;color:#ffedda;padding:10px;font:600 13px/1.25 system-ui,sans-serif;border:1px solid #754a30}
   .cleave-frame .cleave-head{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:5px}
   .cleave-frame .cleave-head b{font:700 12px/1.2 ui-monospace,monospace;color:#ffc48c}
   .cleave-frame .cleave-cuts{width:100%;height:60px;display:block;margin:9px 0;background:#110e0e;border-radius:4px}
   .cleave-frame .cleave-tools{display:flex;gap:5px;flex-wrap:wrap;margin-top:7px}
   .cleave-frame .cleave-keys{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:5px}
   .cleave-frame .cleave-key{display:grid;gap:3px;border-radius:6px;padding:2px;min-width:0}
   .cleave-frame .cleave-key[data-active=true]{outline:2px solid #fff9d9}
   .cleave-frame button{display:grid;place-items:center;box-sizing:border-box;font:600 12px/1.1 ui-monospace,monospace;min-height:38px;min-width:0;padding:4px;border:1px solid #775644;border-radius:4px;background:#382825;color:#ffe2c9;cursor:pointer}
   .cleave-frame .cleave-tools button{font:600 12px/1.1 system-ui,sans-serif;flex:1 1 64px}
   .cleave-frame .cleave-key button[aria-pressed=true]{background:#ffab6d;border-color:#ffcf9e;color:#3b1e10;box-shadow:inset 0 -3px #d5783b}
   .cleave-frame .cleave-key button:last-child[aria-pressed=true]{color:#182b2d;background:#8addd7;border-color:#c4fff9;box-shadow:inset 0 -3px #4d9c9a}
   .cleave-frame button:disabled{cursor:default;border-style:dashed;opacity:.76}
   .cleave-frame button:enabled:hover{border-color:#ffffff}
   .cleave-frame button:focus-visible{outline:2px solid white;outline-offset:1px}
   @container(max-width:415px){.cleave-frame .cleave-keys{grid-template-columns:repeat(4,minmax(0,1fr))}}
   @media(pointer:coarse){.cleave-frame button{min-height:44px}}
   </style>
   <section class="cleave-frame" aria-label="Slice pattern">
   <div class="cleave-head"><strong>${description}</strong><b>${hits} / ${cuts.length} hits</b></div>
   <svg class="cleave-cuts" viewBox="0 0 480 60" preserveAspectRatio="none" role="img" aria-label="Relative duration of hits and rests">
   ${cuts.map((c, i) => {
     const on = Boolean(c.state & 1)
     const x = 480 * c.start,
       w = Math.max(0.25, 480 * (c.end - c.start) - 0.9)
     return svg`<rect x=${x} y=${on ? 8 : 32} width=${w} height=${on ? 40 : 16} fill=${i === current ? '#fff6d8' : on ? '#f4a461' : '#805745'} rx=".7"/>
       ${c.state >= 2 ? svg`<rect x=${x} y="51" width=${w} height="4" fill="#87d8d4"/>` : null}`
   })}
   </svg>
   <div class="cleave-keys">${visible.map((state, i) => {
     const long = state >= 2,
       on = Boolean(state & 1)
     return html`<div class="cleave-key" data-active=${String(i === current % 16)}>
       <button type="button" aria-label=${'Hit ' + (i + 1) + (long ? ' locked by stretch' : '')} aria-pressed=${String(on)} ?disabled=${long} @click=${() => flip(i, 1)}>
       <span>${i + 1}</span><span>${on ? 'Hit' : 'Rest'}</span></button>
       <button type="button" aria-label=${'Stretch cell ' + (i + 1)} aria-pressed=${String(long)} @click=${() => flip(i, 2)}>${long ? p.stretch : 1}×</button>
     </div>`
   })}</div>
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
  help: 'Cut each note into timed hits and rests. The pattern repeats after 16 cells. Stretch locks a cell until it returns to 1×. Gap changes restore automatic cuts.',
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
