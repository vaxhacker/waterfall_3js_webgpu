import { focusedKey } from '@waterfallsim/sdk/input/focus'
import { html, svg } from 'lit'
import { blocks, feeds, intervals, paths, sockets, surfaces } from '@waterfallmusic/sdk/constellation/cavern'
import type { Draw, Face } from '@waterfallmusic/sdk/constellation/faces/types'

const mint = '#8df8dc',
  amber = '#ffc175'
const clamp = (n: number) => Math.round(Math.min(100, Math.max(0, n)))
const xAt = (v: number) => 55 + v * 4.3
const yAt = (v: number) => 44 + v * 1.72

function handle({ patch: p, change }: Face, mic: boolean) {
  const x = mic ? 'mx' : 'sx',
    y = mic ? 'my' : 'sy'
  const title = mic ? 'Hanging microphone' : 'Speaker'
  function move(a: number, b: number) {
    change({ [x]: clamp(a), [y]: clamp(b) })
  }
  function slide(event: PointerEvent) {
    const grip = event.currentTarget as SVGGElement
    if (event.type === 'pointerdown') {
      if (!event.isPrimary || event.button !== 0) return
      grip.setPointerCapture(event.pointerId)
    } else if (!grip.hasPointerCapture(event.pointerId)) return
    const screen = grip.ownerSVGElement?.getScreenCTM()
    if (!screen) return
    const pt = new DOMPoint(event.clientX, event.clientY).matrixTransform(screen.inverse())
    move((pt.x - 55) / 4.3, (pt.y - 44) / 1.72)
  }
  function arrow(event: KeyboardEvent) {
    const dx = Number(event.key === 'ArrowRight') - Number(event.key === 'ArrowLeft')
    const dy = Number(event.key === 'ArrowDown') - Number(event.key === 'ArrowUp')
    const edge = event.key === 'Home' ? 0 : event.key === 'End' ? 100 : undefined
    if (!dx && !dy && edge === undefined) return
    event.preventDefault()
    event.stopPropagation()
    const step = event.shiftKey ? 10 : 1
    move(edge ?? p[x]! + dx * step, p[y]! + dy * step)
  }
  return svg`<g transform="translate(${xAt(p[x]!)} ${yAt(p[y]!)})" tabindex="0" role="slider"
      aria-label=${title + ' position'} aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown Home End"
      aria-valuemin="0" aria-valuemax="100" aria-valuenow=${p[x]}
      aria-valuetext=${'X ' + p[x] + ' percent, Y ' + p[y] + ' percent'}
      @pointerdown=${slide} @pointermove=${slide} @keydown=${focusedKey(arrow)}
      style="touch-action:none;cursor:grab;outline-offset:0">
    <title>${title} · X ${p[x]}%, Y ${p[y]}%</title>
    <circle r="43" fill="transparent"/>
    <circle r="33" fill="#071716" fill-opacity=".63" stroke=${mic ? mint : amber} stroke-dasharray="2 6" stroke-width="1.6"/>
    ${
      mic
        ? svg`<g stroke="#10212a" stroke-width="2">
      <path d="M-7 -24V-33H7V-24" fill="#d8b56d"/>
      <rect x="-14" y="-25" width="28" height="49" rx="13" fill="url(#cc-nickel)"/>
      <rect x="-11" y="-13" width="22" height="30" rx="10" fill="#193739"/>
      <path d="M-7 -8H7 M-10 -3H10 M-10 2H10 M-9 7H9 M-6 12H6" stroke=${mint} stroke-width="2.8"/>
      <path d="M-20 -19V3Q-20 28 0 28Q20 28 20 3V-19" stroke="#e1ba7a" fill="none" stroke-width="4"/>
      <circle cx="-19" cy="-16" r="4" fill="#f9e3a3"/><circle cx="19" cy="-16" r="4" fill="#f9e3a3"/>
      <circle cy="-19" r="3" fill="#fc886e"/>
    </g>`
        : svg`<g transform="scale(${p.sx! > p.mx! ? -1 : 1} 1)" stroke="#20192a" stroke-width="2">
      <rect x="-27" y="-15" width="24" height="30" rx="4" fill="#c8643c"/>
      <path d="M-22 -8V8M-17 -8V8M-12 -8V8" stroke="#f8b46e"/>
      <path d="M-7 -13Q6 -14 19 -26V26Q6 14 -7 13Z" fill="url(#cc-brass)"/>
      <ellipse cx="19" rx="9" ry="26" fill="#542826" stroke="#faca83" stroke-width="3"/>
      <ellipse cx="17" rx="4" ry="12" fill="#dc7957"/>
      <path d="M-14 15L-7 22H7L11 17" stroke="#d8955b" fill="none" stroke-width="4"/>
      <circle cx="-5" cy="1" r="4" fill="#ffe1a6"/>
    </g>`
    }
  </g>`
}

