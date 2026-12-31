import { keyButton } from '@waterfallmusic/sdk/choice'
import { focusedKey } from '@waterfallsim/sdk/input/focus'
import { html, svg } from 'lit'
import { ref } from 'lit/directives/ref.js'
import { control } from '@waterfallmusic/sdk/constellation/faces/controls'
import type { Draw, Face } from '@waterfallmusic/sdk/constellation/faces/types'
import type { Patch } from '@waterfallmusic/sdk/constellation/types'
import {
  barDivision,
  frequency,
  position,
  rangeDial,
  resetDial,
  resonance,
  shift,
  slopeDial,
  slots,
  type Lane,
} from '@waterfallmusic/sdk/constellation/millwheel'

const number = (i: number) => String(i + 1).padStart(2, '0')
const clamp = (v: number, max: number) => Math.min(max, Math.max(0, v))
const limit = (lane: Lane) => (lane === 'cut' ? 1000 : 100)
const amber = '#ffc052'
const rose = '#ff779a'

function wheel(index: number, rotation: number) {
  return svg`<svg viewBox="0 0 120 120" aria-hidden="true" style="width:100%;height:100%;display:block">
    <defs>
      <linearGradient id="mw-rim" x1="0" y1="0" x2=".4" y2="1">
        <stop stop-color="#fff4af"/><stop offset=".35" stop-color="#ea974c"/>
        <stop offset=".56" stop-color="#783927"/><stop offset="1" stop-color="#f9b354"/>
      </linearGradient>
      <radialGradient id="mw-heat" cx=".5" cy=".7" r=".58">
        <stop stop-color="#fff290"/><stop offset=".53" stop-color="#ff661b"/>
        <stop offset=".75" stop-color="#ad2122"/><stop offset="1" stop-color="#3c1520"/>
      </radialGradient>
    </defs>
    <g transform="translate(60,60)" stroke-linejoin="round" stroke="#200f13" stroke-width="1.8">
      <circle r="58" fill="#130e15" stroke="#9b6549"/>
      <circle r="54" fill="url(#mw-heat)"/>
      <g transform=${`rotate(${rotation})`}>
        ${slots.map(
          i => svg`<g transform=${`rotate(${i * 22.5})`}>
          <path d="M-6 -46L-5 -54H5L7 -46" fill="url(#mw-rim)"/>
          <path d="M-4 -52H4" stroke=${i ? '#ffe0a0' : '#fff'}/>
          ${i % 2 ? null : svg`<path d="M-8 -18Q5 -30 -4 -45H5Q15 -32 5 -18Z" fill="url(#mw-rim)"/>`}
        </g>`,
        )}
        <circle r="44" stroke="#2f1413" stroke-width="10" fill="none"/>
        <circle r="44" stroke="url(#mw-rim)" stroke-width="7" fill="none"/>
        ${slots.map(
          i => svg`<circle transform=${`rotate(${22.5 * i})`} cy="-44" r="1.65"
          fill=${i ? '#5f3021' : '#fff8d3'} stroke=${i ? '#dc954a' : '#fff282'} stroke-width=".65"/>`,
        )}
      </g>
      <circle r="25" fill="url(#mw-rim)"/>
      <circle r="20" fill="#20141b" stroke="#59372a" stroke-width="2"/>
      <path d="M-7 -58H7L0 -48Z" fill="#ffedbb"/>
      <text y="7.4" text-anchor="middle" fill="#ffe0a3" stroke="none"
        font-family="monospace" font-weight="900" font-size="22">${number(index)}</text>
    </g>
  </svg>`
}

const keycap =
  'font:bold clamp(11px,2.6cqi,14px) system-ui;padding:0 2px;border-radius:4px;height:34px;' +
  'background:linear-gradient(#514440,#2f2527);box-shadow:inset 0 1px #ffedc13d,0 2px #0d090c;border-color:#826552;color:#ffe5bc'

