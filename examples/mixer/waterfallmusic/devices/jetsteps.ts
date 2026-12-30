import type { Device, Dial, Hit, Patch, Score } from '@waterfallmusic/sdk/devices/types'
import { inputNotes, noteLimit } from '@waterfallmusic/sdk/devices/types'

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
  const most = noteLimit(score)
  const pitch = generated[0]?.note
  const kept: Hit[] = []
  let row: Hit[] = []
  for (const input of inputNotes(score)) {
    const from = input.at
    const end = Math.min(score.length, from + input.length)
    if (
      !(
        from >= 0 &&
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
    const target = input.note === pitch ? row : kept
    target.push({ ...input, length: end - from })
  }

  // The attacks on this key never overlap each other. Commit the cuts to
  // the source row only if both the attack and every remaining note fit.
  let next: Hit[] = []
  for (const block of generated) {
    const until = block.at + block.length
    next.length = 0
    for (const input of row) {
      const end = input.at + input.length
      if (block.at >= end || until <= input.at) {
        next.push(input)
        continue
      }
      if (input.at < block.at) next.push({ ...input, length: block.at - input.at })
      if (end > until) next.push({ ...input, at: until, length: end - until })
    }
    if (kept.length + next.length >= most) continue
    kept.push(block)
    const previous = row
    row = next
    next = previous
  }
  return { notes: [...kept, ...row].sort((a, b) => a.at - b.at || a.note - b.note) }
}

// Each draw is addressed by its position. A changed earlier result cannot
// advance the random stream for later cells.
function draw(seed: number, i: number, lane: number) {
  let n = Math.imul(seed + 1, 0x9e3779b1) ^ Math.imul(i + 1, 0x85ebca6b) ^ Math.imul(lane + 1, 0xc2b2ae35)
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d)
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}

const units = [0.25, 0.5, 1, 2, 4, 8, 16]
const dials: Dial[] = [
  control('key', 'Pitch', 0, 127, 36, 'MIDI'),
  control('steps', 'Cycle', 1, 16, 12, 'steps'),
  control('hits', 'Density', 0, 16, 5, 'hits'),
  control('pattern', 'Placement', 1, 12870, 1),
  menu('division', 'Step duration', ['1/64', '1/32', '1/16', '1/8', '1/4', '1/2', '1/1'], 2),
  control('shift', 'Rotation', -15, 15, 0, 'steps'),
  control('split', 'Split chance', 0, 100, 24, '%'),
  control('velocity', 'Normal', 1, 127, 77),
  control('accent', 'Accent', 1, 127, 115),
  control('every', 'Accent every', 0, 16, 3, 'hits'),
  control('offset', 'Accent offset', 0, 15, 0, 'hits'),
  control('seed', 'Split seed', 1, 9999, 67),
  control('first', 'Start step', 1, 24, 1),
  control('span', 'Span', 1, 24, 24, '× 1/16'),
]
const mod = (n: number, base: number) => ((n % base) + base) % base

// Rank fixed-weight bit patterns in combinatorial order. An evenly spaced
// row is entry one for every density. Pads edit this same representation.
function choose(n: number, k: number) {
  if (k > n) return 0
  let v = 1
  for (let i = 1; i <= Math.min(k, n - k); i++) v = (v * (n + 1 - i)) / i
  return v
}
function rank(cells: boolean[]) {
  let seen = 0
  return cells.reduce((sum, on, i) => (on ? sum + choose(i, ++seen) : sum), 0)
}
function even(n: number, k: number) {
  return rank(Array.from({ length: n }, (_, i) => (i * k) % n < k))
}
function makeRow(n: number, hits: number, number: number) {
  const cells = Array<boolean>(n).fill(false)
  let position = mod(number - 1 + even(n, hits), choose(n, hits))
  for (let i = n - 1; i >= 0 && hits > 0; i--) {
    const before = choose(i, hits)
    if (before > position) continue
    cells[i] = true
    position -= before
    hits--
  }
  return cells
}

