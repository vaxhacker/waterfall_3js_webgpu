import { rowMenu } from '@waterfallmusic/sdk/choice'
import { focusedKey } from '@waterfallsim/sdk/input/focus'
import { html, svg } from 'lit'
import { rangeInput } from '@waterfallsim/sdk/controls'
import type { Draw, Face } from '@waterfallmusic/sdk/constellation/faces/types'
import type { Patch } from '@waterfallmusic/sdk/constellation/types'
import {
  assign,
  clockAt,
  editSequence,
  jump,
  locals,
  localTargets,
  moveHeads,
  outputs,
  patternAt,
  quantize,
  readerAt,
  reading,
  stepKey,
  stepValue,
  type Edit,
} from '@waterfallmusic/sdk/constellation/manymouths'

const lights = ['#7af2d2', '#ffcc6a', '#ff92ad', '#8dc7ff'] as const
const enamel = ['#f73856', '#ff663b', '#ff498a', '#e73567'] as const
const panel =
  'border:1px solid #638581;border-radius:7px;background:#09242a;box-shadow:inset 0 2px 4px #020d10'
const row = 'display:flex;align-items:center;justify-content:space-between;gap:5px;flex-wrap:wrap'
const digits = 'font:700 12px/1.3 ui-monospace,monospace;font-variant-numeric:tabular-nums'
const select = 'font:600 12px system-ui;padding:2px 3px;color:#fff2cd;background:#10262a;border-color:#768681'
const badge = (index: number) => (index < 4 ? 'Output ' : 'Local ') + ((index % 4) + 1)
const percent = (value: number) => Math.round(100 * value) + '%'
const two = (n: number) => String(n).padStart(2, '0')
const indices = (length: number) => Array.from({ length }, (_, i) => i)
const clamp = (v: number, max: number) => Math.max(0, Math.min(max, v))

function keycap(active = false) {
  const face = active ? '#7af2d2,#53bea7 92%,#227976' : '#fff6df,#e9d6aa 92%,#92734c'
  return `min-width:0;padding:4px 5px;color:#19272a;border-radius:4px;border:1px solid #fff6d1;
    font:700 12px system-ui;background:linear-gradient(${face});box-shadow:0 2px #4a4237,0 3px 3px #061316`
}

