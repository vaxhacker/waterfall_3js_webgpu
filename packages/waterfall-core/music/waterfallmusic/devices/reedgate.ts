import type { Device, Dial, Hit, Patch, Score } from '@waterfallmusic/sdk/devices/types'
import { controlLimit, inputNotes } from '@waterfallmusic/sdk/devices/types'

const divisions = [
  '1/64',
  '1/32 triplet',
  '1/32',
  '1/16 triplet',
  '1/16',
  '1/8 triplet',
  'Dotted 1/16',
  '1/8',
  'Dotted 1/8',
  '1/4',
  'Dotted 1/4',
  '1/2',
  'Whole',
]
const ticks = [0.25, 1 / 3, 0.5, 2 / 3, 1, 4 / 3, 1.5, 2, 3, 4, 6, 8, 16]
const dial = (key: string, label: string, min: number, max: number, value: number, unit = ''): Dial => ({
  key,
  label,
  min,
  max,
  value,
  unit,
  step: 1,
})
const menu = (key: string, label: string, choices: string[], value = 0): Dial => ({
  ...dial(key, label, 0, choices.length - 1, value),
  choices,
})
const strength = (value: number) => Math.max(1, Math.min(127, Math.round(value)))
const epsilon = 1e-9
function duration(p: Patch, tempo: number) {
  return (p.clock ? ticks[Math.round(p.division!)]! : (p.milliseconds! * tempo) / 15000) * p.gate! * 0.01
}
function sorted(s: Score) {
  return inputNotes(s)
    .filter(
      h =>
        h.at >= 0 &&
        h.at < s.length &&
        Number.isFinite(h.length) &&
        h.length > 0 &&
        Number.isInteger(h.note) &&
        h.note >= 0 &&
        h.note <= 127 &&
        Number.isInteger(h.velocity) &&
        h.velocity >= 1 &&
        h.velocity <= 127,
    )
    .sort((a, b) => a.at - b.at)
}

// A sustain interval is half open. A pedal lifted on the last frame cannot start a new note.
function pedalSpans(s: Score) {
  const pedal = s.controls
    .filter(c => c.cc === 64 && c.at >= 0 && c.at < s.length)
    .slice(0, controlLimit(s))
    .sort((a, b) => a.at - b.at)
  const spans: { start: number; end: number }[] = []
  let down = -1
  for (const c of pedal) {
    if (c.value >= 64) {
      if (down < 0) down = c.at
    } else if (down >= 0) {
      spans.push({ start: down, end: c.at })
      down = -1
    }
  }
  if (down >= 0) spans.push({ start: down, end: s.length })
  return spans
}
function sustain(s: Score) {
  const spans = pedalSpans(s)
  // Keys need not release in attack order. Search the disjoint spans
  // independently instead of rescanning a whole song for each release.
  return (up: number) => {
    let lo = 0
    let hi = spans.length
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (spans[mid]!.end <= up) lo = mid + 1
      else hi = mid
    }
    const held = spans[lo]
    return held && held.start <= up ? held.end : up
  }
}

