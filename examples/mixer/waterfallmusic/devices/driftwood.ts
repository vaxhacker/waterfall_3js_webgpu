import type { Device, Hit, Patch, Score } from '@waterfallmusic/sdk/devices/types'
import { inputNotes, noteLimit } from '@waterfallmusic/sdk/devices/types'

type LaneHit = Hit & { curves?: { bend?: number[] } }
type Link = { source: LaneHit; target?: Hit }
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))
const raw = (h: Hit) => (Number.isFinite(h.bend) ? h.bend! : 0)

// Group coincident onsets before linking them. The input list remains untouched.
function links(s: Score, p: Patch) {
  const ordered = inputNotes(s)
    .filter(
      n =>
        n.at >= 0 &&
        n.at < s.length &&
        Number.isFinite(n.length) &&
        n.length > 0 &&
        Number.isInteger(n.note) &&
        n.note >= 0 &&
        n.note < 128 &&
        Number.isInteger(n.velocity) &&
        n.velocity > 0 &&
        n.velocity < 128,
    )
    .map(n => ({ ...n, length: Math.min(n.length, (s.until ?? s.length) - n.at) }))
    .sort((a, b) => a.at - b.at || a.note - b.note)
  const groups: Hit[][] = []
  for (const n of ordered) {
    const prev = groups.at(-1)
    if (prev && n.at - prev[0]!.at < 1e-7) prev.push(n)
    else groups.push([n])
  }
  const result: Link[] = []
  groups.forEach((group, i) => {
    const next = groups[i + 1]
    group.forEach((source, rank) => {
      const edge = p.voice === 1 ? group.length - 1 : 0
      if (!next || (p.voice && rank !== edge)) {
        result.push({ source })
        return
      }
      let target: Hit
      if (p.voice) target = next[p.voice === 1 ? next.length - 1 : 0]!
      else if (p.pairing === 1)
        target = next.reduce((a, b) =>
          Math.abs(a.note - source.note) <= Math.abs(b.note - source.note) ? a : b,
        )
      else {
        const position = group.length === 1 ? 0.5 : rank / (group.length - 1)
        target = next[Math.round((p.pairing === 2 ? 1 - position : position) * (next.length - 1))]!
      }
      result.push({ source, target })
    })
  })
  return result
}

function ramp(p: Patch, t: number) {
  const start = 0.01 * p.start!
  return t <= start ? 0 : ((t - start) / (1 - start)) ** (2 ** (-p.curve! / 50))
}
function displacement({ source, target }: Link, p: Patch) {
  if (!target) return 0
  return clamp(
    (target.note + raw(target) - source.note - raw(source)) * (p.reach! / 100),
    -p.range!,
    p.range!,
  )
}
function keyCount(delta: number, budget: number) {
  return Math.min(24, Math.round(Math.abs(delta)), budget)
}
function crossing(p: Patch, i: number, count: number) {
  const start = p.start! * 0.01
  return start + (1 - start) * ((i + 0.5) / count) ** (2 ** (p.curve! / 50))
}
function process(p: Patch, s: Score) {
  const pairs = links(s, p)
  const notes: LaneHit[] = []
  let budget = noteLimit(s) - pairs.length
  for (const pair of pairs) {
    const h = pair.source
    const delta = displacement(pair, p)
    if (!delta || p.start! >= 100) {
      notes.push(h)
      continue
    }
    if (!p.delivery) {
      // Uniform offsets 0..1 follow the note when downstream gates are edited.
      // A receiver supporting a single bend reads the time-weighted mean.
      const bend = Array.from({ length: 65 }, (_, j) => raw(h) + delta * ramp(p, j / 64))
      const average = (bend.reduce((a, v) => a + v, 0) - 0.5 * (bend[0]! + bend[64]!)) / 64
      notes.push({ ...h, bend: average, curves: { ...h.curves, bend } })
      continue
    }
    // Key fallback uses the inverse curve at each semitone crossing.
    // Reserve one event per original key before sharing the extra steps.
    const steps = keyCount(delta, budget)
    if (!steps) {
      notes.push(h)
      continue
    }
    let at = h.at
    for (let j = 0; j <= steps; j++) {
      const next = j === steps ? h.at + h.length : h.at + h.length * crossing(p, j, steps)
      if (next > at) {
        const note = clamp(h.note + Math.round((delta * j) / steps), 0, 127)
        notes.push({ ...h, note, at, length: Math.min(next - at, s.length - at) })
      }
      at = next
    }
    budget -= steps
  }
  return { notes: notes.sort((a, b) => a.at - b.at) }
}

