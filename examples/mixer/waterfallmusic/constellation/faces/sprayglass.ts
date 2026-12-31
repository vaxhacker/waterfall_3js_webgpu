import { choiceMenu } from '@waterfallmusic/sdk/choice'
import { illustratedDial } from '@waterfallmusic/sdk/illustrated'
import { focusedKey } from '@waterfallsim/sdk/input/focus'
import { html, svg } from 'lit'
import { rangeInput } from '@waterfallsim/sdk/controls'
import { lanes, sprayTools } from '@waterfallmusic/sdk/constellation/sprayglass'
import type { Draw } from '@waterfallmusic/sdk/constellation/faces/types'

const waveNames = ['Sine', 'Triangle', 'Ramp', 'Square']

const optics = sprayTools()
const gems = ['#ffab66', '#ff99d8', '#68f4ef'] as const
const knots = ['rise', 'body', 'fall'] as const
const capital = (name: string) => name[0]!.toUpperCase() + name.slice(1)
const panel =
  'display:grid;grid-template-columns:minmax(0,1fr);gap:6px;padding:6px;border-radius:9px;border:1px solid #9b648e;background:linear-gradient(125deg,#412039,#1d162e 70%);box-shadow:inset 0 2px #ffd5ea33,inset 0 -3px #09041877'
const rack = 'display:grid;gap:4px;grid-template-columns:31% repeat(3,minmax(0,1fr));align-items:stretch'
const caption = 'font:600 11px/1.2 system-ui;letter-spacing:.15px;color:#f3cdeb'
const number = 'font:bold 12px/1.35 ui-monospace,monospace;font-variant-numeric:tabular-nums'

function key(active: boolean, tone: string) {
  const surface = active ? `${tone} 30%,${tone}bf` : '#382441,#241731'
  return `background:linear-gradient(${active ? '#ffe6f5' : '#462f4e'},${surface});color:${active ? '#1f1126' : tone};
    border:1px solid ${active ? tone : '#886580'};padding:3px 1px;border-radius:6px;
    font:bold clamp(11px,2.6cqi,13px)/1.25 system-ui;box-shadow:inset 0 2px #fff3,inset 0 -3px #130d2655,0 2px 2px #0007`
}

function glitter(x: number, y: number, size: number, color: string) {
  return svg`<path transform="translate(${x} ${y}) scale(${size})"
    d="M0-1Q.06-.1 .77 0 .06.08 0 1Q-.06.08-.77 0Q-.06-.1 0-1" fill=${color}/>`
}

function glass() {
  return svg`<defs>
    <radialGradient id="spray-sky" cx=".2" cy=".51" r=".9">
      <stop stop-color="#e94e99"/><stop offset=".26" stop-color="#672457"/>
      <stop offset=".66" stop-color="#29153c"/><stop offset="1" stop-color="#130d20"/>
    </radialGradient>
    <radialGradient id="spray-rim" cx=".33" cy=".25" r=".8">
      <stop stop-color="white" stop-opacity=".66"/><stop offset=".25" stop-color="#d2ebff" stop-opacity=".05"/>
      <stop offset=".68" stop-color="#230443" stop-opacity=".14"/><stop offset=".87" stop-color="#13052e" stop-opacity=".65"/>
      <stop offset="1" stop-color="#eedeff" stop-opacity=".4"/>
    </radialGradient>
    <linearGradient id="spray-edge" x1="0" y1="0" x2=".9" y2="1">
      <stop stop-color="#fff6c9"/><stop offset=".23" stop-color="#f58fc8"/>
      <stop offset=".5" stop-color="#acf7ff"/><stop offset=".72" stop-color="#9747b7"/>
      <stop offset="1" stop-color="#ffe7ac"/>
    </linearGradient>
    <linearGradient id="spray-trail">
      <stop stop-color="#ffab66"/><stop offset=".5" stop-color="#ff99d8"/><stop offset="1" stop-color="#68f4ef"/>
    </linearGradient>
  </defs>`
}

