import { html, svg } from 'lit'
import { rangeInput } from '@waterfallsim/sdk/controls'
import type { Draw, Face } from '@waterfallmusic/sdk/constellation/faces/types'
import {
  buoys,
  outputs,
  cycles,
  intervals,
  logic,
  directions,
  playhead,
  retime,
  waveAt,
  buoyAt,
  modulate,
  shuffle,
  shift,
  sampleEdge,
} from '@waterfallmusic/sdk/constellation/wavebuoys'

const brass = '#ffd184'
const seaGlass = '#8ff4e1'
const ink = '#0a2432'
const enamel = '#ff7759'
const ivory = '#fff2cf'
const lettering = 'font:700 11px/1.2 system-ui;letter-spacing:.06em;text-transform:uppercase'
const row = 'display:flex;align-items:center;gap:5px;flex-wrap:wrap;justify-content:space-between'
const select = 'color:#fce8bc;border-color:#57818c;background:#0a2330;padding:2px;font:600 12px system-ui'
const rail =
  'display:grid;grid-template-columns:minmax(0,1fr);gap:6px;min-width:0;padding:7px;border-radius:6px;border:1px solid #6ca3ac55;background:#0b2634;box-shadow:inset 0 2px 4px #00101f99'

function key(active: boolean, accent = brass) {
  const paint = active ? accent : '#244655'
  return `min-width:0;padding:3px 4px;line-height:1;font-weight:700;font-size:12px;flex:auto;
    background:linear-gradient(170deg,#fff2,transparent 60%),${paint};color:${active ? ink : ivory};
    border:1px solid ${active ? '#fff7d1' : '#54808a'};border-radius:5px;
    box-shadow:inset 0 -3px #0003,0 1px 2px #031620, inset 0 1px #fff3`
}

function skyline() {
  return svg`<defs>
    <linearGradient id="buoySky" x2="0" y2="1">
      <stop stop-color="#39416c"/><stop offset=".25" stop-color="#d96561"/>
      <stop offset=".4" stop-color="#ffb35f"/><stop offset=".52" stop-color="#ffd07d"/>
      <stop offset=".521" stop-color="#5c92a0"/><stop offset="1" stop-color="#216478"/>
    </linearGradient>
    <linearGradient id="buoySea" x2=".15" y2="1">
      <stop stop-color="#47ddd6"/><stop offset=".44" stop-color="#037e9d"/><stop offset="1" stop-color="#053850"/>
    </linearGradient>
    <linearGradient id="buoyLens" x2="1" y2="0">
      <stop stop-color="#ffe5a4" stop-opacity=".7"/><stop offset="1" stop-color="#ffe2aa" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="buoyGloss">
      <stop stop-color="#fff" stop-opacity=".72"/><stop offset=".25" stop-color="#fff" stop-opacity=".12"/>
      <stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#441729" stop-opacity=".58"/>
    </linearGradient>
  </defs>
  <rect width="640" height="224" fill="url(#buoySky)"/>
  <circle cx="482" cy="76" r="60" fill="#fff6aa" opacity=".13"/>
  <circle cx="482" cy="76" r="48" fill="#fff4b6"/>
  <path d="M405 80h94m-66 9h123m-83 10h87M175 52h108M150 60h65" stroke="#ffa966" stroke-width="4" stroke-linecap="round"/>
  <path d="M76 34L345 6V62Z" fill="url(#buoyLens)"/>
  <path d="M0 90L43 79L92 99L140 82L169 96L206 89L247 101L299 105L343 113L417 105L460 112L560 91L595 88L640 64V120H0Z" fill="#645064"/>
  <path d="M0 103L64 91L135 110L246 107L265 119H0ZM501 115L539 105L554 99L568 103L620 87L640 90V119Z" fill="#273f59"/>
  <g stroke="#243049" stroke-linejoin="round" stroke-width="2.5">
    <path d="M61 101L68 45H81L89 101Z" fill="#fff1cc"/>
    <path d="M66 61L83 55L85 67L64 75ZM62 89L86 81L87 93L62 101Z" fill="#dc3f39" stroke="none"/>
    <path d="M65 44V27H84V44Z" fill="#ffd557"/>
    <path d="M62 27L74 17L87 27ZM74 17V10M60 44H89V48H60Z" fill="#e14645"/>
    <path d="M70 43V29M79 43V29" opacity=".6"/>
    <path d="M89 100V79H118V100Z" fill="#ffdfa7"/>
    <path d="M85 79L96 65H113L123 79Z" fill="#dc3f39"/>
    <path d="M99 97V86H106V97M49 103H127" fill="#26394c"/>
  </g>
  <path d="M0 104L49 95L123 98L157 116H0Z" fill="#1b3449"/>
  <path d="M306 25q10 -3 17 5q5 -11 15 -10m30 27q8 -4 14 4q4 -9 12 -8m181 -7q8 -4 13 3q4 -9 11 -8"
    stroke="#233050" stroke-width="3" stroke-linecap="round" fill="none"/>
  <g stroke="#ffefbb" fill="none" stroke-linecap="round">
    <path d="M451 126h62m-52 9h38m-49 8h48m-26 9h32" opacity=".91" stroke-width="3"/>
    <path d="M322 130h20m-121 7h36m335 -10h20m-566 6h18m82 -9h28m193 15h31" opacity=".5" stroke-width="2"/>
  </g>`
}

