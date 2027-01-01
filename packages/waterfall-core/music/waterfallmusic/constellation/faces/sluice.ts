import { html, svg } from 'lit'
import {
  amount,
  cuts,
  dice,
  lanes,
  memories,
  point,
  positions,
  sliceAt,
} from '@waterfallmusic/sdk/constellation/sluice'
import type { Draw } from '@waterfallmusic/sdk/constellation/faces/types'

const blue = '#49c9ff'
const colors = [blue, '#85d8f6', '#64aedb', '#68ded0', '#c5b1f2', '#98afff', '#a9dfed']
const row = 'display:flex;gap:5px;align-items:center;flex-wrap:wrap'
const button = (active: boolean, color = blue) =>
  `min-height:32px;padding:3px 8px;border-radius:4px;border:1px solid ${color}80;font:inherit;background:${active ? color : '#1a262d'};color:${active ? '#0d161b' : color}`
const columnButton = `${button(false)};min-width:36px;min-height:36px;font-size:18px`
const clamp = (n: number, max: number) => Math.max(0, Math.min(n, max))
const number = (e: Event) => Number((e.target as HTMLInputElement).value)

export const face: Draw = ({ patch: p, tick, change }) => {
  const n = p.steps!
  const steps = positions.slice(0, n)
  const index = Math.min(n - 1, p.focus!)
  const now = Math.max(0, tick)
  const active = Math.floor(now) % n
  const lane = p.lane!
  const ink = colors[lane]!
  const bank = Math.round(p.morph! / 100)
  const from = Math.floor(p.morph! / 100)
  const blend = p.morph! % 100
  const slot = point(bank, lane, index)
  const next = (p.seed! % 999) + 1
  const random = () =>
    change({
      seed: next,
      pin: 0,
      ...Object.fromEntries(steps.map(i => [`slice${i}`, Math.floor(dice(next, i) * n)])),
    })
  const rotate = (offset: number) =>
    change({
      pin: 0,
      ...Object.fromEntries(steps.map(i => [`slice${i}`, (p[`slice${i}`]! + offset + n) % n])),
    })
  const setColumn = (i: number) => change({ focus: (i + n) % n })
  const paint = (event: PointerEvent, target: number) => {
    const el = event.currentTarget as SVGSVGElement
    if (event.type === 'pointerdown') el.setPointerCapture(event.pointerId)
    else if (!el.hasPointerCapture(event.pointerId)) return
    const rect = el.getBoundingClientRect()
    const i = clamp(Math.floor((n * (event.clientX - rect.left)) / rect.width), n - 1)
    const y = 1 - (event.clientY - rect.top) / rect.height
    if (target < 0) change({ focus: i, pin: 0, [`slice${i}`]: clamp(Math.floor(y * n), n - 1) })
    else change({ focus: i, lane: target, [point(bank, target, i)]: clamp(Math.round(y * 100), 100) })
  }
  const grid = (event: PointerEvent) => paint(event, -1)
  const w = 256 / n
  const y = (i: number) => (n - 1 - i) * w
  const source = sliceAt(p, active)
  const laneKey = (e: Event) => change({ [slot]: number(e) })
  return html`<section style="display:grid;gap:9px;min-width:0;background:#151a1f;color:#f2f3f4;font:12px/1.3 system-ui;font-variant-numeric:tabular-nums">
    <div style="${row};justify-content:space-between">
      <div style=${row}>
        <button style=${button(!!p.lock)} aria-pressed=${!!p.lock}
          @click=${() => change({ lock: 1 - p.lock! })}>${p.lock ? 'Unlock audio' : 'Lock audio'}</button>
        <button style=${button(!!p.pin)} aria-pressed=${!!p.pin}
          @click=${() => change({ pin: p.pin ? 0 : sliceAt(p, index) + 1 })}>${p.pin ? 'Unpin' : 'Pin slice'}</button>
      </div>
      <b style="color:${blue}">Step ${active + 1} · Slice ${source + 1} · ${cuts(p, now)}×</b>
    </div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(218px,1fr));gap:10px">
      <div style="display:grid;gap:5px;align-content:start">
        <div style="${row};justify-content:space-between">
          <b>Slice order</b>
          <div style=${row}>
            <button style=${button(false)} aria-label="Raise all slices" @click=${() => rotate(1)}>+1</button>
            <button style=${button(false)} aria-label="Lower all slices" @click=${() => rotate(-1)}>−1</button>
            <button style=${button(false)} @click=${random}>Scatter</button>
            <button style=${button(false)} @click=${() =>
              change({ pin: 0, ...Object.fromEntries(steps.map(i => [`slice${i}`, i])) })}>Reset</button>
          </div>
        </div>
        <svg viewBox="0 0 256 256" preserveAspectRatio="none" role="img"
          aria-label="Slice address by playback step"
          style="width:100%;height:209px;cursor:crosshair;touch-action:none;background:#070f15;border-radius:4px"
          @pointerdown=${grid} @pointermove=${grid}>
          ${steps.map(
            i => svg`<g>
            <path d="M${i * w} 0v256M0 ${i * w}h256" stroke=${i % 4 ? '#15313d' : '#28556b'} stroke-width="1"/>
            <rect x=${i * w} width=${w} height="256" fill=${i === active ? blue : '#d3efff'}
              opacity=${i === active ? 0.22 : i === index ? 0.12 : 0}/>
            <rect x=${i * w + 1} y=${y(i) + 1} width=${w - 2} height=${w - 2} fill="#1a3d50" rx="2"/>
            <rect x=${i * w + 1} y=${y(sliceAt(p, i)) + 1} width=${w - 2} height=${w - 2}
              fill=${i === active ? '#e8f8ff' : blue} rx="2" opacity=${i === index || i === active ? 1 : 0.8}/>
          </g>`,
          )}
          <path d="M${(now % n) * w} 0v256" stroke="#fff" opacity=".7"/>
          <path d="M0 ${y(source) + w / 2}h256" stroke=${blue} stroke-dasharray="3 3" opacity=".65"/>
        </svg>
        <div style="${row};flex-wrap:nowrap">
          <button aria-label="Previous column" style=${columnButton} @click=${() => setColumn(index - 1)}>‹</button>
          <b style="min-width:2ch;text-align:center">${index + 1}</b>
          <button aria-label="Next column" style=${columnButton} @click=${() => setColumn(index + 1)}>›</button>
          <label style="display:flex;align-items:center;flex:1;gap:4px;min-width:0">
            Slice
            <input type="range" style="flex:1;min-width:28px;width:100%;height:30px;accent-color:${blue}"
              min="1" max=${n} .value=${String(sliceAt(p, index) + 1)}
              @input=${(e: Event) => change({ [`slice${index}`]: number(e) - 1, pin: 0 })}>
            ${sliceAt(p, index) + 1}
          </label>
        </div>
      </div>
      <div style="display:grid;gap:4px;align-content:start">
        ${lanes.map((label, l) => {
          const draw = (event: PointerEvent) => paint(event, l)
          return html`<div style="display:grid;grid-template-columns:74px 1fr;gap:4px">
            <button style="${button(lane === l, colors[l])};padding:2px" aria-pressed=${lane === l}
              @click=${() => change({ lane: l })}>${label}</button>
            <svg viewBox="0 0 256 36" preserveAspectRatio="none" role="img"
              aria-label="${label} blend · memory ${memories[bank]}"
              style="width:100%;height:32px;background:#070f15;border-radius:3px;cursor:crosshair;touch-action:none"
              @pointerdown=${draw} @pointermove=${draw}>
              ${steps.map(i => {
                const v = amount(p, l, i) * 0.35
                return svg`<rect x=${i * w} width=${w - 1} height="36"
                    fill=${i === active ? '#406079' : i === index ? '#264456' : '#0d1921'}/>
                  <rect x=${i * w} width=${w - 1} y=${36 - v} height=${v} rx="1" fill=${colors[l]}
                    opacity=${i === active ? 1 : 0.55 + 0.22 * (i % 2)}/>
                  <path d="M${i * w} ${35 - p[point(bank, l, i)]! * 0.34}h${w - 1}"
                    stroke="#f2ffff" opacity=${blend ? 0.75 : 0}/>`
              })}
              <path d="M${(now % n) * w} 0v36" stroke="#fff" opacity=".75"/>
            </svg>
          </div>`
        })}
        <label style="${row};min-height:34px;flex-wrap:nowrap;color:${ink}">
          <b>${memories[bank]} · ${lanes[lane]} ${index + 1}</b>
          <input type="range" min="0" max="100" .value=${String(p[slot])} @input=${laneKey}
            style="min-width:36px;flex:1;height:30px;margin:0;accent-color:${ink}">
          ${p[slot]}%
        </label>
      </div>
    </div>
    <div style="${row};padding:6px;border:1px solid #304854;border-radius:6px">
      ${memories.map(
        (
          name,
          i,
        ) => html`<button style="${button(bank === i)};flex:1;min-width:36px;min-height:36px" aria-label="Edit memory ${name}"
        aria-pressed=${bank === i} @click=${() => change({ morph: i * 100 })}>${name}</button>`,
      )}
      <label style="display:flex;flex:1 1 175px;align-items:center;gap:5px">
        Morph
        <input type="range" min="0" max="300" .value=${String(p.morph)}
          style="height:28px;min-width:45px;flex:1;accent-color:${blue}" @input=${(e: Event) => change({ morph: number(e) })}>
        <b style="color:${blue}">${memories[from]}${blend ? ' / ' + memories[from + 1] + ' ' + blend + '%' : ''}</b>
      </label>
    </div>
  </section>`
}
