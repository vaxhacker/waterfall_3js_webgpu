import { html, svg } from 'lit'
import type { Draw } from '@waterfallmusic/sdk/constellation/faces/types'
import type { Patch } from '@waterfallmusic/sdk/constellation/types'
import {
  axes,
  bounds,
  camCount,
  camValue,
  cellKey,
  controlValue,
  cursor,
  divisions,
  emptyCell,
  hasLocks,
  packCell,
  readCell,
  reels,
  rules,
  setCam,
  settingsFor,
  strikes,
  tracks,
  travel,
  type Cell,
} from '@waterfallmusic/sdk/constellation/slatequarry'

const paint = ['#ffb348', '#7ed6cf', '#d2db79', '#ccaeff', '#ff8d76']
const numerals = (n: number) => String(n).padStart(2, '0')
const unit = 'font:700 11px/1.2 ui-monospace,monospace'
const panel =
  'display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,max(92px,28%)),1fr));gap:7px 10px'
const selector =
  'width:100%;padding:4px 2px;min-height:33px;background:#162124;border:1px solid #637375;color:#f4f0d8;font-size:12px'
const seam = 'box-shadow:inset 0 1px #fff4,inset 0 -2px #0005,0 2px 1px #0008'
const badge = 'font:800 11px/1.15 system-ui,sans-serif;letter-spacing:.04em'
function button(active: boolean, color: string) {
  return `${badge};padding:5px 1px;min-height:34px;background:${active ? color : '#304043'};color:${active ? '#192225' : '#efeacf'};border:1px solid #10191b;${seam}`
}

function pick(label: string, choices: string[], value: number, edit: (v: number) => void) {
  return html`<select aria-label=${label} style=${selector}
    @change=${(e: Event) => edit(Number((e.currentTarget as HTMLSelectElement).value))}>
    ${choices.map((name, i) => html`<option value=${i} .selected=${value === i}>${name}</option>`)}
  </select>`
}

function list(label: string, choices: string[], value: number, edit: (v: number) => void) {
  return html`<label style="min-width:0;display:grid;align-content:start;gap:5px">${label}${pick(label, choices, value, edit)}</label>`
}

function range(
  label: string,
  value: number,
  min: number,
  max: number,
  display: string,
  edit: (v: number) => void,
) {
  return html`<label style="display:grid;min-width:0;align-content:start;gap:5px">
    <span style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:2px">${label}
      <output style=${`${unit};color:var(--ore)`}>${display}</output>
    </span>
    <input aria-label=${label} aria-valuetext=${display} style="width:100%;height:32px;margin:0;accent-color:var(--ore);cursor:pointer"
      type="range" min=${min} max=${max} step="1" .value=${String(value)}
      @input=${(e: Event) => edit((e.currentTarget as HTMLInputElement).valueAsNumber)} />
  </label>`
}

// Moving bucket, drive wheels and spoil pile on a stamped tin panorama.
function pit(tick: number) {
  const lift = 5 * Math.sin((tick * Math.PI) / 4)
  return svg`<svg viewBox="0 0 210 94" aria-hidden="true" style="width:100%;display:block">
    <rect width="210" height="94" fill="#ffe0a0"/>
    <circle cx="168" cy="26" r="19" fill="#ff9047"/>
    <path fill="#cd8753" d="M0 19H25L38 33H70L83 46H127L134 39H148L162 49H179L196 31H210V94H0Z"/>
    <path fill="#84504a" d="M0 35H30L41 47H54L67 61H99L133 50L151 54L173 63L195 43H210V94H0Z"/>
    <path fill="#3d4140" d="M0 53H21L34 67H68L87 73H148L172 60L182 62L210 50V94H0Z"/>
    <g stroke="#ffe0a0" stroke-width="1.4" opacity=".6" fill="none">
      <path d="M0 43H26L34 52M0 60H17L27 70M187 45L197 36H210M185 68L202 57H210"/>
    </g>
    <g stroke="#252c2b" stroke-width="3" stroke-linejoin="round" fill="#ffb134">
      <g transform="translate(0 ${lift})">
        <path d="M139 58L158 46L174 52L166 65L147 68Z"/>
        <path d="M146 66L153 57M155 66L162 57"/>
      </g>
      <path d=${`M73 53L121 9L140 12L161 ${45 + lift}L151 ${52 + lift}L131 22L83 68Z`}/>
      <path d=${`M94 30L120 5L145 9L157 ${34 + lift}`} fill="none"/>
      <circle cx="130" cy="16" r="4"/>
      <path d="M30 65V50H54V27H78L90 47V67Z"/>
      <path d="M58 31H75L83 47H58Z" fill="#324447"/>
      <path d="M35 56H49M35 60H49M67 54H74"/>
      <rect x="25" y="66" width="78" height="16" rx="8" fill="#272e2e"/>
      ${[34, 49, 64, 79, 94].map(
        x => svg`<g transform=${`translate(${x} 74) rotate(${tick * 20})`}>
        <circle r="5" stroke="#d4b884" stroke-width="2" fill="#7e6650"/>
        <path d="M0 -4V4" stroke-width="2"/>
      </g>`,
      )}
    </g>
    <path fill="#202d2d" d="M0 77L9 72L24 84H109L115 80H124L137 71L146 73L153 69L163 72L171 68L184 77L199 72L210 75V94H0Z"/>
    <path stroke="#bd875d" stroke-width="2" fill="none" d="M2 86L10 82L18 87M131 83L138 78L145 80M165 83L174 78L181 82M189 88H204"/>
  </svg>`
}