// For attacks, simultaneous notes belong to one cohort. For releases, the last
// overlapping key or pedal ends a cohort. Its next counterpart closes the latch.
function latch(input: Hit[], release: (h: Hit) => number, off: boolean, end: number) {
  const groups: { at: number; held: Hit[] }[] = []
  for (const h of input) {
    const last = groups.at(-1)
    const at = off ? release(h) : h.at
    if (last && (off ? h.at < last.at - epsilon : Math.abs(h.at - last.at) < epsilon)) {
      last.at = Math.max(at, last.at)
      last.held.push(h)
    } else groups.push({ at, held: [h] })
  }
  const output: Hit[] = []
  for (const [i, group] of groups.entries()) {
    const at = group.at
    const length = Math.min(end, groups[i + 1]?.at ?? end) - at
    if (length <= epsilon) continue
    for (const h of group.held) output.push({ ...h, at, length })
  }
  return output
}
function process(p: Patch, s: Score) {
  const input = sorted(s)
  const lift = p.pedal && p.trigger ? sustain(s) : (at: number) => at
  const release = (h: Hit) => lift(h.at + h.length)
  if (p.latch) return { notes: latch(input, release, !!p.trigger, s.length) }
  const base = duration(p, s.tempo)
  const notes: Hit[] = []
  for (const h of input) {
    const at = p.trigger ? release(h) : h.at
    if (at >= s.length - epsilon) continue
    let velocity = h.velocity
    let width = base
    if (p.trigger) {
      // An explicit zero is a real key-up value. Only a missing or invalid
      // reading should draw on the fallback or the original strike.
      const raw = h.releaseVelocity
      const up =
        typeof raw === 'number' && Number.isFinite(raw) && raw >= 0 && raw <= 127
          ? raw
          : p.fallback! >= 0
            ? p.fallback!
            : h.velocity
      const blend = h.velocity + (up - h.velocity) * p.balance! * 0.01
      const heldMs = ((at - h.at) * 15000) / s.tempo
      const decay = p.decay! ? Math.max(0, 1 - heldMs / p.decay!) : 1
      if (blend * decay <= epsilon) continue
      velocity = strength(blend * decay)
      width *= 2 ** (((60 - h.note) * p.tracking!) / 1200)
    }
    const length = Math.min(s.length - at, width)
    if (length > epsilon) notes.push({ ...h, velocity, at, length })
  }
  return { notes: notes.sort((a, b) => a.at - b.at) }
}
export const device: Device = {
  id: 'reedgate',
  title: 'Reed Gate',
  kind: 'transform',
  // A release, sustain pedal or latch may end several bars after the strike.
  whole: () => true,
  surface: '#1d2920',
  accent: '#d4f179',
  help: 'Release starts on key up. Latch replaces held notes at the next attack or all-keys-up group. Strength, fade and tracking apply to timed releases only. A fallback of −1 keeps attack strength.',
  dials: [
    { ...menu('trigger', 'Start', ['Attack', 'Release']), advanced: true },
    { ...menu('latch', 'Close', ['Timed', 'Latch']), advanced: true },
    menu('clock', 'Length unit', ['Milliseconds', 'Division'], 1),
    menu('division', 'Division', divisions, 4),
    dial('milliseconds', 'Length', 1, 8000, 200, 'ms'),
    dial('gate', 'Gate', 1, 200, 68, '%'),
    dial('balance', 'Key-up blend', 0, 100, 0, '%'),
    dial('fallback', 'Key-up fallback', -1, 127, -1),
    dial('decay', 'Fade · 0 off', 0, 60000, 0, 'ms'),
    dial('tracking', 'Key scaling', -100, 100, 0, '%'),
    menu('pedal', 'Pedal on release', ['Ignore', 'Follow CC 64'], 1),
  ],
  presets: [
    { name: 'Short reed', patch: { gate: 68, division: 4 } },
    {
      name: 'Breath behind',
      patch: { trigger: 1, clock: 0, milliseconds: 230, gate: 85, tracking: 65, decay: 2400 },
    },
    {
      name: 'Marsh light',
      patch: { trigger: 1, division: 7, gate: 130, balance: 40, fallback: 85, tracking: -40 },
    },
    { name: 'Held breeze', patch: { latch: 1 } },
    { name: 'Last leaf', patch: { latch: 1, trigger: 1 } },
  ],
  process,
  face(state) {
    const { html, svg, patch: p, tick, change } = state
    const source = sorted(state)
    const result = process(p, state).notes
    const ms = 15000 / state.tempo
    const range = Math.max(1, state.length)
    const pos = (step: number) => 8 + (504 * step) / range
    const tail = duration(p, state.tempo)
    const pedal = pedalSpans(state)
    const following = !!(p.trigger && p.pedal)
    const running = (state.now?.() ?? tick) >= 0
    const playing = (h: Hit) => running && h.at <= tick && tick < h.at + h.length
    const active = result.filter(playing)
    const held = running && pedal.some(span => span.start <= tick && tick < span.end)
    const voices = Array.from(new Set(source.map(h => h.note))).sort((a, b) => b - a)
    const rows = Math.min(7, Math.max(4, voices.length))
    const spacing = 44 / rows
    // Prefer a consistent pitch row between the two traces. Move a new bar
    // to a free row when a chord would otherwise cover an earlier attack.
    function lane(hits: Hit[], y: number, wet: boolean) {
      const busy = Array<number>(rows).fill(-1)
      return hits.slice(0, 96).map(h => {
        const desired = Math.round((voices.indexOf(h.note) * (rows - 1)) / Math.max(1, voices.length - 1))
        let row = desired
        for (let delta = 1; delta < rows && busy[row]! > h.at + epsilon; delta++) {
          if (desired + delta < rows && busy[desired + delta]! <= h.at + epsilon) row = desired + delta
          else if (desired >= delta && busy[desired - delta]! <= h.at + epsilon) row = desired - delta
        }
        busy[row] = Math.max(busy[row]!, h.at + h.length)
        const top = y + row * spacing
        const length = pos(Math.min(h.at + h.length, range)) - pos(h.at)
        const bright = playing(h)
        const fill = bright ? '#fff4b1' : wet ? '#beed74' : '#77e2ce'
        const title =
          'MIDI ' + h.note + ' · ' + (h.at * ms).toFixed(1) + ' ms · ' + (h.length * ms).toFixed(1) + ' ms'
        return svg`<g transform="translate(${pos(h.at)} ${top})">
          <title>${title}</title>
          <rect width=${Math.max(1, length)} height=${spacing - 2} fill=${fill} opacity=${0.35 + (0.61 * h.velocity) / 127} rx="1.3"/>
          <path d=${'M0 -1V' + (spacing - 1) + 'M' + length + ' 0v' + (spacing - 2)} stroke=${fill} stroke-width="1.5"/>
          <path d=${'M1 1H' + length} opacity=".54" stroke="#edffda"/>
        </g>`
      })
    }
    const width = state.length <= 8 ? 1 : state.length <= 16 ? 2 : 4
    const legend = p.latch
      ? 'Latched'
      : (tail * ms).toFixed(1) + ' ms' + (p.trigger && p.tracking ? ' at MIDI 60' : '')
    const angle = -125 + (250 * p.gate!) / 200
    return html`<style>
      .unit[data-model="reedgate"]{--cap:#627358;--rim:#e7cd99;--dial-face:radial-gradient(circle at 44% 41%,#647f5c,#182f2a 57%,#b2ae81 59%,#2b3c32 74%)}
      .reedgate,.reedgate *{box-sizing:border-box;min-width:0}
      .reedgate{container:reed / inline-size;padding:clamp(7px,1.5cqi,14px);
        font:650 12px/1.25 system-ui,sans-serif;color:#f1f7dc;border:1px solid #08120e;border-radius:16px;
        background:repeating-linear-gradient(6deg,#071e1c17 0 1px,transparent 1px 4px),
          radial-gradient(ellipse at 22% -30%,#86a887b0,transparent 68%),
          linear-gradient(160deg,#355e4a,#1b3d31 55%,#11261f);
        box-shadow:inset 0 2px 2px #ddf0c18a,inset 0 -3px 1px #020a08a8,0 2px 3px #11181594}
      .reedgate .rg-deck{display:grid;grid-template-columns:minmax(168px,23%) minmax(0,1fr);gap:clamp(8px,2cqi,19px)}
      .reedgate .rg-bank{display:grid;grid-template-rows:1fr auto;align-items:center;justify-items:stretch;gap:10px}
      .reedgate .rg-trigger,.reedgate .rg-grid{display:grid;gap:4px;padding:4px;border-radius:8px;
        background:#0c1815;box-shadow:inset 0 2px 4px #040b07,0 1px 1px #abccb967}
      .reedgate .rg-trigger{grid-template-columns:repeat(2,minmax(0,1fr));grid-row:2}
      .reedgate button{min-height:44px;cursor:pointer;touch-action:manipulation;border-radius:5px;border:1px solid #071a10;
        background:linear-gradient(#ebe3c9,#fffbea 21%,#f5eddb 77%,#dfd5b5 88%,#a8997a 91%,#d9cbac);
        box-shadow:inset 1px 1px 2px white,inset -1px -1px #998766,0 2px 2px #070d06;
        padding:5px 3px;color:#273c31;font:750 12px/1.2 system-ui,sans-serif;
        text-shadow:0 1px #fff8e2;display:grid;justify-items:center;align-content:center;gap:4px}
      .reedgate button::before{content:"";width:17px;height:4px;border-radius:3px;background:#43574b;
        box-shadow:inset 0 2px 1px #1a2c1f,0 1px white}
      .reedgate button[aria-pressed=true],.reedgate button:active{
        background:linear-gradient(#877d57 3%,#d0c6a1 13%,#fcf3ce 82%,#a89a71);
        box-shadow:inset 1px 2px 4px #32270874;color:#192d20}
      .reedgate button[aria-pressed=true]::before{background:#b5ff63;box-shadow:0 0 0 1px #415a2a,0 0 6px 2px #88ee42, inset 0 1px white}
      .reedgate button.rg-latch{grid-column:1/-1;display:flex;align-items:center;justify-content:center;gap:10px;
        background:linear-gradient(#647965,#354e40 46%,#18352c 52%,#2e5141);color:#feffeb;text-shadow:0 1px #101d14}
      .reedgate .rg-latch::before{width:11px;height:11px;border-radius:50%;box-shadow:inset 0 2px 3px #000,0 1px #c3e8bc85}
      .reedgate button.rg-latch[aria-pressed=true]::before{background:#ffbe5c;box-shadow:0 0 6px #ff9837,inset 1px 1px 2px white}
      .reedgate button:hover:not(:disabled){filter:brightness(1.08);outline:1px solid #fff7cb}
      .reedgate button:disabled{cursor:default;opacity:.55}
      .reedgate button:focus-visible{outline:3px solid #fcac55;outline-offset:1px}
      .reedgate .rg-gauge{width:min(100%,154px);aspect-ratio:1;position:relative;isolation:isolate;justify-self:center;grid-row:1;
        border-radius:50%;border:2px solid #0c1913;
        background:conic-gradient(from 40deg,#f4d8a0,#987742 13%,#fcdfaa 29%,#7f5a30 46%,#c6ad75 65%,#ffefcf 78%,#a0793c 89%,#f4d8a0);
        box-shadow:inset 0 1px 2px #fffbdf,0 4px 6px #071911ac,0 1px 2px 1px #0a1911}
      .reedgate .rg-gauge::before{content:"";position:absolute;inset:5%;border-radius:50%;z-index:-1;
        background:linear-gradient(#192e23a1,#102a2083 56%,#03130bea),var(--cascade) center/cover;
        box-shadow:inset 0 3px 6px 2px #02100b,0 1px 1px #fff1bc}
      .reedgate .rg-gauge svg{display:block;width:100%;height:100%;filter:drop-shadow(0 1px 1px #060f09)}
      .reedgate .rg-gauge b{position:absolute;inset:65% auto auto 50%;transform:translateX(-50%);
        font:700 clamp(13px,2.7cqi,19px)/1.1 ui-monospace,monospace;letter-spacing:.03em;
        color:#e6ffaf;text-shadow:0 1px 2px #000,0 0 6px #93ed78}
      .reedgate .rg-scope{display:grid;grid-template-rows:auto auto auto;background:#06160e;
        border:1px solid #020c07;border-radius:9px;padding:7px 8px 5px;
        box-shadow:inset 1px 2px 5px #020703,0 1px 1px #bfe1be81;
        background-image:linear-gradient(165deg,#c6ffdd1f,transparent 38%),repeating-linear-gradient(0deg,#b9ffe607 0 1px,transparent 1px 3px)}
      .reedgate .rg-board{display:grid;gap:8px;align-content:space-between}
      .reedgate .rg-line{display:flex;justify-content:space-between;align-items:center;gap:4px 9px;flex-wrap:wrap;
        font:700 12px/1.25 ui-monospace,monospace;color:#c0d5b5;font-variant-numeric:tabular-nums}
      .reedgate .rg-line b{color:#d7ff94}
      .reedgate .rg-line:first-child b{color:#86eddb}
      .reedgate .rg-line output{color:#f9edb7;font-size:14px}
      .reedgate .rg-line i{font-style:normal;color:#a5b596}
      .reedgate .rg-line i[data-down=true]{color:#ffce75;text-shadow:0 0 5px #ffa53a77}
      .reedgate .rg-strip{display:block;width:100%;height:clamp(138px,21cqi,188px);margin-block:4px}
      .reedgate .rg-grid{grid-template-columns:repeat(6,minmax(0,1fr))}
      .reedgate .rg-grid button{font-variant-numeric:tabular-nums}
      .reedgate .rg-caption{color:#f0efda;text-shadow:0 1px 1px #0a180f;padding-inline:3px}
      @container reed (max-width:580px){
        .reedgate .rg-deck{grid-template-columns:minmax(0,1fr)}
        .reedgate .rg-bank{grid-template-columns:minmax(0,1fr) 112px;grid-template-rows:auto;gap:8px}
        .reedgate .rg-trigger{grid-row:1;grid-column:1}
        .reedgate .rg-gauge{grid-column:2}
      }
      @container reed (max-width:356px){
        .reedgate .rg-grid{grid-template-columns:repeat(3,minmax(0,1fr))}
      }
      @container reed (max-width:264px){
        .reedgate .rg-trigger{grid-template-columns:1fr}
        .reedgate .rg-bank{grid-template-columns:minmax(0,1fr) 100px}
      }
    </style>
    <section class="reedgate" aria-label="Gate timing">
      <div class="rg-deck">
        <div class="rg-bank">
          <div class="rg-trigger">
            ${['Attack', 'Release'].map((label, i) => html`<button type="button" aria-pressed=${p.trigger === i} @click=${() => change({ trigger: i })}>${label}</button>`)}
            <button type="button" class="rg-latch" aria-pressed=${!!p.latch} @click=${() => change({ latch: p.latch ? 0 : 1 })}>Latch</button>
          </div>
          <div class="rg-gauge" role="img" aria-label=${p.latch ? 'Latched gates' : 'Gate ' + p.gate + ' percent'}>
            <svg viewBox="0 0 120 120" aria-hidden="true">
              <path d="M22 87A46 46 0 1 1 98 87" stroke="#eedfb5" stroke-width="1.5" fill="none"/>
              ${Array.from(
                { length: 41 },
                (_, i) => svg`<path transform=${'rotate(' + (-125 + i * 6.25) + ' 60 60)'}
                stroke=${i % 5 ? '#d0dec1' : '#fff2bd'} stroke-width=${i % 5 ? 1 : 2}
                d=${i % 5 ? 'M60 16v3' : 'M60 16v8'}/>`,
              )}
              <path d="M21 35Q46 9 91 26" stroke="#f2fff9" opacity=".12" stroke-width="12" fill="none"/>
              ${
                p.latch
                  ? svg`<path d="M45 58H75M45 64H75" stroke="#fff1b6" stroke-width="3"/>`
                  : svg`<g transform=${'rotate(' + angle + ' 60 60)'}>
                  <path d="M59 69L58 57 60 17 62 57 61 69Z" fill="#ffaf54" stroke="#ffd49d" stroke-width=".8"/>
                  <circle cx="60" cy="60" r="6" fill="#bea16c" stroke="#f5e6b3" stroke-width="1.4"/>
                  <circle cx="59" cy="59" r="3" fill="#684c30"/>
                </g>`
              }
            </svg>
            <b>${p.latch ? 'HOLD' : p.gate + '%'}</b>
          </div>
        </div>
        <div class="rg-board">
          <div class="rg-scope">
            <div class="rg-line"><b>INPUT · ${source.length}</b><output>${legend}</output></div>
            <svg class="rg-strip" viewBox="0 0 520 124" preserveAspectRatio="none" role="img"
              aria-label="Incoming gates above, outgoing gates below. Center band marks sustain pedal.">
              ${Array.from(
                { length: state.length + 1 },
                (_, i) => svg`<path d="M${pos(i)} 4V120" stroke=${i % width ? '#1c3b32' : '#385749'}
                stroke-dasharray=${i % width ? '1 3' : '3 3'}/>`,
              )}
              <rect x="8" y="59" width="504" height="6" rx="3" fill="#304c3b"/>
              ${pedal.map(
                span => svg`<rect x=${pos(span.start)} y="59"
                width=${pos(span.end) - pos(span.start)} height="6" rx="2" fill=${following ? '#ffb45f' : '#748675'}/>`,
              )}
              ${lane(source, 9, false)}
              ${lane(result, 73, true)}
              ${running ? svg`<path d="M${pos(tick % range)} 3V121" stroke="#fff6be" stroke-width="1.3" vector-effect="non-scaling-stroke"/>` : null}
            </svg>
            <div class="rg-line"><b>OUTPUT · ${result.length}</b>
              ${!source.length ? html`<span>No notes</span>` : null}
              ${pedal.length ? html`<i data-down=${held}>CC 64 · ${!following ? 'ignored' : held ? 'down' : 'up'}</i>` : null}
              <span>${active.length} active${Math.max(result.length, source.length) > 96 ? ' · first 96 shown' : ''}</span>
            </div>
          </div>
          <div class="rg-grid">${[25, 50, 75, 100, 150, 200].map(
            v => html`<button type="button" ?disabled=${!!p.latch}
            aria-label="Set gate to ${v} percent" aria-pressed=${!p.latch && p.gate === v}
            @click=${() => change({ gate: v })}>${v}%</button>`,
          )}</div>
          <div class="rg-line rg-caption">
            <span>${p.latch ? 'Latch controls duration' : p.clock ? divisions[p.division!] + ' · ' + p.gate + '%' : p.milliseconds + ' ms · ' + p.gate + '%'}</span>
            <span>${following ? 'CC 64 holds release' : p.trigger ? 'Key release' : 'Key down'}</span>
          </div>
        </div>
      </div>
    </section>`
  },
}