/** One bar of attacks. Start step and Span count within the bar. */
function jets(p: Patch, length: number) {
  const from = p.first! - 1
  const stop = Math.min(length, from + p.span!)
  const unit = units[p.division!]!
  const steps = Math.min(p.steps!, Math.max(1, Math.floor((stop - from) / unit)))
  const hits = Math.min(steps, p.hits!)
  const variants = choose(steps, hits)
  const pattern = mod(p.pattern! - 1, variants) + 1
  const row = makeRow(steps, hits, pattern)
  const every = p.every!
  const mask = Array.from({ length: steps }, (_, i) => row[mod(i - p.shift!, steps)]!)
  const attacks: Hit[] = []
  for (let i = 0; i < 96; i++) {
    const onset = from + unit * i
    if (onset >= stop) break
    if (!mask[i % steps]) continue
    const slices = draw(p.seed!, i, 1) * 100 < p.split! ? 2 : 1
    for (let j = 0; j < slices; j++) {
      const at = onset + (j * unit) / slices
      if (at >= stop) break
      const stressed = every > 0 && mod(attacks.length - p.offset!, every) === 0
      attacks.push({
        at,
        length: Math.min(unit / slices, stop - at),
        note: p.key!,
        velocity: stressed ? p.accent! : p.velocity!,
      })
    }
  }
  return { steps, hits, pattern, variants, row, mask, attacks, unit, from, stop, every }
}

function process(values: Patch, score: Score) {
  const { bars = 1 } = score
  const bar = score.length / bars
  const { attacks } = jets(patchFor(values), bar)
  return combine(
    score,
    Array.from({ length: bars }, (_, i) => attacks.map(hit => ({ ...hit, at: hit.at + i * bar }))).flat(),
  )
}

