import type { Device, Dial, Face, Hit, Patch, Score } from '@waterfallmusic/sdk/devices/types'

const strides = [0.125, 0.25, 1 / 3, 0.5, 2 / 3, 1, 1.5, 2, 3, 4]
const scales = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
  [0, 2, 4, 5, 7, 9, 11],
  [0, 2, 3, 5, 7, 8, 10],
  [0, 2, 3, 5, 7, 9, 10],
  [0, 2, 4, 7, 9],
  [0, 3, 5, 7, 10],
]
function menu(key: string, label: string, choices: string[], value: number): Dial {
  return { key, label, choices, value, min: 0, max: choices.length - 1, step: 1 }
}
function percent(key: string, label: string, value: number): Dial {
  return { key, label, min: 0, max: 100, step: 1, value, unit: '%' }
}
const dials: Dial[] = [
  { key: 'spread', label: 'Reach', min: 0, max: 24, step: 1, value: 4 },
  menu(
    'scale',
    'Reach unit',
    ['Semitones', 'Major degrees', 'Minor degrees', 'Dorian degrees', 'Major pentatonic', 'Minor pentatonic'],
    0,
  ),
  menu('tonic', 'Scale tonic', ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'], 0),
  percent('density', 'Fill', 66),
  menu(
    'rate',
    'Stitch length',
    [
      '1/128',
      '1/64',
      '1/32 triplet',
      '1/32',
      '1/16 triplet',
      '1/16',
      'Dotted 1/16',
      '1/8',
      'Dotted 1/8',
      '1/4',
    ],
    3,
  ),
  percent('tie', 'Tie chance', 12),
  percent('pull', 'Pull to next note', 65),
  percent('strength', 'Velocity share', 76),
  { key: 'seed', label: 'Thread seed', min: 1, max: 999, step: 1, value: 176 },
]

function noise(seed: number, slot: number, stream: number) {
  let h = Math.imul(seed, 0x9e3779b1) ^ Math.imul(slot + 1, 0x85ebca6b) ^ Math.imul(stream, 0xc2b2ae35)
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d)
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

// The left endpoint stays available even when it falls outside the chosen scale.
function pitches(p: Patch, from: number) {
  const scale = scales[p.scale!]!
  const keys = [from]
  for (const sign of [-1, 1]) {
    let remaining = p.spread!
    for (let note = from + sign; remaining > 0 && note >= 0 && note <= 127; note += sign) {
      if (scale.includes((note - p.tonic! + 12) % 12)) {
        keys.push(note)
        remaining--
      }
    }
  }
  return keys.sort((a, b) => a - b)
}

interface Space {
  from: Hit
  to: Hit
  start: number
  stop: number
}
function weave(p: Patch, s: Score) {
  const anchors = s.notes
    .slice(0, 512)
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
    .map(h => ({ ...h, length: Math.min((s.until ?? s.length) - h.at, h.length) }))
    .sort((a, b) => a.at - b.at || a.note - b.note)
  const gaps: Space[] = []
  let last: Hit | undefined
  // A sustained key occupies the opening of this bar without a new attack.
  let stop = 0
  for (const h of s.held ?? []) {
    if (h.at + h.length > stop) {
      stop = h.at + h.length
      last = h
    }
  }
  // A gap opens at the end of the entire occupied span, including notes
  // held beneath shorter chord members. No material before or after the anchors.
  for (const h of anchors) {
    if (last && h.at - stop > 1e-9) gaps.push({ from: last, to: h, start: stop, stop: h.at })
    if (h.at + h.length > stop) {
      stop = h.at + h.length
      last = h
    }
  }
  const inserts: Hit[] = []
  const rate = strides[p.rate!]!
  for (const g of gaps) {
    if (!p.density || !p.strength || anchors.length + inserts.length >= 512) break
    const size = g.stop - g.start
    const cells = Math.max(1, Math.ceil(size / rate - 1e-10))
    const seed = p.seed! ^ Math.round(g.start * 960) ^ Math.imul(g.from.note, 213)
    // Independent streams keep the chosen positions stable while changing ties or pitch.
    const slots = Array.from({ length: cells }, (_, i) => i)
      .sort((a, b) => noise(seed, a, 1) - noise(seed, b, 1))
      .slice(0, Math.round(cells * p.density! * 0.01))
      .sort((a, b) => a - b)
    const keys = pitches(p, g.from.note)
    let held: Hit | undefined
    for (const i of slots) {
      const at = g.start + i * rate
      const end = Math.min(g.stop, g.start + (i + 1) * rate)
      if (!(end > at)) continue
      if (!held) {
        if (anchors.length + inserts.length >= 512) break
        const phase = (i + 1) / (cells + 1)
        const target = g.from.note + (g.to.note - g.from.note) * phase
        let closest = 0
        for (let k = 1; k < keys.length; k++)
          if (Math.abs(keys[k]! - target) < Math.abs(keys[closest]! - target)) closest = k
        const random = noise(seed, i, 2) * (keys.length - 1)
        const key = Math.round(random + (closest - random) * p.pull! * 0.01)
        const velocity = g.from.velocity + (g.to.velocity - g.from.velocity) * phase
        held = {
          at,
          note: keys[key]!,
          length: end - at,
          velocity: Math.max(1, Math.min(127, Math.round(velocity * p.strength! * 0.01))),
        }
        inserts.push(held)
      }
      // A successful tie bridges skipped cells and absorbs the next stitch.
      if (noise(seed, i, 3) < p.tie! * 0.01) held.length = g.stop - held.at
      else {
        held.length = end - held.at
        held = undefined
      }
    }
  }
  return { anchors, gaps, inserts }
}

function face(s: Face) {
  const { html, svg, patch: p, change } = s
  const { anchors, gaps, inserts } = weave(p, s)
  const x = (at: number) => 10 + (400 * at) / s.length
  const pitches = [...anchors, ...inserts].map(h => h.note)
  const low = Math.min(...pitches),
    high = Math.max(...pitches)
  const y = (n: number) => (high === low ? 55 : 90 - ((n - low) * 68) / (high - low))
  const lane = (h: Hit, thread: boolean) => {
    const a = x(h.at),
      b = y(h.note)
    const width = Math.max(1, (400 * h.length) / s.length)
    const held = s.tick >= h.at && s.tick < h.at + h.length
    const ink = held ? '#fff2b9' : thread ? '#89fff7' : '#ffb39d'
    return svg`<g>
      <path d=${'M' + a + ' ' + b + 'h' + width} fill="none" stroke="#06161f" stroke-linecap="round" stroke-width=${thread ? 7 : 12}/>
      <rect x=${a} y=${b - (thread ? 2.5 : 4.5)} width=${width} height=${thread ? 5 : 9} rx=${thread ? 1 : 3} fill=${ink}/>
      ${
        thread
          ? svg`<path d=${'M' + a + ' ' + (b - 4) + 'l3 4-3 4-3-4Z'} fill=${ink} stroke="#154457" stroke-width="1"/>`
          : svg`<circle cx=${a} cy=${b} r="3.4" fill="#2e1f31" stroke=${ink} stroke-width="2"/>`
      }
    </g>`
  }
  function bobbin(reverse: boolean) {
    const advance = s.tick >= 0 ? (360 * s.tick) / s.length : 0
    const ink = reverse ? '#65e8ed' : '#ffad99'
    return html`<svg viewBox="0 0 108 108" class="sp-reel" aria-hidden="true">
      <circle cx="54" cy="54" r="52" fill="#082e38" stroke="#73bdb4" stroke-width="2"/>
      <circle cx="54" cy="54" r="47" fill="#13272d" stroke="#03191c" stroke-width="3"/>
      ${Array.from(
        { length: 6 },
        (_, i) => svg`<circle cx="54" cy="54" r=${44 - i * 1.8}
        fill="none" stroke=${ink} stroke-opacity=${i % 2 ? 0.5 : 1} stroke-width="1.5"/>`,
      )}
      <g transform=${'rotate(' + (reverse ? -advance : advance) + ' 54 54)'}>
        <circle cx="54" cy="54" r="35" fill="#95b9b5" stroke="#202c34" stroke-width="2"/>
        <circle cx="54" cy="54" r="33" fill="none" stroke="#daeee6"/>
        ${[0, 60, 120, 180, 240, 300].map(
          a => svg`<g transform=${'rotate(' + a + ' 54 54)'}>
          <ellipse cx="54" cy="31" rx="8.2" ry="7.5" fill="#17292d" stroke="#d9eee6" stroke-width="1"/>
          <path d="M47 32Q54 25 61 32" stroke=${ink} fill="none" stroke-width="2"/>
          <path d="M64 26L60 37" stroke="#4c7c7b" stroke-width="1.8"/>
        </g>`,
        )}
        <circle cx="54" cy="54" r="13" fill="#2f5359" stroke="#f3e8c9" stroke-width="1.5"/>
        <path d="M48 49L56 46L62 53L57 61L48 59Z" fill="#dbd8bc" stroke="#0a2426" stroke-width="2"/>
        <circle cx="54" cy="54" r="3" fill="#425352"/>
      </g>
      <path d="M13 47A43 43 0 0 1 75 17" fill="none" stroke="white" stroke-opacity=".5" stroke-width="2"/>
    </svg>`
  }
  return html`
 <style>
 .stitchpool-lace{
   container-type:inline-size;min-width:0;padding:clamp(9px,1.7cqi,15px);border-radius:18px 18px 12px 12px;
   color:#faefd7;font:700 12px/1.24 Arial,sans-serif;border:1px solid #021e27;
   background:linear-gradient(168deg,#d0f2e829 25%,transparent 25.3%),
    linear-gradient(95deg,#16474d,#267274 22%,#10474d 65%,#1f6769 95%,#08404b);
   box-shadow:inset 0 2px 1px #bbe4d9,inset 0 0 2px 3px #d7ffef24,inset 0 -4px 2px #09272c,0 3px 2px #02161c
 }
 .stitchpool-lace .stitchpool-key{display:flex;align-items:center;justify-content:space-around;
   flex-wrap:wrap;gap:4px;padding:4px 2px 8px;font-size:12px;color:#ffdec7;text-shadow:0 1px #012123}
 .stitchpool-lace .stitchpool-key span{display:flex;align-items:center;gap:6px}
 .stitchpool-lace .stitchpool-key strong{font:700 clamp(18px,2.8cqi,25px)/1 monospace;
   font-variant-numeric:tabular-nums;color:#ffbc9d;letter-spacing:.03em}
 .stitchpool-lace .stitchpool-key span:nth-child(2) strong{color:#f5f6d2}
 .stitchpool-lace .stitchpool-key span:last-child strong{color:#78fff2}
 .stitchpool-lace .stitchpool-key i{width:13px;height:13px;border-radius:50%;background:#15363a;
   border:2px solid #ffb796;box-shadow:0 1px 2px #0d1f24}
 .stitchpool-lace .stitchpool-key span:last-child i{border-radius:1px;border:1px solid #0e323c;background:#8dfff8;transform:rotate(45deg)}
 .stitchpool-lace .sp-machine{display:grid;grid-template-columns:min(13%,106px) minmax(0,1fr) min(13%,106px);
   gap:clamp(5px,1.2cqi,12px);align-items:center;
   background:radial-gradient(#081f29 1px,transparent 1.4px) 0 0/5px 5px,linear-gradient(#1d4650,#0e3039);
   border-radius:10px;box-shadow:inset 0 2px 4px #02151a,0 1px #9dddcb;
   border:1px solid #0d2832;padding:clamp(6px,1.15cqi,11px)}
 .stitchpool-lace .sp-reel{display:block;width:100%;filter:drop-shadow(0 3px 2px #02171e)}
 .stitchpool-lace .sp-screen{position:relative;overflow:hidden;isolation:isolate;min-width:0;
   border-radius:8px;border:2px solid #10272c;
   box-shadow:inset 0 0 9px 2px #00141f,0 1px 1px #c1eddb;
   background:linear-gradient(#082938aa,#0c213894 56%,#09141ec9),var(--cascade) center 50%/cover no-repeat,#0a2331}
 .stitchpool-lace .sp-screen:before{content:"";pointer-events:none;position:absolute;inset:0;z-index:-1;
   background:repeating-linear-gradient(0deg,transparent 0 5px,#8dd6d81a 5px 6px),
     linear-gradient(170deg,#edffff14 30%,transparent 30.5%)}
 .stitchpool-lace .stitchpool-chart{display:block;width:100%;height:clamp(130px,21cqi,183px)}
 .stitchpool-lace .sp-empty{position:absolute;bottom:4px;left:4px;width:fit-content;
   background:#072327e1;color:#e4fffd;font:700 11px/1.2 monospace;padding:4px 6px}
 .stitchpool-lace .sp-seam{display:flex;align-items:center;gap:7px;font:700 11px/1.2 monospace;
   padding:10px 0 6px;color:#eff9e6}
 .stitchpool-lace .sp-seam:before,.stitchpool-lace .sp-seam:after{content:"";flex:1;height:3px;
   background:repeating-linear-gradient(114deg,#9ed7ce 0 5px,transparent 5px 10px);
   filter:drop-shadow(0 1px #031d20)}
 .stitchpool-lace .stitchpool-actions{display:grid;grid-template-columns:repeat(4,minmax(0,1fr)) minmax(88px,1.28fr);
   gap:6px;margin-bottom:3px}
 .stitchpool-lace .stitchpool-actions button{min-width:0;min-height:56px;display:grid;align-items:center;justify-items:center;
   gap:3px;border-radius:8px 8px 14px 14px;border:1px solid #0f1c1b;padding:5px 4px 8px;
   color:#0d3537;cursor:pointer;font:bold 13px/1.15 Arial,sans-serif;white-space:normal;
   background:linear-gradient(#fffce9,#dddec2 44%,#c6cfb4 45%,#f7f1da);
   box-shadow:0 2px 2px #072528,inset 0 1px #fff,inset 0 -4px #9e9a82;touch-action:manipulation}
 .stitchpool-lace .stitchpool-actions button[aria-pressed=true]{color:#052122;background:linear-gradient(#81fff2,#49d6d4 47%,#8efdec);
   box-shadow:inset 0 3px 4px #157170,inset 0 -3px 1px #057a77,0 0 7px #70fff784}
 .stitchpool-lace .stitchpool-actions button:last-child{background:linear-gradient(#ffd8c3,#f6af93 45%,#ed9f8a 45%,#ffd1b6);
   color:#4a1d20;box-shadow:0 2px 2px #132d31,inset 0 1px #fff8,inset 0 -4px #b26454}
 .stitchpool-lace .stitchpool-actions button:last-child b{display:block;background:#301d22;color:#ffba9e;
   text-shadow:0 0 4px #faac7688;padding:2px 8px;border-radius:4px;font:bold 15px/1.1 monospace}
 .stitchpool-lace .stitchpool-actions button svg{width:100%;max-width:91px;height:16px}
 .stitchpool-lace .stitchpool-actions button:hover{filter:brightness(1.1)}
 .stitchpool-lace .stitchpool-actions button:focus-visible{outline:3px solid #fff;outline-offset:1px}
 @container (width < 555px) {
   .stitchpool-lace .stitchpool-actions{grid-template-columns:repeat(4,minmax(0,1fr))}
   .stitchpool-lace .stitchpool-actions button:last-child{display:flex;grid-column:1/-1;justify-content:center;
     align-items:center;gap:12px;min-height:44px}
   .stitchpool-lace .stitchpool-actions button{font-size:12px}
   .stitchpool-lace .stitchpool-key span{flex-direction:column;gap:2px}
   .stitchpool-lace .stitchpool-key span i{display:none}
   .stitchpool-lace .sp-machine{grid-template-columns:44px 1fr 44px;gap:0;padding:4px}
   .stitchpool-lace .sp-screen{grid-column:1/-1;grid-row:2}
   .stitchpool-lace .sp-reel{margin-bottom:4px}
   .stitchpool-lace .sp-reel:last-child{grid-row:1;grid-column:3}
   .stitchpool-lace .sp-machine:before{content:"";grid-row:1;grid-column:2;height:5px;
     background:linear-gradient(#ffb19b 0 1px,transparent 1px 4px,#89fff3 4px)}
 }
 </style>
 <div class="stitchpool-lace">
  <div class="stitchpool-key">
    <span><i></i><strong>${anchors.length}</strong> anchors</span>
    <span><strong>${gaps.length}</strong> gaps</span>
    <span><i></i><strong>${inserts.length}</strong> stitches</span>
  </div>
  <div class="sp-machine">
   ${bobbin(false)}
   <div class="sp-screen">
   <svg class="stitchpool-chart" viewBox="0 0 420 110" preserveAspectRatio="none" role="img" aria-label="Original notes with round pins and gap fills with diamond pins">
    ${Array.from(
      { length: s.length + 1 },
      (_, i) => svg`<line x1=${x(i)} x2=${x(i)} y1="10" y2="100"
      stroke="#b7f4f5" stroke-opacity=${i % 4 === 0 ? 0.46 : 0.21} stroke-dasharray="2 3" vector-effect="non-scaling-stroke"/>`,
    )}
    ${gaps.map(g => {
      const a = x(g.start),
        b = x(g.stop),
        u = y(g.from.note),
        v = y(g.to.note),
        m = (a + b) * 0.5
      return svg`<rect x=${a} width=${b - a} y="7" height="96" rx="3" fill="#8bfffc" opacity=".09"/>
        <path d=${'M' + a + ' ' + u + ' Q' + m + ' ' + (Math.min(u, v) - 18) + ' ' + b + ' ' + v} fill="none" stroke="#95f7f6" stroke-width="1.4" stroke-dasharray="3 3" vector-effect="non-scaling-stroke"/>`
    })}
    ${anchors.map(h => lane(h, false))}
    ${inserts.map(h => lane(h, true))}
    ${s.tick >= 0 && s.tick < s.length ? svg`<line x1=${x(s.tick)} x2=${x(s.tick)} y1="6" y2="104" stroke="#fff6c9" stroke-width="1.7" vector-effect="non-scaling-stroke"/>` : null}
   </svg>
   ${!gaps.length ? html`<span class="sp-empty">No space between notes</span>` : null}
   </div>
   ${bobbin(true)}
  </div>
  <div class="sp-seam">FILL ${p.density}%</div>
  <div class="stitchpool-actions">
   ${[0, 33, 66, 100].map(
     (
       v,
       i,
     ) => html`<button type="button" aria-label=${'Fill ' + v + '%'} aria-pressed=${String(p.density === v)} @click=${() => change({ density: v })}>
     <svg viewBox="0 0 65 16" aria-hidden="true">
       ${Array.from(
         { length: 6 },
         (_, j) => svg`<g transform=${'translate(' + (j * 10 + 6) + ' 8)'}>
         <circle r="2.5" fill="#102a30"/>
         ${j % 3 < i ? svg`<path d="M-2 4L3 -4" stroke="#00726b" stroke-width="3" stroke-linecap="round"/>` : null}
       </g>`,
       )}
     </svg>${v}%
   </button>`,
   )}
   <button type="button" @click=${() => change({ seed: (p.seed! % 999) + 1 })}>
     <b>${String(p.seed).padStart(3, '0')}</b>New seed
   </button>
  </div>
 </div>`
}

export const device: Device = {
  id: 'stitchpool',
  title: 'Stitch Pool',
  kind: 'transform',
  surface: '#112532',
  accent: '#75e7f2',
  help: 'Add notes in the space between held groups. Reach limits their distance from the last released pitch. Ties join stitches and can sustain to the next anchor.',
  dials,
  face,
  process(p, s) {
    const { anchors, inserts } = weave(p, s)
    return { notes: [...anchors, ...inserts].sort((a, b) => a.at - b.at) }
  },
  presets: [
    { name: 'Shallow ford', patch: { spread: 4, density: 66, pull: 65 } },
    {
      name: 'Needlework',
      patch: { spread: 7, scale: 3, rate: 1, pull: 87, tie: 0, density: 100, strength: 52 },
    },
    {
      name: 'Long cast',
      patch: { spread: 3, scale: 5, rate: 5, pull: 95, tie: 85, density: 74, strength: 81 },
    },
    { name: 'Skipping light', patch: { spread: 12, rate: 2, pull: 12, tie: 7, density: 48, seed: 541 } },
  ],
}
