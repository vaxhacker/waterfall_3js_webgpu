import type { Device, Hit, Patch, Score } from '@waterfallmusic/sdk/devices/types'

const grids = [0.25, 0.5, 1, 2, 4]
const steps = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
  [0, 2, 4, 5, 7, 9, 11],
  [0, 2, 3, 5, 7, 8, 10],
  [0, 2, 3, 5, 7, 9, 10],
  [0, 2, 4, 7, 9],
]
const directions = ['Upper', 'Same', 'Lower', 'Up / down', 'Down / up']
const clip = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x))
type Petal = Hit & { origin?: string; ornament?: 'flam' | 'grace' }
type Group = { kind: 'flam' | 'grace'; count: number; width: number; strength: number }
function choose(seed: number, n: Hit, index: number) {
  let value =
    Math.imul(seed + index * 1297, 0x2c1b3c6d) ^ Math.imul(Math.round(n.at * 4096) + n.note * 89, 0x297a2d39)
  value = Math.imul(value ^ (value >>> 16), 0x45d9f3b)
  return ((value ^ (value >>> 16)) >>> 0) / 4294967296
}

function neighbor(note: number, p: Patch, i: number) {
  const sign = [1, 0, -1, i % 2 ? -1 : 1, i % 2 ? 1 : -1][Math.round(p.path!)]!
  if (!sign) return note
  const allowed = steps[Math.round(p.scale!)]!
  for (let distance = 1; distance <= 12; distance++) {
    const pitch = note + sign * distance
    if (pitch < 0 || pitch > 127) return note
    if (allowed.includes((pitch - Math.round(p.tonic!) + 12) % 12)) return pitch
  }
  return note
}

