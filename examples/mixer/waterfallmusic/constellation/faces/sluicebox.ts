import { illustratedDial } from '@waterfallmusic/sdk/illustrated'
import { html, svg } from 'lit'
import type { Draw, Face } from '@waterfallmusic/sdk/constellation/faces/types'
import {
  dialMap,
  freeze,
  historyRow,
  lanes,
  operand,
  reading,
  replay,
  shape,
} from '@waterfallmusic/sdk/constellation/sluicebox'

const sea = '#80ffcf'
const brass = '#ffd383'
const paper = '#f8eed5'
const pairs = 'display:grid;gap:6px;align-items:end;grid-template-columns:repeat(2,minmax(0,1fr))'
const bank = 'display:grid;gap:4px;grid-template-columns:repeat(4,minmax(0,1fr))'
const inset =
  'display:grid;gap:7px;padding:8px;background:#112f32;border:1px solid #071e24;border-radius:6px;box-shadow:inset 0 2px 6px #0009,0 1px #99c5ae'
const decimal = (n: number) => (n > 0 ? '+' : '') + n.toFixed(2)
const marks = ['=', '+', '−', '×', '÷', 'μ', '∿', '⇐']

function key(active: boolean, accent = brass) {
  return (
    'min-width:0;padding:3px 2px;min-height:37px;font:bold 12px system-ui;border-radius:5px;overflow-wrap:anywhere;' +
    'border:1px solid #081e22;box-shadow:inset 0 1px #fff7,inset 0 -3px #0003,0 2px #061920;' +
    (active
      ? 'color:#102d31;background:linear-gradient(#fff2,' + accent + '),' + accent
      : 'color:#fff8de;background:linear-gradient(#397076,#225158)')
  )
}

function menu({ patch, change }: Face, id: string, label: string) {
  const field = dialMap.get(id)!
  return html`<label style="display:grid;min-width:0;gap:3px">${label}
    ${
      illustratedDial(field, patch[id]!, v => change({ [id]: v })) ??
      html`<select aria-label=${field.label} style="width:100%;padding:4px 2px;min-height:36px;text-overflow:ellipsis;color:#14313a;background:#f6eac8;font-weight:700"
      @change=${(e: Event) => change({ [id]: Number((e.currentTarget as HTMLSelectElement).value) })}>
      ${field.choices!.map((s, i) => html`<option value=${i} .selected=${patch[id] === i}>${s}</option>`)}
    </select>`
    }
  </label>`
}

function slider({ patch, change }: Face, id: string, label: string) {
  const field = dialMap.get(id)!
  const value = patch[id]!
  const text = field.step < 1 ? decimal(value) : value + (field.unit ?? '')
  return html`<label style="display:grid;min-width:0">
    <span style="display:flex;gap:2px 5px;justify-content:space-between;flex-wrap:wrap;align-items:baseline">${label}
      <output style="font:bold 12px monospace;color:#80ffcf">${text}</output>
    </span>
    <input type="range" aria-label=${field.label} aria-valuetext=${text} min=${field.min} max=${field.max} step=${field.step}
      .value=${String(value)} style="width:100%;height:34px;margin:0;accent-color:#ffbf5f"
      @input=${(e: Event) => change({ [id]: (e.currentTarget as HTMLInputElement).valueAsNumber })}>
  </label>`
}

function cog(x: number, spin: number) {
  return svg`<g transform=${`translate(${x} 60) rotate(${spin})`}>
    <circle r="27" fill="#141f22" stroke="#ce9851" stroke-width="3"/>
    ${Array.from(
      { length: 12 },
      (_, j) => svg`<g transform=${`rotate(${j * 30})`}>
      <path d="M-4-31H4L6-22H-6Z" fill="#ffd488"/>
      <path d="M-2-22H2V0H-2Z" fill="#d4984e"/>
    </g>`,
    )}
    <circle r="22" fill="none" stroke="#fff2b3" stroke-width="2"/>
    <circle r="10" fill="#ee975b" stroke="#723a26" stroke-width="2"/>
    <path d="M-6 0H6" stroke="#5b3723" stroke-width="3"/>
  </g>`
}