// Project a tiled hemisphere. The meridians taper into the two poles.
function marble(tick: number, reverse: boolean) {
  const colors = [
    '#e1fbff',
    '#d2429b',
    '#ae86ff',
    '#ffbd72',
    '#1e91be',
    '#f679cf',
    '#8136a4',
    '#fff5cf',
    '#56fbeb',
    '#8949dc',
    '#fdb1c8',
    '#695cc2',
    '#5ce0de',
  ]
  const vertex = (row: number, col: number) => {
    const lat = Math.PI * (row / 11 - 0.5),
      lon = Math.PI * (col / 12 - 0.5)
    const x = 66 * Math.sin(lon) * Math.cos(lat)
    const y = 66 * Math.sin(lat) + 8 * Math.cos(lon) * Math.cos(lat) ** 2
    return `${x.toFixed(1)},${y.toFixed(1)}`
  }
  const step = Math.floor(tick * 1.5) * (reverse ? -1 : 1)
  return svg`<g aria-hidden="true">
    ${Array.from(
      { length: 19 },
      (_, i) => svg`<path d="M77 99L324 ${47 + i * 12}L324 ${58 + i * 12}Z"
      transform="rotate(${i * 17} 77 99)" fill=${gems[i % 3]} opacity=".09"/>`,
    )}
    <path d="M77 0V27" stroke="#120a1c" stroke-width="6"/>
    <path d="M77 0V27" stroke="#f6cdee" stroke-dasharray="3 1" stroke-width="3"/>
    <rect x="68" y="24" width="18" height="12" rx="4" fill="url(#spray-edge)" stroke="#230c33" stroke-width="2"/>
    <g transform="translate(77 100) rotate(-12)">
      <circle r="68" fill="#1a0b26" stroke="url(#spray-edge)" stroke-width="2"/>
      ${Array.from({ length: 132 }, (_, i) => {
        const row = Math.floor(i / 12),
          col = i % 12
        const k = (((col + step) % 13) + 13) % 13
        const paint = colors[(k * (row + 2) + row * 7 + k * k) % colors.length]!
        return svg`<polygon points="${vertex(row, col)} ${vertex(row, col + 1)} ${vertex(row + 1, col + 1)} ${vertex(row + 1, col)}"
          fill=${paint} stroke="#220b38" stroke-width="1.25"/>`
      })}
      <circle r="67" fill="url(#spray-rim)"/>
    </g>
    ${glitter(44, 65, 27, '#fffde6')}${glitter(119, 118, 17, '#ffedf9')}
    ${glitter(141, 36, 11, '#ffd98c')}${glitter(19, 143, 12, '#aefaf7')}
    ${glitter(109, 20, 6, '#f8bddd')}${glitter(34, 175, 6, '#f4d7ef')}
  </g>`
}