function foundry({ patch: p, tick, change, barSteps }: Face) {
  const { index, fraction } = position(p, tick, barSteps)
  return html`<div style="display:grid;grid-template-columns:minmax(84px,1fr) minmax(0,1.3fr) minmax(68px,1fr);
      gap:2px;align-items:center;padding:5px;background:repeating-linear-gradient(0deg,#0001 0 2px,transparent 2px 4px),
      radial-gradient(ellipse at bottom,#a44421 0%,#472b26 42%,#271d20 88%);border-bottom:2px solid #0a090a">
    <div style="display:grid;gap:6px">
      ${['Low pass', 'Band pass'].map((name, i) =>
        keyButton(
          html,
          {
            label: name,
            pressed: p.mode === i,
            style:
              keycap +
              ';display:flex;gap:3px;align-items:center;justify-content:center;' +
              (p.mode === i
                ? 'background:linear-gradient(#ffe393,#f59237);color:#32160e;border-color:#ffe1a5'
                : ''),
          },
          html`<svg aria-hidden="true" viewBox="0 0 24 20" style="width:clamp(12px,4cqi,26px);flex:none">
          <path d=${i ? 'M1 18Q6 18 10 5Q12 -1 14 5Q17 18 23 18' : 'M1 5H9Q12 -1 15 6L23 18'}
            stroke="currentColor" stroke-width="2.6" fill="none"/>
        </svg>${name}`,
          () => change({ mode: i }),
        ),
      )}
    </div>
    <div style="height:clamp(82px,23cqi,132px);min-width:0">
      ${wheel(index, (360 * (index + fraction)) / p.length!)}
    </div>
    <div style="display:grid;gap:4px;text-align:center">
      <div style="background:#1d1011;box-shadow:inset 0 1px 3px #000,0 1px #ad7453;border-radius:4px;
        color:#ffda8e;font:bold clamp(11px,2.6cqi,16px)/1.8 monospace;white-space:nowrap">
        ${p.length} ${p.length === 1 ? 'STEP' : 'STEPS'}
      </div>
      <span style="font:bold clamp(10px,2cqi,12px) system-ui;color:#ffe3c4">
        ${p.length === 1 ? 'Shift · 2+ steps' : 'Shift both'}
      </span>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px">
        ${[-1, 1].map(delta => {
          const label = 'Shift both tracks ' + (delta < 0 ? 'left' : 'right')
          return keyButton(
            html,
            {
              label,
              hint: p.length === 1 ? 'Shifting needs at least two steps' : label,
              disabled: p.length === 1,
              style: keycap + ';font-size:20px;opacity:' + (p.length === 1 ? 0.5 : 1),
            },
            delta < 0 ? '←' : '→',
            () => change(shift(p, delta)),
          )
        })}
      </div>
    </div>
  </div>`
}

type Point = { index: number; value: number }

/** Fill skipped columns as well when a quick stroke crosses several steps. */
export function stroke(lane: Lane, a: Point, b: Point) {
  const edits: Patch = {}
  const n = Math.abs(b.index - a.index)
  for (let j = n ? 1 : 0; j <= n; j++) {
    const v = n ? a.value + ((b.value - a.value) * j) / n : b.value
    edits[lane + (a.index + j * Math.sign(b.index - a.index))] = Math.round(clamp(v, limit(lane)))
  }
  return edits
}

function column(event: PointerEvent, box: DOMRect) {
  return clamp(Math.floor(((event.clientX - box.left) / box.width) * 16), 15)
}

function lengthStrip({ patch: p, change }: Face, index: number) {
  const point = (e: PointerEvent) => {
    const row = e.currentTarget as HTMLElement
    if (e.type === 'pointerdown' && e.isPrimary && e.button === 0) {
      row.focus({ preventScroll: true })
      row.setPointerCapture(e.pointerId)
    }
    if (!row.hasPointerCapture(e.pointerId)) return
    const length = 1 + column(e, row.getBoundingClientRect())
    if (length !== p.length) change({ length })
  }
  const key = (e: KeyboardEvent) => {
    const value = p.length!
    const next: Record<string, number> = {
      ArrowRight: value + 1,
      ArrowLeft: value - 1,
      ArrowUp: value + 1,
      ArrowDown: value - 1,
      Home: 1,
      End: 16,
      PageUp: value + 4,
      PageDown: value - 4,
    }
    if (!Object.hasOwn(next, e.key)) return
    e.preventDefault()
    e.stopPropagation()
    change({ length: 1 + clamp(next[e.key]! - 1, 15) })
  }
  return html`<div role="slider" tabindex="0" aria-label="Last step" title=${'Loop end · ' + p.length}
    aria-valuemin="1" aria-valuemax="16" aria-valuenow=${p.length}
    style="display:grid;grid-template-columns:repeat(16,1fr);outline-offset:-2px;cursor:ew-resize;touch-action:none;
      height:clamp(36px,52px - 3cqi,44px);font:700 clamp(10px,2.6cqi,14px) monospace;background:#100c11"
    @pointerdown=${point} @pointermove=${point} @keydown=${focusedKey(key)}>
    ${slots.map(i => {
      const last = i + 1 === p.length
      const active = i < p.length!
      const color = index === i ? '#30170d' : active ? '#ffe4be' : '#b3a5a9'
      const fill = index === i ? '#ffd177' : active ? '#56403a' : '#272027'
      return html`<span style=${`display:grid;place-items:center;position:relative;margin:1px 0;
        color:${color};background:linear-gradient(#fff2,transparent 40%,#0002),${fill};
        border-right:1px solid #150f10;box-shadow:inset 0 1px #fff2,inset 0 -2px #0005`}>
        ${i + 1}
        ${
          last
            ? html`<span aria-hidden="true" style="position:absolute;inset:2px -1px 2px auto;width:45%;
          border:2px solid ${index === i ? '#612e18' : '#ffd177'};border-left:0;border-right-width:clamp(1px,.4cqi,2px)"></span>`
            : null
        }
      </span>`
    })}
  </div>`
}