function cavern(state: Face) {
  const { patch: p, tick } = state
  const sx = xAt(p.sx!),
    sy = yAt(p.sy!),
    mx = xAt(p.mx!),
    my = yAt(p.my!)
  const roof = sx + ((mx - sx) * (sy - 44)) / Math.max(1, sy + my - 88)
  const wall = sy + ((my - sy) * (485 - sx)) / Math.max(1, 970 - sx - mx)
  const angle = (p.aim! * Math.PI) / 180
  const arc = Array.from({ length: 33 }, (_, i) => {
    const a = (Math.PI * i) / 16,
      r = 78 * (0.56 + 0.44 * Math.cos(a))
    return `${Math.cos(a + angle) * r},${Math.sin(a + angle) * r}`
  }).join(' ')
  const phase = (tick / (intervals[p.knocks!] || 4)) % 1
  const tint = ['#145554', '#6e422d', '#735331', '#50466e'][p.surface!]!
  return html`<svg viewBox="0 0 540 260" style="display:block;width:100%;user-select:none;border-radius:6px"
      role="group" aria-label="Speaker and microphone positions">
    <defs>
      <radialGradient id="cc-glow" r=".72"><stop stop-color=${tint}/><stop offset="1" stop-color="#0a181e"/></radialGradient>
      <linearGradient id="cc-brass" x2="0" y2="1">
        <stop stop-color="#91442c"/><stop offset=".34" stop-color="#ffcb83"/>
        <stop offset=".51" stop-color="#fff1b2"/><stop offset=".9" stop-color="#c46432"/>
      </linearGradient>
      <linearGradient id="cc-nickel">
        <stop stop-color="#559893"/><stop offset=".31" stop-color="#f8f8df"/>
        <stop offset=".79" stop-color="#9ed5c6"/><stop offset="1" stop-color="#4e8589"/>
      </linearGradient>
      <pattern id="cc-dots" width="21.5" height="21.5" patternUnits="userSpaceOnUse" x="55" y="44">
        <path d="M9 11H13M11 9V13" stroke="#fffac7" opacity=".21"/>
      </pattern>
      <path id="cc-rock" d="M0 0H540V260H0Z M16 109L41 64L88 38L144 39L209 23L263 36L320 21L366 27L415 19L467 38L503 48L524 112L509 159L521 196L479 227L398 244L343 224L307 231L276 218L225 239L164 231L118 246L76 222L26 207L36 161Z"/>
    </defs>
    <g aria-hidden="true">
      <rect width="540" height="260" fill="url(#cc-glow)"/>
      <rect width="540" height="260" fill="url(#cc-dots)"/>
      <use href="#cc-rock" fill="#13262c" fill-rule="evenodd" stroke="#578084" stroke-width="1.5"/>
      ${[0.952, 0.91, 0.87].map(
        (scale, i) => svg`<use href="#cc-rock" fill="none" stroke="#89bfa8"
          transform="translate(270 130) scale(${scale}) translate(-270 -130)" opacity=${0.33 - i * 0.07}/>`,
      )}
      <path d="M0 0H540V56L502 42L475 35L455 57L446 23L431 21L416 43L407 20L349 23L337 50L319 15L272 28L248 24L238 45L224 16L184 27L164 55L142 31L75 37L60 81L46 62L0 95Z
        M0 224L32 190L74 219L97 198L103 226L156 235L187 193L190 217L201 208L212 236L273 214L289 218L298 201L325 235L375 225L386 204L399 242L461 223L486 198L499 209L540 176V260H0Z"
        fill="#12212b" stroke="#3c5960" stroke-width="1.5"/>
      <path d="M53 56L60 81L75 37 M164 55L184 27 M248 24L238 45 M349 23L337 50 M431 21L416 43
        M156 235L187 193 M190 217L201 208 M375 225L386 204 M461 223L486 198" stroke="#729387" fill="none"/>
      <path d="M0 41L47 28L68 12L148 18L196 7 M345 7L399 12L436 7L505 29L540 24 M20 242L72 237L117 254 M437 253L507 225L539 222"
        fill="none" stroke="#4e6a69" stroke-width="3"/>
      <path d="M68 132H36M52 116V148 M242 201H274M258 185V217" stroke="#f5edc4" stroke-opacity=".48"/>
      <path d="M133 78Q141 71 151 80L153 75L156 80Q166 71 174 77Q165 78 163 87Q156 84 153 91Q149 84 144 87Q142 79 133 78Z"
        fill="#0a1b24" stroke="#51847c"/>
      <path d="M${sx} ${sy}L${roof} 44L${mx} ${my}L485 ${wall}L${sx} ${sy}" fill="none"
        stroke="#f2dab0" stroke-width="1.7" stroke-dasharray="4 6" stroke-opacity=".7"/>
      <circle cx=${roof} cy="44" r="4" fill="#ffdb99"/><circle cx="485" cy=${wall} r="4" fill="#ffdb99"/>
      <path d="M${sx} ${sy}L${mx} ${my}" stroke="#081b1c" stroke-width="7" fill="none"/>
      <path d="M${sx} ${sy}L${mx} ${my}" stroke=${amber} stroke-width="3" stroke-dasharray="7 5" stroke-dashoffset=${-phase * 60}/>
      <circle cx=${sx + (mx - sx) * phase} cy=${sy + (my - sy) * phase} r="4.5" fill="#fff3ca"/>
      <g transform="translate(${mx} ${my})" stroke=${mint} fill=${mint} fill-opacity=".14" stroke-width="2">
        ${
          p.surface
            ? svg`<ellipse rx="50" ry=${38 + p.tilt! * 0.9}/><ellipse rx="60" ry=${46 + p.tilt! * 0.9} opacity=".38"/>`
            : svg`<polygon points=${arc}/><path d="M31 0H78L70 -6M78 0L70 6" transform="rotate(${p.aim})"/>`
        }
      </g>
      <circle cx=${sx} cy=${sy} r=${42 + phase * 52} stroke=${amber} opacity=${0.65 * (1 - phase)} fill="none" stroke-width="2"/>
      <path d="M${sx} ${sy}V234M${sx - 21} 241L${sx} 224L${sx + 21} 241" stroke="#091419" stroke-width="9" fill="none"/>
      <path d="M${sx} ${sy}V234M${sx - 21} 241L${sx} 224L${sx + 21} 241" stroke="#b99d71" stroke-width="3" fill="none"/>
      <path d="M${mx} 0V${my - 22}" stroke="#091518" stroke-width="7"/>
      <path d="M${mx} 0V${my - 22}" stroke="#bcd6b6" stroke-width="2" stroke-dasharray="6 2"/>
      <path d="M0 6H540" stroke="#61817c" stroke-width="3"/>
      <circle cx=${mx} cy="8" r="7" fill="#274245" stroke="#dfc588" stroke-width="3"/>
    </g>
    ${handle(state, false)}${handle(state, true)}
  </svg>`
}

