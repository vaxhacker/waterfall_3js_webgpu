import { focusedKey } from '@waterfallsim/sdk/input/focus'
import { html, svg } from 'lit'
import { partial, period, ratio, springs } from '@waterfallmusic/sdk/constellation/eightings'
import type { Draw, Face } from '@waterfallmusic/sdk/constellation/faces/types'

const colors = ['#ff8577', '#ffb275', '#f7df75', '#9cdda1', '#58d9cd', '#78bcfc', '#b3a2ff', '#ff9ac2']
const digits = 'font:600 12px/1.2 ui-monospace,monospace;font-variant-numeric:tabular-nums'
const print = (value: number) => Number(value.toFixed(2)).toString()

// A one-cycle preview of the mixed partials, with the host pulse moving the glint.
function marquee({ patch, tick }: Face) {
  const phase = (tick / period(patch)) % 1
  const tones = springs.map(n => partial(patch, n))
  const scale =
    18 /
    Math.max(
      1,
      tones.reduce((sum, p) => sum + p.volume, 0),
    )
  const y = (t: number) =>
    101 - scale * tones.reduce((sum, p) => sum + p.volume * Math.sin(2 * Math.PI * p.ratio * t), 0)
  const trail = Array.from({ length: 181 }, (_, i) => 280 + i * 1.5 + ',' + y(i / 180).toFixed(1)).join(' ')
  const script =
    'M103 29C113 9 66 24 72 34C75 40 103 41 98 51C90 65 54 65 65 51L70 49' +
    ' M114 38L103 76M112 45C137 22 134 57 115 58Q111 58 111 54Q118 65 137 41L141 37L136 55Q147 31 153 39L152 44' +
    ' M163 38L158 52Q155 62 169 51L176 38L171 55Q199 21 189 49Q186 60 199 51' +
    ' M219 39C204 29 192 64 207 54L219 39L211 65C201 85 185 71 208 62Q220 57 233 38' +
    ' M234 38C242 31 236 43 239 46C249 56 218 61 228 51Q237 58 253 48'
  return html`<svg viewBox="0 0 600 126" width="100%" style="display:block;border-radius:6px 6px 0 0" aria-hidden="true">
    <defs>
      <linearGradient id="spring-sky" x2="0" y2="1">
        <stop stop-color="#30214f"/><stop offset=".5" stop-color="#b55573"/><stop offset=".84" stop-color="#ff9e70"/>
      </linearGradient>
      <linearGradient id="spring-pool" x2="0" y2="1">
        <stop stop-color="#367777"/><stop offset=".46" stop-color="#183f53"/><stop offset="1" stop-color="#152236"/>
      </linearGradient>
    </defs>
    <path fill="url(#spring-sky)" d="M0 0h600v126H0z"/>
    <g fill="#ffdc94">
      <circle cx="428" cy="61" r="54" opacity=".11"/>
      <circle cx="428" cy="61" r="39"/>
      <path d="M300 13l2 8 7 2-7 2-2 8-2-8-7-2 7-2zM552 5l2 7 6 2-6 2-2 7-2-7-6-2 6-2z"/>
      <path d="M322 38h20m22-22h3m-85 22h5M586 9h3M466 12h4" stroke="#ffdc94" stroke-width="2"/>
    </g>
    <path stroke="#d36673" stroke-width="3" d="M376 61h99m-99 9h99M391 54h74"/>
    <path fill="#7e3f61" d="M210 93l65-40 18 3 29-13 20 4 15 15 41 13 44-7 27-23 15-1 7-21 23 2 11 30 75 17v22z"/>
    <path fill="#492b52" d="M0 70l45-22 40 20 156-15 40 7 39 16 37-3 65 10 53-6 30-15 34-3 35-24 26-4v66H0z"/>
    <path fill="url(#spring-pool)" d="M0 84h600v42H0z"/>
    <path stroke="#fda778" opacity=".8" stroke-width="2" d="M357 85h126m-96 4h61m-26 5h49m-84 4h29m0 7h42m-63 11h34"/>
    <path stroke="#8fdfce" opacity=".55" d="M266 89h44m17 27h30m-109-7h48m163 3h62m-47-25h56"/>
    <path fill="#1b1b35" d="M535 101l18-11 13-2 34-18v56h-76zM0 85l45-8 53 14 103-7 60 13 18 29H0z"/>
    ${[0, 1].map(
      i => svg`<g transform=${i ? 'translate(580 90) scale(-.7,.72)' : 'translate(556 99)'}>
      <path fill="#1b1b35" d="M-6 0Q-2-45-22-69Q-5-54 3 0zM-20-67Q-40-69-45-46Q-32-62-20-61
        Q-33-54-28-37Q-25-55-15-60Q-1-55 4-44Q4-58-10-66Q6-73 16-62Q8-83-16-71
        Q-10-82 1-84Q-15-89-21-73Q-35-88-48-74Q-35-76-20-67"/>
    </g>`,
    )}
    <polyline points=${trail} fill="none" stroke="#346e7c" stroke-width="8" opacity=".65"/>
    <polyline points=${trail} fill="none" stroke="#97fff2" stroke-width="2.6" stroke-linejoin="round"/>
    <circle cx=${280 + 270 * phase} cy=${y(phase)} r="5" fill="#fff1c2"/>
    <g transform="translate(2 12) rotate(-4 136 50)">
      <path stroke="#262037" stroke-width="10" d="M68 67v37m154-35v50"/>
      <path fill="#201b33" stroke="#ffad83" stroke-width="3" d="M16 12L272 4L251 92L38 87z"/>
      <path fill="none" stroke="#ff9d75" stroke-width="2.7" stroke-linecap="round" stroke-dasharray="1 10"
        stroke-dashoffset=${-Math.floor(phase * 8) * 1.375} d="M24 18L264 10L245 86L43 81z"/>
      <path fill="#c74662" stroke="#ffbe87" stroke-width="2.5" d="M37 1L70 41L40 87L7 47z"/>
      <g fill="none" stroke-linecap="round" stroke-linejoin="round">
        <path d="M39 43C5 27 59 14 48 36C44 43 27 42 28 56C30 72 60 59 45 47Z" stroke="#fff2c0" stroke-width="4"/>
        <path d=${script} stroke="#fc665d" stroke-width="8" opacity=".4"/>
        <path d=${script} stroke="#ffdcc0" stroke-width="3.8"/>
        <path d="M168 28l-1 1" stroke="#ffdcc0" stroke-width="4"/>
      </g>
      <text x="121" y="75" fill="#87ece0" font-family="system-ui,sans-serif" font-size="14" font-weight="800" letter-spacing="5">RESORT</text>
    </g>
  </svg>`
}

