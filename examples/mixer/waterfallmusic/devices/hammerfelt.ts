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
// Use independent streams for decisions and values. Editing one parameter
// preserves the other draws, including identical pitches at the same time.
function draw(seed: number, index: number, salt: number) {
  let n = Math.imul(index + 1, 0x9e3779b1) ^ Math.imul(seed + 1, 0x85ebca77) ^ salt
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d)
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}

// A paired source may supply an explicit key-up velocity. Absence is distinct
// from a real zero. Ordinary attack-only scores never acquire synthetic values.
type Stroke = Hit & { releaseVelocity?: number }
const dials = [
  choice('mode', 'Response', ['Clip', 'Gate', 'Fixed']),
  range('low', 'Input floor', 1, 127, 1),
  range('high', 'Input ceiling', 1, 127, 127),
  range('soft', 'Soft output', 1, 127, 28),
  range('hard', 'Hard output', 1, 127, 116),
  range('drive', 'Drive', -100, 100, 12, '%'),
  range('contrast', 'Contrast', -100, 100, -20, '%'),
  range('scatter', 'Scatter', 0, 100, 8, '%'),
  range('seed', 'Seed', 0, 65535, 563),
  choice('edge', 'Apply to', ['Attack', 'Release', 'Both']),
]

function response(p: Patch) {
  const lo = Math.min(p.low!, p.high!)
  const hi = Math.max(p.low!, p.high!)
  const start = p.soft!,
    end = p.hard!
  const floor = Math.min(start, end),
    ceiling = Math.max(start, end)
  const spread = (Math.abs(end - start) * p.scatter!) / 100
  const power = 2 ** (-p.drive! / 50)
  const shape = 2 ** (-p.contrast! / 50)
  function curve(v: number) {
    const t = lo === hi ? Number(v >= lo) : Math.max(0, Math.min(1, (v - lo) / (hi - lo)))
    const bipolar = 2 * t ** power - 1
    return start + (end - start) * (0.5 + 0.5 * Math.sign(bipolar) * Math.abs(bipolar) ** shape)
  }
  function bounds(v: number) {
    const base = curve(v)
    return [Math.max(floor, base - spread), Math.min(ceiling, base + spread)] as const
  }
  function value(v: number, i: number, isRelease: boolean) {
    if (p.mode === 2) return end
    if (p.mode === 1 && (v < lo || v > hi)) return isRelease ? v : null
    const [a, b] = bounds(v)
    return Math.round(a + (b - a) * draw(p.seed!, i, isRelease ? 733 : 529))
  }
  return { lo, hi, curve, bounds, value }
}
function strokes(score: Score, p: Patch) {
  const model = response(p)
  const hits: Stroke[] = incoming(score)
  return hits.map((h, i) => {
    const velocity = p.edge === 1 ? h.velocity : model.value(h.velocity, i, false)
    if (velocity === null) return { original: h, hit: null }
    const hit = { ...h, velocity }
    if (
      p.edge !== 0 &&
      h.releaseVelocity !== undefined &&
      Number.isInteger(h.releaseVelocity) &&
      h.releaseVelocity >= 0 &&
      h.releaseVelocity <= 127
    ) {
      hit.releaseVelocity = model.value(h.releaseVelocity, i, true) ?? h.releaseVelocity
    }
    return { original: h, hit }
  })
}
const curves = [
  { name: 'Even', drive: 0, contrast: 0 },
  { name: 'Lift', drive: 48, contrast: -14 },
  { name: 'Velvet', drive: -45, contrast: -20 },
  { name: 'Split', drive: 0, contrast: 62 },
].map(c => {
  const { curve } = response({
    soft: 1,
    hard: 127,
    low: 1,
    high: 127,
    scatter: 0,
    drive: c.drive,
    contrast: c.contrast,
  })
  const points = Array.from(
    { length: 21 },
    (_, i) => i + 1 + ',' + (17 - (16 * curve(1 + (i * 126) / 20)) / 127),
  ).join(' ')
  return { ...c, points }
})
export const device: Device = {
  id: 'hammerfelt',
  title: 'Hammer Felt',
  kind: 'transform',
  accent: '#ffbdc0',
  surface: '#321e2c',
  help: 'Shape the force of each strike. Gate drops quiet or loud outliers as complete notes. Release shaping requires a source with key-up velocity.',
  dials,
  presets: [
    { name: 'Rosewood', patch: {} },
    { name: 'Practice felt', patch: { soft: 17, hard: 87, drive: -24, contrast: -32, scatter: 0 } },
    {
      name: 'Polished steel',
      patch: { soft: 45, hard: 127, drive: 42, contrast: 31, scatter: 5, seed: 139 },
    },
    {
      name: 'Accent sieve',
      patch: { mode: 1, low: 83, soft: 79, hard: 125, drive: 0, contrast: 0, scatter: 0 },
    },
    { name: 'Level touch', patch: { mode: 2, hard: 92 } },
    { name: 'Open action', patch: { soft: 1, hard: 127, drive: 0, contrast: 0, scatter: 0 } },
  ],
  process(patch, score) {
    const notes: Stroke[] = []
    for (const row of strokes(score, normalize(patch))) if (row.hit) notes.push(row.hit)
    return { notes }
  },
  face(frame) {
    const { html, svg, change, tick } = frame
    const p = normalize(frame.patch)
    const rows = strokes(frame, p)
    const rejected = rows.filter(x => !x.hit).length
    const release = p.edge === 1
    const validRelease = (v?: number): v is number =>
      v !== undefined && Number.isInteger(v) && v >= 0 && v <= 127
    const hasRelease = rows.some(r => validRelease(r.original.releaseVelocity))
    const { lo, hi, curve, bounds } = response(p)
    const low = p.mode === 1 ? lo : release ? 0 : 1
    const high = p.mode === 1 ? hi : 127
    const x = (v: number) => 12 + v * 2
    const y = (v: number) => 138 - v
    const trace = Array.from({ length: high - low + 1 }, (_, i) => i + low)
    const points = (f: (v: number) => number) => trace.map(v => x(v) + ',' + y(f(v)))
    const band = points(v => bounds(v)[0])
      .concat(points(v => bounds(v)[1]).reverse())
      .join(' ')
    const curveLine = points(v => (p.mode === 2 ? p.hard! : curve(v))).join(' ')
    const selection = curves.find(c => c.drive === p.drive && c.contrast === p.contrast)
    const running = (frame.now?.() ?? tick) >= 0
    const current = rows.findLast(
      ({ original }) => running && original.at <= tick && original.at + original.length > tick,
    )
    const input = release ? current?.original.releaseVelocity : current?.original.velocity
    const output = release ? current?.hit?.releaseVelocity : current?.hit?.velocity
    const strike = validRelease(output) ? output : 0
    const marks = rows.map(({ original, hit }) => {
      const hot = running && original.at <= tick && original.at + original.length > tick
      const a = original.releaseVelocity,
        b = hit?.releaseVelocity
      return svg`<g>
        ${
          release
            ? null
            : hit
              ? svg`<circle cx=${x(original.velocity)} cy=${y(hit.velocity)} r=${hot ? 4 : 2.2}
                  stroke="#231422" fill=${hot ? '#fffbe5' : '#ffa78c'}/>`
              : svg`<path d="M-2.3 -2.3L2.3 2.3M-2.3 2.3L2.3 -2.3" stroke="#ff849c" stroke-width="1.7"
                  transform=${'translate(' + x(original.velocity) + ' 143)'}/>`
        }
        ${
          p.edge && validRelease(a) && validRelease(b)
            ? svg`<g transform=${'translate(' + x(a) + ' ' + y(b) + ')'}>
              <path d="M0 -3.3L3.3 0L0 3.3L-3.3 0Z" stroke="#0d201f" fill=${hot ? '#ffffff' : '#9cf1ee'}/>
            </g>`
            : null
        }
      </g>`
    })
    const title = p.mode === 2 ? 'Fixed' : (selection?.name ?? 'Custom')
    return html`<style>
      .unit[data-model="hammerfelt"] .hammerfelt-face {
        container-type:inline-size;display:block;
        min-width:0;color:#ffe8d5;
        padding:clamp(7px,1.35cqi,14px);
        border:1px solid #190d12;border-radius:13px;
        background:
          repeating-linear-gradient(174deg,transparent 0 4px,#250d0b1f 5px 6px,transparent 8px 14px),
          repeating-linear-gradient(4deg,#ffb05b09 0 1px,transparent 2px 5px),
          radial-gradient(ellipse at 70% 100%,#70382922,#1b070a66),
          linear-gradient(164deg,#b87751,#6f342d 12%,#491e21 37%,#843e35 81%,#522624);
        box-shadow:inset 0 2px #deb08c99,inset 0 -3px 4px #260d0e,0 3px 6px #0008;
        font:650 12px/1.25 system-ui,sans-serif;
      }
      .hammerfelt-face * {box-sizing:border-box;min-width:0}
      .hf-head {
        display:flex;gap:6px 16px;align-items:center;justify-content:space-between;
        flex-wrap:wrap;padding:0 3px 7px;text-shadow:0 1px 2px #2c1319
      }
      .hf-head strong {font:italic bold 21px/1.1 Georgia,serif;color:#ffddac}
      .hf-head span {font:600 12px/1.1 ui-monospace,monospace;color:#fff0dc}
      .hf-head i {
        flex:1;min-width:20px;display:block;height:5px;
        border-block:1px solid #cf9b5e;
        box-shadow:inset 0 -1px #2c1319,0 1px #2c1319
      }
      .hf-work {display:grid;grid-template-columns:27% minmax(0,1fr) 110px;gap:10px}
      .hf-action,.hf-display {
        display:grid;grid-template-rows:1fr auto;
        padding:4px;border-radius:7px;
        background:linear-gradient(#9e815e,#5b3d32 5%,#27171f 42%,#3d2425 96%,#a68868);
        border:1px solid #210e18;
        box-shadow:0 1px #efc38855,0 -1px 2px #2c1013
      }
      .hf-action {
        background:
          linear-gradient(110deg,#170c1499,#311b1e88),var(--cascade) center 62% / cover;
        box-shadow:inset 0 0 18px #1b0d10,0 1px #efc38866;
        padding-bottom:0;
      }
      .hf-action svg {display:block;margin:auto;width:100%;height:clamp(136px,19cqi,205px);filter:drop-shadow(0 2px 1px #150c11a6)}
      .hf-cell {
        font:700 12px/1.2 monospace;
        display:flex;gap:6px;align-items:center;justify-content:space-between;
        flex-wrap:wrap;
        margin:0 -4px;padding:6px;
        background:linear-gradient(#190e10,#341821);
        color:#ffe8af;text-shadow:0 0 5px #ffc46a80;border-radius:0 0 6px 6px;
      }
      .hf-cell b {font-size:16px;font-weight:600}
      .hf-display {color:#f6d6a6}
      .hf-plot {
        position:relative;overflow:hidden;border-radius:5px;
        background:
          linear-gradient(132deg,#ffd7dc14,transparent 35% 68%,#fff1 68.2% 78%,transparent 78.3%),
          repeating-linear-gradient(0deg,#0002 0 1px,transparent 1px 4px),
          radial-gradient(ellipse at 50% 55%,#422633,#1c121e);
        box-shadow:inset 0 2px 9px #140e11,0 1px #def1ff3f
      }
      .hf-plot svg {display:block;width:100%;height:100%;min-height:168px}
      .hf-curve {filter:drop-shadow(0 0 3px #f7b45f9e)}
      .hf-scale {display:flex;gap:4px;flex-wrap:wrap;justify-content:space-between;padding:6px 4px 2px;font:600 11px/1.25 monospace}
      .hf-cell,.hf-head span,.hf-scale {font-variant-numeric:tabular-nums}
      .hf-keys {display:grid;gap:4px;padding:4px;border-radius:5px;background:#1f1017;box-shadow:0 1px #ebac6970,inset 1px 1px 4px #000c}
      .hf-keys button {
        position:relative;display:flex;gap:6px;justify-content:center;align-items:center;
        padding:6px 3px 9px;min-height:44px;
        font:700 13px/1.1 Georgia,serif;color:#492623;
        background:
          repeating-linear-gradient(93deg,#ffffff1a 0 1px,transparent 1px 4px),
          linear-gradient(170deg,#e1c9b1,#fff7de 25%,#f6ebd0 76%,#d9c6aa);
        border:1px solid #08060b;border-radius:4px 4px 6px 6px;
        cursor:pointer;touch-action:manipulation;
        box-shadow:inset 0 2px #fff9f1,inset 0 -5px 1px #937b6e,0 3px 3px #0008;
      }
      .hf-keys button::after {
        content:"";display:block;position:absolute;bottom:6px;left:14%;right:14%;height:2px;
        border-bottom:1px solid #fff5;box-shadow:inset 0 1px #6448384a
      }
      .hf-keys button[aria-pressed=true] {
        color:#ffe2a1;
        background:linear-gradient(#2c1619,#40232c 65%,#1a0e12);
        box-shadow:inset 0 2px 5px #040307,0 1px #ffd79063;
      }
      .hf-keys button[aria-pressed=true]::after {background:#efb961;box-shadow:0 0 5px #eba95b}
      .hf-keys button:hover {border-color:#f7b378}
      .hf-keys button:focus-visible {outline:2px solid #fff4b8;outline-offset:1px}
      .hf-keys button:active {box-shadow:inset 0 2px 4px #23121799}
      .hf-status {display:flex;align-items:center;gap:8px;padding-top:6px;flex-wrap:wrap;font:600 11px/1.3 system-ui,sans-serif}
      .hf-status .hf-release {color:#aaf3e8}
      @container (width < 660px) {
        .hf-work {grid-template-columns:30% 1fr;gap:6px}
        .hf-keys {grid-column:1/-1;grid-template-columns:repeat(4,1fr)}
        .hf-keys button {font-size:12px}
        .hf-action svg {height:116px}
        .hf-plot svg {min-height:144px}
        .hf-cell {font-size:11px}
      }
      @container (width < 435px) {
        .hf-work {grid-template-columns:minmax(0,1fr)}
        .hf-keys {grid-template-columns:repeat(2,minmax(0,1fr))}
        .hf-action {grid-template-columns:1fr minmax(90px,38%);grid-template-rows:auto;padding:2px 5px}
        .hf-action svg {height:86px}
        .hf-cell {display:grid;margin:3px 0;border-radius:5px;gap:4px;padding:6px 8px}
        .hf-cell span {display:flex;justify-content:space-between;align-items:center;gap:4px}
        .hf-head span {font-size:11px}
      }
    </style>
    <section class="hammerfelt-face" aria-label="Velocity response">
      <div class="hf-head"><strong>${title}</strong><i></i>
        <span>${rejected} rejected · ${rows.length - rejected} passed</span>
      </div>
      <div class="hf-work">
        <div class="hf-action">
          <svg viewBox="0 0 230 186" role="img" aria-label=${'Hammer position at output velocity ' + strike}>
            <path d="M14 21H215M14 26H215M14 31H215" stroke="#2e211d" stroke-width="3"/>
            <path d="M14 20H215M14 25H215M14 30H215" stroke="#efc585" stroke-width="1.5"/>
            ${[11, 206].map(
              x => svg`<g transform=${`translate(${x} 11)`}>
              <rect width="13" height="30" rx="3" fill="#99724e" stroke="#493327" />
              <rect x="2" y="1" width="9" height="26" rx="3" fill="#d9b87d"/>
              <circle cx="6.5" cy="13" r="3.5" fill="#483527"/>
              <path d="M4 15L9 11" stroke="#c2a67f" stroke-width="1.5"/>
            </g>`,
            )}
            <g fill="none" stroke="#fae9c2">
              <path d="M43 88A63 63 0 0 1 99 142" opacity=".35"/>
              ${Array.from(
                { length: 11 },
                (_, i) => svg`<path transform=${`rotate(${5 + i * 7} 36 152)`}
                d=${i % 5 ? 'M36 89v6' : 'M36 85v10'} opacity=".7" stroke-width="2"/>`,
              )}
            </g>
            <path d="M12 156H212L219 170H10Z" fill="#ad7551" stroke="#322020"/>
            <path d="M14 158H211L214 162H11Z" fill="#efbb7f"/>
            <path d="M20 154L27 134H52L62 154Z" fill="#bf8b50" stroke="#4d301a"/>
            <g transform=${`rotate(${(-25 * strike) / 127} 36 152)`}>
              <path d="M35 146L181 116L183 127L37 157Z" fill="#ac683d" stroke="#371e18" stroke-width="2"/>
              <path d="M34 148L180 118" stroke="#f3bf78" stroke-width="4"/>
              <path d="M56 149L174 124" stroke="#e0a260" stroke-width="1.5"/>
              <path d="M163 120Q133 97 153 86C169 76 195 84 202 98Q209 115 181 129Z" fill="#ac7668" stroke="#462521" stroke-width="2"/>
              <path d="M162 116Q135 99 152 87C168 78 195 85 201 98Q204 104 196 110Q179 99 162 116Z" fill="#fff1d2"/>
              <path d="M151 93Q169 78 194 96" stroke="#fff" stroke-opacity=".84" fill="none" stroke-width="3"/>
              <path d="M155 111Q176 100 196 112" stroke="#933740" stroke-width="5" fill="none"/>
              <path d="M163 117Q177 102 190 116L181 126Z" fill="#de9d5c"/>
            </g>
            <circle cx="36" cy="152" r="11" fill="#775132" stroke="#291b15" stroke-width="2"/>
            <circle cx="36" cy="151" r="8" fill="#e3b879" stroke="#fff1bf"/>
            <path d="M31 155L41 147" stroke="#493029" stroke-width="3"/>
          </svg>
          <output class="hf-cell">
            <span>IN <b>${validRelease(input) ? input : '––'}</b></span>
            <span>OUT <b>${validRelease(output) ? output : '––'}</b></span>
          </output>
        </div>
        <div class="hf-display">
          <div class="hf-plot">
            <svg viewBox="0 0 278 154" preserveAspectRatio="none" role="img"
              aria-label="Velocity response. The shaded band shows scatter. Circles show strikes and diamonds show releases.">
              ${[0, 32, 64, 96, 127].map(
                v => svg`<path d=${`M${x(v)} 11V138M12 ${y(v)}H266`}
                stroke="#d58f9960" vector-effect="non-scaling-stroke"/>`,
              )}
              <path d="M12 138L266 11" stroke="#e0b9a3" stroke-dasharray="3 5" opacity=".56"/>
              ${
                p.mode === 1
                  ? svg`<rect x="12" y="11" width=${x(lo) - 12} height="127" fill="#a2375f" opacity=".25"/>
                <rect x=${x(hi)} y="11" width=${266 - x(hi)} height="127" fill="#a2375f" opacity=".25"/>
                ${
                  p.edge
                    ? svg`<path d=${`M12 138L${x(lo)} ${y(lo)}M${x(hi)} ${y(hi)}L266 11`}
                  fill="none" stroke="#88dacb" stroke-dasharray="3 3" stroke-width="1.5"/>`
                    : null
                }`
                  : null
              }
              ${p.mode !== 2 ? svg`<polygon points=${band} fill="#ffa2a6" opacity=".31"/>` : null}
              <polyline points=${curveLine} class="hf-curve" fill="none" stroke="#ffd597" stroke-width="2.4" stroke-linecap="round"/>
              ${low === high ? svg`<circle cx=${x(low)} cy=${y(curve(low))} r="3" fill="#ffe6a5"/>` : null}
              ${marks}
            </svg>
          </div>
          <div class="hf-scale"><span>In ${p.edge ? '0–127' : '1–127'}</span>
            <span>${p.mode === 2 ? 'Out ' + p.hard : 'Out ' + p.soft + ' to ' + p.hard}</span>
          </div>
        </div>
        <div class="hf-keys" role="group" aria-label="Set response curve">
          ${curves.map(
            c => html`<button type="button" aria-pressed=${String(p.mode !== 2 && selection === c)}
            @click=${() => change({ drive: c.drive, contrast: c.contrast, mode: p.mode === 2 ? 0 : p.mode! })}>
            <svg viewBox="0 0 22 18" width="22" height="18" aria-hidden="true">
              <polyline points=${c.points} stroke="currentColor" fill="none" stroke-width="1.6"/>
            </svg>${c.name}
          </button>`,
          )}
        </div>
      </div>
      ${
        p.edge
          ? html`<div class="hf-status" role="status">
        ${
          hasRelease
            ? html`<span class="hf-release">Diamonds · release</span>
          ${p.edge === 2 ? html`<span>Circles · attack</span>` : null}
          ${p.mode === 1 ? html`<span>Releases outside the gate pass unchanged.</span>` : null}`
            : html`<span>${release ? 'Notes pass unchanged.' : 'Attack only.'} No key-up velocities in this input.</span>`
        }
      </div>`
          : null
      }
    </section>`
  },
}
