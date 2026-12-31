import { focusedKey } from '@waterfallsim/sdk/input/focus'
import { html, svg } from 'lit'
import {
  cycle,
  expression,
  outputs,
  slope,
  sources,
  strands,
} from '@waterfallmusic/sdk/constellation/foldwater'
import type { Draw, Face } from '@waterfallmusic/sdk/constellation/faces/types'

const colors = ['#ff92a7', '#74e5cb', '#ffc360', '#c4aeff']
const ink = '#361f31'
const cream = '#fff0cf'
const row = 'display:flex;align-items:center;justify-content:space-between;gap:5px;flex-wrap:wrap'
const heading = 'margin:0;padding:8px 0;font-size:13px;color:#ffebc4;font-weight:650'
const positions = Array.from({ length: 8 }, (_, i) => i)

// Pullers rotate in opposite directions. The outer wheel stays bolted to the frame.
function puller(x: number, tick: number, color: string) {
  return svg`<g transform="translate(${x} 102)">
    <path d="M-27 72 L-20 0 Q0 -23 20 0 L27 72Z" fill="#79334c" stroke="#39162e" stroke-width="3"/>
    <path d="M-19 65 L-15 10 H15 L19 65Z" fill="url(#fw-gold)"/>
    <path d="M-25 63H25L29 73H-29Z" fill="#f4b160" stroke="#5b3040" stroke-width="2"/>
    <circle cy="4" r="37" fill="#220f20" opacity=".75"/>
    <circle r="36" fill="url(#fw-gold)" stroke="#4f293b" stroke-width="2"/>
    <g transform="rotate(${tick * 45})">
      <circle r="30" fill=${color} stroke="#58223c" stroke-width="4"/>
      ${positions.map(
        i => svg`<path d="M0 -7Q19 -10 10 -28L0 -30Q9 -13 -6 -4Z"
        fill="#fff4d9" transform="rotate(${i * 45})"/>`,
      )}
      <circle r="12" fill="url(#fw-gold)" stroke="#9a4e42" stroke-width="3"/>
      <path d="M-6 0H6" stroke="#632d3d" stroke-width="4" stroke-linecap="round"/>
    </g>
    <path d="M-28 -10A30 30 0 0 1 18 -24" fill="none" stroke="#fff" stroke-width="4" opacity=".65"/>
  </g>`
}

