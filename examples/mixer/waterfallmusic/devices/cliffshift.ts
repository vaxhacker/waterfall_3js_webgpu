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

const dials = [
  range('shift', 'Shift', -128, 128, 7),
  range('stride', 'Button step', 1, 48, 12),
  choice('scale', 'Interval scale', modes),
  choice('tonic', 'Local key', names),
  range('floor', 'Lowest key', 0, 127, 36),
  range('span', 'Window width', 0, 127, 47, ' st'),
  choice('edge', 'At edges', ['Reject', 'Octave fold', 'Limit'], 1),
]
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n))

function settings(patch: Patch) {
  const p = normalize(patch)
  const bottom = p.floor!,
    top = Math.min(127, bottom + p.span!)
  const limit = p.scale ? 30 : 128
  const shift = clamp(p.shift!, -limit, limit)
  const stride = Math.min(p.stride!, p.scale ? 30 : 48)
  function pitch(note: number) {
    const target = move(note, shift, p.scale!, p.tonic!)
    if (target >= bottom && target <= top) return target
    if (p.edge === 0) return null
    if (p.edge === 2) return clamp(target, bottom, top)
    // Prefer the closest playable octave. If this pitch class is absent in a
    // narrow window use its nearest edge in the original direction.
    const folded = target < bottom ? bottom + pc(target - bottom) : top - pc(top - target)
    return folded >= bottom && folded <= top ? folded : clamp(target, bottom, top)
  }
  return { p, bottom, top, limit, shift, stride, pitch }
}

