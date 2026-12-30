import { focusedKey } from '@waterfallsim/sdk/input/focus'
import { html, svg } from 'lit'
import type { Draw, Face } from '@waterfallsim/studio/ui/constellation/types'
import {
  address,
  cell,
  heads,
  shapes,
  slots,
  waveform,
  windowGain,
} from '@waterfallsim/studio/scene/constellation/gritmill'

const cream = '#fff2c9'
const orange = '#ffb44a'
const mint = '#89f7da'
const ink = '#11282d'
const strip = 'display:flex;align-items:center;flex-wrap:wrap;gap:5px'
const numerals = 'font:bold 12px/1.4 monospace;font-variant-numeric:tabular-nums'
const clamp = (v: number) => Math.max(0, Math.min(1, v))
const note = (key: number) =>
  ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'][key % 12]! + (Math.floor(key / 12) - 1)

function enamel(active: boolean) {
  return (
    'min-height:38px;padding:4px 2px;font:bold 12px system-ui;line-height:1.1;border-radius:5px;' +
    'border:1px solid #102326;box-shadow:inset 0 2px #fff5,inset 0 -3px #0003,0 1px #ffffff38;' +
    (active
      ? 'background:linear-gradient(#ffdc87,#fba53e);color:#382514'
      : 'background:linear-gradient(#326069,#1b393e);color:#fff3d2')
  )
}