const level = (value: number) => 194 - 112 * value
const mooring = (i: number) => 20 + 40 * i

function float(i: number, height: number, water: number, held: boolean) {
  const x = mooring(i)
  const paint = held ? '#ffba27' : enamel
  const stripe = held ? ink : ivory
  return svg`<g transform=${'translate(' + x + ' ' + height.toFixed(2) + ')'}>
    <path d=${'M0 0V' + (224 - height)} fill="none" stroke="#022e40" stroke-width="2" opacity=".57"/>
    ${
      held
        ? svg`<path d=${'M0 0V' + (water - height)} stroke="#ffdc6f" stroke-width="3" stroke-dasharray="3 3"/>
      <circle cy=${water - height} r="4" fill="#ffffca" stroke="#614430"/>`
        : null
    }
    <ellipse cy="6" rx="16" ry="4" fill="#002d49" opacity=".59"/>
    <g stroke="#112b3b" stroke-width="2" stroke-linejoin="round">
      <path d="M-2 -15V-26H2V-15Z" fill=${stripe}/>
      <circle cy="-26" r="4.5" fill=${held ? '#fff49b' : ivory}/>
      <path d="M-11 6Q-16 0 -11 -6L-7 -18H7L11 -6Q16 0 11 6Z" fill=${paint}/>
      <path d="M-14 -4H14V1H-14Z" fill=${stripe}/>
    </g>
    <path d="M-10 5Q-14 0 -10 -6L-6 -17H6L10 -6Q14 0 10 5Z" fill="url(#buoyGloss)"/>
    ${held ? svg`<circle cy="-26" r="9" stroke="#fff2a7" stroke-width="2" fill="none" opacity=".75"/>` : null}
  </g>`
}

function harbor({ patch: p, tick, change }: Face) {
  const t = playhead(p, tick)
  const line = Array.from(
    { length: 161 },
    (_, j) => 4 * j + ',' + level(waveAt(p, t, j / 10 - 0.5)).toFixed(2),
  ).join(' ')
  return html`<svg width="100%" viewBox="0 0 640 232" role="img"
    aria-label="Harbor wave with sixteen buoys. Brass marks held heights."
    style="display:block;border-radius:8px;border:2px solid #e9bc78;box-shadow:0 2px 3px #00131c">
    ${skyline()}
    <polygon points=${'0,232 ' + line + ' 640,232'} fill="url(#buoySea)"/>
    <polyline points=${line} stroke="#e4ffff" stroke-width="4" fill="none"/>
    <polyline points=${line} transform="translate(0 8)" stroke="#a7fff8" stroke-width="2" opacity=".51" fill="none"/>
    ${buoys.map(i => float(i, level(buoyAt(p, tick, i)), level(waveAt(p, t, i)), !!(p.holds! & (1 << i))))}
    <path d="M320 202V232" stroke="#052636" stroke-width="5"/>
    ${buoys.map(
      i => svg`<g transform=${'translate(' + mooring(i) + ' 216)'}>
      ${
        (i + 1) % 4 === 0
          ? svg`<text text-anchor="middle" dominant-baseline="central" fill=${p.holds! & (1 << i) ? brass : ivory}
            style="font:700 clamp(16px,calc(36px - 3.25cqw),28px) monospace">${i + 1}</text>`
          : svg`<path d="M-9 0H9M-14 5H1" stroke="#76d2da" stroke-width="2" opacity=".56" stroke-linecap="round"/>`
      }
      <rect x="-20" y="-216" width="40" height="232" fill="transparent" style="cursor:pointer"
       @click=${() => change({ holds: p.holds! ^ (1 << i) })}>
        <title>${'Hold buoy ' + (i + 1)}</title>
      </rect>
    </g>`,
    )}
  </svg>`
}