export const face: Draw = ({ patch: p, tick, change, sampleRate = 44100 }) => {
  const reverse = !!p.reverse,
    lane = lanes[p.edit!]!,
    tone = gems[p.edit!]!
  const live = optics.settings(p, tick)
  const point = (t: number) => `${166 + t * 288},${158 - 120 * optics.windowAt(p, t)}`
  const path = 'M' + Array.from({ length: 97 }, (_, i) => point(i / 96)).join(' L')
  const write = (key: string, value: number) => change({ [key]: Math.round(value) })

  function handle(key: (typeof knots)[number], i: number) {
    const x = 238 + i * 72,
      y = 158 - 1.2 * p[key]!,
      min = i === 1 ? 5 : 0
    const set = (next: number) => write(key, Math.max(min, Math.min(100, next)))
    function move(e: PointerEvent) {
      const node = e.currentTarget as SVGGElement
      if (!node.hasPointerCapture(e.pointerId)) return
      const matrix = node.ownerSVGElement?.getScreenCTM()
      if (matrix) {
        const local = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse())
        set((158 - local.y) / 1.2)
      }
    }
    function grab(e: PointerEvent) {
      if (e.button !== 0) return
      const node = e.currentTarget as SVGGElement
      node.focus()
      node.setPointerCapture(e.pointerId)
      move(e)
    }
    function adjust(e: KeyboardEvent) {
      const amount = e.shiftKey ? 10 : 1
      const steps: Record<string, number> = {
        ArrowLeft: -amount,
        ArrowDown: -amount,
        ArrowRight: amount,
        ArrowUp: amount,
        Home: -100,
        End: 100,
        PageUp: 10,
        PageDown: -10,
      }
      const delta = steps[e.key]
      if (typeof delta !== 'number') return
      e.preventDefault()
      e.stopPropagation()
      set(p[key]! + delta)
    }
    return svg`<g role="slider" tabindex="0" aria-label=${'Grain ' + key}
      aria-valuemin=${min} aria-valuemax="100" aria-valuenow=${p[key]} aria-valuetext=${p[key]! + '%'}
      aria-orientation="vertical" style="cursor:ns-resize;touch-action:none"
      @pointerdown=${grab} @pointermove=${move} @keydown=${focusedKey(adjust)}>
      <rect x=${x - 28} y="8" width="56" height="176" fill="transparent"/>
      <circle cx=${x} cy=${y} r="15" fill="#190d29" stroke=${gems[i]} stroke-width="1.5"/>
      <path d="M${x} ${y - 11}l11 11-11 11-11-11Z" fill=${gems[i]}/>
      <path d="M${x - 9} ${y}l9-9v9Z" fill="#ffffffb0"/>
    </g>`
  }

  function shards() {
    const width = 4 + live.size / 15
    const offset = (tick / 6) * (reverse ? -1 : 1)
    return svg`<g clip-path="url(#spray-cut)" aria-hidden="true">
      ${Array.from({ length: 24 }, (_, i) => {
        const phase = i / 24 + offset
        const t = phase - Math.floor(phase)
        const x = 166 + 288 * t,
          h = 130 * (0.35 + 0.65 * Math.abs(Math.cos(i * 0.8)))
        const skew = (reverse ? -1 : 1) * (19 + live.pitch * 0.5)
        return svg`<g transform="translate(${x} 158)">
          <path d="M0 0L${skew} ${-h}L${width} 0Z" fill=${gems[i % 3]} opacity=".62"/>
          <path d="M0 0L${skew} ${-h}L${width * 0.34} -16Z" fill="#fff" opacity=".45"/>
        </g>`
      })}
    </g>`
  }

  function toggle(keyName: 'reverse' | 'octaves', color: string) {
    const on = !!p[keyName]
    return html`<button type="button" style=${key(on, color)} aria-pressed=${on}
      @click=${() => write(keyName, on ? 0 : 1)}>${capital(keyName)}</button>`
  }

  function choose(i: number) {
    const name = lanes[i]!,
      color = gems[i]!,
      active = name === lane
    const unit = i === 1 ? ' st' : ' ms'
    const ms = sampleRate / 1000
    const start = Math.ceil(optics.wait(live.delay, live.size, ms)) / ms
    const reading = Math.round(name === 'delay' ? start : live[name]) + unit
    const values = `Live ${reading} · Base ${p[name]}${unit}`
    const sample = (t: number) => 12 - 9 * optics.motion(p, name, t * p[name + 'Period']!)
    const phase = tick / p[name + 'Period']!
    const position = phase - Math.floor(phase)
    const x = (t: number) => 4 + 72 * t
    const line = Array.from({ length: 81 }, (_, n) => `${x(n / 80)},${sample(n / 80)}`).join(' ')
    return html`<button type="button" aria-pressed=${active} aria-label=${capital(name) + ' LFO'}
        aria-description=${values} title=${values}
        style=${key(active, color)} @click=${() => write('edit', i)}>
        ${capital(name)}
        <svg viewBox="0 -1 80 26" aria-hidden="true" style="display:block;width:94%;height:22px;margin:2px auto">
          <path d="M0 12H80" stroke="currentColor" opacity=".34" stroke-dasharray="3 3"/>
          <polyline points=${line} stroke="currentColor" stroke-width=${active ? 2.6 : 1.8} fill="none" stroke-linejoin="round"/>
          <circle cx=${x(position)} cy=${sample(position)} r=${active ? 4 : 3} fill="currentColor"/>
        </svg>
        <span style="${number};white-space:nowrap">${reading}</span>
      </button>`
  }

  function slider(suffix: string, label: string, unit: string, min: number, max: number) {
    const field = lane + suffix,
      value = p[field]!
    const name = capital(lane) + ' LFO ' + label.toLowerCase()
    return html`<label style="display:grid;grid-template-columns:minmax(0,1fr);gap:3px;min-width:0;accent-color:${tone};align-items:center">
      <span style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;${caption}">
        ${label}<output style="color:${tone};${number}">${value}${unit}</output></span>
      ${rangeInput({
        label,
        name,
        min,
        max,
        value,
        step: 1,
        tip: name,
        unit: unit === '/16' ? 'sixteenths' : unit,
        change: n => write(field, n),
      })}
    </label>`
  }

  return html`<section style=${panel} aria-label="Grain envelope and oscillators">
    <svg viewBox="0 0 480 192" role="group" aria-label="Grain envelope"
        style="width:100%;display:block;border-radius:7px;overflow:hidden">
      ${glass()}
      <rect width="480" height="192" rx="12" fill="url(#spray-sky)"/>
      ${marble(tick, reverse)}
      <rect x="156" y="15" width="310" height="161" rx="12"
        fill="#150e24" fill-opacity=".93" stroke="#b476aa" stroke-width="1.6"/>
      ${[0, 1, 2, 3, 4].map(
        i => svg`<path
        d="M166 ${38 + 30 * i}h288M${166 + 72 * i} 38v120"
        fill="none" stroke="#9c749f" opacity=".44" stroke-dasharray="2 4"/>`,
      )}
      <clipPath id="spray-cut"><path d="${path}Z"/></clipPath>
      <path d="${path}Z" fill="url(#spray-trail)" opacity=".17"/>
      ${shards()}
      <path d="M166 158H454" stroke="#ffe4fa" opacity=".58" stroke-width="1.6"/>
      <path d=${path} fill="none" stroke="url(#spray-trail)" stroke-width="4"/>
      ${knots.map(handle)}
      <rect x="1.5" y="1.5" width="477" height="189" rx="12" stroke="url(#spray-edge)"
        stroke-width="3" fill="none" pointer-events="none"/>
    </svg>
    <div style="${rack};grid-template-columns:31% 11% repeat(3,15%);column-gap:0">
      ${toggle('reverse', '#ffbce2')}
      <span aria-hidden="true"></span>
      ${knots.map(
        (k, i) => html`<div style="text-align:center;padding-top:1px;${caption}">
        ${capital(k)}<output style="display:block;color:${gems[i]};${number}">${p[k]}%</output></div>`,
      )}
    </div>
    <div style="border-top:1px solid #99698c;padding-top:6px;${rack}" role="group" aria-label="Grain LFO">
      <div style="display:grid;grid-template-rows:1fr auto;gap:3px">
        ${toggle('octaves', '#ffda8e')}
        <span style="${caption};text-align:center;padding-bottom:4px;line-height:16px">Live LFO</span>
      </div>
      ${lanes.map((_, i) => choose(i))}
    </div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(97px,100%),1fr));gap:8px 12px;
      background:#130e20;padding:8px;border-radius:5px;border-top:2px solid ${tone}">
      <label style="display:grid;min-width:0;gap:3px;${caption}">Wave
        ${
          illustratedDial(
            { label: capital(lane) + ' LFO wave', key: lane + 'Shape', choices: waveNames },
            p[lane + 'Shape']!,
            n => write(lane + 'Shape', n),
          ) ??
          choiceMenu(
            html,
            { label: capital(lane) + ' LFO wave', choices: waveNames },
            p[lane + 'Shape']!,
            n => write(lane + 'Shape', n),
          )
        }
      </label>
      ${slider('Depth', 'Depth', '%', 0, 100)}
      ${slider('Period', 'Cycle', '/16', 1, 32)}
      ${slider('Phase', 'Phase', '°', 0, 359)}
    </div>
  </section>`
}
