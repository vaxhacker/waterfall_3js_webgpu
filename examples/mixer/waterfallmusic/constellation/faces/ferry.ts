import { choiceMenu } from '@waterfallmusic/sdk/choice'
import { focusedKey } from '@waterfallsim/sdk/input/focus'
import { html, svg } from 'lit'
import type { Draw, Face } from '@waterfallmusic/sdk/constellation/faces/types'
import {
  bars,
  rates,
  lanes,
  shapes,
  targets,
  levels,
  minSpan,
  moveBuoy,
  tide,
} from '@waterfallmusic/sdk/constellation/ferry'

const coral = '#ff896e'
const mint = '#6de4c2'
const colors = [coral, mint, '#ffd482']
const brass = 'url(#ferry-brass)'
const ink = '#122f34'
const cream = '#fff2cb'
const pct = (n: number) => Math.round(n * 100) + '%'
const chartX = (x: number) => 30 + x * 460
const chartY = (y: number) => 275 - y * 99

// Brass, ivory and a pair of navigation lights on the bridge.
function gauge(x: number, name: 'PORT' | 'STARBOARD', value: number, color: string) {
  return svg`<g transform=${`translate(${x} 82)`}>
    <circle r="73" cy="3" fill="#051d20"/>
    <circle r="72" fill=${brass} stroke="#091d20" stroke-width="2"/>
    <circle r="66" fill="url(#ferry-ivory)" stroke="#754924" stroke-width="3"/>
    <circle r="61" stroke="#af8243" fill="none"/>
    <path d="M-52 0a52 52 0 0 1 104 0" stroke=${ink} fill="none" stroke-width="9"/>
    <path d="M-52 0a52 52 0 0 1 104 0" stroke=${color} fill="none" stroke-width="5"
      pathLength="100" stroke-dasharray=${`${value * 100} 101`}/>
    ${Array.from(
      { length: 21 },
      (_, i) => svg`<path transform=${`rotate(${i * 9 - 90})`}
      d=${i % 5 ? 'M0 -46v5' : 'M0 -46v11'} stroke=${ink} stroke-width=${i % 5 ? 1.5 : 3}/>`,
    )}
    <g transform=${`rotate(${value * 180 - 90})`}>
      <path d="M-4 9L0 -55L4 9L0 14Z" transform="translate(1 2)" opacity=".22"/>
      <path d="M-4 9L0 -55L4 9L0 14Z" fill="#b33420" stroke="#622419"/>
    </g>
    <circle r="8" fill=${brass} stroke=${ink} stroke-width="3"/>
    <rect x="-42" y="11" width="84" height="24" rx="4" fill=${ink}/>
    <text y="30" fill=${cream} font-size="21" font-family="monospace"><tspan fill=${color}>${name === 'PORT' ? 'L' : 'R'}</tspan> ${pct(value)}</text>
    <path d="M-68 37H68L60 51L68 65H-68L-60 51Z" fill=${color} stroke="#0b2227" stroke-width="3"/>
    <text y="57" fill=${ink} font-size="18" textLength=${name === 'PORT' ? 61 : 107}
      lengthAdjust="spacingAndGlyphs">${name}</text>
  </g>`
}

