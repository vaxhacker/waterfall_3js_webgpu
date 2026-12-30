import { html, svg } from 'lit'
import type { Draw, Face } from '@waterfallmusic/sdk/constellation/faces/types'
import {
  type Bank,
  cursor,
  curveData,
  output,
  response,
  segments,
} from '@waterfallmusic/sdk/constellation/bendbank'
import type { Patch } from '@waterfallmusic/sdk/constellation/types'

const inks = { a: '#ff8fbd', b: '#62e7e1' }
const points = Array.from({ length: segments + 1 }, (_, i) => i)
const at = (index: number) => 12 + (index * 232) / segments
const limit = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value))

function paint(event: PointerEvent, bank: Bank, { patch, change }: Face) {
  if (!event.isPrimary || event.button !== 0) return
  const board = event.currentTarget as SVGSVGElement
  const rect = board.getBoundingClientRect()
  board.setPointerCapture(event.pointerId)
  const xAt = (e: PointerEvent) =>
    limit((((e.clientX - rect.left) * 256) / rect.width - 12) / 232, 0, 1) * segments
  const bend = `${bank}bend${Math.min(segments - 1, Math.floor(xAt(event)))}`
  let previous: { index: number; y: number } | undefined
  const draw = (e: PointerEvent) => {
    if (e.pointerId !== event.pointerId) return
    if (event.altKey) {
      const delta = Math.round(((event.clientY - e.clientY) * 240) / rect.height)
      change({ [bend]: limit((patch[bend] ?? 0) + delta, -100, 100) })
      return
    }
    const index = Math.round(xAt(e))
    const y = limit(Math.round(112 - ((e.clientY - rect.top) * 124) / rect.height), 0, 100)
    const edit: Patch = { [bank + index]: y }
    if (previous) {
      const length = Math.abs(index - previous.index)
      for (let i = 1; i < length; i++) {
        const point = previous.index + i * Math.sign(index - previous.index)
        edit[bank + point] = Math.round(previous.y + ((y - previous.y) * i) / length)
      }
    }
    previous = { index, y }
    change(edit)
  }
  board.onpointermove = draw
  board.onlostpointercapture = () => {
    board.onpointermove = null
    board.onlostpointercapture = null
  }
  if (!event.altKey) draw(event)
}

