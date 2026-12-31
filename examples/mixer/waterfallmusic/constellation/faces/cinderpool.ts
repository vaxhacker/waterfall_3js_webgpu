import { focusedKey } from '@waterfallsim/sdk/input/focus'
import { html, svg } from 'lit'
import type { Draw, Face } from '@waterfallmusic/sdk/constellation/faces/types'
import {
  cardLabel,
  clockLabel,
  durationLimits,
  lifetime,
  palette,
  readPool,
  spatialMode,
} from '@waterfallmusic/sdk/constellation/cinderpool'

const ivory = '#ffedc6'
const mint = '#87ebce'
const brass = '#ffc57c'
const coal = '#16151b'
const paints = ['#f9bd47', '#2ea6e8', '#ee514d', '#ac83dc', '#f78b39', '#38bf8f', '#bd5265', '#16181f']
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x))
const rack = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(min(185px,100%),1fr));gap:9px'
const readout = 'display:flex;align-items:center;flex-wrap:wrap;justify-content:space-between;gap:4px'
const inlay =
  'border-radius:7px;background:#19171c;box-shadow:inset 0 2px 4px #000a,0 1px #ffedad50;padding:8px;min-width:0'
const key = (color: string) =>
  'min-height:39px;min-width:0;flex:1 1 auto;font:700 13px system-ui;padding:4px 8px;border-radius:6px;' +
  'border:1px solid #140e0d;box-shadow:inset 0 2px #fff7,inset 0 -3px #0004,0 2px #120c0d;' +
  'color:' +
  coal +
  ';background:linear-gradient(#fff4,transparent 55%),' +
  color

function balls(cards: number[]) {
  return html`<div style="display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:1px;padding:4px 5px 6px;border-radius:12px;
    background:linear-gradient(#090e0f,#13211e 69%,#0d2923);border:1px solid #1b1011;box-shadow:inset 0 4px 6px #050507,0 1px #f7b664ad">
    ${paints.map((_, i) => {
      const index = cards[i]
      const name = index === undefined ? '' : cardLabel(index)
      return html`<div style="min-width:0;display:grid;place-items:center" title=${name}>
        <svg viewBox="0 0 48 48" width="100%" style="display:block;max-width:52px" role="img"
          aria-label=${index === undefined ? 'Empty pocket' : 'Card ' + (index + 1) + ' · ' + name}>
          <circle cx="24" cy="26" r="21" fill="#06090b" stroke="#466054"/>
          ${
            index === undefined
              ? svg`<circle cx="24" cy="24" r="3" fill="#715542"/>`
              : svg`<circle cx="24" cy="23" r="21" fill=${paints[index % paints.length]} stroke="#09070b"/>
              <path d="M5 29Q24 46 43 28A20 20 0 0 1 5 29" fill="#07080b" opacity=".29"/>
              <path d="M10 13Q17 2 29 6" stroke="white" stroke-width="3" opacity=".44" fill="none"/>
              <circle cx="24" cy="22" r="14" fill=${ivory}/>
              <text x="24" y="29" fill=${coal} text-anchor="middle" font-family="Georgia,serif" font-size="20" font-weight="bold">${index + 1}</text>`
          }
        </svg>
      </div>`
    })}
  </div>`
}