function monitor(p: Patch, page: number, tick: number) {
  return svg`<svg viewBox="0 0 275 106" aria-hidden="true" style="width:100%;display:block">
    <rect width="275" height="106" rx="5" fill="#111a1c"/>
    ${tracks.map((_, lane) => {
      const current = cursor(p, lane, tick)
      const muted = p['mute' + lane] || (p.solo && p.solo !== lane + 1)
      return svg`<g transform=${`translate(4 ${5 + lane * 20})`} opacity=${muted ? 0.38 : 1}>
        <path fill=${paint[lane]} d=${p.focus === lane ? 'M0 1L10 8L0 15Z' : 'M1 6H8V10H1Z'}/>
        ${Array.from({ length: 16 }, (_, i) => {
          const n = i + page * 16
          const cell = readCell(p, lane, n)
          const x = i * 15.9 + 13
          const height = cell.power * 0.12 + 1
          return svg`<rect x=${x} y="1" width="13" height="15" rx="2" fill=${i % 4 ? '#263537' : '#364649'}/>
            ${
              cell.on && n < p['length' + lane]!
                ? svg`<rect x=${x + 1} y=${15 - height}
              width="11" height=${height} fill=${paint[lane]} rx="1"/>`
                : null
            }
            ${n === current ? svg`<rect x=${x - 0.5} y="0" width="14" height="17" rx="2" fill="none" stroke="#fff5cd" stroke-width="1.8"/>` : null}`
        })}
      </g>`
    })}
  </svg>`
}

function engraving(lane: number) {
  const icons = [
    svg`<path d="M23 1H39V8H23ZM17 9H45V19H17ZM8 28L19 23H42L52 28Z"/>
      <path d="M10 21L15 24M50 21L46 24M30 19V23"/>`,
    svg`<path d="M14 3H48M19 3V29M43 3V29M22 6L26 10M40 6L36 10"/>
      <circle cx="31" cy="17" r="10"/><circle cx="31" cy="17" r="4"/><path d="M8 12L19 17"/>`,
    svg`<path d="M13 2H49L41 12H21ZM26 12V16H36V12"/>
      <path d="M27 21L26 22M32 24L32 25M37 20L38 21M20 25L19 26M44 25L45 26M29 28H30"/>`,
    svg`<path d="M10 21L47 8Q56 6 55 14L53 16L16 29Q7 31 8 23Z"/>
      <circle cx="14" cy="25" r="2"/><circle cx="49" cy="12" r="2"/>
      <path d="M13 16L9 8L18 4L26 11ZM28 8L31 2L38 4L36 7Z"/>`,
    svg`<path d="M20 24V8C20 1 42 1 42 8V24L36 29H26Z M20 9H42M20 22H42M26 15H36"/>`,
  ]
  return svg`<svg viewBox="0 0 62 32" aria-hidden="true" style="display:block;width:100%;height:clamp(25px,6cqi,38px)"
    fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">${icons[lane]}</svg>`
}

const processNames = ['Phase mod', 'Resonator', 'Pulsar', 'Grains', 'Slice + reverb']
const toneLabels = ['PM depth', 'Strike', 'Treble', 'Position', 'Position']
const shapeLabels = ['Ratio', 'Alloy', 'Pulse width', 'Grain size', 'Slice size']