function breadboard({ patch: p, change }: Face) {
  const { bus, knock } = feeds(p)
  const note = bus ? (knock ? 'Bus + knock' : 'Bus only') : knock ? 'Knock only' : 'No feed'
  return html`<div role="group" aria-label="Socket pairs" style="padding:0 7px 7px;border-radius:5px;background:#231f20;border:1px solid #6b5343">
    <div style="text-align:center;font:bold 12px/1.7 monospace;color:${bus || knock ? mint : amber}" role="status">${note}</div>
    <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;background:radial-gradient(#655244 1px,transparent 1.4px) 0 0/9px 9px">
      ${['A', 'B', 'C'].map(
        (letter, i) => html`<div style="display:grid;min-width:0;gap:3px">
        <b aria-hidden="true" style="justify-self:center;padding:0 6px;background:#231f20;color:${amber};font:bold 13px/1.15 monospace">${letter}</b>
        ${sockets.slice(i * 2, i * 2 + 2).map((key, j) => {
          const value = p[key]!
          const ink = !value ? '#b3adab' : value === 2 || value === 3 ? amber : value > 6 ? '#efaff7' : mint
          return html`${j ? html`<span aria-hidden="true" style="justify-self:center;padding:0 6px;background:#231f20;color:${amber};font:bold 16px/14px monospace">+</span>` : null}
            <select aria-label=${'Column ' + letter + ', socket ' + (j + 1)} title=${'Column ' + letter + ', socket ' + (j + 1)}
              style="width:100%;min-width:0;padding:2px;background:#15252a;color:${ink};border-color:#907054;font:bold clamp(11px,2.4cqi,13px) system-ui"
              @change=${(e: Event) => change({ [key]: Number((e.currentTarget as HTMLSelectElement).value) })}>
              ${blocks.map((name, index) => html`<option value=${index} .selected=${value === index}>${name}</option>`)}
            </select>`
        })}
      </div>`,
      )}
    </div>
  </div>`
}

