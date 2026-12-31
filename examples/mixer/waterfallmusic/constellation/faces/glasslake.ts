import { choiceMenu } from '@waterfallmusic/sdk/choice'
import { focusedKey } from '@waterfallsim/sdk/input/focus'
import { html, svg } from 'lit'
import type { Draw, Face } from '@waterfallmusic/sdk/constellation/faces/types'
import type { Patch } from '@waterfallmusic/sdk/constellation/types'
import {
  activeCount,
  cloud,
  highHz,
  hzToNote,
  lowHz,
  noteToHz,
  tuneHz,
} from '@waterfallmusic/sdk/constellation/glasslake'

const bound = (v: number) => Math.max(0, Math.min(1, v))
const amplitude = (v: number) => Number(bound(v).toFixed(3))
const pad = (i: number) => String(i).padStart(2, '0')
const ordinate = (fraction: number) => 118 - bound(fraction) * 108

function numeric(
  label: string,
  value: number,
  min: number,
  max: number,
  step: number,
  commit: (value: number) => void,
) {
  const update = (event: Event) => {
    const input = event.currentTarget as HTMLInputElement
    const number = input.valueAsNumber
    input.value = String(value)
    if (Number.isFinite(number)) commit(Math.min(max, Math.max(min, number)))
  }
  return html`<label style="display:grid;gap:1px;min-width:0;color:#c2ddd5;font:11px system-ui">
    ${label}
    <input type="number" inputmode="decimal" aria-label=${label} .value=${String(value)}
      min=${min} max=${max} step=${step}
      style="width:100%;height:36px;font:12px monospace;border-radius:4px;padding:2px 4px;color:#adffec;background:#0a2129;border:1px solid #527476;box-shadow:inset 0 2px 4px #0008"
      @change=${update}
      @keydown=${focusedKey((event: KeyboardEvent) => {
        const input = event.currentTarget as HTMLInputElement
        event.stopPropagation()
        if (event.key === 'Escape') input.value = String(value)
        if (event.key === 'Escape' || event.key === 'Enter') {
          event.preventDefault()
          input.blur()
        }
      })}>
  </label>`
}

type Point = { slot: number; height: number }
const shifted = (p: Patch) => p.transpose !== 1 || p.spread !== 1

// Interpolate in drawing space (semitones for pitch), including narrow panes crossed in one move.
export function stroke(pitch: boolean, a: Point, b: Point) {
  const edits: Patch = pitch ? { tuneSlot: b.slot } : { levelSlot: b.slot }
  const steps = Math.abs(b.slot - a.slot)
  for (let i = steps ? 1 : 0; i <= steps; i++) {
    const slot = a.slot + i * Math.sign(b.slot - a.slot)
    const amount = steps ? a.height + ((b.height - a.height) * i) / steps : b.height
    if (pitch) edits[`hz${slot}`] = noteToHz(127 * bound(amount))
    else edits[`amp${slot}`] = amplitude(amount)
  }
  return edits
}