function drawbar({ patch: p, change }: Face, n: number) {
  const key = 'level' + n
  const value = p[key]!
  const tint = colors[n - 1]!
  const chosen = p.selected === n
  const title = (p.solo ? 'Solo partial ' : 'Edit partial ') + n
  const multiple = print(ratio(p, n)) + '×'
  const set = (level: number) => change({ selected: n, [key]: Math.max(0, Math.min(127, Math.round(level))) })
  const drag = (e: PointerEvent) => {
    const track = e.currentTarget as HTMLElement
    if (!track.hasPointerCapture(e.pointerId)) return
    const box = track.getBoundingClientRect()
    set(127 * (1 - (((e.clientY - box.top) * 151) / box.height - 12) / 127))
  }
  const grab = (e: PointerEvent) => {
    if (e.button !== 0) return
    const track = e.currentTarget as HTMLElement
    track.setPointerCapture(e.pointerId)
    track.focus({ preventScroll: true })
    drag(e)
  }
  const press = (e: KeyboardEvent) => {
    const step = e.shiftKey ? 10 : 1
    const keys: Record<string, number> = {
      ArrowUp: value + step,
      ArrowRight: value + step,
      ArrowDown: value - step,
      ArrowLeft: value - step,
      PageUp: value + 10,
      PageDown: value - 10,
      Home: 0,
      End: 127,
    }
    if (!Object.hasOwn(keys, e.key)) return
    e.preventDefault()
    e.stopPropagation()
    set(keys[e.key]!)
  }
  const pan = p['pan' + n]!
  return html`<div style="display:grid;gap:5px;min-width:0;background:${chosen ? tint + '1e' : '#131927'};
    box-shadow:inset 0 -2px ${chosen ? tint : '#0003'};padding-bottom:8px;border-radius:5px">
    <button type="button" aria-label=${title} aria-pressed=${chosen} title=${title} @click=${() => change({ selected: n })}
      style="padding:0;color:${chosen ? '#211a29' : tint};background:${chosen ? tint : '#262538'};
        font-weight:800;border:1px solid ${chosen ? tint : tint + '55'};box-shadow:inset 0 -3px #0003,inset 0 1px #fff3">${n}</button>
    <div tabindex="0" role="slider" aria-orientation="vertical" aria-label=${'Partial ' + n + ' level'}
      aria-valuemin="0" aria-valuemax="127" aria-valuenow=${value} title=${'Level ' + n + ' · ' + value}
      @pointerdown=${grab} @pointermove=${drag} @keydown=${focusedKey(press)}
      style="position:relative;cursor:ns-resize;touch-action:none;user-select:none;height:151px;
        outline-offset:0;border-radius:4px;opacity:${p.solo && !chosen ? 0.7 : 1}">
      <div style="position:absolute;inset:12px 16%;background:repeating-linear-gradient(#b7b7cc56 0 1px,transparent 1px 9px)"></div>
      <div style="position:absolute;top:8px;bottom:8px;width:9px;left:50%;transform:translateX(-50%);
        background:#080a11;border-radius:6px;box-shadow:0 1px 1px #fff3,inset 0 2px 4px black">
        <div style="position:absolute;bottom:3px;left:2px;width:5px;background:${tint};height:${value}px;
          box-shadow:0 0 7px ${tint}75;border-radius:2px"></div>
      </div>
      <span style="position:absolute;left:50%;transform:translate(-50%,-50%);top:${139 - value}px;text-align:center;
        width:calc(100% - 2px);max-width:42px;color:#141321;background:linear-gradient(#fff6,transparent 42%,#0002),${tint};
        border-radius:4px;box-shadow:inset 0 2px #fff6,inset 0 -3px #0004,0 3px 3px #030414;${digits};
        line-height:22px;font-weight:800">${value}</span>
    </div>
    <div aria-hidden="true" style="position:relative;height:2px;margin:2px 15%;background:#646375">
      <span style="position:absolute;top:-2px;left:50%;height:6px;width:1px;background:#fff8"></span>
      <span style="position:absolute;top:-2px;left:${50 * (1 + partial(p, n).pan)}%;background:${tint};
        width:6px;height:6px;border-radius:50%;transform:translateX(-50%)"></span>
    </div>
    <span style="${digits};text-align:center;color:${tint}"
      title=${'Ratio ' + multiple + ' · Pan ' + pan}>${multiple}</span>
  </div>`
}