function drag(e: PointerEvent, set: (x: number, y: number) => void) {
  const panel = e.currentTarget as SVGSVGElement
  if (e.type === 'pointerdown') {
    if (!e.isPrimary || e.button !== 0) return
    panel.focus({ preventScroll: true })
    panel.setPointerCapture(e.pointerId)
  }
  if (!panel.hasPointerCapture(e.pointerId)) return
  const box = panel.getBoundingClientRect()
  if (box.width && box.height) set((e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height)
}

function cog(x: number, y: number, angle: number) {
  return svg`<g transform="translate(${x} ${y}) rotate(${angle})">
    ${Array.from(
      { length: 12 },
      (_, i) => svg`<rect transform="rotate(${30 * i})" x="-3.8" y="-31"
      width="7.6" height="8" rx="1.4" fill="#e4a04f" stroke="#774125"/>`,
    )}
    <circle r="25" fill="#a05d2e" stroke="#552b1c" stroke-width="2"/>
    <circle r="22" fill="#efb85b" stroke="#ffe09b" stroke-width="3"/>
    ${slots.map(i => svg`<circle transform="rotate(${45 * i})" cy="-15.5" r="4.6" fill="#123235" stroke="#7a461f"/>`)}
    <circle r="9" fill="#a85e24"/><circle r="6" fill="#ffdea0"/>
    <path d="M-4 0H4" stroke="#5c321f" stroke-width="2"/>
  </g>`
}

// The travelling line follows the transport. The white flag is the saved offset.
function roller({ patch: p, change, tick }: Face) {
  const { peaks, seconds } = waveform(p.sourceCard!)
  const point = address(p, tick)
  const head = 18 + 344 * point
  const flag = 18 + 0.344 * p.position!
  const radius = p.scatter! * 3.44
  const set = (v: number) => change({ position: Math.round(Math.max(0, Math.min(999, v))) })
  const slide = (e: PointerEvent) => drag(e, x => set((380 * x - 18) / 0.344))
  function key(e: KeyboardEvent) {
    const step = e.shiftKey ? 1 : 10
    const next: Record<string, number> = {
      Home: 0,
      End: 999,
      ArrowUp: p.position! + step,
      ArrowRight: p.position! + step,
      ArrowDown: p.position! - step,
      ArrowLeft: p.position! - step,
    }
    if (!Object.hasOwn(next, e.key)) return
    e.preventDefault()
    e.stopPropagation()
    set(next[e.key]!)
  }
  const marks = peaks
    .map((v, i) => {
      const x = 18 + (344 * (i + 0.5)) / peaks.length
      const height = 0.8 + 27 * Math.sqrt(v)
      return 'M' + x.toFixed(1) + ' ' + (47 - height).toFixed(1) + 'v' + (2 * height).toFixed(1)
    })
    .join('')
  return html`<svg width="100%" viewBox="0 0 380 154" role="slider" tabindex="0"
    aria-label="Start offset" aria-valuemin="0" aria-valuemax="999" aria-valuenow=${p.position!}
    aria-valuetext=${(p.position! / 10).toFixed(1) + '%'}
    style="display:block;touch-action:none;cursor:crosshair;outline-offset:-3px"
    @pointerdown=${slide} @pointermove=${slide} @keydown=${focusedKey(key)}>
    <defs>
      <linearGradient id="gritBrass" x2="0" y2="100%">
        <stop stop-color="#ffeda8"/><stop offset=".36" stop-color="#e6a148"/>
        <stop offset=".6" stop-color="#ad542d"/><stop offset="1" stop-color="#ffd085"/>
      </linearGradient>
      <clipPath id="gritWindow"><rect x="18" y="13" width="344" height="68" rx="4"/></clipPath>
    </defs>
    <rect x="1" y="1" width="378" height="152" rx="12" fill="#224448" stroke="#719b89" stroke-width="2"/>
    <rect x="11" y="7" width="358" height="80" rx="9" fill="url(#gritBrass)" stroke="#462d1c"/>
    <g clip-path="url(#gritWindow)">
      <path d="M18 13H362V81H18Z" fill="#081e26"/>
      ${slots.map(i => svg`<path stroke="#89f7da" opacity=".24" d="M${18 + 43 * i} 13v68"/>`)}
      <path d=${marks} stroke=${mint} stroke-width="2.1"/>
      ${[-344, 0, 344].map(
        dx => svg`<rect x=${head + dx - radius} y="13" height="68"
        width=${2 * radius} fill=${orange} opacity=".25"/>`,
      )}
      <path d="M18 13H362V22L18 42Z" fill="white" opacity=".08"/>
      <path d="M${head} 13v68" stroke="#ff9060" stroke-width="3"/>
    </g>
    <path d="M${flag - 7} 10h14l-7 11Z" fill="white" stroke="#475953"/>
    <path d="M${head - 7} 85h14l-7-10Z" fill=${orange} stroke="#5e3621"/>
    <rect x="137" y="95" width="106" height="51" rx="7" fill="#09232a" stroke="#81a59c"/>
    <path d="M151 90h78l-29 26h-20Z" fill="url(#gritBrass)" stroke="#482515"/>
    <path d="M170 97h40l-13 14h-14Z" fill="#592e20"/>
    ${slots.map(i => {
      const t = (i / 8 + tick / 2) % 1
      return svg`<ellipse cx=${190 + (i % 2 ? 1 : -1) * (2 + i * t)} cy=${116 + t * 26}
        rx="2.3" ry="1.5" fill=${i % 2 ? cream : orange}/>`
    })}
    ${cog(136, 121, tick * 30)}${cog(244, 121, -tick * 30)}
    <g font-family="monospace" font-weight="bold" font-size="17" text-anchor="middle">
      <text x="55" y="115" fill=${cream}>LENGTH</text><text x="55" y="136" fill=${mint}>${seconds.toFixed(2)}s</text>
      <text x="325" y="115" fill=${cream}>HEAD</text><text x="325" y="136" fill=${orange}>${(seconds * point).toFixed(2)}s</text>
    </g>
  </svg>`
}

function windows({ patch: p, change, sockets }: Face) {
  const x = p.morphX!,
    y = p.morphY!
  const set = (a: number, b: number) =>
    change({
      morphX: Math.round(100 * clamp(a / 100)),
      morphY: Math.round(100 * clamp(b / 100)),
    })
  const slide = (e: PointerEvent) => drag(e, (a, b) => set((a * 180 - 12) / 1.56, (116 - b * 128) / 1.04))
  function key(e: KeyboardEvent) {
    const d = e.shiftKey ? 1 : 5
    if (e.key === 'ArrowUp') set(x, y + d)
    else if (e.key === 'ArrowDown') set(x, y - d)
    else if (e.key === 'ArrowLeft') set(x - d, y)
    else if (e.key === 'ArrowRight') set(x + d, y)
    else if (e.key === 'Home') set(0, 0)
    else if (e.key === 'End') set(100, 100)
    else return
    e.preventDefault()
    e.stopPropagation()
  }
  const tx = 12 + 1.56 * x,
    ty = 116 - 1.04 * y
  const trace = Array.from(
    { length: 79 },
    (_, i) => (i ? 'L' : 'M') + (12 + 2 * i) + ' ' + (116 - 104 * windowGain(p, i / 78)).toFixed(2),
  ).join('')
  return html`<section style="padding:9px 7px;border-top:1px solid #719a8e">
    <div style="${strip};justify-content:space-between;margin-bottom:6px">
      <strong>Grain window</strong>
      <output style="${numerals};color:${mint}">X ${x} · Y ${y}</output>
    </div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,172px),1fr));gap:8px;align-items:center">
      <svg viewBox="0 0 180 128" width="100%" tabindex="0" role="slider" aria-label="Window morph"
        aria-valuemin="0" aria-valuemax="100" aria-valuenow=${x} aria-valuetext=${'X ' + x + ' and Y ' + y}
        aria-description="Left and right adjust X. Up and down adjust Y. Shift for single units."
        style="display:block;touch-action:none;cursor:crosshair;border-radius:7px;outline-offset:-2px"
        @pointerdown=${slide} @pointermove=${slide} @keydown=${focusedKey(key)}>
        <rect width="180" height="128" rx="7" fill="#091e24" stroke="#85ac92" stroke-width="2"/>
        ${Array.from(
          { length: 5 },
          (_, i) => svg`<path d="M12 ${12 + 26 * i}h156M${12 + 39 * i} 12v104"
          stroke="#81baab" stroke-width=".65" opacity=".39"/>`,
        )}
        <path d=${trace + 'Z'} fill=${mint} opacity=".18"/>
        <path d=${trace} fill="none" stroke=${mint} stroke-width="2"/>
        <g fill=${cream} font-family="monospace" font-size="11" font-weight="bold">
          <text x="15" y="24">G</text><text x="158" y="24">B</text>
          <text x="15" y="111">H</text><text x="158" y="111">T</text>
        </g>
        <path d="M${tx} 9v110M9 ${ty}h162" stroke=${orange} stroke-dasharray="3 2"/>
        <circle cx=${tx} cy=${ty} r="8" fill="#d95c29" stroke="#ffc77c" stroke-width="2"/>
        <circle cx=${tx - 1} cy=${ty - 2} r="3.5" fill=${cream}/>
      </svg>
      <div style="display:grid;gap:7px;min-width:0">
        <div role="group" aria-label="Window corners"
          style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px">
          ${shapes.map((name, i) => {
            const a = (i % 2) * 100,
              b = i < 2 ? 100 : 0
            const selected = a === x && b === y
            return html`<button type="button" aria-pressed=${selected} style=${enamel(selected)}
              @click=${() => set(a, b)}>${name}</button>`
          })}
        </div>
        ${['X', 'Y'].map(
          axis => html`<div style="display:grid;grid-template-columns:16px minmax(0,1fr);align-items:center">
          <b style=${numerals}>${axis}</b>${sockets?.('morph' + axis)}
        </div>`,
        )}
      </div>
    </div>
  </section>`
}

function punches({ patch: p, tick, change }: Face) {
  const index = p.edit!
  const velocity = p['vel' + index]!
  function slider(key: string, name: string) {
    const value = p[key]!
    const text = key.startsWith('vel') ? (value ? String(value) : 'Rest') : note(value) + ' · ' + value
    return html`<label style="display:grid;min-width:0;gap:1px">
      <span style="${strip};justify-content:space-between;gap:2px">
        ${name}<output style="${numerals};color:${mint}">${text}</output>
      </span>
      <input type="range" min="0" max="127" step="1" .value=${String(value)}
        aria-label=${name} aria-valuetext=${text} style="margin:0;width:100%;height:32px"
        @input=${(e: Event) => change({ [key]: (e.currentTarget as HTMLInputElement).valueAsNumber })}/>
    </label>`
  }
  const grid = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,150px),1fr));gap:4px 12px'
  return html`<section style="border-top:1px solid #709485;padding:8px;background:#102d32">
    ${p.scan === 2 ? html`<div style=${grid}>${slider('keyA', 'First key')}${slider('keyB', 'Last key')}</div>` : null}
    <div style="${strip};justify-content:space-between;margin:4px 0 7px">
      <strong>Step ${index + 1}</strong>
      <button type="button" style="${enamel(false)};padding-inline:10px;${velocity ? '' : 'opacity:.6'}"
        ?disabled=${!velocity} title=${velocity ? 'Trigger one grain during playback' : 'Raise velocity to leave rest'}
        @click=${() => change({ tap: (p.tap! % 65535) + 1 })}>${velocity ? 'Strike grain' : 'Rest'}</button>
    </div>
    <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px">
      ${slots.map(i => {
        const selected = i === index
        const vel = p['vel' + i]!
        const value = !vel ? 'Rest' : p.scan === 2 ? note(p['key' + i]!) : String(vel)
        return html`<button type="button" aria-label=${'Edit step ' + (i + 1) + ', ' + value}
          style="${enamel(selected)};display:grid;gap:3px;font:600 12px monospace"
          aria-pressed=${selected} @click=${() => change({ edit: i })}>
          <span style="display:flex;justify-content:center;align-items:center;gap:5px">
            <i style="width:7px;height:7px;border-radius:50%;background:${i === cell(tick) ? '#ed6344' : ink};border:1px solid #0005"></i>
            ${i + 1}
          </span>
          ${value}
          <span style="height:4px;background:${ink};border-radius:2px">
            <i style="display:block;height:4px;border-radius:2px;width:${(100 * vel) / 127}%;background:${mint}"></i>
          </span>
        </button>`
      })}
    </div>
    <div style="${grid};margin-top:8px">
      ${p.scan === 2 ? slider('key' + index, 'MIDI note') : null}
      ${slider('vel' + index, 'Velocity')}
    </div>
  </section>`
}