export const device: Device = {
  id: 'driftwood',
  title: 'Driftwood',
  kind: 'transform',
  // Both outputs follow the same next onset, including across a bar.
  // In Keys mode the crossings can themselves start in that later bar.
  whole: () => true,
  accent: '#ffd28c',
  surface: '#261e1b',
  help: 'Link each onset to the next. Bend writes a pitch curve with a mean for single-value receivers. Keys plays separate steps.',
  dials: [
    { key: 'start', advanced: true, label: 'Departure', min: 0, max: 100, step: 1, value: 45, unit: '%' },
    { key: 'curve', advanced: true, label: 'Curve', min: -100, max: 100, step: 1, value: 25, unit: '%' },
    { key: 'reach', label: 'Distance', min: 0, max: 100, step: 1, value: 100, unit: '%' },
    { key: 'range', label: 'Bend limit', min: 1, max: 60, step: 1, value: 24, unit: 'st' },
    { key: 'voice', label: 'Part', min: 0, max: 2, step: 1, value: 0, choices: ['All', 'Highest', 'Lowest'] },
    {
      key: 'pairing',
      label: 'Chord links',
      min: 0,
      max: 2,
      step: 1,
      value: 0,
      choices: ['In order', 'Nearest', 'Crossed'],
    },
    { key: 'delivery', label: 'Output', min: 0, max: 1, step: 1, value: 0, choices: ['Bend', 'Keys'] },
  ],
  presets: [
    { name: 'Longshore', patch: { start: 45, curve: 25 } },
    { name: 'Shingle', patch: { start: 12, curve: -50, pairing: 1, delivery: 1, range: 7 } },
    { name: 'Caught wind', patch: { start: 78, curve: 62, voice: 1, reach: 68 } },
    { name: 'Overpass', patch: { start: 18, curve: -35, pairing: 2, range: 12 } },
  ],
  process,
  face(state) {
    const { patch: p, tick, change, html, svg } = state
    const pairs = links(state, p)
    const routes = pairs.filter(v => v.target)
    const current = routes.find(v => tick >= v.source.at && tick < v.source.at + v.source.length) ?? routes[0]
    const progress = current ? clamp((tick - current.source.at) / current.source.length, 0, 1) : 0
    // Use a labelled octave preview without inventing a pair of input events.
    const source = current?.source.note ?? 60
    const interval = current ? current.target!.note + raw(current.target!) - source - raw(current.source) : 12
    const distance =
      p.start! >= 100
        ? 0
        : current
          ? displacement(current, p)
          : Math.min(p.range!, (interval * p.reach!) / 100)
    let budget = noteLimit(state) - pairs.length
    if (p.delivery && p.start! < 100) {
      for (const route of routes) {
        if (route === current) break
        budget -= keyCount(displacement(route, p), budget)
      }
    }
    const count = keyCount(distance, budget)
    const offset = (j: number) => clamp(source + Math.round((distance * j) / count), 0, 127) - source
    const destination = p.delivery ? (count ? offset(count) : 0) : distance
    const span = Math.max(1, Math.abs(interval), Math.abs(destination))
    const level = (v: number) => (destination === 0 ? 76 : (destination > 0 ? 130 : 22) - (108 * v) / span)
    const path = ['M20 ' + level(0)]
    if (p.delivery) {
      for (let i = 0; i < count; i++) {
        const at = crossing(p, i, count)
        path.push('H' + (20 + 320 * at).toFixed(3), 'V' + level(offset(i + 1)).toFixed(3))
      }
      path.push('H340')
    } else {
      for (let i = 1; i <= 64; i++)
        path.push('L' + (20 + 5 * i) + ' ' + level(distance * ramp(p, i / 64)).toFixed(3))
    }
    const trace = path.join(' ')
    const x = 20 + 3.2 * p.start!
    const y = 76 - 0.54 * p.curve!
    const drag = (e: PointerEvent) => {
      const el = e.currentTarget as HTMLElement
      if (e.type === 'pointerdown') {
        if (e.button !== 0 || !e.isPrimary) return
        el.setPointerCapture(e.pointerId)
      } else if (!el.hasPointerCapture(e.pointerId)) return
      const b = el.getBoundingClientRect()
      const dx = (360 * (e.clientX - b.left)) / b.width
      const dy = (152 * (e.clientY - b.top)) / b.height
      change({
        start: clamp(Math.round((dx - 20) / 3.2), 0, 100),
        curve: clamp(Math.round((76 - dy) / 0.54), -100, 100),
      })
    }
    const key = (e: KeyboardEvent) => {
      const x = Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft')
      const y = Number(e.key === 'ArrowUp') - Number(e.key === 'ArrowDown')
      if (!x && !y) return
      e.preventDefault()
      e.stopPropagation()
      change({ start: clamp(p.start! + x, 0, 100), curve: clamp(p.curve! + y, -100, 100) })
    }
    return html`
    <style>
      .unit[data-model="driftwood"] .driftwood-board {
        container-type:inline-size;
        padding:clamp(7px,1.7cqi,17px);
        display:grid;grid-template-columns:minmax(0,1fr);gap:9px;
        border:1px solid #2b130b;border-radius:14px;
        color:#fff3ce;
        font:700 13px/1.25 Arial,sans-serif;
        font-variant-numeric:tabular-nums;
        background:
          repeating-radial-gradient(ellipse 85% 7% at 17% 9%,#21090119 1px,transparent 2px 5px,#ffb33d1c 6px 7px,transparent 8px 16px),
          repeating-linear-gradient(172deg,#fda45918 0 1px,transparent 1px 4px),
          linear-gradient(95deg,#442012,#975129 3%,#67351f 17%,#462215 60%,#81402a 94%,#36180d);
        box-shadow:inset 0 2px #dba87a,inset 0 -4px #341a0e,0 4px 9px #0008;
      }
      .driftwood-board .dw-bar {
        display:flex;gap:8px;align-items:center;justify-content:space-between;
        padding:2px 3px;
      }
      .driftwood-board .dw-bar strong {
        font:italic 700 clamp(17px,3cqi,23px)/1.1 Georgia,serif;
        color:#ffdda1;text-shadow:0 2px #281107;white-space:nowrap;
      }
      .driftwood-board .dw-bar:before,.driftwood-board .dw-bar:after {
        content:"";flex:none;width:13px;height:13px;border-radius:50%;
        border:1px solid #421c0d;
        background:linear-gradient(135deg,#fff1c1,#cd9e5c 42%,#573418 44% 54%,#ffd798 56%,#744621);
        box-shadow:0 1px 3px #271103,inset 1px 1px #fff8;
      }
      .driftwood-board .dw-bar span {
        margin-left:auto;color:#fff3be;font:700 12px/1.2 monospace;
        border-radius:3px;padding:6px 9px;background:#251c10;
        box-shadow:inset 0 2px 2px #0009,0 1px #c28656;
      }
      .driftwood-board .dw-rim {
        border-radius:8px;padding:4px;
        background:linear-gradient(120deg,#8f6a34,#ffeaba 18%,#ad7640 70%,#f8d587);
        box-shadow:0 2px 4px #1b0d07,inset 0 -1px #512d10;
      }
      .driftwood-board .driftwood-track {
        position:relative;
        height:clamp(155px,25cqi,230px);
        touch-action:none;cursor:crosshair;
        user-select:none;overflow:hidden;
        border-radius:5px;
        background:linear-gradient(120deg,#091b19ed,#102d29b5 38%,#112b2170 60%,#092322de),
          var(--cascade) center 52%/cover,#0b2826;
        box-shadow:inset 2px 2px 10px #040c0a;
      }
      .driftwood-board .driftwood-track svg {display:block;width:100%;height:100%;pointer-events:none}
      .driftwood-board .dw-pointer {
        position:absolute;transform:translate(-50%,-50%);
        width:22px;height:22px;pointer-events:none;
        border-radius:50%;border:1px solid #422612;
        background:radial-gradient(circle at 50%,#3c2012 0 20%,transparent 22%),
          conic-gradient(#f8d691,#ae6e35,#fff7c0,#af6c39,#ffe09b,#f8d691);
        box-shadow:0 2px 4px #000b,inset 0 0 0 2px #fff2b9;
      }
      .driftwood-board .dw-ruler {
        position:absolute;bottom:2px;left:5.55%;width:88.9%;
        display:flex;justify-content:space-between;
        font:700 10px monospace;pointer-events:none;
        color:#fff0be;text-shadow:0 1px 2px #000;
      }
      .driftwood-board .dw-ruler span {width:32px;margin-inline:-16px;text-align:center}
      .driftwood-board .dw-values,.driftwood-board .dw-voice {
        display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;
        padding-inline:3px;color:#fff5d5;text-shadow:0 1px #331306;
      }
      .driftwood-board .dw-values b {color:#ffe299;font-family:monospace}
      .driftwood-board .dw-voice {
        font:700 12px monospace;padding:6px 9px;border-radius:4px;
        background:linear-gradient(#24332c,#14231c);
        box-shadow:inset 1px 2px 4px #0009,0 1px #e9b889;
        color:#aaffe1;
      }
      .driftwood-board .dw-trim {display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}
      .driftwood-board .dw-trim button {
        display:flex;justify-content:center;align-items:center;gap:9px;
        font:700 14px/1.15 Arial,sans-serif;
        color:#392518;min-height:50px;min-width:0;
        background:linear-gradient(#fff7d4,#ceae7f);
        border:1px solid #331405;border-radius:6px;
        box-shadow:inset 0 2px #fff5d8,inset 0 -5px #846444,0 2px 3px #190f07;
        padding:5px 2px 8px;cursor:pointer;
      }
      .driftwood-board .dw-trim button svg {width:34px;height:19px}
      .driftwood-board .dw-trim button[aria-pressed=true] {
        background:linear-gradient(#adffe4,#5abe9c);
        box-shadow:inset 0 1px 3px #305947,inset 0 -2px #255645,0 0 6px #9eedd68a;
        color:#083a33;
      }
      .driftwood-board .dw-trim button:hover {filter:brightness(1.09)}
      .driftwood-board .dw-trim button:active {transform:translateY(2px)}
      .driftwood-board :focus-visible {outline:2px solid #8efcea;outline-offset:2px}
      @container(max-width:445px) {
        .driftwood-board .dw-bar:after,.driftwood-board .dw-bar:before {display:none}
        .driftwood-board .dw-bar strong {font-size:16px}
        .driftwood-board .dw-trim button {flex-direction:column;gap:4px;font-size:12px}
        .driftwood-board .dw-values,.driftwood-board .dw-voice {font-size:12px}
        .driftwood-board .dw-pointer {width:18px;height:18px}
      }
      @container(max-width:300px) {
        .driftwood-board .dw-bar {flex-wrap:wrap}
        .driftwood-board .dw-bar span {font-size:11px}
        .driftwood-board .dw-ruler {font-size:9px}
      }
    </style>
    <section class="driftwood-board" aria-label="Driftwood glide shaping">
      <div class="dw-bar"><strong>Pitch glide</strong>
        <span>${current ? current.source.note + ' to ' + current.target!.note : 'Preview · octave'}</span>
      </div>
      <div class="dw-rim">
        <div class="driftwood-track" role="slider" tabindex="0" aria-label="Departure, up and down change the curve"
          aria-valuemin="0" aria-valuemax="100" aria-valuenow=${p.start} aria-valuetext=${p.start + ' percent, curve ' + p.curve}
          @pointerdown=${drag} @pointermove=${drag} @keydown=${key}>
          <svg viewBox="0 0 360 152" preserveAspectRatio="none" aria-hidden="true">
            ${Array.from({ length: 21 }, (_, j) => svg`<path d=${'M' + (20 + 16 * j) + ' 8V135'} stroke="#c3ecc9" opacity=${j % 5 ? 0.2 : 0.48} stroke-dasharray=${j % 5 ? '1 5' : '3 3'} vector-effect="non-scaling-stroke"/>`)}
            ${[22, 49, 76, 103, 130].map(t => svg`<path d=${'M10 ' + t + 'H350'} stroke="#accead" opacity=".37" vector-effect="non-scaling-stroke"/>`)}
            <path d=${trace + 'V135H20Z'} fill="#68ffcb" opacity=".13"/>
            <path d=${trace} stroke="#062015" stroke-width="6" fill="none" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
            <path d=${trace} stroke="#a0ffcd" stroke-width="3" fill="none" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
            <path d=${'M' + x + ' 8V135M14 ' + y + 'H346'} stroke="#ffdc94" stroke-width="1.6" stroke-dasharray="4 3" vector-effect="non-scaling-stroke"/>
            ${progress > 0 && progress < 1 ? svg`<path d=${'M' + (20 + 320 * progress) + ' 5V134'} stroke="#fff" opacity=".9" vector-effect="non-scaling-stroke"/>` : null}
          </svg>
          <i class="dw-pointer" style=${'left:' + x / 3.6 + '%;top:' + y / 1.52 + '%'}></i>
          <div class="dw-ruler" aria-hidden="true">${[0, 25, 50, 75, 100].map(n => html`<span>${n}%</span>`)}</div>
        </div>
      </div>
      <div class="dw-values"><span>Departure <b>${p.start}%</b></span><span>Curve <b>${p.curve}%</b></span></div>
      <div class="dw-trim" role="group" aria-label="Curve shortcuts">
        ${[-65, 0, 65].map(
          (
            v,
            i,
          ) => html`<button type="button" aria-pressed=${p.curve === v ? 'true' : 'false'} @click=${() => change({ curve: v })}>
          <svg viewBox="0 0 34 19" aria-hidden="true"><path d=${['M1 17Q29 17 33 2', 'M1 17L33 2', 'M1 17Q5 2 33 2'][i]} stroke="currentColor" fill="none" stroke-width="2.4" stroke-linecap="round"/></svg>
          ${['Late', 'Linear', 'Early'][i]}</button>`,
        )}
      </div>
      <div class="dw-voice"><span>${routes.length ? routes.length + (routes.length === 1 ? ' link' : ' links') : 'Needs two onsets'}</span>
        <span>${p.delivery ? 'Keys' : 'Bend'} · ${(destination > 0 ? '+' : '') + destination.toFixed(1)} st</span>
      </div>
    </section>`
  },
}