function packet(tick: number, backward: boolean) {
  const bob = Math.sin((tick * Math.PI) / 2)
  return svg`<g transform="translate(260 80)">
    <path d="M-85 -3a85 74 0 0 1 170 0v54h-170Z" fill="#e8be72" stroke="#092729" stroke-width="4"/>
    <path d="M-80 -3a80 69 0 0 1 160 0v48h-160Z" fill="url(#ferry-sky)"/>
    <circle cx="31" cy="-29" r="24" fill="#fff0bf"/>
    <path d="M-80 1l19 -8l11 5l34 -23l27 19l23 -8l18 10l28 -9v43h-160Z" fill="#689080"/>
    <path d="M-80 8l26 -8l18 10l17 -4l37 9l37 -19l25 12v33h-160Z" fill="#356966"/>
    <path d="M-80 16h160v29h-160Z" fill="#27505b"/>
    <g transform=${`translate(0 ${bob * 2}) scale(${backward ? -1 : 1} 1)`} stroke-linejoin="round">
      <g fill="#fff1d4" opacity=".82">
        ${[0, 1, 2, 3, 4].map(i => {
          const t = (i + ((tick / 2) % 5)) % 5
          return svg`<circle cx=${-16 - 9 * t} cy=${-37 - 4.8 * t + bob * 2}
            r=${3 + t * 1.7} opacity=${1 - t * 0.15}/>`
        })}
      </g>
      <g stroke="#102f39" stroke-width="2.5">
        <path d="M30 0v-45M30 -39L63 8" fill="none"/>
        <path d="M30 -45l-24 5l24 6Z" fill="#c7372e" stroke-width="1"/>
        <path d="M-19 -12l-3 -21h12l3 21Z" fill="#c84433"/>
        <path d="M-25 -33h18M-23 -26h15" stroke-width="5"/>
        <path d="M-48 10v-15h31v-12h47v12h14v15Z" fill="#fff0bf"/>
        <path d="M-25 -17h61M-54 -5h104" stroke-width="4"/>
        <path d="M-64 9H44l22 -5l-14 23h-106Z" fill="#c54832"/>
        <path d="M-59 19H56M-42 2h81M-12 -11h37" stroke-width="5" stroke-dasharray="6 5"/>
        <circle cx="-7" cy="15" r="17" fill="#f2b95d"/>
        <g transform=${`translate(-7 15) rotate(${tick * 31})`}>
          ${[0, 45, 90, 135].map(a => svg`<path d="M0 -13v26" transform=${`rotate(${a})`}/>`)}
          <circle r="4" fill="#fff3cd"/>
        </g>
      </g>
    </g>
    ${[0, 1, 2].map(
      i => svg`<path transform=${`translate(${-79 - (i % 2) * 4} ${28 + 6 * i})`}
      d=${'M0 0' + 'q5 -6 10 0t10 0'.repeat(8)} stroke=${i % 2 ? '#0c4951' : '#acdcca'}
      stroke-width="3" fill="#28535a"/>`,
    )}
    <path d="M-84 51H84" stroke=${brass} stroke-width="5" stroke-linecap="round"/>
    <path d="M-42 64h84" stroke="#d8b76c" stroke-width="2"/>
    <path d="M0 55l7 9l-7 9l-7 -9Z" fill="#ffd285" stroke=${ink} stroke-width="2"/>
  </g>`
}