export const face: Draw = state => {
  const { patch: p, change, sockets } = state
  const cycle = p.mode ? '1 per step' : p.hop! + ' ms'
  const mode =
    p.scan === 1 ? p.beats! + (p.beats === 1 ? ' beat' : ' beats') : p.scan === 2 ? 'Key span' : 'Fixed'
  function selector(label: string, key: string, choices: string[]) {
    return html`<div role="group" aria-label=${label}
      style="display:grid;grid-template-columns:repeat(${choices.length},minmax(0,1fr));gap:4px">
      ${choices.map(
        (name, i) => html`<button type="button" aria-pressed=${p[key] === i} style=${enamel(p[key] === i)}
        @click=${() => change({ [key]: i })}>${name}</button>`,
      )}
    </div>`
  }
  return html`<section style="border:1px solid #94ac91;border-radius:10px;overflow:hidden;color:${cream};
    background:linear-gradient(135deg,#336567,#15373d 53%,#244e53);font:600 12px/1.35 system-ui">
    <div style="padding:7px;display:grid;grid-template-columns:minmax(0,1fr);gap:6px">
      <div style="${strip};justify-content:space-between">
        <strong>Grain feed</strong><output style="${numerals};color:${orange}">${cycle} · ${mode}</output>
      </div>
      ${selector('Generation', 'mode', ['Flux', 'Trig'])}
      ${roller(state)}
      ${selector('Read head', 'scan', heads)}
      <div style="${strip};justify-content:space-between">
        Start offset <output style="${numerals};color:${mint}">${(p.position! / 10).toFixed(1)}%</output>
        <button type="button" style="${enamel(false)};padding-inline:9px" @click=${() => change({ position: 0 })}>Zero offset</button>
      </div>
      ${sockets?.('position')}
    </div>
    ${p.mode || p.scan === 2 ? punches(state) : null}
    ${windows(state)}
  </section>`
}