export const device: Device = {
  id: 'cliffshift',
  title: 'Cliff Shift',
  kind: 'transform',
  surface: '#261b22',
  accent: '#ffb777',
  help: 'Shift each note before checking the output window. Scales count up to 30 degrees. Octave fold keeps the pitch class where it fits, otherwise it uses the nearest edge.',
  dials,
  presets: [
    { name: 'Sandstone', patch: {} },
    { name: 'Low bridge', patch: { shift: -12, stride: 5, floor: 28, span: 31, edge: 2 } },
    { name: 'Chalk steps', patch: { shift: 2, stride: 2, scale: 2, tonic: 2, floor: 48, span: 36 } },
    { name: 'High pass', patch: { shift: 0, floor: 60, span: 67, edge: 0 } },
  ],
  process(patch, score) {
    const { pitch } = settings(patch)
    const notes: Hit[] = []
    for (const n of incoming(score)) {
      const note = pitch(n.note)
      if (note !== null) notes.push({ ...n, note })
    }
    return { notes }
  },
  face(frame) {
    const { html, svg, change, tick } = frame
    const { p, bottom, top, shift, stride, limit, pitch } = settings(frame.patch)
    const rows = incoming(frame).map(h => ({ ...h, out: pitch(h.note) }))
    const blocked = rows.filter(r => r.out === null).length
    const x = (n: number) => 8 + 4 * n
    const y = (n: number) => 146 - (n * 132) / 127
    const unit = p.scale ? 'deg' : 'st'
    const live = (frame.now?.() ?? tick) >= 0
    const active = live ? rows.filter(r => r.at <= tick && r.at + r.length > tick) : []
    const pressed = new Set(active.map(n => n.note))
    const last = active.at(-1)
    const noteName = (n: number) => names[pc(n)]! + (Math.floor(n / 12) - 1)
    const visible = (out: number | null) => (out === null ? 'Rejected' : noteName(out))
    const jump = (direction: number) => clamp(shift + direction * stride, -limit, limit)
    const value = (shift > 0 ? '+' : '') + shift + ' ' + unit
    const mask = Array.from({ length: 128 }, (_, n) => pitch(n))
    const bent = rows.filter(h => h.out !== null && h.out !== move(h.note, shift, p.scale!, p.tonic!)).length
    const edge = ['Reject', 'Octave fold', 'Limit'][p.edge!]!
    const scale = modes[p.scale!]! + (p.scale ? ' · ' + names[p.tonic!] : '')
    // Seven separate phosphor segments keep the mechanical display stable
    // across typefaces and widths. A leading unlit digit is intentional.
    const segments = [
      'M3 1h11l-2 2H5Z',
      'M15 2v11l-2-1V4Z',
      'M15 15v11l-2-2v-8Z',
      'M3 27l2-2h7l2 2Z',
      'M2 15l2 1v8l-2 2Z',
      'M2 2l2 2v8l-2 1Z',
      'M3 14l2-1h7l2 1-2 1H5Z',
    ]
    const numbers = [63, 6, 91, 79, 102, 109, 125, 7, 127, 111]
    const digits = String(Math.abs(shift))
      .padStart(3, ' ')
      .split('')
      .map((n, j) => {
        const bits = n === ' ' ? 0 : numbers[Number(n)]!
        return svg`<g transform=${'translate(' + (17 + 19 * j) + ' 0)'}>
        ${segments.map((d, i) => svg`<path d=${d} fill=${bits & (1 << i) ? '#ffbf68' : '#462922'}/>`)}
      </g>`
      })
    return html`<style>
      .unit[data-model="cliffshift"]{--cap:#895344;--rim:#ffd698;
        --dial-face:radial-gradient(circle at 50% 47%,#211c23 0 53%,#100d13 56%,transparent 58%),conic-gradient(#ae7155,#f9c69d,#773425,#efba8e,#914f3b)}
      .cliffshift-face,.cliffshift-face *{min-width:0;box-sizing:border-box}
      .cliffshift-face{container:cliff / inline-size;overflow-wrap:normal;border:1px solid #110e16;border-radius:5px;
        font:600 12px/1.3 system-ui,sans-serif;color:#ffe6cc;padding:clamp(6px,1.4cqi,13px);
        background:repeating-linear-gradient(0deg,#ffd9960d 0 1px,transparent 1px 3px),
          linear-gradient(110deg,#945440,#673126 11%,#4b272c 38%,#39212b 66%,#794333 92%,#542623);
        box-shadow:inset 0 2px 1px #ffcf9666,inset 0 -2px 1px #1e1317,0 2px 5px #08060f98}
      .cliffshift-face .cs-machine{display:grid;grid-template-columns:minmax(0,1fr) minmax(195px,23%);gap:clamp(7px,1.5cqi,16px)}
      .cliffshift-face .cs-crt,.cliffshift-face .cs-drive{border:1px solid #110b11;border-radius:5px;
        background:linear-gradient(#372731,#1f1922 68%,#251c25);
        box-shadow:0 1px 1px #ffcc865e,inset 1px 1px #ccb6a64d}
      .cliffshift-face .cs-crt{display:grid;align-content:space-between;gap:5px;padding:9px}
      .cliffshift-face .cs-line{display:flex;justify-content:space-between;flex-wrap:wrap;align-items:center;gap:3px 8px}
      .cliffshift-face .cs-line b{font:700 13px/1.3 ui-monospace,monospace;color:#ffc485}
      .cliffshift-face .cs-counter{font:700 12px/1.3 ui-monospace,monospace;color:#f5ddc9}
      .cliffshift-face .cs-counter[data-fault=true]{color:#ff9d8b}
      .cliffshift-face .cs-window{position:relative;border-radius:4px;isolation:isolate;
        border:1px solid #0b0a0e;box-shadow:0 1px #fbd0a439;
        background:linear-gradient(115deg,#1d0c1cd9,#4f1c17b5 62%,#170f20da),var(--cascade) 50% 40%/cover}
      .cliffshift-face .cs-window::before,.cliffshift-face .cs-window::after{content:"";inset:0;position:absolute;pointer-events:none}
      .cliffshift-face .cs-window::before{z-index:-1;background:repeating-linear-gradient(0deg,#10051438 0 1px,transparent 1px 3px);
        box-shadow:inset 0 3px 7px #100917,inset 0 -2px 5px #1c1111}
      .cliffshift-face .cs-window::after{background:linear-gradient(150deg,#fff3ca17,transparent 38% 86%,#ffeddb0e)}
      .cliffshift-face .cs-window svg{display:block;width:100%;height:clamp(155px,25cqi,224px)}
      .cliffshift-face .cs-axis{display:flex;justify-content:space-between;align-items:center;letter-spacing:.04em;
        color:#e5c6ba;font:700 11px/1.2 ui-monospace,monospace}
      .cliffshift-face .cs-lowline{padding-top:5px;border-top:1px solid #87625180}
      .cliffshift-face .cs-lowline span:last-child{color:#aaffef}
      .cliffshift-face .cs-drive{display:grid;align-content:space-between;gap:8px;padding:10px}
      .cliffshift-face .cs-title{display:flex;justify-content:space-between;align-items:center;gap:10px;
        font:800 11px/1.25 system-ui;text-transform:uppercase;color:#e3c6a3;letter-spacing:.14em}
      .cliffshift-face .cs-title::after{content:"";flex:1;min-width:14px;height:11px;
        background:repeating-linear-gradient(100deg,#0e0b10 0 3px,#655154 3px 4px,#2c202a 4px 6px);
        transform:skewX(-18deg);border-radius:2px}
      .cliffshift-face .cs-display{display:flex;align-items:center;justify-content:center;gap:7px;position:relative;
        padding:8px 7px;border:1px solid #08070b;border-radius:5px;box-shadow:inset 0 2px 7px #070309,0 1px #91745973;
        background:linear-gradient(170deg,#56343144,#321c21 40%,#160f12 41%),#160f12}
      .cliffshift-face .cs-display svg{width:min(77%,148px);height:auto;filter:drop-shadow(0 0 3px #ff702128)}
      .cliffshift-face .cs-display span{color:#ffcc84;text-transform:uppercase;font:700 12px ui-monospace,monospace;align-self:end}
      .cliffshift-face .cliffshift-strip{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;background:#100e16;
        border-radius:4px;padding:4px;box-shadow:0 1px #ffe5bf47,inset 0 1px 3px #0d0811}
      .cliffshift-face .cliffshift-strip button{position:relative;display:grid;align-content:center;justify-items:center;gap:4px;
        border-radius:3px;border:1px solid #17121d;cursor:pointer;touch-action:manipulation;min-height:60px;padding:5px 3px;
        font:800 18px/1.1 ui-monospace,monospace;color:#281516;text-shadow:0 1px #fff6c6ad;
        background:linear-gradient(#ffe3bb,#eeb681 22%,#dc925d 71%,#d5884c 81%,#fdd4a1 85%,#99502d 92%);
        box-shadow:inset 1px 1px 1px #ffe0ce,inset -1px -2px 1px #752f1c,0 2px 3px #08060c}
      .cliffshift-face .cliffshift-strip button::before{content:"";width:17px;height:7px;background:#623622;
        clip-path:polygon(0 0,100% 0,50% 100%)}
      .cliffshift-face .cliffshift-strip button:last-child::before{transform:rotate(180deg)}
      .cliffshift-face .cliffshift-strip button:hover:not(:disabled){filter:brightness(1.1)}
      .cliffshift-face .cliffshift-strip button:active:not(:disabled){transform:translateY(2px);
        background:linear-gradient(#a45332,#ec985f 18%,#f8bd89);box-shadow:inset 0 2px 3px #58292a}
      .cliffshift-face .cliffshift-strip button:disabled{opacity:.4;cursor:default;filter:grayscale(.8)}
      .cliffshift-face .cliffshift-strip button:focus-visible{outline:3px solid #73fff8;outline-offset:2px}
      .cliffshift-face .cs-probe{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-items:center;gap:1px;
        border:1px solid #120e15;border-radius:3px;background:#68464a;box-shadow:0 1px #dbb48a50}
      .cliffshift-face .cs-probe span{font:700 11px/1.3 ui-monospace,monospace;padding:7px 2px;text-align:center;
        background:#1b141d;color:#dcbfa9}
      .cliffshift-face .cs-probe b{display:block;color:#ffd899;font-size:14px;line-height:1.5}
      .cliffshift-face .cs-probe span:last-child b{color:#93ffda}
      .cliffshift-face .cs-probe span[data-reject=true] b{color:#ff9987;font-size:12px}
      @container cliff (max-width:592px){
        .cliffshift-face .cs-machine{grid-template-columns:minmax(0,1fr)}
        .cliffshift-face .cs-drive{grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:6px;align-items:stretch;padding:7px}
        .cliffshift-face .cs-title,.cliffshift-face .cs-probe{grid-column:1/-1}
        .cliffshift-face .cs-probe span{display:flex;gap:7px;justify-content:center;align-items:center;flex-wrap:wrap}
        .cliffshift-face .cs-display svg{width:72%}
      }
      @container cliff (max-width:322px){
        .cliffshift-face .cs-drive{grid-template-columns:minmax(0,1.1fr) minmax(0,.9fr)}
        .cliffshift-face .cliffshift-strip{gap:3px;padding:3px}
        .cliffshift-face .cliffshift-strip button{font-size:15px;min-height:48px}
        .cliffshift-face .cs-display{gap:4px;padding:4px}
        .cliffshift-face .cs-display span{font-size:11px}
        .cliffshift-face .cs-crt{padding:6px}
      }
    </style>
    <section class="cliffshift-face" aria-label="Pitch contour">
      <div class="cs-machine">
        <div class="cs-crt">
          <div class="cs-line">
            <b>Out ${bottom}–${top}</b>
            <span class="cs-counter" data-fault=${blocked > 0}>${rows.length - blocked} passed · ${blocked} rejected</span>
          </div>
          <div class="cs-window">
            <svg viewBox="0 0 524 178" preserveAspectRatio="none" role="img"
              aria-label="Input keys from left to right. Height shows the output key. Crosses mark rejected notes.">
              <rect x="6" y=${y(top) - 3} width="512" height=${y(bottom) - y(top) + 6} fill="#de6a2466"/>
              <path d=${'M6 ' + (y(top) - 3) + 'h512 M6 ' + (y(bottom) + 3) + 'h512'} stroke="#ffb570" opacity=".65"/>
              ${Array.from(
                { length: 11 },
                (_, i) => svg`<path d=${'M' + x(i * 12) + ' 7V151 M6 ' + y(i * 12) + 'H518'}
                stroke="#ffd7bd" stroke-width=".7" opacity=".23"/>`,
              )}
              <path d="M8 146L516 14" stroke="#fff5de" opacity=".65" stroke-dasharray="3 5"/>
              ${mask.map((out, n) => {
                const black = [1, 3, 6, 8, 10].includes(pc(n))
                return svg`<g transform=${'translate(' + x(n) + ' 0)'}>
                  <title>${noteName(n)} · ${visible(out)}</title>
                  ${
                    out === null
                      ? svg`<rect x="-1.5" width="3" y="147" height="3" fill="#ff7465"/>`
                      : svg`<path d=${'M0 149V' + y(out)} stroke="#ff993d" stroke-width="2.5" opacity=".32"/>
                  <rect x="-1.8" width="3.6" height="3" y=${y(out) - 1.5} fill="#ffd294"/>`
                  }
                  <rect x="-1.7" y="156" width="3.4" height=${black ? 10 : 17} rx=".45"
                    fill=${pressed.has(n) ? '#7fffe5' : black ? '#674947' : '#ffd6a8'} opacity=${pressed.has(n) ? 1 : 0.85}/>
                </g>`
              })}
              ${rows.map(h =>
                h.out === null
                  ? svg`<path transform=${'translate(' + x(h.note) + ' 148)'} d="M-4 -4l8 8m-8 0l8 -8" stroke="#ff6757" stroke-width="2"/>`
                  : svg`<rect x=${x(h.note) - 2.3} y=${y(h.out) - 2.3} width="4.6" height="4.6" fill="#fff9d6"/>`,
              )}
              ${active.map(
                h => svg`<g transform=${'translate(' + x(h.note) + ' ' + (h.out === null ? 148 : y(h.out)) + ')'}>
                <path d="M-7 -3v-4h4 M3 -7h4v4 M7 3v4h-4 M-3 7h-4v-4"
                  stroke="#6bffe9" stroke-width="2.5" fill="none"/>
              </g>`,
              )}
            </svg>
          </div>
          <div class="cs-axis"><span>INPUT 0</span><span>32</span><span>64</span><span>96</span><span>127</span></div>
          <div class="cs-line cs-lowline"><span>${scale}</span><span>${edge}${p.edge ? ' · ' + bent : ''}</span></div>
        </div>
        <div class="cs-drive">
          <div class="cs-title">Pitch shift</div>
          <div class="cs-display" role="img" aria-label=${value}>
            <svg viewBox="0 0 74 28" aria-hidden="true">
              <path d="M2 14h12" stroke=${shift ? '#ffbf68' : '#462922'} stroke-width="2.3"/>
              <path d="M8 8v12" stroke=${shift > 0 ? '#ffbf68' : '#462922'} stroke-width="2.3"/>
              ${digits}
            </svg>
            <span>${unit}</span>
          </div>
          <div class="cliffshift-strip">
            ${[-1, 1].map(
              direction => html`<button type="button"
              aria-label=${(direction === 1 ? 'Raise' : 'Lower') + ' by ' + stride + ' ' + unit}
              title=${'Set shift to ' + jump(direction) + ' ' + unit}
              ?disabled=${shift === direction * limit} @click=${() => change({ shift: jump(direction) })}>
                ${direction === 1 ? '+' : '−'}${stride}</button>`,
            )}
          </div>
          <div class="cs-probe" aria-label="Current note">
            <span>IN<b>${last ? noteName(last.note) : '—'}</b></span>
            <span data-reject=${last?.out === null}>OUT<b>${last ? visible(last.out) : '—'}</b></span>
          </div>
        </div>
      </div>
    </section>`
  },
}