function buoy({ patch: p, change }: Face, key: 'start' | 'end') {
  const start = key === 'start'
  const span = p.end! - p.start!
  const lo = start ? 0 : p.linked ? span : p.start! + minSpan
  const hi = !start ? 100 : p.linked ? 100 - span : p.end! - minSpan
  const value = p[key]!
  const x = chartX(value / 100)
  const edit = (n: number) => change(moveBuoy(p, key, n))
  const keyboard = (event: KeyboardEvent) => {
    const step = event.shiftKey ? 5 : 1
    const positions: Record<string, number> = {
      ArrowLeft: value - step,
      ArrowDown: value - step,
      ArrowRight: value + step,
      ArrowUp: value + step,
      Home: lo,
      End: hi,
      PageDown: value - 10,
      PageUp: value + 10,
    }
    if (!Object.hasOwn(positions, event.key)) return
    event.preventDefault()
    event.stopPropagation()
    edit(positions[event.key]!)
  }
  const drag = (event: PointerEvent) => {
    const g = event.currentTarget as SVGGElement
    if (event.type === 'pointerdown' && event.button === 0) {
      g.setPointerCapture(event.pointerId)
      g.focus({ preventScroll: true })
    }
    if (!g.hasPointerCapture(event.pointerId)) return
    const matrix = g.ownerSVGElement!.getScreenCTM()
    if (!matrix) return
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse())
    edit((point.x - 30) / 4.6)
  }
  return svg`<g transform=${`translate(${x} 0)`}>
    <path d="M0 168v121" stroke="#ffce7d" stroke-dasharray="3 4" stroke-width="2"/>
    <g role="slider" tabindex="0" aria-label=${start ? 'Start of motion' : 'End of motion'}
      aria-valuemin=${lo} aria-valuemax=${hi} aria-valuenow=${value} aria-valuetext=${value + '%'}
      style="cursor:ew-resize;touch-action:none" @pointerdown=${drag} @pointermove=${drag} @keydown=${focusedKey(keyboard)}>
      <title>${start ? 'Start' : 'End'} of motion · ${value}%</title>
      <rect x="-29" y="270" width="58" height="58" fill="transparent"/>
      <path d="M0 277l10 11h11q6 0 6 6v20q0 6 -6 6h-42q-6 0 -6 -6v-20q0 -6 6 -6h11Z"
        fill=${brass} stroke="#06191b" stroke-width="2"/>
      <rect x="-22" y="293" width="44" height="22" rx="4" fill="#f8dda5"/>
      <text y="311" fill="#183337" font-size="18" font-family="monospace">${value}%</text>
    </g>
  </g>`
}

function bridge(state: Face) {
  const { patch: p, tick } = state
  const now = tide(p, tick)
  const gain = levels(p, now, now.position)
  const x = chartX(now.position)
  const backward = tide(p, tick + 0.0001).position < now.position
  const pair = Array.from({ length: 201 }, (_, i) => levels(p, now, i / 200))
  const start = chartX(now.start)
  const end = chartX(now.end)
  const width = now.feather * 460
  const curves = (['left', 'right'] as const).map((channel, i) => {
    const line = pair
      .map((v, j) => `${chartX(j / 200).toFixed(1)},${chartY(v[channel]).toFixed(1)}`)
      .join(' ')
    return svg`<polyline points=${line} stroke=${colors[i]} fill="none" stroke-width=${i ? 4 : 6}
      stroke-dasharray=${i ? '9 8' : 'none'} stroke-linejoin="round" stroke-linecap="round"/>`
  })
  return svg`<svg viewBox="0 0 520 330" style="display:block;width:100%;user-select:none"
      aria-label=${`Stereo gains · Left ${pct(gain.left)}, Right ${pct(gain.right)}`} font-family="system-ui,sans-serif" font-weight="800" text-anchor="middle">
    <defs>
      <linearGradient id="ferry-brass" x2="0.35" y2="1">
        <stop stop-color="#fff2b7"/><stop offset=".25" stop-color="#c2944d"/>
        <stop offset=".48" stop-color="#ffe4a0"/><stop offset=".85" stop-color="#a46634"/>
        <stop offset="1" stop-color="#ffe18a"/>
      </linearGradient>
      <linearGradient id="ferry-sky" x2="0" y2="1">
        <stop stop-color="#f7825c"/><stop offset=".56" stop-color="#ffdda4"/>
      </linearGradient>
      <radialGradient id="ferry-ivory">
        <stop stop-color="#fff7ce"/><stop offset=".8" stop-color="#f5e5ba"/>
        <stop offset="1" stop-color="#c29561"/>
      </radialGradient>
      <pattern id="ferry-dock" width="10" height="10" patternUnits="userSpaceOnUse">
        <path d="M0 0L10 10M-5 5L5 15M5 -5L15 5" stroke="#eac071" stroke-width="2" opacity=".38"/>
      </pattern>
    </defs>
    <g aria-hidden="true">
      <path d="M7 20V7h27M486 7h27v13M7 301v21h10M513 301v21h-10"
        stroke="#deb671" stroke-width="2" fill="none"/>
      ${packet(tick, backward)}
      ${gauge(87, 'PORT', gain.left, coral)}
      ${gauge(433, 'STARBOARD', gain.right, mint)}
      <rect x="15" y="158" width="490" height="132" rx="17" fill="#081d22" stroke=${brass} stroke-width="4"/>
      ${Array.from(
        { length: 17 },
        (_, i) => svg`<path d=${`M${chartX(i / 16)} 169v112`}
        stroke=${i % 4 ? '#1b383d' : '#365559'} stroke-width="1.5"/>`,
      )}
      ${[0, 0.25, 0.5, 0.75, 1].map(
        n => svg`<path d=${`M30 ${chartY(n)}h460`}
        stroke=${n === 0.5 ? '#547673' : '#254448'} stroke-width="1.5"/>`,
      )}
      ${[
        [30, start - 30],
        [end, 490 - end],
      ].map(
        ([at, w]) => svg`
        <rect x=${at} y="169" width=${Math.max(0, w!)} height="112" fill="url(#ferry-dock)"/>`,
      )}
      ${[start, end - width].map(
        at => svg`<rect x=${at} y="169" width=${width}
        height="112" fill="#fcc670" opacity=".12"/>`,
      )}
      ${curves}
      <path d=${`M${x} 164v119`} stroke="#fff4d0" stroke-width="2.5"/>
      <path transform=${`translate(${x} 164)`} d="M-8 0h16L0 10Z" fill=${cream}/>
      ${[gain.left, gain.right].map(
        (g, i) => svg`<circle cx=${x} cy=${chartY(g)} r=${i ? 5 : 8}
        stroke="#102025" stroke-width="2" fill=${colors[i]}/>`,
      )}
      <path d="M28 305h464" stroke="#071c21" stroke-width="8" stroke-linecap="round"/>
      <path d=${`M${start} 305H${end}`} stroke="#e3b76c" stroke-width="4"/>
    </g>
    ${buoy(state, 'start')}${buoy(state, 'end')}
  </svg>`
}