// Two groups of eight wrap together at phone widths. The numbered keys are
// also the keyboard controls for tapping buoys in the harbor above.
function strip({ patch: p, change, tick }: Face, field: 'holds' | 'gates') {
  const holds = field === 'holds'
  const t = playhead(p, tick)
  const current = Math.floor(t) & 15
  const label = holds ? 'Hold buoy ' : 'Trigger step '
  return html`<div style="display:flex;flex-wrap:wrap;gap:4px" role="group" aria-label=${holds ? 'Held buoys' : 'Trigger row'}>
    ${[0, 8].map(
      start => html`<div style="display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:2px;flex:1 1 221px;min-width:0">
      ${buoys.slice(start, start + 8).map(i => {
        const active = !!(p[field]! & (1 << i))
        const live = !holds && current === i
        return html`<button type="button" style=${
          key(active, holds ? brass : seaGlass) +
          ';padding:1px;font:700 12px monospace;outline-offset:0;border-bottom:4px solid ' +
          (live ? enamel : '#0003')
        }
          aria-label=${label + (i + 1)} aria-pressed=${active}
          @click=${() => change({ [field]: p[field]! ^ (1 << i) })}>${i + 1}</button>`
      })}
    </div>`,
    )}
  </div>`
}

function choice(state: Face, key: string, label: string, options: string[]) {
  const { patch: p, change, tick } = state
  return html`<select aria-label=${label} style=${select} @change=${(e: Event) => {
    const edit = { [key]: Number((e.currentTarget as HTMLSelectElement).value) }
    change(key === 'wave' || key === 'scan' ? retime(p, tick, edit) : edit)
  }}>
    ${options.map((text, i) => html`<option value=${i} .selected=${p[key] === i}>${text}</option>`)}
  </select>`
}

function slider({ patch: p, change }: Face, key: string, label: string, name: string, min = 0) {
  const value = p[key]!
  return html`<label style="display:grid;grid-template-columns:minmax(0,1fr);min-width:0;flex:1;gap:1px">
    <span style="display:flex;justify-content:space-between;gap:2px;align-items:baseline;font-size:11px">
      ${label}<output style="color:#ffdf9e;font:700 11px monospace">${value}%</output>
    </span>
    <span style="display:grid;grid-template-columns:minmax(0,1fr);align-items:center;min-height:24px">
      ${rangeInput({
        label,
        name,
        value,
        min,
        max: 100,
        step: 1,
        unit: '%',
        tip: name,
        change: n => change({ [key]: n }),
      })}
    </span>
  </label>`
}

function socket(state: Face, i: number) {
  const { patch: p, change, tick, targets } = state
  const source = p['source' + i]!
  const name = 'Output ' + (i + 1)
  const v = Math.round(modulate(p, tick, i) * 100)
  const tint = p.holds! & (1 << (source - 1)) ? brass : seaGlass
  return html`<div style=${rail} role="group" aria-label=${name}>
    <div style=${row}>
      <span title=${targets[i]?.name ?? ''} style=${lettering + ';color:' + tint}>Out ${i + 1}</span>
      <div style="flex:1;min-width:18px;height:9px;background:#031620;box-shadow:0 1px #487081;overflow:hidden;border-radius:4px">
        <div style=${'width:' + v + '%;height:100%;background:' + tint}></div>
      </div>
      <output style="min-width:32px;text-align:right;font:12px monospace">${v}%</output>
      <select aria-label=${name + ' source'} style=${select}
        @change=${(e: Event) => change({ ['source' + i]: Number((e.currentTarget as HTMLSelectElement).value) })}>
        ${buoys.map(n => html`<option value=${n + 1} .selected=${source === n + 1}>Buoy ${n + 1}</option>`)}
      </select>
    </div>
    <div style="display:flex;gap:11px;min-width:0">
      ${slider(state, 'range' + i, 'Range', name + ' range', -100)}
      ${slider(state, 'center' + i, 'Center', name + ' center')}
    </div>
  </div>`
}