// Eight floats share a brass bridge. The rack behind each float indicates
// the signed value while the mark stamped into the float shows its operator.
function gauges({ patch: p, tick }: Face, row: number[]) {
  const phase = ((tick % 16) * Math.PI) / 2
  return html`<svg viewBox="0 0 480 120" style="width:100%;display:block" role="img"
      aria-label=${'Modulation values. ' + lanes.map((s, i) => s + ' ' + decimal(row[i]!)).join(', ')}>
    <defs>
      <linearGradient id="sluice-cylinder">
        <stop stop-color="#0c2129"/><stop offset=".34" stop-color="#32575e"/>
        <stop offset=".64" stop-color="#163739"/><stop offset="1" stop-color="#071820"/>
      </linearGradient>
      <linearGradient id="sluice-bridge" x2="0" y2="1">
        <stop stop-color="#8e552a"/><stop offset=".23" stop-color="#ffe8a8"/>
        <stop offset=".44" stop-color="#d59750"/><stop offset=".88" stop-color="#a66535"/><stop offset="1" stop-color="#563723"/>
      </linearGradient>
    </defs>
    <rect width="480" height="120" rx="7" fill="#0b272a"/>
    ${[0, 1, 2].map(
      j => svg`<path fill="none" stroke=${['#135d65', '#1c7879', '#40af9b'][j]}
      stroke-width="6" d=${Array.from(
        { length: 49 },
        (_, i) => (i ? 'L' : 'M') + i * 10 + ' ' + (88 + 7 * j + 3 * Math.sin(i + phase + j)),
      ).join(' ')}/>`,
    )}
    ${cog(39, tick * 15)}${cog(441, -tick * 15)}
    ${row.map((v, i) => {
      const y = 60 - 33 * v
      const color = i === p.edit ? '#ffad56' : v < 0 ? '#97d9ff' : sea
      return svg`<g transform=${`translate(${93 + 42 * i} 0)`}>
        <rect x="-18" width="36" y="9" height="103" rx="6" stroke="#01151c" stroke-width="3" fill="url(#sluice-cylinder)"/>
        <path d="M0 10V110" stroke="#d5b475" stroke-width="4"/>
        <path d="M-1 10V110" stroke="#fff3bb"/>
        <rect x="-13" y=${y} width="26" height=${110 - y} fill=${color} opacity=".26"/>
        ${Array.from(
          { length: 9 },
          (_, k) => svg`<path d=${'M-16 ' + (24 + 9 * k) + 'h' + (k % 4 ? 4 : 9)}
          stroke="#e7efdd" opacity=".75" stroke-width="1.5"/>`,
        )}
        <g transform=${`translate(0 ${y})`}>
          <rect x="-15" y="-12" width="30" height="28" rx="6" fill="#081b21"/>
          <rect x="-15" y="-13" width="30" height="26" rx="6" fill=${color}/>
          <path d="M-12-10H12" stroke="white" stroke-width="2" opacity=".75"/>
          <text y="7" text-anchor="middle" fill="#072632" font-family="monospace" font-size="22" font-weight="bold">${marks[p['op' + i]!]}</text>
        </g>
      </g>`
    })}
    ${[4, 106].map(
      y => svg`<g transform=${'translate(0 ' + y + ')'}>
      <rect x="5" width="470" height="10" rx="4" fill="url(#sluice-bridge)"/>
      ${[16, 60, 420, 464].map(x => svg`<circle cx=${x} cy="5" r="3.4" fill="#714220" stroke="#ffe0a0"/>`)}
    </g>`,
    )}
  </svg>`
}

function arithmetic(state: Face, row: number[]) {
  const { patch: p, change } = state
  const i = p.edit!
  const op = p['op' + i]!
  return html`<div style=${inset}>
    <div style="display:flex;gap:4px;justify-content:space-between;align-items:center;flex-wrap:wrap">
      <strong style="color:#ffcf8b">${i + 1} · ${lanes[i]}</strong>
      <span style="font:bold 13px monospace">${decimal(row[i]!)} ${marks[op]} ${op ? decimal(operand(p, row, i)) : 'hold'}</span>
    </div>
    ${
      p.mode
        ? html`<button style=${key(false)} @click=${() => change({ mode: 0, origin: Math.ceil(state.tick) })}>Resume live calculation</button>`
        : html`<div style=${pairs}>
          ${menu(state, 'op' + i, 'Operation')}
          ${op ? menu(state, 'arg' + i, 'Operand') : html`<div style="align-self:center">Seed held</div>`}
        </div>`
    }
    <div style=${pairs}>
      ${p.mode ? html`<span style="align-self:center">Frozen lane ${i + 1}</span>` : slider(state, 'seed' + i, 'Seed')}
      ${slider(state, 'depth' + i, 'Depth')}
    </div>
  </div>`
}

function timing(state: Face) {
  const { patch: p, change, tick } = state
  return html`<div style=${inset}>
    <div style=${pairs}>
      ${menu(state, 'clock', 'Clock')}
      ${p.clock ? slider(state, 'period', 'Frame') : menu(state, 'division', 'Frame')}
    </div>
    ${
      p.mode
        ? html`<span>Repeating ${p.stored} frozen frames</span>`
        : slider(state, p.clock ? 'resetMs' : 'cycle', 'Reset every')
    }
    <button style=${key(false)} @click=${() => change({ origin: Math.ceil(tick) })}>Restart on next step</button>
  </div>`
}