const inset = 'border:1px solid #80978b;color:#ffedc2;background:#0b2529;box-shadow:inset 0 2px 3px #0006'
const caption = 'font:bold 11px/1.25 system-ui,sans-serif;color:#ffebbe'
const rows = 'display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px'
const keycap =
  'font:bold clamp(11px,2.3cqi,13px)/1.15 system-ui,sans-serif;min-height:36px;padding:4px 1px;white-space:normal;border-radius:5px;border:1px solid #102321;box-shadow:inset 0 1px 0 #fff5,inset 0 -3px #0004,0 2px 2px #0007'

function select(state: Face, key: string, label: string, options: string[]) {
  return choiceMenu(
    html,
    {
      label,
      style: inset + ';width:100%;font-size:12px;padding:3px 1px',
      choices: options.map(name => name.replace(' triplet', ' T').replace(' dotted', ' D')),
    },
    state.patch[key]!,
    n => state.change({ [key]: n }),
  )
}

function toggle(state: Face, key: string, label: string, hint = label) {
  const on = !!state.patch[key]
  return html`<button type="button" aria-pressed=${on} title=${hint} aria-label=${hint}
    style=${`${keycap};background:${on ? 'linear-gradient(#ffdf98,#cf984e)' : 'linear-gradient(#426361,#244645)'};color:${on ? '#1e2d29' : cream}`}
    @click=${() => state.change({ [key]: on ? 0 : 1 })}>${label}</button>`
}