function pullerScope({ patch: p, readPatch = () => p, tick, change }: Face) {
  const wave = cycle(p)
  const at = (t: number) => 102 - 60 * wave[Math.floor(t * wave.length) % wave.length]!
  const trace = Array.from(
    { length: 513 },
    (_, i) => (i ? 'L' : 'M') + (52 + (456 * i) / 512).toFixed(1) + ' ' + at(i / 512).toFixed(1),
  ).join('')
  const phase = (((tick / (p.spacing! * 8)) % 1) + 1) % 1
  const cursor = 52 + 456 * phase
  const pull = (event: PointerEvent) => {
    const target = event.currentTarget as SVGSVGElement
    if (event.type === 'pointerdown') {
      if (event.button !== 0 || !event.isPrimary) return
      target.setPointerCapture(event.pointerId)
    }
    if (!target.hasPointerCapture(event.pointerId)) return
    const rect = target.getBoundingClientRect()
    const percent = (v: number) => Math.round(100 * Math.min(1, Math.max(0, v)))
    change({
      bend: percent((((event.clientX - rect.left) * 560) / rect.width - 52) / 456),
      fold: percent((162 - ((event.clientY - rect.top) * 200) / rect.height) / 120),
    })
  }
  const nudge = (e: KeyboardEvent) => {
    const delta = e.shiftKey ? 10 : 1
    const move = (n: number) => Math.min(100, Math.max(0, n))
    switch (e.key) {
      case 'ArrowLeft':
        change({ bend: move(readPatch().bend! - delta) })
        break
      case 'ArrowRight':
        change({ bend: move(readPatch().bend! + delta) })
        break
      case 'ArrowUp':
        change({ fold: move(readPatch().fold! + delta) })
        break
      case 'ArrowDown':
        change({ fold: move(readPatch().fold! - delta) })
        break
      default:
        return
    }
    e.preventDefault()
    e.stopPropagation()
  }
  return html`<svg viewBox="0 0 560 200" tabindex="0" role="group"
    aria-label=${`Ribbon · Bend ${p.bend} percent · Fold ${p.fold} percent`}
    aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown"
    style="display:block;width:100%;touch-action:none;cursor:crosshair;user-select:none;outline-offset:-3px"
    @pointerdown=${pull} @pointermove=${pull} @keydown=${focusedKey(nudge)}>
    <defs>
      <linearGradient id="fw-gold" x2="0" y2="1">
        <stop stop-color="#fff9cf"/><stop offset=".22" stop-color="#f3b26d"/>
        <stop offset=".54" stop-color="#aa563b"/><stop offset=".8" stop-color="#ffd380"/>
        <stop offset="1" stop-color="#9b4746"/>
      </linearGradient>
      <linearGradient id="fw-glass" x2="0" y2="1">
        <stop stop-color="#321730"/><stop offset=".48" stop-color="#5a2744"/><stop offset="1" stop-color="#291328"/>
      </linearGradient>
      <linearGradient id="fw-rose">
        <stop stop-color="#ff6576"/><stop offset=".48" stop-color="#ffabc2"/><stop offset="1" stop-color="#ed456a"/>
      </linearGradient>
      <pattern id="fw-paper" width="25" height="25" patternUnits="userSpaceOnUse" patternTransform="rotate(32)">
        <rect width="25" height="25" fill="#fff0cf"/><rect width="11" height="25" fill="#e95469"/>
      </pattern>
    </defs>
    <rect width="560" height="200" fill="url(#fw-paper)"/>
    <rect y="14" width="560" height="171" fill="url(#fw-glass)" stroke="#93514d" stroke-width="4"/>
    <path d="M0 16H560M0 184H560" stroke="#ffcd88" stroke-width="3"/>
    <g stroke="#f1ae9e" fill="none">
      ${Array.from(
        { length: 33 },
        (
          _,
          i,
        ) => svg`<path d=${`M${52 + i * 14.25} 17v${i % 4 ? 6 : 13}m0 ${i % 4 ? 154 : 140}v${i % 4 ? 6 : 13}`}
        stroke-width=${i % 4 ? 1 : 2} opacity=".8"/>`,
      )}
      ${positions.slice(1).map(i => svg`<path d=${`M${52 + i * 57} 34V166`} stroke-dasharray="2 4" opacity=".34"/>`)}
      <path d="M52 102H508M52 42H508M52 162H508" stroke-dasharray="4 6" opacity=".48"/>
    </g>
    <path d="M0 17H560V31L0 89Z" fill="#ffe1c4" opacity=".045"/>
    ${
      tick > 0
        ? svg`<path d=${`M${cursor - 8} 17h16l-8 13Z`} fill="#7ce6cf"/>
      <path d=${`M${cursor} 28V177`} stroke="#7ce6cf" stroke-width="2" opacity=".64"/>`
        : null
    }
    <g stroke-linecap="round" stroke-linejoin="round" fill="none">
      <path d=${trace} stroke="#1e0c22" opacity=".6" stroke-width="15" transform="translate(0 5)"/>
      <path d=${trace} stroke="#c13459" stroke-width="13"/>
      <path d=${trace} stroke="url(#fw-rose)" stroke-width="10" transform="translate(0 -1)"/>
      <path d=${trace} stroke="#fff2d3" stroke-width="10" stroke-dasharray="5 18" stroke-linecap="butt"
        stroke-dashoffset=${-tick * 11.5} transform="translate(0 -1)"/>
      <path d=${trace} stroke="white" stroke-opacity=".5" stroke-width="2" transform="translate(0 -3)"/>
    </g>
    ${tick > 0 ? svg`<circle cx=${cursor} cy=${at(phase)} r="8" fill="#79efcc" stroke="#471933" stroke-width="3"/>` : null}
    ${puller(45, tick, '#e35671')}${puller(515, -tick, '#1da998')}
    <g transform="translate(${52 + 4.56 * p.bend!} ${162 - 1.2 * p.fold!})" fill="none">
      <circle r="10" stroke="#3b1c36" stroke-width="6"/>
      <circle r="10" stroke="#fff4cc" stroke-width="3"/>
      <path d="M-17 0h6m22 0h6M0 -17v6m0 22v6" stroke="#fff4cc" stroke-width="3"/>
    </g>
  </svg>`
}