function controls({ patch: p, change }: Face) {
  const n = p.selected!
  const tint = colors[n - 1]!
  const base = p['ratio' + n] ?? 1
  const actual = print(ratio(p, n))
  const pan = p['pan' + n]!
  const panText = pan === 64 ? 'center' : pan < 64 ? 'left' : 'right'
  const solo = !!p.solo
  const read = (key: string) => (e: Event) =>
    change({ [key + n]: (e.currentTarget as HTMLInputElement).valueAsNumber })
  const range = 'width:100%;margin:0;height:32px;cursor:pointer;min-width:0'
  const key = 'min-height:32px;padding:0 4px;background:#383148;border-color:#64566a;font-size:12px'
  const tune = (step: number) =>
    change({
      ['ratio' + n]: Math.min(10, Math.max(0.1, Math.round((base + step) * 100) / 100)),
    })
  return html`<div style="padding:7px 9px 8px;background:linear-gradient(110deg,${tint}1f,#272436);border-top:1px solid ${tint}7a;accent-color:${tint}">
    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;justify-content:space-between">
      <strong style="${digits};color:${tint};letter-spacing:.05em">PARTIAL ${n}</strong>
      ${n === 2 && actual !== print(base) ? html`<span style="${digits};color:${tint}">Wheel ${actual}×</span>` : ''}
      <button type="button" aria-pressed=${solo} @click=${() => change({ solo: Number(!solo) })}
        style="${key};padding:0 12px;background:${solo ? tint : '#383148'};color:${solo ? '#211a29' : '#fff2d9'}">
        ${solo ? 'End solo' : 'Solo ' + n}</button>
    </div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,205px),1fr));gap:4px 16px;margin-top:5px">
      <div style="display:grid;gap:4px;align-content:start">
        <span style="display:flex;justify-content:space-between;${digits}">Ratio <span>${print(base)}×</span></span>
        ${
          n === 1
            ? html`<span style="color:#ffe2bd;line-height:32px;font-size:12px">Fixed fundamental</span>`
            : html`<div style="display:grid;grid-template-columns:32px 1fr 32px;gap:8px">
            <button type="button" style=${key} title="Lower ratio by 0.01" aria-label="Lower ratio by 0.01"
              ?disabled=${base <= 0.1} @click=${() => tune(-0.01)}>−</button>
            <input type="range" min="0.1" max="10" step="0.01" .value=${String(base)} aria-label=${'Partial ' + n + ' ratio'}
              style=${range} @input=${read('ratio')}/>
            <button type="button" style=${key} title="Raise ratio by 0.01" aria-label="Raise ratio by 0.01"
              ?disabled=${base >= 10} @click=${() => tune(0.01)}>+</button>
          </div>`
        }
      </div>
      <div style="display:grid;gap:4px;align-content:start">
        <span style="display:flex;justify-content:space-between;${digits}">Pan <span>${pan} · ${panText}</span></span>
        <div style="display:grid;grid-template-columns:1fr 57px;gap:9px">
          <input type="range" min="0" max="127" step="1" .value=${String(pan)} aria-label=${'Partial ' + n + ' pan'}
            aria-valuetext=${pan + ' ' + panText} style=${range} @input=${read('pan')}/>
          <button type="button" style=${key} title="Center pan at 64" @click=${() => change({ ['pan' + n]: 64 })}>Center</button>
        </div>
      </div>
    </div>
  </div>`
}

export const face: Draw = state => html`
  <div style="background:#191929;border-radius:7px;border:1px solid #59404b;overflow:hidden;color:#fff4d9">
    ${marquee(state)}
    <div style="display:flex;justify-content:space-between;align-items:center;gap:4px;flex-wrap:wrap;
      padding:8px 8px 5px;${digits};font-size:11px;color:#eed5af">
      <span>LEVEL · 0–127</span>
      <span>PAN · RATIO</span>
    </div>
    <div style="display:flex;flex-wrap:wrap;gap:clamp(2px,1cqi,6px);padding:3px 5px 8px">
      ${[0, 4].map(
        start => html`
        <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:clamp(2px,1cqi,6px);flex:1 1 176px;min-width:0">
          ${springs.slice(start, start + 4).map(n => drawbar(state, n))}
        </div>`,
      )}
    </div>
    ${controls(state)}
  </div>
`