function memory(state: Face, index: number) {
  const { patch: p, change, tick, tempo = 120 } = state
  const mode = p.mode!
  return html`<div style=${inset}>
    ${
      p.stored
        ? html`
      <div style="display:flex;gap:2px;background:#051d25;padding:4px">
        ${Array.from(
          { length: p.stored },
          (
            _,
            j,
          ) => html`<div style=${'display:grid;flex:1;gap:1px;padding:2px 1px;background:' + (j === index ? brass : '#123739')}>
          ${historyRow(p, j).map((v, i) => html`<span style=${'height:4px;background:' + (v < 0 ? '#7ccfff' : sea) + ';opacity:' + (0.25 + 0.75 * Math.abs(v)) + (i === p.edit ? ';outline:1px solid white' : '')}></span>`)}
        </div>`,
        )}
      </div>
      <div style=${pairs}>
        ${replay.map(
          (label, i) => html`<button aria-pressed=${mode === i} style=${key(mode === i, sea)}
          @click=${() => change({ mode: i, origin: Math.ceil(tick) })}>${label}</button>`,
        )}
      </div>
    `
        : null
    }
    ${
      !mode
        ? html`<div style=${pairs}>${slider(state, 'count', 'Length')}
      <button style=${key(true)} @click=${() => change(freeze(p, tick, tempo))}>${p.stored ? 'Refreeze' : 'Freeze'}</button>
    </div>`
        : html`<span>${index + 1} of ${p.stored} frames</span>`
    }
  </div>`
}

function tone(state: Face) {
  const { patch: p, change } = state
  return html`<div style=${inset}>
    <div style=${pairs}>
      ${menu(state, 'direction', 'Sample')}
      ${menu(state, 'scale', 'Scale')}
      ${p.scale === 7 ? Array.from({ length: 6 }, (_, i) => slider(state, 'cents' + i, 'Degree ' + (i + 2))) : null}
      ${menu(state, 'filter', 'Filter')}
      ${slider(state, 'curve', 'Fade curve')}
    </div>
    ${slider(state, 'feedback', 'Echo feedback')}
    <div style=${pairs}>
      <button style=${key(false)} @click=${() => change({ take: (p.take! % 65535) + 1 })}>${p.take ? 'Retake 1 s' : 'Take Falls 1 s'}</button>
      ${
        p.take
          ? html`<button style=${key(false)} @click=${() => change({ take: 0 })}>Use source</button>`
          : html`<span style="align-self:center">Source card</span>`
      }
    </div>
  </div>`
}

export const face: Draw = state => {
  const { patch: p, change, tick, tempo = 120 } = state
  const { frame, row, index } = reading(p, tick, tempo)
  const v = shape(p, row, 110)
  return html`<section style=${`display:grid;gap:7px;min-width:0;padding:7px;font:12px/1.35 system-ui;color:${paper};border:2px solid #997051;border-radius:9px;background:linear-gradient(106deg,#336368,#153d42 67%,#2c5550);box-shadow:inset 0 1px 2px #dbfff0a8,inset 0 -4px #042427`}>
    <div style="display:flex;justify-content:space-between;gap:3px 6px;flex-wrap:wrap;background:#071e24;border-bottom:1px solid #8aa899;padding:5px;color:#96ffcb;font:bold 12px monospace">
      <span>${replay[p.mode!]} · ${String((index >= 0 ? index : frame) + 1).padStart(2, '0')}</span>
      <span>${p.take ? 'Falls' : Math.round(v.size * 1000) + ' ms'} · ${Number(v.pitch.toFixed(2))} st</span>
    </div>
    ${gauges(state, row)}
    <div role="group" aria-label="Select arithmetic lane" style=${bank}>
      ${lanes.map(
        (lane, i) => html`<button aria-label=${(i + 1) + ' · ' + lane} aria-pressed=${p.edit === i}
        style=${key(p.edit === i) + ';font-size:clamp(10px,3.7cqw,13px)'}
        @click=${() => change({ edit: i, page: 0 })}>
        ${i === 5 ? 'Res.' : lane}
        <span style="font:12px monospace;display:block">${decimal(row[i]!)}</span>
      </button>`,
      )}
    </div>
    <div role="group" aria-label="Editor page" style=${bank}>
      ${['Lanes', 'Clock', 'History', 'Tone'].map(
        (name, i) => html`<button aria-pressed=${p.page === i} style=${key(p.page === i, sea)}
        @click=${() => change({ page: i })}>${name}</button>`,
      )}
    </div>
    ${p.page === 0 ? arithmetic(state, row) : p.page === 1 ? timing(state) : p.page === 2 ? memory(state, index) : tone(state)}
  </section>`
}