export const face: Draw = ({ patch: p, tick, change, targets }) => {
  const lane = p.focus!
  const name = tracks[lane]!
  const color = paint[lane]!
  const step = p.chosen!
  const page = Math.floor(step / 16)
  const length = p['length' + lane]!
  const live = cursor(p, lane, tick)
  const panelIndex = p.editor!
  const choice = readCell(p, lane, step)
  const controls = ['Pitch', 'Bend', toneLabels[lane]!, shapeLabels[lane]!, 'Decay', 'Pan']
  const cam = p.cam!
  const pulse = Math.max(0, Math.floor(tick))
  const firing = strikes(p, pulse).filter(hit => tick - pulse >= hit.at && tick - pulse - hit.at < 0.55)
  const mute = Boolean(p['mute' + lane])
  const solo = p.solo === lane + 1

  function edit(index: number, fields: Partial<Cell>) {
    const cell = { ...readCell(p, lane, index), on: 1, ...fields }
    change({
      chosen: index,
      [cellKey(lane, index)]: packCell(cell),
      ['length' + lane]: cell.on ? Math.max(length, index + 1) : length,
    })
  }
  function pad(i: number) {
    const active = lane === i
    const lit = firing.some(hit => hit.lane === i) && (!p.solo || p.solo === i + 1)
    const ink = paint[i]!
    const label = tracks[i]!
    const lamp = lit ? '#ffffcd' : p['mute' + i] ? '#a23826' : '#253130'
    return html`<button type="button" aria-label=${'Edit ' + label + ' · ' + processNames[i]} aria-pressed=${active}
      title=${'Edit ' + label + ' · ' + processNames[i]}
      @click=${() => change({ focus: i, editor: panelIndex === 3 ? 0 : panelIndex })}
      style=${`${badge};font-size:clamp(11px,2.6cqi,14px);padding:4px 0 6px;display:grid;place-items:center;gap:2px;
        background:linear-gradient(155deg,#fff3,transparent 55%,#0002),${active ? ink : '#202d2e'};
        border:1px solid #152022;color:${active ? '#202728' : ink};border-radius:6px;
        box-shadow:inset 0 1px #fff6,inset 0 -4px #0004,0 2px #11191a,0 0 0 1px ${active ? '#fff0c9' : '#627575'}`}>
      <span style=${`height:4px;width:24%;border-radius:2px;background:${lamp};box-shadow:${lit ? '0 0 6px #ffedac' : '0 1px #fff3'}`}></span>
      ${engraving(i)}
      ${label.toUpperCase()}
    </button>`
  }

  function tile(index: number) {
    const cell = readCell(p, lane, index)
    const selected = index === step
    const enabled = index < length
    const on = enabled && Boolean(cell.on)
    const mark = index === live
    const action = on ? (selected ? 'Remove' : 'Inspect') : enabled ? 'Add' : 'Extend loop and add'
    const locked = hasLocks(cell)
    const camStep = panelIndex === 3
    const description = camStep
      ? `Edit cam ${cam + 1} step ${index + 1}, depth ${camValue(p, cam, index)}${enabled ? '' : ', outside loop'}`
      : `${action} ${name} hit ${index + 1}${locked ? ', locked' : ''}`
    return html`<button type="button" aria-label=${description} title=${description} aria-pressed=${camStep ? selected : on}
      aria-current=${selected ? 'step' : 'false'}
      style=${`${unit};font-size:clamp(10px,2.55cqi,14px);padding:3px 0 5px;position:relative;
        display:grid;place-items:center;gap:3px;min-height:40px;border-radius:4px;${seam}${selected ? ',0 0 0 2px #fff4cb' : ''};
        border:1px solid #0e1717;background:${on ? color : enabled ? (index % 4 ? '#29383b' : '#46585b') : '#182325'};
        color:${on ? '#142021' : enabled ? '#ecf1dc' : '#acb7ad'};
        outline-offset:1px`}
      @click=${() => (camStep || (on && !selected) ? change({ chosen: index }) : edit(index, { on: on ? 0 : 1 }))}>
      <span style=${`width:54%;height:3px;border-radius:1px;background:${mark ? '#fffad1' : '#111a1c88'};box-shadow:${mark ? '0 0 4px #fff391' : 'none'}`}></span>
      ${numerals(index + 1)}
      <span style="width:76%;display:flex;gap:2px;height:4px">
        ${Array.from({ length: cell.roll }, () => html`<span style=${`flex:1;background:currentColor;opacity:${on ? cell.power / 100 : 0.13};border-radius:1px`}></span>`)}
      </span>
      ${locked ? html`<span style="position:absolute;top:1px;right:1px;border-top:6px solid currentColor;border-left:6px solid transparent"></span>` : null}
    </button>`
  }

  function reading(key: (typeof axes)[number], value: number) {
    if (value < bounds(key).min) return 'Track'
    if (key === 'pan') return value === 0 ? 'Mid' : (value < 0 ? 'L' : 'R') + Math.round(Math.abs(value * 10))
    if (key === 'pitch' || key === 'bend') return +value.toFixed(1) + ' st'
    return +(value * 5).toFixed(1) + '%'
  }

  function parameters(locks: boolean) {
    return axes.map((key, i) => {
      const { min, max } = bounds(key)
      const value = locks ? choice[key] : p[key + lane]!
      return range(controls[i]!, value, min - Number(locks), max, reading(key, value), v =>
        locks ? edit(step, { [key]: v }) : change({ [key + lane]: v }),
      )
    })
  }

  function editor() {
    if (panelIndex === 0)
      return html`<div style=${panel}>
      ${range('Velocity', choice.power, 1, 100, choice.power + '%', v => edit(step, { power: v }))}
      ${range('Chance', choice.chance, 0, 100, choice.chance + '%', v => edit(step, { chance: v }))}
      ${list('Condition', rules, choice.condition, v => edit(step, { condition: v }))}
      ${list('Strikes', ['Single', 'Double', 'Triple', 'Four'], choice.roll - 1, v => edit(step, { roll: v + 1 }))}
      ${range('Offset', choice.offset, -8, 8, choice.offset * 5 + '%', v => edit(step, { offset: v }))}
      <button style=${button(false, color)} @click=${() => edit(step, { ...emptyCell, on: 1 })}>${choice.on && step < length ? 'Reset hit' : 'Add hit'}</button>
    </div>`
    if (panelIndex === 1) return html`<div style=${panel}>${parameters(true)}</div>`
    if (panelIndex === 2)
      return html`<div style=${panel}>
      ${range('Steps', length, 1, 128, String(length), v => change({ ['length' + lane]: v }))}
      ${list('Division', divisions, p['division' + lane]!, v => change({ ['division' + lane]: v }))}
      ${list('Direction', travel, p['travel' + lane]!, v => change({ ['travel' + lane]: v }))}
      ${lane === 3 ? list('Sample', reels, p.reel!, v => change({ reel: v })) : null}
      ${parameters(false)}
    </div>`
    const amount = camValue(p, cam, step)
    const axis = p['axis' + cam]!
    const key = axes[axis]
    const output = controlValue(p, cam, tick)
    const target = targets[cam]?.name ?? 'Unassigned'
    return html`
      <div style=${panel}>
        ${list(
          'Cam',
          Array.from({ length: camCount }, (_, i) => 'Cam ' + (i + 1)),
          cam,
          v => change({ cam: v, focus: p['bus' + v]! }),
        )}
        ${list('Track', tracks, p['bus' + cam]!, v => change({ ['bus' + cam]: v, focus: v }))}
        ${list('Parameter', [...controls, 'External only'], axis, v => change({ ['axis' + cam]: v }))}
        ${range('Step depth', amount, -15, 15, amount > 0 ? '+' + amount : String(amount), v =>
          change(setCam(p, cam, step, v)),
        )}
      </div>
      <svg viewBox="0 0 320 38" style="display:block;width:100%;background:#111c1d" aria-hidden="true">
        <path d="M0 19H320" stroke="#6a797b"/>
        ${Array.from({ length: 16 }, (_, i) => {
          const n = page * 16 + i
          const value = camValue(p, cam, n)
          return svg`<rect x=${i * 20 + 3} y=${Math.min(19 - value, 19)} width="14" height=${Math.max(1, Math.abs(value))}
            stroke=${n === step ? '#fff' : color} fill=${color}/>
            ${n === step ? svg`<rect x=${i * 20 + 1} y="1" width="18" height="36" fill="none" stroke="#fff4cb"/>` : null}`
        })}
      </svg>
      <div style="display:grid;gap:5px;margin-top:6px;color:#d8e1da">
        ${step >= length ? html`<span style="color:#ffcd80">Step ${step + 1} is outside the ${length}-step loop</span>` : null}
        ${
          key
            ? html`<span>${controls[axis]} after cams
          <output style="${unit};color:var(--ore)">${reading(key, settingsFor(p, lane, step, choice)[key])}</output>
        </span>`
            : null
        }
        <div style="display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px">
          <strong>Output ${cam + 1}</strong>
          <span style="overflow-wrap:anywhere;flex:1 1 100px">${target}</span>
          <output style="${unit};color:var(--ore)" title="Cam signal before rack depth">
            ${numerals(live + 1)} · ${Math.round(output * 100)}%
          </output>
        </div>
        <div aria-hidden="true" style="height:5px;overflow:hidden;border-radius:3px;background:#101a1b">
          <div style="height:100%;background:var(--ore);width:${output * 100}%"></div>
        </div>
      </div>`
  }

  return html`<div style=${`--ore:${color};border-radius:5px;border:1px solid #758083;
    padding:7px;display:grid;grid-template-columns:minmax(0,1fr);gap:8px;color:#f7f1d5;
    background:repeating-linear-gradient(0deg,#fff1 0 1px,transparent 1px 4px),linear-gradient(120deg,#495a59,#273839 55%,#455554);
    box-shadow:inset 0 1px #fff5,inset 0 -3px #1118`}>
    <div title="Track patterns and playheads on the selected page"
      style="display:grid;grid-template-columns:minmax(0,42fr) minmax(0,58fr);align-items:center;gap:4px;overflow:hidden;
        background:#101b1b;border-radius:4px;padding:3px;box-shadow:0 1px #fff5,0 -1px #111">
      ${pit(tick)}${monitor(p, page, tick)}
    </div>
    <div role="group" aria-label="Tracks" style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:clamp(4px,1cqi,6px)">
      ${tracks.map((_, i) => pad(i))}
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:5px;align-items:center">
      <button style=${button(mute, '#ff8d76')} aria-pressed=${mute}
        aria-label=${(mute ? 'Unmute ' : 'Mute ') + name}
        @click=${() => change({ ['mute' + lane]: Number(!mute) })}>${mute ? 'Unmute' : 'Mute'}</button>
      <button style=${button(solo, color)} aria-pressed=${solo}
        aria-label=${(solo ? 'End solo for ' : 'Solo ') + name}
        @click=${() => change({ solo: solo ? 0 : lane + 1 })}>${solo ? 'All' : 'Solo'}</button>
      ${pick(
        'Pattern page',
        Array.from({ length: 8 }, (_, i) => 'Pg ' + (i + 1)),
        page,
        v => change({ chosen: v * 16 + (step % 16) }),
      )}
    </div>
    <div style="background:#111c1d;padding:5px 3px;border-radius:4px;display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:5px 3px">
      ${Array.from({ length: 16 }, (_, i) => tile(page * 16 + i))}
    </div>
    <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px">
      ${['Step', 'Locks', 'Track', 'Cams'].map(
        (label, i) => html`<button style=${button(panelIndex === i, color)}
        aria-pressed=${panelIndex === i} @click=${() => {
          const routed = Array.from({ length: camCount }, (_, c) => c).find(c => p['bus' + c] === lane)
          const next = p['bus' + cam] === lane ? cam : (routed ?? cam)
          change(i === 3 ? { editor: i, cam: next, focus: p['bus' + next]! } : { editor: i })
        }}>${label}</button>`,
      )}
    </div>
    <div style="padding:8px;border-radius:4px;border:1px solid #132324;background:#1e2c2e;box-shadow:inset 0 1px #0004,0 1px #fff4;font-size:12px">
      <div style=${`${unit};text-transform:uppercase;display:flex;justify-content:space-between;gap:5px;flex-wrap:wrap;
        color:var(--ore);padding-bottom:6px;border-bottom:1px solid #526062;margin-bottom:7px`}>
        <span>${name} · ${processNames[lane]}</span>
        <span>${panelIndex === 2 ? length + ' steps' : 'Step ' + numerals(step + 1) + (!choice.on || step >= length ? ' · Rest' : '')}</span>
      </div>
      ${editor()}
    </div>
  </div>`
}