function table({ patch: p, change, tick, sockets }: Face, right: boolean) {
  const color = right ? brass : mint
  const x = right ? (2 - p.travel!) / 4 : (p.density! - 1) / 4
  const y = right ? (p.size! - 0.1) / 1.9 : (3 - p.pitch!) / 2.9
  const cx = 19 + 162 * x
  const cy = 18 + 104 * y
  const leftKey = right ? 'travel' : 'density'
  const upKey = right ? 'size' : 'pitch'
  const xTitle = right ? 'Travel' : 'Density'
  const yTitle = right ? 'Grain length' : 'Pitch'
  const xValue = right ? (p.travel ? p.travel.toFixed(2) + '×' : 'Hold') : p.density!.toFixed(2) + '/s'
  const yValue = right ? p.size!.toFixed(2) + ' s' : p.pitch!.toFixed(2) + '×'
  const set = (a: number, b: number) => {
    const u = clamp(a, 0, 1)
    const v = clamp(b, 0, 1)
    const cents = (n: number) => Math.round(100 * n) / 100
    if (right)
      change({ travel: Math.abs(u - 0.5) < 0.013 ? 0 : cents(2 - 4 * u), size: cents(0.1 + 1.9 * v) })
    else change({ density: Math.round(20 + 80 * u) / 20, pitch: cents(3 - 2.9 * v) })
  }
  const pointer = (e: PointerEvent) => {
    const field = e.currentTarget as SVGSVGElement
    const transform = field.getScreenCTM()
    if (!e.isPrimary || !transform) return
    if (e.type === 'pointerdown') {
      if (e.button !== 0) return
      field.setPointerCapture(e.pointerId)
    } else if (!field.hasPointerCapture(e.pointerId)) return
    const point = new DOMPoint(e.clientX, e.clientY).matrixTransform(transform.inverse())
    set((point.x - 19) / 162, (point.y - 18) / 104)
  }
  const keyboard = (e: KeyboardEvent) => {
    const h = Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft')
    const v = Number(e.key === 'ArrowDown') - Number(e.key === 'ArrowUp')
    if (!h && !v && e.key !== 'Home') return
    e.preventDefault()
    e.stopPropagation()
    if (e.key === 'Home') {
      if (right) change({ travel: 0, size: 0.64 })
      else change({ density: 3.5, pitch: 1 })
    } else {
      const step = e.shiftKey ? 0.1 : 0.025
      set(x + h * step, y + v * step)
    }
  }
  const label = (name: string, value: string) => html`<div style=${readout}>
    <span>${name}</span><b style="color:${color};font:700 13px monospace">${value}</b>
  </div>`
  return html`<section style="${inlay};display:grid;gap:5px;font:600 12px system-ui">
    ${label(yTitle + (right ? ' ↓' : ' ↑'), yValue)}
    ${sockets?.(upKey)}
    <svg viewBox="0 0 200 140" width="100%" role="group" tabindex="0"
      style="display:block;cursor:crosshair;touch-action:none;border-radius:10px;user-select:none;background:${right ? '#67422c' : '#614035'}"
      aria-label=${xTitle + ' ' + xValue + ', ' + yTitle + ' ' + yValue + '. Arrow keys move. Home resets.'}
      aria-keyshortcuts="ArrowUp ArrowDown ArrowLeft ArrowRight Home"
      @pointerdown=${pointer} @pointermove=${pointer} @keydown=${focusedKey(keyboard)}>
      <rect x="2" y="2" width="196" height="136" rx="10" stroke="#f6b977" fill="none"/>
      <rect x="8" y="8" width="184" height="124" rx="7" fill=${right ? '#502130' : '#103d32'} stroke="#241613" stroke-width="2"/>
      <rect x="13" y="13" width="174" height="114" rx="5" fill=${right ? '#7d3040' : '#11705e'} stroke=${color} stroke-opacity=".43"/>
      ${[10, 100, 190].map(a => [10, 130].map(b => svg`<circle cx=${a} cy=${b} r="6.5" fill="#0c0d12" stroke="#23130c"/>`))}
      ${[33, 55, 77, 123, 145, 167].map(a => svg`<path d=${'M' + a + ' 3l3 3-3 2-3-2ZM' + a + ' 132l3 3-3 2-3-2Z'} fill=${ivory}/>`)}
      <path d="M19 18H181V122H19ZM19 44H181M19 70H181M19 96H181M59.5 18V122M140.5 18V122"
        stroke="#fff" stroke-dasharray="2 4" fill="none" opacity=".3"/>
      <path d="M100 18V122" stroke=${color} opacity=${right ? '.83' : '.26'} stroke-dasharray=${right ? '5 2' : '2 4'}/>
      <g fill=${ivory} font-family="monospace" font-size="11" font-weight="700" opacity=".87">
        <text x="21" y="65">${right ? '2×' : '1/s'}</text>
        <text x="179" y="65" text-anchor="end">${right ? '−2×' : '5/s'}</text>
        <text x="106" y="31">${right ? '0.1 s' : '3×'}</text>
        <text x="106" y="119">${right ? '2 s' : '0.1×'}</text>
      </g>
      <path d=${'M19 ' + cy + 'H181M' + cx + ' 18V122'} stroke=${color} opacity=".8"/>
      <path d=${'M' + cx + ' ' + cy + (right ? 'L190 10' : 'L10 130')} fill="none" stroke="#fff5cf" opacity=".68"
        stroke-dasharray="2 5" stroke-dashoffset=${p.run ? -tick * 4 : 0}/>
      <g transform=${'translate(' + cx + ' ' + cy + ')'}>
        <circle cx="1" cy="3" r="10" fill="#080713" opacity=".45"/>
        <circle r="10" fill=${color} stroke="#20101a"/>
        <path d="M-9 2Q0 10 9 2A9 9 0 0 1-9 2" fill="#000" opacity=".26"/>
        <circle cx="-3" cy="-4" r="3" fill="#fff" opacity=".87"/>
        <circle cx="1" cy="1" r="1.8" fill="#2a1b24"/>
      </g>
    </svg>
    ${label(xTitle + ' →', xValue)}
    ${sockets?.(leftKey)}
  </section>`
}