// A different lip shape, tilt and tooth detail in each little illuminated arch.
function singer(i: number, value: number, selected: boolean, tick: number) {
  const tint = lights[i]!
  const lamp = 'diner-lamp-' + i
  const mouth = 'diner-mouth-' + i
  const opening = 0.28 + 0.75 * value
  const width = [1, 0.81, 1.04, 0.91][i]! - value * 0.06
  const angle = [-8, 6, -4, 9][i]! + 1.5 * Math.sin(tick + i)
  return html`<svg aria-hidden="true" viewBox="0 0 120 95" style="width:100%;max-height:106px;display:block">
    <defs>
      <linearGradient id=${lamp} x1=".12" y1="0" x2=".3" y2="1">
        <stop stop-color="white"/><stop offset=".22" stop-color=${tint}/><stop offset=".51" stop-color="#e7e9d9"/>
        <stop offset=".53" stop-color="#385955"/><stop offset=".76" stop-color=${tint}/><stop offset="1" stop-color="#d5e3cb"/>
      </linearGradient>
      <linearGradient id=${mouth} x1="0" y1="0" x2=".1" y2="1">
        <stop stop-color="#ffa398"/><stop offset=".26" stop-color=${enamel[i]}/>
        <stop offset=".48" stop-color="#ae143b"/><stop offset=".68" stop-color=${enamel[i]}/>
        <stop offset="1" stop-color="#bc153d"/>
      </linearGradient>
    </defs>
    <path d="M5 91V57A55 55 0 0 1 115 57V91Z" fill=${'url(#' + lamp + ')'} stroke="#113334" stroke-width="2"/>
    <path d="M11 88V58A49 49 0 0 1 109 58V88Z" fill="#0a1b28" stroke="#284248" stroke-width="3"/>
    <path d="M15 86V58A45 45 0 0 1 105 58V86Z" fill=${tint} opacity=${selected ? 0.22 : 0.07}/>
    <g stroke=${tint} opacity=".22" fill="none">
      <path d="M16 78L60 55L26 29M37 21L60 55V14M83 21L60 55L94 29M104 78L60 55L104 49"/>
    </g>
    ${indices(13).map(k => {
      const angle = (k * Math.PI) / 12
      return svg`<circle cx=${60 - 49 * Math.cos(angle)} cy=${58 - 49 * Math.sin(angle)}
        r="2.1" fill=${selected || (k + Math.floor(tick)) % 3 === 0 ? '#fffbd5' : '#385556'}/>`
    })}
    <g transform=${`translate(60 53) rotate(${angle}) scale(${width} ${opening})`}>
      <path d="M-43 -5C-20 -22 -17 -37 0 -27C18 -37 25 -14 43 -6C32 6 27 30 0 30C-29 30 -30 7 -43 -5Z"
        fill=${'url(#' + mouth + ')'} stroke="#5c0a27" stroke-width="2.6"/>
      <path d="M-37 -6Q-14 -15 0 -12Q19 -16 37 -6Q2 40 -37 -6" fill="#370f29" stroke="#8b1431" stroke-width="1.8"/>
      <path d="M-29 -9Q-16 -15 0 -12Q17 -15 29 -9L24 -2Q0 5 -24 -2Z" fill="#fff8d9"/>
      <path d="M-12 -12L-11 0M0 -12V1M12 -12L11 0" fill="none" stroke="#d2b994" stroke-width="1.2"/>
      ${i === 1 ? svg`<path d="M-13 -13L-1 -12V1L-11 0Z" fill="#ffc452"/><path d="M-10 -5L-5 -10" stroke="white" stroke-width="2"/>` : null}
      ${i === 2 ? svg`<path d="M-2 -12H2L3 2H-3Z" fill="#370f29"/>` : null}
      ${i === 3 ? svg`<path d="M-21 -2L-16 7L-13 -1M21 -2L16 7L13 -1" fill="ivory"/>` : null}
      <path d="M-18 9Q-8 2 1 7Q10 3 17 10Q0 22 -18 9" fill="#ff6980"/>
      <path d="M-23 -18Q-13 -27 -8 -25M-13 21Q-3 26 5 23" stroke="#ffd3be" stroke-width="3.3" stroke-linecap="round" fill="none"/>
      <circle cx="-2" cy="22" r="1.7" fill="white"/>
    </g>
    <path d="M31 18l1.7 6.3L39 26l-6.3 1.7L31 34l-1.7-6.3L23 26l6.3-1.7ZM97 60l2 7 7 2-7 2-2 7-2-7-7-2 7-2Z"
      fill="#fff2ba" opacity=${0.5 + 0.5 * value}/>
    <rect x="5" y="86" rx="2" width="110" height="5" fill=${'url(#' + lamp + ')'}/>
    <rect x="12" y="87" rx="1" width=${96 * value} height="3" fill=${tint}/>
  </svg>`
}

function mouths({ patch: p, change, tick, targets, barSteps }: Face, bank: readonly number[]) {
  const local = p.reader! >= 4
  const mapped = locals.filter(i => p['map' + i]).length
  return html`<div style="display:flex;gap:6px;justify-content:center;align-items:center">
    <i style="flex:1;background:repeating-linear-gradient(#e9e0c6 0 2px,transparent 2px 5px);height:12px"></i>
    ${['Outputs', 'Local · ' + mapped].map(
      (label, k) => html`
      <button style="${keycap(local === !!k)};padding:4px 15px" aria-pressed=${local === !!k}
        @click=${() => change({ reader: (p.reader! % 4) + k * 4 })}>${label}</button>`,
    )}
    <i style="flex:1;background:repeating-linear-gradient(#e9e0c6 0 2px,transparent 2px 5px);height:12px"></i>
  </div>
  <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:3px">
    ${bank.map((i, k) => {
      const head = reading(p, tick, i, barSteps)
      const selected = p.reader === i
      const accent = lights[k]!
      const target = local ? localTargets[p['map' + i]!]! : (targets[i]?.name ?? 'Unassigned')
      return html`<button aria-pressed=${selected} aria-label=${'Edit ' + badge(i) + ', ' + target}
        aria-description=${percent(head.value)}
        title=${badge(i) + ' · ' + target} @click=${() => change({ reader: i })}
        style="padding:1px 0 5px;border-radius:100px 100px 6px 6px;
        background:${selected ? accent + '2b' : '#00181f80'};color:${accent};border:1px solid ${selected ? accent : '#ffffff24'};
        box-shadow:inset 0 -3px ${selected ? accent : '#ffffff10'},0 2px 4px #00181c">
        ${singer(k, head.value, selected, tick)}
        <span style="display:flex;align-items:center;justify-content:center;gap:clamp(2px,1cqw,7px);font:700 clamp(11px,2.2cqw,13px) monospace">
          <b style="color:#091b21;background:${accent};padding:1px 3px;border-radius:3px">${k + 1}</b>
          ${percent(head.value)}
        </span>
      </button>`
    })}
  </div>`
}