function drawing({ patch: p, tick, change }: Face, pitch: boolean, selected: number, values: number[]) {
  const count = values.length
  const label = pitch ? 'Frequency' : 'Amplitude'
  const width = 512 / count
  const heights = values.map(value => ordinate(pitch ? hzToNote(value) / 127 : value))
  const targets =
    pitch && shifted(p)
      ? cloud(p).map(tone => ordinate(hzToNote(Math.max(lowHz, Math.abs(tone.frequency))) / 127))
      : []
  const marks = pitch ? [7040, 1760, 440, 110, 27.5] : [1, 0.75, 0.5, 0.25, 0]
  const guide = (mark: number) => ordinate(pitch ? hzToNote(mark) / 127 : mark)
  const center = (i: number) => (i + 0.5) * width
  const line = (data: number[]) => `M0 ${data[0]} ${data.map((y, i) => `L${center(i)} ${y}`).join(' ')} H512`
  const at = (event: PointerEvent, box: DOMRect): Point => ({
    slot: 1 + Math.min(count - 1, Math.floor(count * bound((event.clientX - box.left) / box.width))),
    height: bound((118 - (128 * (event.clientY - box.top)) / box.height) / 108),
  })
  const start = (event: PointerEvent) => {
    if (!event.isPrimary || event.button !== 0) return
    event.preventDefault()
    const panel = event.currentTarget as HTMLElement
    panel.focus({ preventScroll: true })
    panel.setPointerCapture(event.pointerId)
    const box = panel.getBoundingClientRect()
    let previous = at(event, box)
    const draw = (move: PointerEvent) => {
      if (move.pointerId !== event.pointerId) return
      const point = at(move, box)
      change(stroke(pitch, previous, point))
      previous = point
    }
    panel.addEventListener('pointermove', draw)
    panel.addEventListener('lostpointercapture', () => panel.removeEventListener('pointermove', draw), {
      once: true,
    })
    draw(event)
  }
  const current = values[selected - 1]!
  const keys = (event: KeyboardEvent) => {
    const key = event.key
    const delta =
      key === 'ArrowUp' ? 1 : key === 'ArrowDown' ? -1 : key === 'PageUp' ? 12 : key === 'PageDown' ? -12 : 0
    if (!delta && !['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(key)) return
    event.preventDefault()
    event.stopPropagation()
    if (key === 'ArrowRight' || key === 'ArrowLeft') {
      const next = Math.min(count, Math.max(1, selected + (key === 'ArrowRight' ? 1 : -1)))
      change({ [pitch ? 'tuneSlot' : 'levelSlot']: next })
      return
    }
    const height = pitch ? (hzToNote(current) + delta) / 127 : current + delta / 100
    const amount = key === 'Home' ? 0 : key === 'End' ? 1 : height
    const point = { slot: selected, height: amount }
    change(stroke(pitch, point, point))
  }
  return html`<div style="display:flex;background:#0c2430;border-block:2px solid #091517;box-shadow:0 1px #b2d6bd77">
    <div style="width:36px;flex:none;position:relative;color:#b5dcd4;font:10px monospace" aria-hidden="true">
      ${marks.map(mark => html`<span style=${`position:absolute;right:4px;top:${(100 * guide(mark)) / 128}%;transform:translateY(-50%)`}>${mark}</span>`)}
    </div>
    <div tabindex="0" role="slider" aria-label=${`${label} contour, sine ${selected}`} aria-orientation="vertical"
      aria-valuemin=${pitch ? lowHz : 0} aria-valuemax=${pitch ? highHz : 1} aria-valuenow=${current}
      aria-valuetext=${pitch ? `${current} hertz at A2` : `${current} amplitude`}
      aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown Home End PageUp PageDown"
      style="flex:1;min-width:0;touch-action:none;user-select:none;cursor:crosshair;outline-offset:-3px"
      @pointerdown=${start} @keydown=${focusedKey(keys)}>
      <svg viewBox="0 0 512 128" preserveAspectRatio="none" aria-hidden="true"
        style=${`display:block;width:100%;height:clamp(102px,${pitch ? 25 : 21}cqi,${pitch ? 148 : 124}px);pointer-events:none`}>
        <defs>
          <linearGradient id=${`lake${label}`} x2="0" y2="1">
            <stop stop-color=${pitch ? '#8fffe3' : '#a5eaff'}/>
            <stop offset=".44" stop-color=${pitch ? '#228f93' : '#387bb1'}/>
            <stop offset="1" stop-color=${pitch ? '#124065' : '#143457'}/>
          </linearGradient>
        </defs>
        <rect width="512" height="128" fill=${pitch ? '#163948' : '#102c40'}/>
        ${
          pitch
            ? svg`<g stroke="#0c2733" stroke-width="1.5" opacity=".58" transform="translate(0 -12)">
          <path d="M370 56L0 28V0H94Z M370 56L211 0H300Z M370 56L350 0H403Z M370 56L473 0H512V18Z" fill="#265867"/>
          <path d="M370 56L94 0H211Z M370 56L300 0H350Z M370 56L403 0H473Z" fill="#376876"/>
          <circle cx="370" cy="56" r="42" fill="#f1ba6044"/>
          <circle cx="370" cy="56" r="31" fill="#f9cc82"/>
          <path d="M342 45H398 M339 54H401 M341 65H399" stroke="#734923" opacity=".68"/>
          <path d="M0 46L57 19 134 66 243 34 337 69 429 47 512 22V140H0Z" fill="#216573"/>
          <path d="M0 76L57 19 79 83 M110 84L243 34 189 91 M366 85L512 22 455 89" fill="#408783"/>
        </g>`
            : svg`<g fill="#2c5665" stroke="#071b28" stroke-width="1.5" opacity=".65">
          <path d="M0 56L84 18 152 45 239 10 302 32 429 6 512 37V128H0Z"/>
          <path d="M0 28L65 61 162 27 320 65 405 38 512 72V128H0Z" fill="#153b59"/>
        </g>`
        }
        ${marks.map(mark => svg`<path d=${`M0 ${guide(mark)}H512`} stroke="#c7f7f5" opacity=".28" stroke-dasharray="3 4"/>`)}
        ${heights.map((y, i) => {
          const x = width * i
          const active = i + 1 === selected
          const middle = (y + 128) / 2
          const shine = 0.11 + 0.08 * Math.sin((tick * Math.PI) / 4 - i * 0.75)
          return svg`<g transform=${`translate(${x} 0)`}>
            <rect width=${width} height="128" fill=${active ? '#ffcb6238' : '#132d3922'}/>
            <rect y=${y} width=${width} height=${128 - y} fill=${`url(#lake${label})`}/>
            <path d=${`M0 ${y} L${width} ${middle} L0 128Z`} fill="#e6fffe" fill-opacity=${shine}/>
            <path d=${`M0 ${middle} L${width} ${y} V128 L0 ${middle}`} fill="#083949" fill-opacity=".18"/>
            <path d=${`M2 0 V128 M0 ${middle} L${width} ${y}`} stroke="#e6ffff" opacity=".25"/>
            <path d="M0 0V128" stroke="#091924" stroke-width="2.5"/>
            <path d=${`M1 ${y}h${width - 2}`} stroke=${active ? '#ffcf64' : '#c5fffd'} stroke-width="3"/>
            ${active ? svg`<rect x="1.5" y="1.5" width=${width - 3} height="125" stroke="#ffda83" stroke-width="2" fill="none"/>` : null}
          </g>`
        })}
        ${
          targets.length
            ? svg`<path d=${line(targets)} fill="none" stroke="#ffe599" stroke-width="2"
          stroke-dasharray="5 3" vector-effect="non-scaling-stroke"/>`
            : null
        }
        <path d=${line(heights)} stroke="#081924" stroke-width="6" fill="none" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
        <path d=${line(heights)} stroke="#abffe9" stroke-width="2" fill="none" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
        ${heights.map((y, i) =>
          i + 1 === selected
            ? svg`<g transform=${`translate(${center(i)} ${y})`}>
            <path d="M0 -9L8 0 0 9 -8 0Z" fill="#ffca64" stroke="#132429" stroke-width="2"/>
            <path d="M0 -6L4 0H-4Z" fill="#fff4c1"/>
          </g>`
            : svg`<circle cx=${center(i)} cy=${y} r="3.8" fill="#dcfff4" stroke="#0d2732" stroke-width="1.7"/>`,
        )}
      </svg>
    </div>
  </div>`
}

function pane(state: Face, pitch: boolean) {
  const { patch: p, change } = state
  const count = activeCount(p)
  const key = pitch ? 'tuneSlot' : 'levelSlot'
  const label = pitch ? 'Frequency' : 'Amplitude'
  const selected = Math.min(count, p[key]!)
  const values = Array.from({ length: count }, (_, i) => p[`${pitch ? 'hz' : 'amp'}${i + 1}`]!)
  const value = values[selected - 1]!
  const tune = (hz: number) => change({ [`hz${selected}`]: tuneHz(hz), tuneSlot: selected })
  return html`<section aria-label=${label}>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(210px,100%),1fr));align-items:center;gap:6px 12px;padding:7px 8px;background:linear-gradient(#345152,#1e363c);border-top:1px solid #7d9283">
      <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:4px">
        <span style="display:flex;align-items:center;gap:5px;font:600 13px Georgia,serif;letter-spacing:.4px;color:#ffe3a4">
          <svg width="20" height="24" viewBox="0 0 20 24" aria-hidden="true">
            <path d="M10 1L19 12 10 23 1 12Z" fill="#123544" stroke="#edcc89"/>
            ${
              pitch
                ? svg`<path d="M4 12Q7 2 10 12T16 12" stroke="#94f7e1" fill="none" stroke-width="1.8"/>`
                : svg`<path d="M6 10V14M10 6V18M14 9V15" stroke="#a5eaff" stroke-width="2"/>`
            }
          </svg>
          ${label}
        </span>
        ${choiceMenu(
          html,
          {
            label: label + ' sine',
            style: 'font:12px monospace;padding:4px;color:#ffdd94;border-color:#908466;background:#17282d',
            min: 1,
            choices: values.map((_, i) => 'Sine ' + pad(i + 1)),
          },
          selected,
          n => change({ [key]: n }),
        )}
      </div>
      <div style="display:grid;grid-template-columns:1.2fr 1fr;gap:7px;align-items:center;min-width:0">
        ${
          pitch
            ? html`
          ${numeric('Hz at A2', value, lowHz, highHz, 0.0001, tune)}
          ${numeric('MIDI note', Number(hzToNote(value).toFixed(3)), 0, 127, 0.001, n => tune(noteToHz(n)))}
        `
            : html`
          <div style="color:#a9ddd5;font:12px monospace;text-align:center">${count} ${count === 1 ? 'sine' : 'sines'}<br>Gain ÷ ${count}</div>
          ${numeric('Amplitude', value, 0, 1, 0.001, n => change({ [`amp${selected}`]: amplitude(n), levelSlot: selected }))}
        `
        }
      </div>
    </div>
    ${drawing(state, pitch, selected, values)}
  </section>`
}

export const face: Draw = state => {
  const { patch: p } = state
  const selected = Math.min(activeCount(p), p.tuneSlot!)
  const target = cloud(p)[selected - 1]!.frequency
  return html`<div style="border-radius:9px;border:2px solid #a98c5f;overflow:hidden;background:#0b2127">
    ${pane(state, true)}
    <div style="display:flex;align-items:center;justify-content:center;flex-wrap:wrap;color:#ffdf97;gap:3px 6px;font:11px monospace;padding:5px">
      ${shifted(p) ? html`<svg width="18" height="6" aria-hidden="true"><path d="M0 3H18" stroke="#ffe599" stroke-width="2" stroke-dasharray="5 3"/></svg>` : null}
      <span>Target ${pad(selected)} at A2</span>
      <output aria-label="Target after spread and transpose at A2">${Number(target.toFixed(2))} Hz</output>
    </div>
    ${pane(state, false)}
  </div>`
}