export const face: Draw = state => {
  const { patch: p, change, tick } = state
  const frozen = p.freeze! >= 0
  const t = playhead(p, tick)
  const mask = p.holds!
  const mixed = mask > 0 && mask < 65535
  const moveStyle = key(false) + (mixed ? '' : ';opacity:.55;cursor:default')
  const moveTip = mixed ? '' : 'All buoys have the same hold state'
  const waiting = p.logic === 1 && !Number.isFinite(sampleEdge(p, t, true))
  const flash = !waiting && t - sampleEdge(p, t) < 0.4
  return html`<div style="display:grid;grid-template-columns:minmax(0,1fr);gap:8px;background:linear-gradient(145deg,#245263,#0a202e);
    padding:7px;min-width:0;border:1px solid #779fa3;border-radius:9px;color:#fff2cf;box-shadow:inset 0 2px #ffffff28">
    ${harbor(state)}
    ${strip(state, 'holds')}
    <div style="display:flex;gap:6px;flex-wrap:wrap">
      <div style=${row + ';flex:1 1 220px'}>
        <span style=${lettering + ';display:grid;text-align:center;color:' + brass}>Hold
          ${mixed ? null : html`<span>${mask ? '16/16' : '0/16'}</span>`}
        </span>
        <button style=${key(mask === 65535)} @click=${() => change({ holds: 65535 })}>All</button>
        <button style=${key(mask === 0)} @click=${() => change({ holds: 0 })}>Clear</button>
        <button style=${moveStyle} ?disabled=${!mixed} title=${moveTip}
          @click=${() => change({ holds: shift(mask) })}>Shift</button>
        <button style=${moveStyle} ?disabled=${!mixed} title=${moveTip}
          @click=${() => change({ holds: shuffle(mask) })}>Shuffle</button>
      </div>
      <div style=${row + ';flex:1 1 220px'}>
        <span style=${lettering}>Wave</span>${choice(state, 'wave', 'Wave cycle', cycles)}
        <span style=${lettering}>Scan</span>${choice(state, 'scan', 'Scan cycle', cycles)}
        <button aria-pressed=${!!p.reverse} style=${key(!!p.reverse)}
          @click=${() => change(retime(p, tick, { reverse: 1 - p.reverse! }))}>Reverse</button>
        <button aria-pressed=${frozen} style=${key(frozen)}
          @click=${() => change(retime(p, tick, { freeze: frozen ? -1 : t }))}>Freeze</button>
      </div>
    </div>
    <div style=${rail}>
      <div style=${row}>
        <div style=${row + ';flex:1 1 212px'}>
          <span style=${lettering} title=${waiting ? 'No matching trigger' : 'Sample clock'}>
            <span style=${'color:' + (waiting ? enamel : flash ? brass : '#5f8192')}>${waiting ? '×' : '●'}</span> Sample
          </span>
          ${choice(state, 'interval', 'Sample interval', intervals)}
          ${choice(state, 'direction', 'Step direction', directions)}
        </div>
        <div style=${row + ';flex:1 1 212px;gap:8px'}>
          ${slider(state, 'slew', 'Slew', 'Step slew')}
          <span style=${lettering + ';color:' + seaGlass}>Trigger</span>
          ${choice(state, 'logic', 'Trigger logic', logic)}
        </div>
      </div>
      ${strip(state, 'gates')}
    </div>
    <div style="display:grid;gap:6px;grid-template-columns:repeat(auto-fit,minmax(min(214px,100%),1fr))">
      ${outputs.map(i => socket(state, i))}
    </div>
  </div>`
}