export const device: Device = {
  id: 'jetsteps',
  title: 'Jet Steps',
  kind: 'generator',
  surface: '#251c1b',
  accent: '#ffb76a',
  help: 'One key repeats across the active span. The pads edit hit placement. Split hits count separately toward the next accent.',
  dials,
  presets: [
    { name: 'Hot rivets', patch: { steps: 8, hits: 3, split: 0, every: 2 } },
    {
      name: 'Side thrust',
      patch: {
        steps: 7,
        hits: 4,
        key: 42,
        pattern: 19,
        split: 42,
        division: 1,
        every: 3,
        offset: 1,
        velocity: 51,
      },
    },
    {
      name: 'Twin exhaust',
      patch: {
        steps: 16,
        hits: 7,
        key: 38,
        pattern: 827,
        shift: -2,
        split: 100,
        every: 4,
        offset: 2,
        accent: 127,
      },
    },
  ],
  process,
  face(state) {
    const { html, svg, change } = state
    const length = state.length / (state.bars ?? 1)
    const tick = state.tick % length
    const p = patchFor(state.patch)
    const { steps, hits, pattern, variants, row, mask, attacks, unit, from, stop, every } = jets(p, length)
    const live = tick >= from && tick < stop ? Math.floor((tick - from) / unit) % steps : -1
    const pitch = state.notes.find(n => n.note >= 0 && n.note <= 127)?.note
    const edit = (i: number) => {
      const updated = row.slice()
      const target = mod(i - p.shift!, steps)
      updated[target] = !updated[target]
      const count = updated.filter(Boolean).length
      change({ hits: count, pattern: mod(rank(updated) - even(steps, count), choose(steps, count)) + 1 })
    }
    const width = 384 / length
    const previous = mod(pattern - 2, variants) + 1,
      next = (pattern % variants) + 1
    return html`
    <style>
      .jetsteps-plate{padding:11px;background:linear-gradient(117deg,#47312a,#241d1d 56%);border:1px solid #81533c;border-radius:8px;color:#ffe2bd;font:600 12px/1.25 ui-monospace,monospace;container-type:inline-size}
      .jetsteps-plate .js-band{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap}
      .jetsteps-plate .js-band strong{font:italic 900 16px/1 system-ui;letter-spacing:.08em;color:#ffbe79}
      .jetsteps-plate .js-track{display:block;width:100%;height:72px;background:#170f10;box-shadow:inset 0 0 0 1px #694333;margin:9px 0;border-radius:5px}
      .jetsteps-plate button{border-radius:5px;background:#382f2d;color:#ffdebf;border:1px solid #976b50;font:600 12px ui-monospace,monospace;min-height:44px;min-width:0;padding:3px 6px;cursor:pointer}
      .jetsteps-plate button:disabled{opacity:.6;cursor:default}
      .jetsteps-plate button:focus-visible{outline:2px solid #fff;outline-offset:1px}
      .jetsteps-plate button:hover:enabled{border-color:#ffeea4}
      .jetsteps-plate .js-pad{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:5px;margin:7px 0 10px}
      .jetsteps-plate .js-pad button{box-shadow:inset 0 -3px #170e0c;display:grid;align-content:center;gap:4px;justify-items:center;min-height:49px}
      .jetsteps-plate .js-pad i{width:62%;height:5px;border-radius:3px;background:#140c0c}
      .jetsteps-plate .js-pad button[aria-pressed=true]{background:#f7a352;color:#251508;border-color:#ffdaa2;box-shadow:inset 0 -4px #ac531e}
      .jetsteps-plate .js-pad button[aria-pressed=true] i{background:#fff3b0}
      .jetsteps-plate .js-pad button[aria-current=true]{outline:2px solid #97eff2;outline-offset:0}
      .jetsteps-plate .js-actions{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(86px,100%),1fr));gap:5px;margin:7px 0}
      @container(max-width:382px){.jetsteps-plate .js-pad{grid-template-columns:repeat(4,minmax(0,1fr))}}
    </style>
    <section class="jetsteps-plate" aria-label="Jet Steps pattern">
      <div class="js-band"><strong>JET STEPS</strong><span>${hits} / ${steps} HITS</span><span>KEY ${p.key}</span></div>
      <svg class="js-track" viewBox="0 0 400 72" preserveAspectRatio="none" role="img" aria-label=${attacks.length + ' generated attacks, ' + (every ? 'accent every ' + every : 'no accents')}>
        <rect x=${8 + width * Math.min(length, from)} y="5" width=${Math.max(0, stop - from) * width} height="62" fill="#452828"/>
        ${Array.from({ length: length + 1 }, (_, i) => svg`<path d=${'M' + (8 + i * width) + ' 5v62'} stroke="#ffdbba" opacity=${i % 4 === 0 ? 0.34 : 0.13} />`)}
        ${attacks.map((n, i) => svg`<rect x=${8 + n.at * width} y=${65 - (56 * n.velocity) / 127} width=${Math.max(0.7, n.length * width * 0.82)} height=${(56 * n.velocity) / 127} fill=${every && mod(i - p.offset!, every) === 0 ? '#ffedab' : '#f58748'} />`)}
        <path d=${'M' + (8 + tick * width) + ' 1v69'} stroke="#91eaf0" stroke-width="2"/>
      </svg>
      <div class="js-band"><span>PLACEMENT ${pattern} / ${variants}</span><span>${stop <= from ? 'OUTSIDE SPAN' : attacks.length + ' FIRED'}</span></div>
      <div class="js-pad" role="group" aria-label="Pulse positions">${mask.map((on, i) => html`<button type="button" aria-label=${'Pulse ' + (i + 1)} aria-pressed=${String(on)} aria-current=${String(i === live)} @click=${() => edit(i)}><i aria-hidden="true"></i>${i + 1}</button>`)}</div>
      <div class="js-actions">
        <button type="button" ?disabled=${variants === 1} @click=${() => change({ pattern: previous })}>Previous</button>
        <button type="button" ?disabled=${variants === 1} @click=${() => change({ pattern: next })}>Next</button>
        <button type="button" @click=${() => change({ pattern: variants === 1 ? 1 : 1 + mod(pattern + Math.floor(draw(p.seed!, pattern, 3) * (variants - 1)), variants), seed: (p.seed! % 9999) + 1 })}>Reroll</button>
        ${pitch === undefined ? null : html`<button type="button" @click=${() => change({ key: pitch })}>Use key ${pitch}</button>`}
      </div>
    </section>`
  },
}