function durationRail({ patch: p, change, sockets }: Face, low: boolean) {
  const field = low ? 'minDur' : 'maxDur'
  const { min, max } = durationLimits(p)
  const value = low ? min : max
  const title = low ? 'Min duration' : 'Max duration'
  const set = (e: Event) => {
    const seconds = (e.currentTarget as HTMLInputElement).valueAsNumber
    if (low) change({ minDur: seconds, maxDur: Math.max(seconds, max) })
    else change({ maxDur: seconds, minDur: Math.min(seconds, min) })
  }
  return html`<div style="display:grid;gap:2px;min-width:0">
    <label style="min-width:0">
      <span style=${readout}>${title}<output style="font:700 13px monospace;color:${brass}">${value.toFixed(1)} s</output></span>
      <input type="range" aria-label=${title} min=${low ? 0.5 : 1} max=${low ? 10 : 20} step="0.1"
        .value=${String(value)} @input=${set} style="width:100%;margin:0;cursor:pointer;height:36px"/>
    </label>
    ${sockets?.(field)}
  </div>`
}

export const face: Draw = state => {
  const { patch: p, change } = state
  const live = readPool(p)
  const cards = live?.cards ?? palette(p, 0)
  const remaining = live?.remaining ?? lifetime(p.life!)
  const mode = live ? spatialMode(p.binaural!, live.rate) : p.binaural ? 'HRTF requested' : 'Stereo pan'
  const seed = 1 + (p.seed! % 9999)
  return html`<div style="padding:9px;display:grid;gap:9px;background:linear-gradient(117deg,#533427,#342023 54%,#60382a);
    border:1px solid #120e11;border-radius:9px;box-shadow:inset 0 1px #efb47e,inset 0 -3px #190c0b;color:${ivory};font:600 12px system-ui">
    <div style="${readout};text-transform:uppercase;letter-spacing:1px;font:700 12px monospace">
      <span style="color:${brass}">${live ? 'Draw' : 'Opening draw'} · ${p.seed}</span>
      <span>${live ? live.voices + ' voices' : p.voices + ' seats'}</span>
    </div>
    ${balls(cards)}
    <div style="display:flex;align-items:center;flex-wrap:wrap;gap:7px">
      <button type="button" style=${key(p.run ? ivory : mint)} @click=${() => change(p.run ? { run: 0 } : { run: 1, seed })}
        title="Stop new voices and let the existing ones finish. Play draws a new set.">${p.run ? 'Stop' : 'Play'}</button>
      <button type="button" style=${key(brass)} @click=${() => change({ seed })} title="Advance the seed and draw the next palette">Redraw</button>
      <span style="font:700 13px monospace;padding:6px;background:#100f12;color:${mint};border-radius:5px"
        title=${live ? 'Time until the next draw' : 'Time between draws'}>${clockLabel(remaining)}</span>
    </div>
    <section style=${rack}>${table(state, false)}${table(state, true)}</section>
    <section style="${inlay};display:grid;gap:9px">
      <div style=${rack}>${durationRail(state, true)}${durationRail(state, false)}</div>
      <div style=${rack}>
        <div style="display:grid;gap:6px">
          <button type="button" style=${key(p.sharedCeiling ? brass : ivory)}
            @click=${() => change({ sharedCeiling: Number(!p.sharedCeiling) })}>${p.sharedCeiling ? 'Use range' : 'Share ceiling'}</button>
          <span style="text-align:center">${p.sharedCeiling ? 'Short draws below ceiling' : 'Min to max per voice'}</span>
        </div>
        <div style="display:grid;gap:6px">
          <button type="button" style=${key(p.binaural ? mint : ivory)}
            @click=${() => change({ binaural: Number(!p.binaural) })}
            title="New voices use HRTF at 44.1, 48 or 96 kHz, otherwise stereo pan.">${p.binaural ? 'Use stereo pan' : 'Use headphones'}</button>
          <span style="text-align:center">${mode}</span>
        </div>
      </div>
    </section>
  </div>`
}
