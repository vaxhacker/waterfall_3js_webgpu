import { focusedKey } from '@waterfallsim/sdk/input/focus'
import { html, svg } from 'lit'
import { move, paths, shapes, signal, turn } from '@waterfallmusic/sdk/constellation/gyre'
import type { Draw, Face } from '@waterfallmusic/sdk/constellation/faces/types'

const ink = ['#72e3cd', '#c6eb86', '#99baff', '#f6bd86']
const letters = ['A', 'B', 'C']
const clamp = (n: number) => Math.round(Math.min(100, Math.max(0, n)))
const value = (event: Event) => Number((event.currentTarget as HTMLInputElement).value)
const tiny = 'font:12px/1.35 ui-monospace,monospace;font-variant-numeric:tabular-nums'
const rim = 'background:#0e151a;border:1px solid #35474d;border-radius:9px'
const choice =
  'min-width:0;width:100%;font:inherit;background:#1b282d;color:#f2f3f4;border:1px solid #41575d;border-radius:5px;height:32px'

function dialPad({ patch: p, tick, change }: Face) {
  const x = p.x!
  const y = p.y!
  const place = (a: number, b: number) => change(move(p, tick, { x: clamp(a), y: clamp(b) }))
  const drag = (e: PointerEvent) => {
    const button = e.currentTarget as HTMLButtonElement
    if (!e.isPrimary) return
    if (e.type === 'pointerdown' && e.button === 0) button.setPointerCapture(e.pointerId)
    if (!button.hasPointerCapture(e.pointerId)) return
    const box = button.getBoundingClientRect()
    place((100 * (e.clientX - box.left)) / box.width, (100 * (box.bottom - e.clientY)) / box.height)
  }
  const home = () => place(50, 50)
  const release = () => {
    if (p.spring) home()
  }
  const arrows = (e: KeyboardEvent) => {
    const n = e.shiftKey ? 10 : 2
    if (e.key === 'ArrowLeft') place(x - n, y)
    else if (e.key === 'ArrowRight') place(x + n, y)
    else if (e.key === 'ArrowUp') place(x, y + n)
    else if (e.key === 'ArrowDown') place(x, y - n)
    else if (e.key === 'Home') home()
    else return
    e.preventDefault()
    e.stopPropagation()
  }
  const points = letters.map((name, i) => {
    const angle = turn(p, tick, i) * Math.PI * 2
    const r = (84 * p[`radius${i}`]!) / 100
    return { name, color: ink[i], r, x: 110 + Math.cos(angle) * r, y: 110 - Math.sin(angle) * r }
  })
  return html`<div style="flex:1 1 175px;min-width:0;display:grid;justify-items:center;gap:5px">
    <button type="button" aria-label=${`Reach ${x * 2} percent, speed ${(2 ** ((y - 50) / 50)).toFixed(2)} times.`}
      style="display:block;width:100%;max-width:220px;aspect-ratio:1;height:auto;touch-action:none;padding:0;cursor:crosshair;background:#0b1518;border:1px solid #33494b;border-radius:8px"
      aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown Home Enter"
      @pointerdown=${drag} @pointermove=${drag} @lostpointercapture=${release}
      @keydown=${focusedKey(arrows)} @keyup=${focusedKey((e: KeyboardEvent) => {
        if (e.key.startsWith('Arrow')) release()
      })}
      @click=${(e: MouseEvent) => {
        if (!e.detail) home()
      }}>
      <svg viewBox="0 0 220 220" aria-hidden="true" style="display:block;width:100%;pointer-events:none">
        <circle cx="110" cy="110" r="98" fill="#101f23" stroke="#253e41"/>
        ${Array.from(
          { length: 48 },
          (_, i) => svg`<path transform=${`rotate(${i * 7.5} 110 110)`}
          d=${i % 4 ? 'M110 14v3' : 'M110 13v7'} stroke=${i % 4 ? '#4f7477' : '#a1c9bf'} stroke-width="1.5"/>`,
        )}
        <path d="M110 19v182 M19 110h182" stroke="#304b4f" stroke-dasharray="2 4"/>
        ${points.map(o => svg`<circle cx="110" cy="110" r=${o.r} stroke=${o.color} stroke-opacity=".34" fill="none"/>`)}
        <polygon points=${points.map(o => `${o.x},${o.y}`).join(' ')} stroke="#94dab8" fill="#9cf0cb" fill-opacity=".08" stroke-opacity=".5"/>
        ${points.map(
          o => svg`
          <path d=${`M110 110 L${o.x} ${o.y} H204`} fill="none" stroke=${o.color} stroke-opacity=".58"/>
          <circle cx="204" cy=${o.y} r="2" fill=${o.color}/>
          <circle cx=${o.x} cy=${o.y} r="11" fill="#0e191d" stroke=${o.color} stroke-width="1.6"/>
          <text x=${o.x} y=${o.y + 4} text-anchor="middle" font-size="12" fill=${o.color}>${o.name}</text>`,
        )}
        <g transform=${`translate(${x * 2.04 + 8} ${212 - y * 2.04})`}>
          <path d="M-7 0L0 -7L7 0L0 7Z" fill="#ffdb97" stroke="#3a301c"/>
          <circle r="2" fill="#413b2b"/>
        </g>
      </svg>
    </button>
    <div style=${`${tiny};color:#ffdb97`}>Reach ${x * 2}% · Speed ${(2 ** ((y - 50) / 50)).toFixed(2)}×</div>
    <div style="display:flex;gap:5px">
      <button type="button" style="min-height:32px" aria-pressed=${!!p.spring}
        @click=${() => change({ spring: p.spring ? 0 : 1 })}>Spring ${p.spring ? 'on' : 'off'}</button>
      <button type="button" style="min-height:32px" @click=${home}>Center</button>
    </div>
  </div>`
}

function oscillators({ patch: p, tick, change }: Face) {
  return html`<div style="flex:1.15 1 205px;min-width:0;display:grid;gap:5px">
    ${letters.map(
      (letter, i) => html`<div style=${`${rim};padding:5px 9px;color:${ink[i]}`}>
      ${(['cycle', 'radius', 'phase'] as const).map((base, j) => {
        const key = base + i
        const name = ['Steps', 'Radius', 'Phase'][j]!
        const unit = ['', '%', '°'][j]
        return html`<label style=${`${tiny};display:grid;align-items:center;grid-template-columns:12px 47px minmax(0,1fr) 38px;gap:3px`}>
          <strong>${j === 0 ? letter : ''}</strong><span>${name}</span>
          <input aria-label=${`${letter} ${name}`} type="range" min=${j ? 0 : 2} max=${[64, 100, 359][j]}
            style="min-width:0;width:100%;height:30px;margin:0;accent-color:currentColor;color:inherit"
            .value=${String(p[key])} @input=${(e: Event) => change(move(p, tick, { [key]: value(e) }))}/>
          <span style="text-align:right">${p[key]}${unit}</span>
        </label>`
      })}
    </div>`,
    )}
  </div>`
}

function output({ patch: p, tick, change, targets }: Face, i: number) {
  const tint = ink[i]!
  const number = i + 1
  const choose = (key: string, options: string[]) => html`
    <select aria-label=${`Output ${number}${key === 'path' ? ' signal' : ' shape'}`} style=${choice}
      @change=${(e: Event) => change({ [key + i]: value(e) })}>
      ${options.map((option, index) => html`<option value=${index} .selected=${index === p[key + i]}>${option}</option>`)}
    </select>`
  const line = Array.from(
    { length: 97 },
    (_, n) => `${n * 2},${(27 - signal(p, tick + n / 6 - 16, i) * 24).toFixed(1)}`,
  ).join(' ')
  const current = signal(p, tick, i)
  const target = targets[i]
  return html`<div style=${`${rim};padding:7px;min-width:0;display:grid;gap:5px`}>
    <div style=${`${tiny};display:flex;gap:6px;color:${tint}`}>
      <b>${number}</b>
      <span style="flex:1;min-width:0;overflow-wrap:anywhere">${target?.name || 'Unassigned'}</span>
      <span style="min-width:8ch;text-align:right">Out ${Math.round(current * 100)}%</span>
    </div>
    <svg viewBox="0 0 196 30" preserveAspectRatio="none" aria-hidden="true" style="width:100%;height:32px;background:#0a1014">
      <path d="M0 15h194M48 0v30M96 0v30M144 0v30" stroke="#304349" stroke-dasharray="2 3"/>
      <polyline points=${line} stroke=${tint} fill="none" stroke-width="1.5" vector-effect="non-scaling-stroke"/>
      <circle cx="192" cy=${27 - current * 24} r="2.5" fill=${tint}/>
    </svg>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;font-size:12px">
      ${choose('path', paths)}${choose('shape', shapes)}
    </div>
    <label style=${`${tiny};display:flex;align-items:center;gap:5px;color:${tint}`}>
      Depth <input type="range" min="-100" max="100" aria-label=${`Output ${number} depth`}
        style="flex:1;min-width:0;width:0;height:26px;margin:0;color:inherit;accent-color:currentColor"
        .value=${String(p[`depth${i}`])} @input=${(e: Event) => change({ [`depth${i}`]: value(e) })}/>
      <span style="min-width:5ch;text-align:right">${p[`depth${i}`]}%</span>
    </label>
  </div>`
}

export const face: Draw = state => html`<div style="display:grid;gap:8px;min-width:0">
  <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px">
    ${dialPad(state)}${oscillators(state)}
  </div>
  <div style="display:grid;gap:6px;grid-template-columns:repeat(auto-fit,minmax(min(205px,100%),1fr))">
    ${ink.map((_, i) => output(state, i))}
  </div>
</div>`
