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
    const tick = (state.now?.() ?? state.tick) % length
    const p = patchFor(state.patch)
    const { steps, hits, pattern, variants, row, mask, attacks, unit, from, stop, every } = jets(p, length)
    // The pulse switches describe the requested pattern. Only show
    // attacks the merge can actually admit into the current score.
    const accepted = new Set(state.notes.length ? combine(state, attacks).notes : attacks)
    const fired = attacks.filter(hit => accepted.has(hit)).length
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
    const cycle = Math.max(0, (Math.min(tick, stop) - from) / unit)
    const turn = (cycle / steps) * 360
    const perStep = 360 / steps
    const division = dials.find(d => d.key === 'division')!.choices![p.division!]
    const hasInput = pitch !== undefined
    const pads = steps > 8 ? Math.ceil(steps / 2) : steps
    const count = Math.min(4, steps)
    return html`
    <style>
      .jetsteps-plate {
        container-type:inline-size; display:grid; grid-template-columns:minmax(0,1fr);
        padding:clamp(8px,1.5cqi,15px); border-radius:9px; color:#ffdfb5;
        font:700 12px/1.2 ui-monospace,monospace;
        border:1px solid #351806;
        background:repeating-linear-gradient(90deg,#fff3de0b 0 1px,transparent 1px 3px),
          linear-gradient(124deg,#bb6838,#74361e 29%,#472415 64%,#974829);
        box-shadow:inset 0 2px 1px #ffcca6b3,inset 0 -3px 2px #2a1409,0 4px 8px #0b040180;
      }
      .jetsteps-plate .js-module { display:grid; grid-template-columns:minmax(178px,26%) minmax(0,1fr); gap:12px }
      .jetsteps-plate .js-fan {
        border-radius:6px; position:relative; display:grid; align-content:center; place-items:center; gap:9px;
        padding:9px; border:1px solid #2a180e;
        background:linear-gradient(115deg,#2b121069,transparent 39%,#331d1073),var(--cascade,none) 45% center/cover no-repeat,#5b392a;
        box-shadow:inset 0 2px 12px #1d0c09,0 1px #ffba71aa;
      }
      .jetsteps-plate .js-bell {
        width:min(100%,225px); height:auto; margin:auto; border-radius:50%; padding:6px; border:1px solid #170d09;
        box-shadow:1px 4px 8px #130c08c9,inset 0 1px #ffefcd;
        background:conic-gradient(#9f5325,#ffe7b9,#92512d,#43230e,#d08753,#fff5c2,#914222,#9f5325);
      }
      .jetsteps-plate .js-bell svg {
        display:block; border-radius:50%; width:100%; aspect-ratio:1; border:3px solid #1c1615;
        background:radial-gradient(#161110 46%,#171211 61%,#452318 66%,#211411 68%);
      }
      .jetsteps-plate .js-fan output {
        padding:5px 10px; text-align:center; background:#17110df2; color:#ffdda8; border:1px solid #e09754;
        border-radius:3px; font:700 12px/1.35 ui-monospace,monospace;
      }
      .jetsteps-plate .js-rack { display:grid; gap:9px; min-width:0; align-content:space-between }
      .jetsteps-plate .js-monitor {
        padding:9px; border:3px solid #331c14; border-radius:6px;
        box-shadow:inset 0 2px 6px #050202,0 1px #fab678a6;
        background:repeating-linear-gradient(#ffd2bc06 0 1px,transparent 1px 3px),linear-gradient(165deg,#331717,#1b1011);
      }
      .jetsteps-plate .js-band {
        display:flex; align-items:center; justify-content:space-between; gap:6px; flex-wrap:wrap;
        font:700 11px ui-monospace,monospace; color:#ffba75;
      }
      .jetsteps-plate .js-band b { font-size:13px; color:#ffdda2 }
      .jetsteps-plate .js-band .js-hot { color:#ffed95 }
      .jetsteps-plate .js-track { display:block; width:100%; height:clamp(69px,10cqi,101px); margin-block:5px }
      .jetsteps-plate button {
        display:grid; place-items:center; min-height:44px; min-width:0;
        color:#e8e4df; text-shadow:0 1px #090606; font:750 12px/1.2 system-ui;
        background:linear-gradient(#695f5a,#383433 16%,#2e2a27 76%,#392e27 78%,#191311);
        border:1px solid #160e0b; border-radius:5px; padding:5px 3px; cursor:pointer;
        box-shadow:inset 0 1px #fff5e494,inset 1px 0 #f3e9de2e,0 2px 2px #180f0b;
      }
      .jetsteps-plate button:disabled { opacity:.62; cursor:default }
      .jetsteps-plate button:hover:enabled { filter:brightness(1.17) }
      .jetsteps-plate button:focus-visible { outline:2px dashed white; outline-offset:2px }
      .jetsteps-plate button:active:enabled { transform:translateY(1px) }
      .jetsteps-plate .js-pad {
        display:grid; grid-template-columns:repeat(var(--js-size),minmax(0,1fr)); gap:6px; padding:6px;
        border-radius:6px; background:#291a17; box-shadow:inset 0 2px 4px #0e0605,0 1px #f3b39770;
      }
      .jetsteps-plate .js-pad button {
        align-content:center; gap:5px; min-height:51px; max-height:60px;
        font:bold 13px ui-monospace,monospace; color:#ffdac0;
        background:linear-gradient(#68514a,#4d3a35 25%,#392b28 72%,#45352d 75%,#291c18 81%,#251715);
      }
      .jetsteps-plate .js-pad i {
        display:block; border-radius:7px; width:61%; max-width:49px; height:8px; border:1px solid #35170a;
        background:linear-gradient(#150a04,#412217); box-shadow:0 1px #fff2e02b;
      }
      .jetsteps-plate .js-pad button[aria-pressed=true] {
        color:#431505; text-shadow:0 1px #ffebb6ad;
        background:linear-gradient(#ffbd67,#ff9444 16%,#e97425 68%,#fc934a 72%,#b1410f 80%,#a63c13);
        box-shadow:inset 0 1px #ffd89d,0 2px 2px #0c0606,0 0 5px #ea611c77;
      }
      .jetsteps-plate .js-pad button[aria-pressed=true] i {
        border-color:#ffe271; background:#ffffcf; box-shadow:0 0 6px #fff4a2;
      }
      .jetsteps-plate .js-pad button[aria-current=true] { outline:2px solid #99f3ff; outline-offset:0 }
      .jetsteps-plate .js-actions { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:6px }
      .jetsteps-plate .js-actions[data-source=true] { grid-template-columns:repeat(4,minmax(0,1fr)) }
      .jetsteps-plate .js-actions .js-recast {
        background:linear-gradient(#f1c19a,#d08852 15%,#a14d1d 78%,#6c3215 81%,#91491e); color:white;
      }
      @container (width < 598px) {
        .jetsteps-plate .js-module { grid-template-columns:minmax(0,1fr); gap:8px }
        .jetsteps-plate .js-fan { grid-template-columns:minmax(0,1fr) minmax(88px,.68fr); gap:3px; padding:6px }
        .jetsteps-plate .js-bell { max-width:148px; padding:4px }
        .jetsteps-plate .js-fan output { max-width:112px; line-height:1.65 }
        .jetsteps-plate .js-monitor { padding:7px }
      }
      @container (width < 425px) {
        .jetsteps-plate .js-pad { grid-template-columns:repeat(var(--js-small),minmax(0,1fr)); gap:5px }
        .jetsteps-plate .js-pad button { min-height:45px; padding:3px 2px 6px; gap:4px }
        .jetsteps-plate .js-actions[data-source=true] { grid-template-columns:repeat(2,minmax(0,1fr)) }
        .jetsteps-plate .js-band { font-size:11px; gap:3px }
        .jetsteps-plate .js-band b { font-size:12px }
      }
    </style>
    <section class="jetsteps-plate" aria-label="Jet Steps pattern">
      <div class="js-module">
        <div class="js-fan">
          <div class="js-bell">
            <svg viewBox="-100 -100 200 200" role="img" aria-label=${hits + ' occupied steps in a cycle of ' + steps}>
              <circle r="96" stroke="#b4754d" stroke-width="1" fill="#1d1511"/>
              ${mask.map(
                (on, i) => svg`<g transform=${'rotate(' + perStep * i + ')'}>
                <path d="M0 -92V-80" stroke=${i === live ? '#88f4ff' : on ? '#ffab50' : '#554032'} stroke-width=${steps > 12 ? 12 : 16} stroke-linecap="round"/>
                <path d="M0 -91V-82" stroke=${on || i === live ? '#fff7b6' : '#251811'} stroke-width="3" stroke-linecap="round"/>
              </g>`,
              )}
              <circle r="73" fill="#110f10" stroke="#af7854" stroke-width="2"/>
              <g transform=${'rotate(' + turn + ')'}>
                ${Array.from(
                  { length: 18 },
                  (_, i) => svg`<g transform=${'rotate(' + i * 20 + ')'}>
                  <path d="M-4 -30Q-15 -48 -10 -69Q-2 -68 5 -67L8 -34Z" fill=${i % 2 ? '#85634e' : '#a58164'} stroke="#1e1009"/>
                  <path d="M-3 -31Q-13 -48 -9 -67L1 -66Q-9 -48 1 -34Z" fill="#4e382f"/>
                  <path d="M2 -34Q-3 -53 2 -65" stroke="#ffdfa8" stroke-width="1.8" fill="none"/>
                </g>`,
                )}
              </g>
              <circle r="34" fill="#20140f" stroke="#ffc882" stroke-width="2"/>
              <text y="2" text-anchor="middle" font-size="22" font-weight="750" fill="#ffd37d">${hits}/${steps}</text>
              <text y="18" text-anchor="middle" font-size="11" fill="#f7b67c">HITS</text>
            </svg>
          </div>
          <output>KEY ${p.key} · ${division}</output>
        </div>
        <div class="js-rack">
          <div class="js-monitor">
            <div class="js-band">
              <span>VELOCITY <b>${p.velocity}</b></span>
              <span class="js-hot">ACCENT <b>${every ? p.accent : 'OFF'}</b></span>
            </div>
            <svg class="js-track" viewBox="0 0 400 76" preserveAspectRatio="none" role="img"
              aria-label=${fired + ' generated attacks, ' + (every ? 'accent every ' + every : 'no accents')}>
              <rect x=${8 + width * Math.min(length, from)} y="4" width=${Math.max(0, stop - from) * width} height="67" fill="#461f1a"/>
              ${Array.from({ length: length + 1 }, (_, i) => svg`<path d=${'M' + (8 + i * width) + ' 4v67'} stroke="#ffdbba" opacity=${i % 4 === 0 ? 0.4 : 0.18} />`)}
              ${[10, 25, 40, 55, 70].map(y => svg`<path d=${'M8 ' + y + 'h384'} stroke="#ffbc7d" opacity=".25" stroke-dasharray="2 3"/>`)}
              ${attacks.map((n, i) => {
                if (!accepted.has(n)) return null
                const x = 8 + n.at * width
                const w = Math.max(0.65, n.length * width * 0.88)
                const h = (60 * n.velocity) / 127
                const accent = every && mod(i - p.offset!, every) === 0
                return svg`<g transform=${'translate(' + x + ',' + (70 - h) + ')'}>
                  <rect width=${w} height=${h} fill=${accent ? '#ffe786' : '#ef6c28'} rx=".6"/>
                  <rect width=${w} height=${Math.min(2.5, h)} fill=${accent ? '#fff9ce' : '#ffb369'}/>
                  ${accent ? svg`<path d=${'M0 -6H' + w + 'L' + w / 2 + ' -2Z'} fill="#fff79c"/>` : null}
                </g>`
              })}
              ${Array.from({ length: 11 }, (_, i) => svg`<path d=${'M8 ' + (70 - 5 * i) + 'h384'} stroke="#37140d" opacity=".41" />`)}
              ${tick >= 0 ? svg`<path d=${'M' + (8 + tick * width) + ' 1v73'} stroke="#91eaf0" stroke-width="2"/>` : null}
            </svg>
            <div class="js-band">
              <span>PLACEMENT <b>${pattern} / ${variants}</b></span>
              <span>${stop <= from ? 'OUTSIDE SPAN' : fired + ' ATTACKS'}</span>
            </div>
          </div>
          <div class="js-pad" role="group" aria-label="Pulse positions" style=${'--js-size:' + pads + ';--js-small:' + count}>
            ${mask.map(
              (
                on,
                i,
              ) => html`<button type="button" aria-label=${'Pulse ' + (i + 1)} aria-pressed=${String(on)} aria-current=${String(i === live)} @click=${() => edit(i)}>
              <i aria-hidden="true"></i>${String(i + 1).padStart(2, '0')}
            </button>`,
            )}
          </div>
          <div class="js-actions" data-source=${String(hasInput)}>
            <button type="button" ?disabled=${variants === 1} @click=${() => change({ pattern: previous })}>Previous</button>
            <button type="button" ?disabled=${variants === 1} @click=${() => change({ pattern: next })}>Next</button>
            <button type="button" class="js-recast" @click=${() => change({ pattern: variants === 1 ? 1 : 1 + mod(pattern + Math.floor(draw(p.seed!, pattern, 3) * (variants - 1)), variants), seed: (p.seed! % 9999) + 1 })}>Reroll</button>
            ${pitch === undefined ? null : html`<button type="button" @click=${() => change({ key: pitch })}>Use key ${pitch}</button>`}
          </div>
        </div>
      </div>
    </section>`
  },
}