function controls({ patch: p, change }: Face) {
  const i = p.drone ? 0 : p.edit!
  const slider = (key: string, min: number, max: number, label: string, unit: string) => html`
    <input type="range" min=${min} max=${max} step="1" aria-label=${label} .value=${String(p[key])}
      aria-valuetext=${String(p[key]) + unit}
      style="min-width:0;width:100%;height:32px;margin:0;display:block"
      @input=${(e: Event) => change({ [key]: Number((e.currentTarget as HTMLInputElement).value) })}/>`
  const path = Array.from({ length: 89 }, (_, n) => {
    const t = (p.length! * n) / 88
    return (n ? 'L' : 'M') + (4 + n) + ' ' + (p.signed ? 16 - 12 * slope(p, t, t) : 28 - 24 * slope(p, t, t))
  }).join('')
  return html`<section style="border-top:1px solid #754052;accent-color:${colors[i]}">
    <h3 style=${heading}>${p.drone ? 'Root' : 'Strand ' + strands[i]} · Tuning &amp; expression</h3>
    ${expression.map(({ key, label, min, max, unit }) =>
      p.drone && key === 'note'
        ? null
        : html`
      <label style="display:grid;grid-template-columns:72px minmax(0,1fr) 56px;align-items:center;gap:5px">
        ${label}${slider(key + i, min, max, strands[i] + ' ' + label, unit)}
        <output style="text-align:right;font:12px monospace;color:${colors[i]}">${p[key + i]}${unit}</output>
      </label>`,
    )}
  </section>
  <section style="border-top:1px solid #754052;accent-color:#74e5cb">
    <div style=${row}>
      <h3 id="fw-matrix" style=${heading}>Modulation matrix</h3>
      <svg viewBox="0 0 96 32" width="96" height="32" role="img" aria-label="Slope envelope">
        <path d=${path} stroke="#73e5c6" stroke-width="2" fill="none"/>
      </svg>
    </div>
    <table aria-labelledby="fw-matrix" style="width:100%;table-layout:fixed;border-collapse:collapse;text-align:center;
      font-size:clamp(11px,3.7cqi,12px);font-variant-numeric:tabular-nums">
      <thead><tr>
        <td style="width:clamp(56px,13cqi,76px)"></td>
        ${outputs.map(dest => html`<th scope="col" style="padding:4px 0">${dest}</th>`)}
      </tr></thead>
      <tbody>${sources.map(
        source => html`<tr style="border-top:1px solid #754052">
        <th scope="row" style="text-align:left;color:#9df0d6">${source}</th>
        ${outputs.map(dest => {
          const unit = dest === 'Pitch' ? ' ct' : '%'
          return html`<td style="padding:0 clamp(2px,1cqi,6px) 5px">
            ${slider(source + dest, -100, 100, source + ' to ' + dest, unit)}
            <output>${p[source + dest]}${unit}</output>
          </td>`
        })}
      </tr>`,
      )}</tbody>
    </table>
  </section>`
}

export const face: Draw = state => {
  const { patch: p, readPatch = () => p, change, tick } = state
  const now = tick > 0 ? Math.floor(tick / p.spacing!) % 8 : -1
  const btn = 'flex:1 1 0;padding:4px 2px;min-height:36px;font-weight:700;border-radius:6px;'
  const grid = 'display:grid;grid-template-columns:repeat(9,minmax(0,1fr));gap:clamp(2px,2cqi - 3px,7px)'
  const panel =
    'display:grid;grid-template-columns:minmax(0,1fr);gap:7px;padding:8px clamp(3px,10cqi - 23px,8px);color:#ffe8ca;font-size:12px'
  return html`<section style="border:1px solid #ab6d65;border-radius:9px;overflow:hidden;background:linear-gradient(#622f45,#2e1b2b)">
    <div style="${row};padding:7px 10px;background:${cream};color:${ink};font:bold clamp(12px,3.1cqw,17px) Georgia,serif">
      <span>Bend ${p.bend}%</span><span>Fold ${p.fold}%</span><span>Sync ${p.sync!.toFixed(2)}×</span>
    </div>
    ${pullerScope(state)}
    <div style=${panel}>
      <div style=${row}>
        <button type="button" style=${btn} aria-pressed=${!p.drone} @click=${() => change({ drone: 0 })}>Pulses</button>
        <button type="button" style=${btn} aria-pressed=${!!p.drone} @click=${() => change({ drone: 1 })}>Hold root</button>
      </div>
      ${
        !p.drone
          ? html`<div style=${grid}>
        <span aria-hidden="true"></span>
        ${positions.map(n => html`<span style="text-align:center;color:${n === now ? '#fff1cb' : '#dcacac'};font:bold 12px monospace">${n + 1}</span>`)}
        ${strands.map(
          (name, i) => html`
          <button type="button" aria-label=${'Edit strand ' + name} aria-pressed=${i === p.edit}
            style="padding:0;border-radius:50%;border:1px solid ${colors[i]};color:${i === p.edit ? ink : colors[i]};background:${i === p.edit ? colors[i] : '#261223'};font-weight:bold"
            @click=${() => change({ edit: i })}>${name}</button>
          ${positions.map(n => {
            const key = 'hits' + i
            const active = !!(p[key]! & (1 << n))
            return html`<button type="button" aria-label=${'Strand ' + name + ' pulse ' + (n + 1)} aria-pressed=${active}
              style="min-height:36px;padding:0;border-radius:7px;border:${n === now ? '2px solid #ffedc1' : '1px solid #986373'};
              background:linear-gradient(#fff3,transparent 45%,#0002),${active ? colors[i] : '#3d2336'};
              box-shadow:inset 0 -3px #1a0b244d,0 2px 1px #220a1f;color:${active ? ink : '#b7808c'};font-size:14px"
              @click=${() => change({ [key]: readPatch()[key]! ^ (1 << n), edit: i })}>${active ? '●' : '·'}</button>`
          })}`,
        )}
      </div>`
          : html`<div style="text-align:center;color:#9df0d6">Strand A · Sustained root</div>`
      }
      <div>${controls(state)}</div>
    </div>
  </section>`
}