export const face: Draw = state => {
  const { patch: p, change } = state
  const direct = paths(p)[0]!
  const key = p.surface ? 'tilt' : 'aim'
  const bound = p.surface ? 12 : 180
  const label = p.surface ? 'Tilt' : 'Aim'
  return html`<div style="display:grid;gap:7px;padding:5px;border:1px solid #42605d;background:linear-gradient(170deg,#253f40,#121e24 55%);border-radius:8px;font-size:12px">
    <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px" role="group" aria-label="Propagation medium">
      ${surfaces.map(
        (
          name,
          i,
        ) => html`<button type="button" style="padding:2px;font-weight:600" aria-pressed=${p.surface === i}
        @click=${() => change({ surface: i })}>${name}</button>`,
      )}
    </div>
    ${cavern(state)}
    <div style="display:flex;gap:5px;justify-content:space-between;flex-wrap:wrap;font:600 clamp(11px,2.5cqi,14px) monospace;color:${mint};padding:0 3px">
      <span style="color:${amber}">Direct</span>
      <span>${direct.metres.toFixed(2)} m</span>
      <span>${(direct.seconds * 1000).toFixed(2)} ms</span>
      <span>${(20 * Math.log10(direct.level)).toFixed(1)} dB</span>
    </div>
    <label style="display:flex;align-items:center;gap:6px;font-weight:600">
      ${label}<input type="range" aria-label=${p.surface ? 'Contact tilt' : 'Pickup angle'}
        style="flex:1;min-width:0;height:27px;margin:0" min=${-bound} max=${bound} step="1" .value=${String(p[key])}
        @input=${(e: Event) => change({ [key]: (e.currentTarget as HTMLInputElement).valueAsNumber })}/>
      <output style="font:12px monospace;width:46px;text-align:right;color:${mint}">${p[key]}${p.surface ? ' dB' : '°'}</output>
    </label>
    <div style="display:grid;grid-template-columns:1fr 1.13fr 1fr;gap:5px">
      <button type="button" style="padding:3px;background:#603b26;border-color:#bd8552;color:#ffe2ad;font-weight:bold"
        aria-label="Knock on cone" title="Send a fixed burst straight to the speaker during playback" @click=${() => change({ tap: (p.tap! % 65535) + 1 })}>Knock</button>
      <select aria-label="Echo memory on each knock" style="padding:3px"
        @change=${(e: Event) => change({ fresh: Number((e.currentTarget as HTMLSelectElement).value) })}>
        <option value="0" .selected=${!p.fresh}>Keep tail</option>
        <option value="1" .selected=${!!p.fresh}>New tail</option>
      </select>
      <button type="button" style="padding:3px" title="Empty all echo and contact memory" @click=${() => change({ clear: (p.clear! % 65535) + 1 })}>Clear tail</button>
    </div>
    ${breadboard(state)}
  </div>`
}