function arrange(p: Patch, score: Score) {
  const until = score.until ?? score.length
  const originals = score.notes
    .slice(0, 512)
    .filter(
      n =>
        Number.isInteger(n.note) &&
        n.note >= 0 &&
        n.note < 128 &&
        Number.isInteger(n.velocity) &&
        n.velocity > 0 &&
        n.velocity <= 127 &&
        n.at >= 0 &&
        n.at < score.length &&
        Number.isFinite(n.length) &&
        n.length > 0,
    )
    .map(h => ({ ...h, length: Math.min(h.length, until - h.at) }))
    .sort((a, b) => a.at - b.at || a.note - b.note)
  let budget = 512 - originals.length
  const grid = grids[Math.round(p.grid!)]!
  const parents: Hit[] = []
  const additions: Petal[] = []
  let skipped = 0,
    compressed = 0
  originals.forEach((n, index) => {
    const groups: Group[] = []
    if (p.grace && p.place && p.strength && choose(p.seed!, n, index) < p.chance! * 0.01) {
      groups.push({
        kind: 'grace',
        count: Math.round(p.count!),
        width: (p.place! * grid) / 100,
        strength: p.strength!,
      })
    }
    if (p.flam && p.offset && p.hit!)
      groups.push({ kind: 'flam', count: 1, width: (p.offset! * grid) / 100, strength: p.hit! })
    const count = groups.reduce((a, g) => a + g.count, 0)
    if (!count || count > budget) {
      if (count > budget) skipped += count
      parents.push(n)
      return
    }
    let consumed = 0
    const origin = score.channel + '-' + n.note + '-' + n.at + '-' + index
    for (const direction of [-1, 1]) {
      const side = groups.filter(g => g.width * direction > 0)
      const full = side.reduce((sum, g) => sum + Math.abs(g.width), 0)
      if (!full) continue
      // Never move a neighbor or steal the whole parent. Compress all
      // requested groups on this side together, preserving their ratio.
      // Keep the shifted attack inside this bar even when its release is later.
      const room = Math.min(n.length, score.length - n.at)
      const space = direction < 0 ? n.at : room - Math.min(room / 2, 1 / 64)
      const span = Math.min(space, full)
      if (span <= 1e-8) {
        skipped += side.reduce((total, g) => total + g.count, 0)
        continue
      }
      if (span < full) compressed++
      const first = additions.length
      const start = direction < 0 ? n.at - span : n.at
      let cursor = start
      for (const g of side) {
        const width = (span * Math.abs(g.width)) / full
        for (let j = 0; j < g.count; j++) {
          const at = cursor + (width * j) / g.count
          const end = Math.min(cursor + (width * (j + 1)) / g.count, start + span)
          const note = g.kind === 'flam' ? n.note : neighbor(n.note, p, j)
          const velocity = clip(Math.round((n.velocity * g.strength) / 100), 1, 127)
          if (end <= at) continue
          // Ignore a pickup on an occupied key before deciding how much
          // space to reserve at the front of the main note.
          if (
            direction > 0 &&
            (score.held?.some(h => h.note === note && at < h.at + h.length - 1e-9) ||
              originals.some(
                other =>
                  other !== n &&
                  other.note === note &&
                  other.at < end - 1e-9 &&
                  at < other.at + other.length - 1e-9,
              ) ||
              additions.some(
                other => other.note === note && other.at < end - 1e-9 && at < other.at + other.length - 1e-9,
              ))
          ) {
            skipped++
            continue
          }
          additions.push({
            ...n,
            note,
            at,
            length: end - at,
            velocity,
            origin: origin + '-' + g.kind + '-' + j,
            ornament: g.kind,
          })
          budget--
        }
        cursor += width
      }
      if (direction > 0 && additions.length > first) consumed = span
    }
    const at = n.at + consumed
    parents.push({ ...n, at, length: n.length - consumed })
  })
  // A leading note may collide with a held key in the original score. Leave
  // that key and its release intact, suppressing the conflicting decoration.
  const accepted: Petal[] = []
  const collisions = (a: Hit, b: Hit) =>
    a.note === b.note && a.at < b.at + b.length - 1e-9 && b.at < a.at + a.length - 1e-9
  for (const note of additions) {
    if (
      score.held?.some(h => collisions(note, h)) ||
      parents.some(h => collisions(note, h)) ||
      accepted.some(h => collisions(note, h))
    )
      skipped++
    else accepted.push(note)
  }
  return { parents, accepted, skipped, compressed }
}

function process(p: Patch, s: Score) {
  const { parents, accepted } = arrange(p, s)
  return { notes: [...parents, ...accepted].sort((a, b) => a.at - b.at || a.note - b.note) }
}