function graph(state: Face, bank: Bank, x: number) {
  const { change, patch, targets, tick } = state
  const color = inks[bank]
  const name = bank.toUpperCase()
  const other = bank === 'a' ? 'b' : 'a'
  const centerX = at(x * segments)
  const centerY = 112 - response(patch, bank, x) * 100
  const amount = output(patch, tick, bank === 'a' ? 0 : 1)
  const line = Array.from(
    { length: 129 },
    (_, i) => `${at(i / 16)} ${(112 - response(patch, bank, i / 128) * 100).toFixed(2)}`,
  ).join(' L')
  const copy = () =>
    change(
      curveData(
        other,
        points.map(i => patch[bank + i] ?? 0),
        points.slice(1).map(i => patch[`${bank}bend${i - 1}`] ?? 0),
      ),
    )
  const range = (key: string, label: string, min: number) => html`
    <span style="display:grid;grid-template-columns:minmax(0,1fr) 4ch;align-items:center;gap:4px">
      <input type="range" min=${min} max="100" step="1" .value=${String(patch[key])}
        aria-label=${`${name} ${label}`}
        style="width:100%;min-width:0;margin:0;accent-color:${color};height:30px"
        @input=${(event: Event) => change({ [key]: (event.target as HTMLInputElement).valueAsNumber })}>
      <span style="text-align:right">${patch[key]}</span>
    </span>`
  return html`
    <section style="min-width:0;background:#0e141a;border:1px solid ${color}65;border-radius:8px;padding:8px">
      <div style="display:flex;align-items:center;gap:8px;color:${color};font:600 13px monospace">
        <span>${bank === 'a' ? 'A · Reverse' : 'B · Forward'}</span>
        <span style="flex:1;height:6px;background:#29333e;border-radius:3px;overflow:hidden">
          <span style="display:block;height:100%;background:${color};width:${100 * amount}%"></span>
        </span>
        <span>${Math.round(amount * 100)}%</span>
      </div>
      <svg viewBox="0 0 256 124" preserveAspectRatio="none" role="img"
        aria-label=${`${name} response curve`}
        style="display:block;width:100%;height:138px;cursor:crosshair;touch-action:none"
        @pointerdown=${(event: PointerEvent) => paint(event, bank, state)}>
        ${points.map(i => svg`<path d=${`M${at(i)} 12v100`} stroke="#26323f"/>`)}
        ${[12, 37, 62, 87, 112].map(y => svg`<path d=${`M12 ${y}h232`} stroke=${y === 62 ? '#51606d' : '#26323f'}/>`)}
        <path d="M12 112L244 12" stroke="#53616d" stroke-dasharray="2 4"/>
        <path d=${`M${line} V112 H12Z`} fill=${color} fill-opacity=".10"/>
        <path d=${`M${line}`} fill="none" stroke=${color} stroke-width="2.4" stroke-linejoin="round"/>
        ${points.map(
          i => svg`<circle cx=${at(i)} cy=${112 - (patch[bank + i] ?? 0)} r="3.7"
          fill="#0e141a" stroke=${color} stroke-width="1.8"/>`,
        )}
        <path d=${`M${centerX} 5V119M7 ${centerY}H249`} stroke="#ffeda9" stroke-dasharray="2 3"/>
        <circle cx=${centerX} cy=${centerY} r="9" fill="#ffeda9" fill-opacity=".18"/>
        <circle cx=${centerX} cy=${centerY} r="4" fill="#ffeda9"/>
      </svg>
      <div style="display:flex;flex-wrap:wrap;gap:4px">
        <button type="button" @click=${() => change(curveData(bank, []))} aria-label=${`Reset ${name}`}>Reset</button>
        <button type="button" @click=${() =>
          change(
            curveData(
              bank,
              points.map(() => 0),
            ),
          )} aria-label=${`Clear ${name}`}>Clear</button>
        <button type="button" @click=${copy}>Copy to ${other.toUpperCase()}</button>
      </div>
      ${targets.map((target, i) =>
        target.name !== 'Unassigned' && i % 2 === (bank === 'a' ? 0 : 1)
          ? html`
        <div style="font-size:12px;margin-top:6px;overflow-wrap:anywhere;color:#d2dde7">
          ${target.name} · Base ${Math.round(target.value * 100)}%
        </div>`
          : null,
      )}
      <div role="group" aria-label="Curve ${name} points and bends"
        style="display:grid;grid-template-columns:16px repeat(2,minmax(0,1fr));align-items:center;gap:2px 8px;margin-top:8px;border-top:1px solid #374450;padding-top:6px;font:12px monospace;color:${color}">
        <span>#</span><span>Height</span><span>Bend right</span>
        ${points.map(
          i => html`<span>${i + 1}</span>${range(bank + i, `point ${i + 1}`, 0)}
          ${i < segments ? range(`${bank}bend${i}`, `bend ${i + 1}`, -100) : null}`,
        )}
      </div>
    </section>`
}

export const face: Draw = state => {
  const x = cursor(state.patch, state.tick)
  return html`
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,224px),1fr));gap:8px">
      ${graph(state, 'a', 1 - x)}${graph(state, 'b', x)}
    </div>
    <div style="display:flex;align-items:center;gap:10px;padding:8px 2px;color:#ffeda9;font:12px monospace">
      <span>SWEEP</span>
      <div style="height:4px;flex:1;background:linear-gradient(90deg,#ff8fbd,#62e7e1);position:relative;border-radius:2px">
        <span style="position:absolute;left:${x * 100}%;transform:translate(-50%,-5px);height:14px;width:5px;background:#ffeda9;box-shadow:0 0 0 2px #10151a"></span>
      </div>
      <span>${Math.round(x * 100)}%</span>
    </div>`
}