function track({ patch: p, change }: Face, lane: Lane, index: number) {
  const cut = lane === 'cut'
  const label = cut ? 'Cutoff' : 'Resonance'
  const color = cut ? amber : rose
  const max = limit(lane)
  const gradient = 'mw-' + lane
  const reading = (v: number) =>
    cut ? Math.round(frequency(v)) + ' Hz' : 'Q ' + resonance(v, !!(p.mode && p.bandRange)).toFixed(2)
  const read = (i: number, v: number) => number(i) + ' · ' + reading(v)

  // Keep the temporary inspection readout local to the focused lane. Selecting
  // a parked step should neither start it playing nor mark a program as edited.
  const inspect = (row: HTMLElement, text: string, step?: number) => {
    const output = row.parentElement!.querySelector('output')!
    if (step !== undefined) output.dataset.step = String(step)
    output.textContent = text
    output.hidden = !text
  }
  // A program or an undo can change the inspected step while it keeps its focus.
  const refresh = (row?: Element) => {
    if (!row || row.parentElement?.querySelector('output')?.hidden !== false) return
    // Only the step that was focused last can take the Tab key.
    const i = [...row.children].findIndex(cell => (cell as HTMLElement).tabIndex === 0)
    inspect(row as HTMLElement, read(i, p[lane + i]!))
  }
  const focus = (i: number, cell: HTMLElement) => {
    const row = cell.parentElement!
    for (const child of row.children) (child as HTMLElement).tabIndex = child === cell ? 0 : -1
    inspect(row, read(i, p[lane + i]!), i)
  }
  const key = (e: KeyboardEvent, i: number) => {
    const cell = e.currentTarget as HTMLElement
    const row = cell.parentElement!
    const v = p[lane + i]!
    const delta = e.shiftKey ? max / 10 : 1
    const next: Record<string, number> = {
      ArrowUp: v + delta,
      ArrowDown: v - delta,
      Home: 0,
      End: max,
      PageUp: v + max / 10,
      PageDown: v - max / 10,
    }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      const column = clamp(i + (e.key === 'ArrowLeft' ? -1 : 1), 15)
      const target = row.children[column] as HTMLElement
      target.focus({ preventScroll: true })
    } else if (Object.hasOwn(next, e.key)) {
      const value = clamp(next[e.key]!, max)
      inspect(row, read(i, value))
      change({ [lane + i]: value })
    } else return
    e.preventDefault()
    e.stopPropagation()
  }
  const start = (e: PointerEvent) => {
    if (e.button !== 0 || !e.isPrimary) return
    e.preventDefault()
    const row = e.currentTarget as HTMLElement
    row.setPointerCapture(e.pointerId)
    const bounds = row.getBoundingClientRect()
    let previous: Point | undefined
    const draw = (move: PointerEvent) => {
      if (move.pointerId !== e.pointerId) return
      const i = column(move, bounds)
      const y = (100 * (move.clientY - bounds.top)) / bounds.height
      const point = { index: i, value: Math.round(clamp(((93 - y) * max) / 86, max)) }
      if (previous?.index === i && previous.value === point.value) return
      const cell = row.children[i] as HTMLElement
      cell.focus({ preventScroll: true })
      inspect(row, read(i, point.value))
      change(stroke(lane, previous ?? point, point))
      previous = point
    }
    row.addEventListener('pointermove', draw)
    row.addEventListener(
      'lostpointercapture',
      () => {
        row.removeEventListener('pointermove', draw)
        if (previous) (row.children[previous.index] as HTMLElement).blur()
        inspect(row, '')
      },
      { once: true },
    )
    draw(e)
  }

  return html`<div style="position:relative;background:#181116">
    <div style=${`height:28px;background:#302328;color:${color};display:flex;align-items:center;
      justify-content:space-between;padding:0 7px;font:bold clamp(11px,2.8cqi,14px) monospace;`}>
      <span style="letter-spacing:1.25px">${label.toUpperCase()}</span>
      <span>${read(index, p[lane + index]!)}</span>
      <output hidden ${ref(element => {
        if (!element || element.hasAttribute('hidden')) return
        const step = Number(element.getAttribute('data-step'))
        const value = p[lane + step]
        if (value !== undefined) element.textContent = read(step, value)
      })} style="position:absolute;right:7px;width:14ch;text-align:right;background:#302328;color:#fff3c9"></output>
    </div>
    <svg viewBox="0 0 512 100" preserveAspectRatio="none" aria-hidden="true"
      style="display:block;width:100%;height:clamp(76px,18cqi,105px)">
      <defs>
        <linearGradient id=${gradient} x2="0" y2="1">
          <stop stop-color=${cut ? '#fff69b' : '#ffd3dc'}/>
          <stop offset=".18" stop-color=${cut ? '#ffa227' : '#ff5381'}/>
          <stop offset=".72" stop-color=${cut ? '#ef4718' : '#c81664'}/>
          <stop offset="1" stop-color=${cut ? '#802114' : '#6c133d'}/>
        </linearGradient>
      </defs>
      <rect width="512" height="100" fill="#140f14"/>
      ${[7, 28.5, 50, 71.5, 93].map(
        y => svg`<path d=${`M0 ${y}H512`} stroke="#685152"
        stroke-dasharray="3 4" opacity=".7"/>`,
      )}
      ${slots.map(i => {
        const y = 93 - (p[lane + i]! / max) * 86
        return svg`<g transform=${`translate(${i * 32} 0)`} opacity=${i < p.length! ? 1 : 0.3}>
          <rect width="32" height="100" fill=${i === index ? color : '#e2ac83'} opacity=${i === index ? 0.24 : 0.04}/>
          <path d="M0 0V100" stroke=${i % 4 ? '#34282a' : '#98765b'} stroke-width=${i % 4 ? 1 : 2}/>
          <rect x="4" y=${y} width="24" height=${100 - y} rx="2" fill=${`url(#${gradient})`}/>
          <path d=${`M7 ${y + 2}V99`} stroke="#fff6da" stroke-width="2" opacity=".32"/>
          <path d=${`M25 ${y + 2}V99`} stroke="#300711" stroke-width="4" opacity=".25"/>
          <rect x="2" y=${y - 2} width="28" height="5" rx="2" fill=${color} stroke="#35171e" stroke-width=".75"/>
          <path d=${`M4 ${y - 1}h24`} stroke="#fff7d0" stroke-width="1.7"/>
          ${index === i ? svg`<path d="M2 99V1H30V99Z" fill="none" stroke="#fff7ca" stroke-width="1.7"/>` : null}
        </g>`
      })}
    </svg>
    <div role="group" aria-label=${label + ' pattern'} ${ref(refresh)} @pointerdown=${start}
      style="position:absolute;inset:28px 0 0;touch-action:none;display:grid;grid-template-columns:repeat(16,1fr);cursor:crosshair">
      ${slots.map(
        i => html`<span role="slider" tabindex=${i ? -1 : 0} aria-orientation="vertical"
        style="outline-offset:-2px" aria-label=${label + ' step ' + (i + 1) + (i < p.length! ? '' : ', outside loop')}
        aria-valuemin="0" aria-valuemax=${max} aria-valuenow=${p[lane + i]} aria-valuetext=${reading(p[lane + i]!)}
        aria-description="Left and right select a step. Up and down adjust it. Page keys make larger changes."
        title=${label + ' ' + read(i, p[lane + i]!)}
        @focus=${(e: FocusEvent) => focus(i, e.currentTarget as HTMLElement)}
        @blur=${(e: FocusEvent) => inspect((e.currentTarget as HTMLElement).parentElement!, '')}
        @keydown=${focusedKey((e: KeyboardEvent) => key(e, i))}></span>`,
      )}
    </div>
  </div>`
}

export const face: Draw = state => {
  const { patch: p, change } = state
  const { index } = position(p, state.tick, state.barSteps)
  const options = [p.mode ? rangeDial : slopeDial]
  if (p.division !== barDivision) options.push(resetDial)
  return html`<div style="border:1px solid #805947;border-radius:5px;overflow:hidden;user-select:none">
    ${foundry(state)}
    <div class="cluster" data-style="slide">
      ${options.map(d => control(d, p[d.key]!, v => change({ [d.key]: v })))}
    </div>
    ${track(state, 'cut', index)}
    ${lengthStrip(state, index)}
    ${track(state, 'res', index)}
  </div>`
}