function sliderKey(event: KeyboardEvent, n: number, max: number, move: (to: number) => void) {
  let next = n
  switch (event.key) {
    case 'Home':
      next = 0
      break
    case 'End':
      next = max
      break
    case 'ArrowDown':
    case 'ArrowLeft':
      next--
      break
    case 'ArrowRight':
    case 'ArrowUp':
      next++
      break
    case 'PageUp':
      next += 10
      break
    case 'PageDown':
      next -= 10
      break
    default:
      return
  }
  event.preventDefault()
  event.stopPropagation()
  move(clamp(next, max))
}

function strip({ patch: p, change, tick, barSteps }: Face, i: number) {
  const { length, start, position, slot } = reading(p, tick, i, barSteps)
  const accent = lights[i % 4]!
  const count = p.steps!
  const seek = (n: number) => change({ ...jump(p, tick, i, n, barSteps), reader: i })
  const scrub = (event: PointerEvent) => {
    const bar = event.currentTarget as HTMLElement
    if (event.type === 'pointerdown') {
      if (event.button !== 0) return
      bar.setPointerCapture(event.pointerId)
    } else if (!bar.hasPointerCapture(event.pointerId)) return
    const { left, width } = bar.getBoundingClientRect()
    const x = clamp(Math.floor(((event.clientX - left) * count) / width), count - 1)
    const rel = (x - start + count) % count
    // Snap hits in the gap to the nearer end of the wrapping loop.
    seek(rel < length ? rel : rel - length + 1 < count - rel ? length - 1 : 0)
  }
  return html`<div style="display:grid;align-items:center;grid-template-columns:12px 1fr 19px;gap:6px;
      color:${accent};${digits};text-align:center">
    <b>${(i % 4) + 1}</b>
    <div role="slider" tabindex="0" aria-label=${badge(i) + ' playhead'}
      aria-valuemin="1" aria-valuemax=${length} aria-valuenow=${position + 1} aria-valuetext=${'Step ' + (slot + 1)}
      @pointerdown=${scrub} @pointermove=${scrub}
      @keydown=${focusedKey((e: KeyboardEvent) => sliderKey(e, position, length - 1, seek))}
      style="height:32px;display:flex;gap:clamp(1px,.4cqw,3px);align-items:center;touch-action:none;cursor:ew-resize">
      ${indices(count).map(n => {
        const inLoop = (n - start + count) % count < length
        const on = n === slot
        return html`<i style="flex:1;height:${on ? 15 : inLoop ? 10 : 6}px;border-radius:3px;
          background:${on ? '#fffce8' : inLoop ? accent + '88' : '#2b4247'};
          box-shadow:${on ? '0 0 8px ' + accent + ',inset 0 -3px ' + accent : 'inset 0 1px 2px #00191d'};
          border:${n === start ? '1px solid ' + accent : '0'};
          ${on && p.reader === i ? 'outline:2px solid ' + accent + ';outline-offset:1px' : ''}"></i>`
      })}
    </div>
    <output>${two(slot + 1)}</output>
  </div>`
}

function readerPanel({ patch: p, tick, change, targets, barSteps }: Face) {
  const i = p.reader!
  const accent = lights[i % 4]!
  const name = badge(i)
  const { step } = clockAt(p, tick, barSteps)
  const settings = i < 4 ? patternAt(p, step) : p
  const live = readerAt(settings, step, i)
  const base = readerAt(p, step, i)
  const slider = (label: string, value: number, current: number, min: number, max: number, unit = '') => {
    const key = label.toLowerCase() + i
    return html`<label style="display:grid;min-width:0;accent-color:${accent};font-size:12px">
      <span style="${row};gap:0">${label}<output style="${digits};color:${accent}">
        ${current !== value ? '•' : ''}${current}${unit}</output></span>
      ${rangeInput({
        label,
        name: name + ' ' + label,
        min,
        max,
        step: 1,
        value,
        unit,
        tip: name + ' ' + label,
        change: n => change({ [key]: label === 'Loop' && n === p.steps ? 0 : n }),
      })}
    </label>`
  }
  return html`<section style="${panel};padding:5px 8px;display:grid;gap:5px">
    <div style="display:flex;align-items:center;gap:8px;color:${accent};font-size:12px">
      <b style="white-space:nowrap">${name}</b>
      ${
        i < 4
          ? html`<span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#fff0d1">
            ${targets[i]?.name ?? 'Unassigned'}</span>`
          : rowMenu(
              html,
              { label: name + ' target', style: select + ';flex:1' },
              localTargets.map((target, n) => {
                const inactive = n > p.steps! && n <= 32
                return { id: String(n), label: target + (inactive ? ' · inactive' : ''), blocked: inactive }
              }),
              String(p['map' + i]),
              n => change(assign(p, i, Number(n))),
            )
      }
    </div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(205px,100%),1fr));gap:3px 10px">
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px">
        ${slider('Loop', base.length, live.length, 1, p.steps!)}
        ${slider('Offset', base.start, live.start, 0, p.steps! - 1)}
      </div>
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px">
        ${slider('From', p['from' + i]!, settings['from' + i]!, 0, 100, '%')}
        ${slider('To', p['to' + i]!, settings['to' + i]!, 0, 100, '%')}
      </div>
    </div>
  </section>`
}

function drawing({ patch: p, change }: Face, live: Patch) {
  const grid = p.grid!
  const max = grid || 100
  const chunk = p.steps! <= 16 ? p.steps! : Math.ceil(p.steps! / 2)
  const draw = (event: PointerEvent) => {
    const surface = event.currentTarget as HTMLElement
    if (!event.isPrimary) return
    if (event.type === 'pointerdown') {
      if (event.button !== 0) return
      surface.setPointerCapture(event.pointerId)
    } else if (!surface.hasPointerCapture(event.pointerId)) return
    const a = surface.children[0]!.getBoundingClientRect()
    const b = surface.children[1]?.getBoundingClientRect()
    const second = b && (b.top > a.top ? event.clientY >= b.top : event.clientX >= b.left)
    const box = second && b ? b : a
    const first = second ? chunk : 0
    const count = second ? p.steps! - chunk : chunk
    const cell = first + clamp(Math.floor(((event.clientX - box.left) * count) / box.width), count - 1)
    const level = clamp((box.bottom - event.clientY) / box.height, 1)
    const begin =
      event.type === 'pointerdown' || (b && b.top > a.top && first !== Number(surface.dataset.first))
    const start = begin ? cell : Number(surface.dataset.cell)
    const previous = begin ? level : Number(surface.dataset.level)
    const update: Patch = { cell }
    // Fill crossed cells even when a fast drag skips several pointer events.
    const distance = Math.abs(cell - start)
    for (let j = distance ? 1 : 0; j <= distance; j++) {
      const v = distance ? previous + ((level - previous) * j) / distance : level
      update[stepKey(start + Math.sign(cell - start) * j)] = Math.round(1000 * quantize(v, grid))
    }
    surface.dataset.cell = String(cell)
    surface.dataset.level = String(level)
    surface.dataset.first = String(first)
    change(update)
  }
  const block = (first: number, count: number) => html`<div
    style="display:flex;touch-action:none;cursor:crosshair;height:clamp(78px,18cqw,108px);gap:2px;
      background:repeating-linear-gradient(to top,#83bcba36 0 1px,transparent 1px ${100 / (grid || 4)}%)">
    ${indices(count).map(j => {
      const n = first + j
      const selected = p.cell === n
      const value = stepValue(p, n)
      const signal = stepValue(live, n)
      const target = 'Step ' + (n + 1)
      const tint = selected ? '#ffcb6f' : n % 4 === 0 ? '#83ffdb' : '#5bcaba'
      return html`<div role="slider" tabindex="0" aria-orientation="vertical" aria-label=${target}
        title=${target + ' · ' + percent(value)} aria-valuemin="0" aria-valuemax=${max}
        aria-valuenow=${Math.round(value * max)} aria-valuetext=${percent(value)}
        @focus=${() => change({ cell: n })}
        @keydown=${focusedKey((e: KeyboardEvent) =>
          sliderKey(e, Math.round(value * max), max, v =>
            change({ [stepKey(n)]: Math.round((1000 * v) / max), cell: n }),
          ),
        )}
        style="flex:1;position:relative;background:${selected ? '#ffd47b26' : '#ffffff08'};border-radius:3px">
        <i style="position:absolute;left:0;bottom:0;width:100%;height:${100 * value}%;min-height:3px;
          background:linear-gradient(${tint},${tint}99);border-radius:3px 3px 0 0;
          box-shadow:inset 0 2px #fff6d9,inset 0 -2px #0002"></i>
        ${
          value !== signal
            ? html`<i style="position:absolute;bottom:calc(${100 * signal}% - 1px);left:0;width:100%;
          background:#ff90ac;height:3px;box-shadow:0 0 6px #ff90ac"></i>`
            : null
        }
      </div>`
    })}
  </div>`
  return html`<div @pointerdown=${draw} @pointermove=${draw}
    style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,208px),1fr));gap:8px 3px">
    ${block(0, chunk)}
    ${p.steps! > chunk ? block(chunk, p.steps! - chunk) : null}
  </div>`
}

function sequence(state: Face) {
  const { patch: p, change, tick, barSteps } = state
  const live = patternAt(p, clockAt(p, tick, barSteps).step)
  const count = p.steps!
  const cell = Math.min(p.cell!, count - 1)
  const options = (key: 'steps' | 'grid', label: string) => html`
    <label style="display:flex;align-items:center;gap:3px;min-width:0">${label}
      ${rowMenu(
        html,
        { label, style: select },
        indices(33)
          .slice(key === 'steps' ? 1 : 0)
          .map(n => ({ id: String(n), label: String(n || 'Off') })),
        String(p[key]),
        id => {
          const value = Number(id)
          change(key === 'steps' ? { steps: value, cell: Math.min(value - 1, cell) } : { grid: value })
        },
      )}
    </label>`
  const actions: Edit[] = ['Double', 'Earlier', 'Later', 'Random']
  return html`<section style="${panel};padding:5px 7px 8px;display:grid;gap:8px">
    <div style="${row};font-size:12px">
      ${options('steps', 'Steps')}
      ${options('grid', 'Grid')}
      <output aria-label="Step value" style="${digits};color:#ffcb6f">Step ${two(cell + 1)} · ${percent(stepValue(p, cell))}</output>
    </div>
    ${drawing(state, live)}
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,94px),1fr));gap:5px">
      ${actions.map(action => {
        const disabled = action === 'Double' ? count > 16 : action !== 'Random' && count === 1
        const help =
          action === 'Double'
            ? 'Repeat up to 16 steps'
            : action === 'Random'
              ? 'Randomize step values'
              : 'Rotate two or more steps ' + action.toLowerCase()
        return html`<button style="${keycap()};opacity:${disabled ? 0.55 : 1}"
          title=${help} aria-description=${help} ?disabled=${disabled}
          @click=${() => change(editSequence(p, action))}>${action === 'Random' ? 'Reroll steps' : action}</button>`
      })}
    </div>
  </section>`
}

export const face: Draw = state => {
  const { patch: p, tick, change, barSteps } = state
  const bank = p.reader! >= 4 ? locals : outputs
  const fixed = [...locals, ...outputs].every(i => reading(p, tick, i, barSteps).length === 1)
  return html`<div style="display:grid;gap:8px;min-width:0;padding:8px 6px;border-radius:13px;
    background:radial-gradient(ellipse at 30% 0%,#2b6669,transparent 58%),linear-gradient(120deg,#14373e,#0c222b);
    color:#fff1da;border:2px solid #c6cfba;box-shadow:inset 0 0 0 2px #547271,inset 0 2px 6px #030811">
    ${mouths(state, bank)}
    <div style="${panel};padding:3px 7px 8px">
      ${bank.map(i => strip(state, i))}
      <div style="${row};margin-top:4px">
        ${['Align all heads', 'Shuffle all heads'].map(
          (action, i) => html`<button style="${keycap()};flex:auto;opacity:${fixed ? 0.55 : 1}"
          ?disabled=${fixed} title=${
            fixed
              ? 'All loops are one step'
              : i
                ? 'Shuffle all playheads'
                : 'Return all playheads to their loop starts'
          }
          @click=${() => change(moveHeads(p, tick, !!i, barSteps))}>${action}</button>`,
        )}
      </div>
    </div>
    ${readerPanel(state)}
    ${sequence(state)}
  </div>`
}