export const device: Device = {
  id: 'irisdrop',
  title: 'Iris Drop',
  kind: 'transform',
  accent: '#ffadcf',
  surface: '#28162a',
  help: 'Place small notes before a hit or inside its gate. The original release stays put. Crowded groups shrink or skip occupied keys.',
  dials: [
    {
      key: 'grid',
      label: 'Cell',
      min: 0,
      max: 4,
      step: 1,
      value: 2,
      choices: ['1/64', '1/32', '1/16', '1/8', '1/4'],
    },
    { key: 'flam', advanced: true, label: 'Flam', min: 0, max: 1, step: 1, value: 0, choices: ['Off', 'On'] },
    { key: 'offset', label: 'Flam position', min: -100, max: 100, step: 1, value: -22, unit: '%' },
    { key: 'hit', label: 'Flam velocity', min: 0, max: 150, step: 1, value: 50, unit: '%' },
    {
      key: 'grace',
      advanced: true,
      label: 'Grace notes',
      min: 0,
      max: 1,
      step: 1,
      value: 1,
      choices: ['Off', 'On'],
    },
    { key: 'path', label: 'Pitch', min: 0, max: 4, step: 1, value: 3, choices: directions },
    {
      key: 'scale',
      label: 'Steps',
      min: 0,
      max: 4,
      step: 1,
      value: 0,
      choices: ['Chromatic', 'Major', 'Minor', 'Dorian', 'Major pentatonic'],
    },
    {
      key: 'tonic',
      label: 'Scale tonic',
      min: 0,
      max: 11,
      step: 1,
      value: 0,
      choices: ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'],
    },
    { key: 'place', label: 'Grace position', min: -100, max: 100, step: 1, value: 34, unit: '%' },
    { key: 'count', advanced: true, label: 'Grace count', min: 1, max: 8, step: 1, value: 3 },
    { key: 'strength', label: 'Grace velocity', min: 0, max: 150, step: 1, value: 62, unit: '%' },
    { key: 'chance', label: 'Group chance', min: 0, max: 100, step: 1, value: 100, unit: '%' },
    { key: 'seed', label: 'Chance seed', min: 1, max: 999, step: 1, value: 71 },
  ],
  presets: [
    { name: 'Petal turn', patch: { count: 3, path: 3 } },
    { name: 'Back touch', patch: { grace: 0, flam: 1, offset: -25, hit: 46 } },
    { name: 'Dewfall', patch: { path: 2, scale: 4, count: 2, place: -52, strength: 48, chance: 84 } },
    {
      name: 'Split stem',
      patch: { path: 4, scale: 2, count: 4, place: 52, strength: 72, flam: 1, offset: -17, hit: 40 },
    },
  ],
  process,
  face(state) {
    const { html, svg, change, tick, patch: p, length } = state
    const { parents, accepted, compressed, skipped } = arrange(p, state)
    const lo = Math.min(127, ...parents.map(h => h.note), ...accepted.map(h => h.note))
    const hi = Math.max(0, ...parents.map(h => h.note), ...accepted.map(h => h.note))
    const gap = Math.max(5, hi - lo)
    const x = (at: number) => 10 + (340 * at) / length
    const flams = accepted.filter(h => h.ornament === 'flam').length
    const count = Math.round(p.count!)
    const path = directions[Math.round(p.path!)]
    const event = (h: Petal, child: boolean) => {
      const y = 63 - ((h.note - 0.5 * (lo + hi)) * 86) / gap
      const active = tick >= h.at && tick < h.at + h.length
      const width = (340 * h.length) / length
      const kind = child ? h.ornament : 'main'
      const caption = kind === 'main' ? 'Main' : kind === 'flam' ? 'Flam' : 'Grace'
      return html`<i class="iris-note" data-kind=${kind} ?data-active=${active}
        title=${caption + ' · MIDI ' + h.note + ' · Velocity ' + h.velocity}
        style=${'left:' + x(h.at) / 3.6 + '%;top:' + y / 1.26 + '%;width:' + width / 3.6 + '%;--id-opacity:' + (0.54 + (0.46 * h.velocity) / 127)}></i>`
    }
    return html`
      <style>
        .unit[data-model="irisdrop"] .irisdrop-panel {
          container-type:inline-size;
          display:grid;grid-template-columns:minmax(0,1fr);gap:9px;
          padding:clamp(7px,1.6cqi,15px);
          color:#371b34;
          background:radial-gradient(ellipse at 70% -10%,#fff9df,transparent 58%),
            linear-gradient(120deg,#edb4c2,#f9dfdb 50%,#e6b7d0 80%,#be90a8);
          border-radius:24px 7px 24px 7px;
          border:1px solid #763956;
          box-shadow:inset 1px 2px #fffdf0,inset 0 -4px #935774,0 3px 7px #10071770;
          font:700 13px/1.3 Arial,sans-serif;
          font-variant-numeric:tabular-nums;
        }
        .irisdrop-panel .iris-top,.irisdrop-panel .iris-label {
          display:flex;align-items:center;justify-content:space-between;gap:6px 10px;
          flex-wrap:wrap;padding:1px 3px;
        }
        .irisdrop-panel .iris-top strong {
          display:flex;align-items:center;gap:7px;color:#572544;
          font:italic 700 clamp(16px,3.3cqi,22px)/1 Georgia,serif;
        }
        .irisdrop-panel .iris-top svg {width:34px;height:24px}
        .irisdrop-panel .iris-total {
          font:700 12px/1.3 monospace;
          color:#ffe9c6;
          background:#50213f;
          border-radius:4px 4px 10px 4px;
          padding:6px 8px;
          box-shadow:0 1px #fff7,inset 1px 2px 2px #1b0513;
        }
        .irisdrop-panel .iris-window {
          border-radius:15px 4px 15px 4px;
          border:1px solid #481632;
          background:#29172e;
          box-shadow:0 1px #fff,0 -1px #ba6f93;
          overflow:hidden;
        }
        .irisdrop-panel .iris-roll {
          height:clamp(147px,23cqi,214px);
          position:relative;overflow:hidden;
          background:linear-gradient(135deg,#170c20ee,#391a3b99 43%,#31142e82 71%,#110a1cdf),
            var(--cascade) center 49%/cover,#21122b;
          box-shadow:inset 0 2px 8px #130619ca;
        }
        .irisdrop-panel .iris-roll svg {position:absolute;inset:0;display:block;width:100%;height:100%}
        .irisdrop-panel .iris-note {
          --ink:#88f4db;
          position:absolute;
          display:block;
          min-width:2px;
          height:10px;
          background:var(--ink);
          opacity:var(--id-opacity);
          box-shadow:0 1px 2px #110c1d;
          border-radius:2px 8px 8px 2px;
          transform:translateY(-50%);
        }
        .irisdrop-panel .iris-note[data-kind=grace] {
          --ink:#ff99ce;
          height:5px;
          border-radius:5px 0;
        }
        .irisdrop-panel .iris-note[data-kind=flam] {--ink:#ffe39c;height:6px}
        .irisdrop-panel .iris-note:before {
          content:"";position:absolute;left:0;top:0;bottom:0;width:2px;
          background:#fff6ee;
        }
        .irisdrop-panel .iris-note[data-kind=grace]:after {
          content:"";position:absolute;bottom:calc(100% + 1px);left:-2px;
          width:5px;height:10px;transform:rotate(23deg);transform-origin:left bottom;
          border-radius:100% 0 95% 5%;
          background:var(--ink);box-shadow:0 1px 2px #261123;
        }
        .irisdrop-panel .iris-note[data-kind=flam]:after {
          content:"";position:absolute;bottom:calc(100% + 2px);left:-3px;width:7px;height:7px;
          background:var(--ink);transform:rotate(45deg);
        }
        .irisdrop-panel .iris-note[data-active] {
          opacity:1;box-shadow:0 0 0 1px #fff,0 0 10px 3px var(--ink);z-index:1;
        }
        .irisdrop-panel .iris-readout {
          display:flex;gap:5px 12px;align-items:center;justify-content:center;
          flex-wrap:wrap;
          background:linear-gradient(#281326,#1d0f24);border-top:1px solid #895976;
          padding:7px;color:#eee2ff;font:700 12px/1.2 Arial,sans-serif;
        }
        .irisdrop-panel .iris-readout span:first-child {color:#88f4db}
        .irisdrop-panel .iris-readout span:nth-child(2) {color:#ffe39c}
        .irisdrop-panel .iris-readout span:nth-child(3) {color:#ffadd6}
        .irisdrop-panel .iris-readout small {margin-left:auto;font-size:12px}
        .irisdrop-panel .iris-groups {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
        .irisdrop-panel button {
          appearance:none;min-width:0;min-height:44px;touch-action:manipulation;cursor:pointer;
          border:1px solid #592844;
          background:linear-gradient(150deg,#774868,#44203f);
          box-shadow:inset 0 1px #c6a3ba,inset 0 -4px #2a1029,0 2px 3px #52253e80;
          border-radius:16px 5px 16px 5px;
          color:#fff1ea;
          font:700 13px Arial,sans-serif;
          padding:7px 5px 9px;
        }
        .irisdrop-panel button[aria-pressed=true] {
          background:linear-gradient(#fff6,transparent),var(--iris,#ff96bc);
          color:#3c102f;
          box-shadow:inset 0 -3px #85305280,0 2px 4px #5524407d,inset 1px 1px #fff7ec;
        }
        .irisdrop-panel button:hover {filter:brightness(1.08);border-color:white}
        .irisdrop-panel button:active {transform:translateY(1px)}
        .irisdrop-panel button:focus-visible {outline:2px solid #481550;outline-offset:2px}
        .irisdrop-panel .iris-groups button {
          display:flex;justify-content:center;align-items:center;flex-wrap:wrap;gap:5px 14px;
          position:relative;
        }
        .irisdrop-panel .iris-groups button:first-child {--iris:#ffda8a}
        .irisdrop-panel .iris-groups b {
          display:flex;gap:6px;align-items:center;
          font:800 14px/1.1 Arial,sans-serif;
        }
        .irisdrop-panel .iris-groups b:before {
          content:"";width:9px;height:9px;background:#2e1830;
          border-radius:50%;box-shadow:inset 1px 2px 2px #100614,0 1px #cea0b4;
        }
        .irisdrop-panel .iris-groups button[aria-pressed=true] b:before {
          background:#fffbd6;box-shadow:0 0 0 2px #a35d6f,0 0 7px 2px #fff8b9;
        }
        .irisdrop-panel .iris-groups small {font:700 12px/1.2 monospace}
        .irisdrop-panel .iris-label {font:700 12px/1.25 Arial,sans-serif}
        .irisdrop-panel .iris-label b {font:italic 700 17px/1.2 Georgia,serif}
        .irisdrop-panel .iris-petals {
          display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:6px;
          border-radius:20px 7px 20px 7px;
          padding:5px;
          background:#48203c;
          box-shadow:0 1px #ffe7f1,inset 1px 2px 4px #160918;
        }
        .irisdrop-panel .iris-petals button {
          display:flex;align-items:center;justify-content:center;flex-wrap:wrap;
          gap:7px;padding:4px 2px 7px;
          color:#522141;
          background:linear-gradient(135deg,#fcf3ec,#f3d9d9 70%,#e9c5ce);
          box-shadow:inset 0 2px #fff,inset 0 -4px #ad7d93,0 1px 2px #210d1b;
          font:800 16px/1.1 Arial,sans-serif;
        }
        .irisdrop-panel .iris-petals svg {width:32px;height:32px;color:#9e446c}
        .irisdrop-panel .iris-petals button[aria-pressed=true] {
          background:linear-gradient(#a13369,#72204d);border-color:#ffc6df;
          box-shadow:inset 1px 2px 5px #4a0922,0 0 5px #ff91b2;
          color:#fffbf0;
        }
        .irisdrop-panel .iris-petals button[aria-pressed=true] svg {color:#ffcee5}
        @container(max-width:595px) {
          .irisdrop-panel .iris-petals {grid-template-columns:repeat(4,minmax(0,1fr));gap:4px}
          .irisdrop-panel .iris-readout small {margin:0}
          .irisdrop-panel .iris-groups button {flex-direction:column;gap:4px}
          .irisdrop-panel .iris-petals svg {width:27px;height:27px}
        }
        @container(max-width:328px) {
          .irisdrop-panel .iris-petals button {flex-direction:column;gap:1px;font-size:14px}
          .irisdrop-panel .iris-petals svg {width:23px;height:23px}
          .irisdrop-panel .iris-groups b {font-size:12px}
          .irisdrop-panel .iris-groups small {font-size:11px}
          .irisdrop-panel .iris-top strong {font-size:15px}
          .irisdrop-panel .iris-total {font-size:11px}
          .irisdrop-panel .iris-label {font-size:11px}
          .irisdrop-panel .iris-label b {font-size:15px}
        }
      </style>
      <section class="irisdrop-panel" aria-label="Iris Drop ornaments">
        <div class="iris-top">
          <strong><svg viewBox="0 0 40 26" aria-hidden="true" fill="#873c68">
            <path d="M20 23Q10 15 20 1Q30 15 20 23 M17 23Q5 21 3 7Q17 10 17 23 M23 23Q36 20 37 7Q23 10 23 23"/>
            <path d="M1 23Q20 27 39 23" stroke="#873c68" fill="none" stroke-width="1.6"/>
          </svg>Ornaments</strong>
          <span class="iris-total">${parents.length} hits · ${accepted.length} added</span>
        </div>
        <div class="iris-window">
          <div class="iris-roll" role="img" aria-label=${parents.length + ' main notes, ' + flams + ' flams and ' + (accepted.length - flams) + ' grace notes'}>
            <svg viewBox="0 0 360 126" preserveAspectRatio="none" aria-hidden="true">
              ${Array.from({ length: length + 1 }, (_, i) => svg`<path d=${'M' + x(i) + ' 8v110'} stroke="#ffe1ec" opacity=${i % 4 ? '.25' : '.46'} stroke-dasharray=${i % 4 ? '2 4' : 'none'} vector-effect="non-scaling-stroke"/>`)}
              ${[20, 41, 63, 85, 106].map(y => svg`<path d=${'M10 ' + y + 'h340'} stroke="#e2c4ed" opacity=".24" vector-effect="non-scaling-stroke"/>`)}
              ${tick >= 0 && tick < length ? svg`<path d=${'M' + x(tick) + ' 4v118'} stroke="#ffedf7" opacity=".9" stroke-width="1.8" vector-effect="non-scaling-stroke"/>` : null}
            </svg>
            ${parents.map(h => event(h, false))}
            ${accepted.map(h => event(h, true))}
          </div>
          <div class="iris-readout">
            <span>${parents.length ? 'Main ' + parents.length : 'No input'}</span>
            <span>◆ Flam ${flams}</span>
            <span>Grace ${accepted.length - flams}</span>
            <small>${compressed} shortened · ${skipped} skipped</small>
          </div>
        </div>
        <div class="iris-groups">
          ${['flam', 'grace'].map((key, i) => {
            const position = i ? p.place! : p.offset!
            const strength = i ? p.strength! : p.hit!
            const place = !position
              ? 'No offset'
              : !strength
                ? 'Velocity 0'
                : i && !p.chance
                  ? 'Chance 0%'
                  : Math.abs(position) + '% ' + (position < 0 ? 'before' : 'inside')
            return html`<button type="button" aria-pressed=${p[key] ? 'true' : 'false'} @click=${() => change({ [key]: p[key] ? 0 : 1 })}>
              <b>${i ? 'Grace' : 'Flam'} · ${p[key] ? 'On' : 'Off'}</b>
              <small>${place}</small>
            </button>`
          })}
        </div>
        <div class="iris-label">
          <b>Grace count · ${count}</b>
          <span>${p.grace ? path : 'Off'}</span>
        </div>
        <div class="iris-petals" role="group" aria-label="Set grace count">
          ${Array.from(
            { length: 8 },
            (_, i) => html`<button type="button"
            aria-label=${'Set grace count to ' + (i + 1)}
            aria-pressed=${p.grace && count === i + 1 ? 'true' : 'false'}
            @click=${() => change({ grace: 1, count: i + 1 })}>
            <svg viewBox="0 0 36 36" aria-hidden="true">
              ${Array.from(
                { length: i + 1 },
                (_, j) => svg`<path transform=${'rotate(' + (360 * j) / (i + 1) + ' 18 18)'}
                d="M18 15Q9 8 18 1Q27 8 18 15Z" fill="currentColor"/>`,
              )}
              <circle cx="18" cy="18" r="3" fill="#f4b35d" stroke="currentColor"/>
            </svg>${i + 1}
          </button>`,
          )}
        </div>
      </section>`
  },
}