function signals(state: Face) {
  const { patch: p, change, tick } = state
  const { signals } = tide(p, tick)
  const active = lanes.filter(lane => p[lane + 'Target'] && p[lane + 'Amount'])
  return html`<section style="margin-top:9px;padding:0 6px 3px;border-radius:6px;background:#0e2e32;border:1px solid #527169">
    <div style="padding:8px 1px;color:#f9daa4;font-weight:bold;font-size:12px">
      Modulation (${active.length})
      <span style="float:right;display:flex;gap:4px" aria-hidden="true">
        ${lanes.map((lane, i) => html`<span style=${`display:inline-block;font:bold 12px monospace;border-radius:4px;padding:2px 6px;background:${active.includes(lane) ? colors[i] : '#43504c'};color:${active.includes(lane) ? ink : cream}`}>${lane.toUpperCase()}</span>`)}
      </span>
    </div>
    <div style=${`${rows};${caption};padding:5px 0`}><span>Shape</span><span>Bars</span><span>Target</span></div>
    ${lanes.map((lane, i) => {
      const name = 'Modulator ' + lane.toUpperCase()
      const key = lane + 'Amount'
      const value = p[key]!
      return html`<div style=${rows}>
        ${select(state, lane + 'Shape', name + ' shape', shapes)}
        ${select(state, lane + 'Rate', name + ' period in bars', bars)}
        ${select(state, lane + 'Target', name + ' target', targets)}
      </div>
      <label style=${`${caption};display:flex;gap:5px;align-items:center;margin:2px 0 5px;color:${colors[i]}`}>
        <span>${lane.toUpperCase()} range</span>
        <input type="range" min="-100" max="100" step="1" .value=${String(value)}
          style=${`min-width:0;width:0;flex:1;height:30px;accent-color:${colors[i]};cursor:pointer`}
          aria-label=${name + ' range'} aria-valuetext=${value + '%'}
          @input=${(e: Event) => change({ [key]: (e.currentTarget as HTMLInputElement).valueAsNumber })}>
        <output style="font:12px monospace;text-align:right;width:5ch">${value}%</output>
        <span aria-hidden="true" style="display:block;position:relative;background:#041f23;height:7px;width:16%;border-radius:4px">
          <span style=${`position:absolute;top:0;bottom:0;width:3px;background:${colors[i]};left:${48 + signals[i]! * 48}%`}></span>
        </span>
      </label>`
    })}
  </section>`
}

export const face: Draw = state => {
  const { patch: p, change } = state
  return html`<div style="border-radius:8px;border:1px solid #ad8a52;background:linear-gradient(120deg,#26565b,#143d40 70%,#17373c);box-shadow:inset 0 0 9px #0009;padding:3px">
    ${bridge(state)}
    <div style="padding:2px 4px 5px">
      <div style=${`${rows};${caption};text-align:center;align-items:center`}>
        <span>Reader · bars</span><span>Wave · bars</span><span>Motion</span>
        ${select(state, 'reader', 'Reader period in bars', bars)}
        ${select(state, 'wave', 'Wave period in bars', rates)}
        ${toggle(state, 'pendulum', 'Pendulum')}
        ${toggle(state, 'reverse', 'Reverse reader')}
        ${toggle(state, 'upstream', 'Reverse waves')}
        ${toggle(state, 'linked', 'Lock span', 'Lock span between buoys')}
        ${select(state, 'leftWave', 'Left waveform', shapes)}
        ${select(state, 'rightWave', 'Right waveform', ['Follow left', ...shapes])}
        <span>Shape L · R</span>
      </div>
      <div style="display:flex;align-items:center;gap:5px;margin-top:7px">
        <span style=${caption}>Waves</span>
        ${[180, 0].map(phase => {
          const active = !p.multi && p.phase === phase
          const action = phase ? 'Mirror' : 'Match'
          return html`<button type="button" aria-pressed=${active} title=${action + ' waves and clear right offset'}
            style=${`${keycap};flex:1;background:${active ? mint : '#254f52'};color:${active ? ink : cream}`}
            @click=${() => change({ phase, multi: 0 })}>${action} · ${phase}°
            ${p.multi ? html`<span style="display:block;font-size:11px">Clear R offset</span>` : null}
          </button>`
        })}
      </div>
      ${signals(state)}
    </div>
  </div>`
}
