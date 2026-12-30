import { focusedKey } from '@waterfallsim/sdk/input/focus'
import { html, svg } from 'lit'
import type { Draw, Face } from '@waterfallsim/studio/ui/constellation/types'
import {
  cards,
  contact,
  formats,
  gesture,
  inputs,
  key,
  letters,
  midiCC,
  operators,
  pair,
  points,
  ratios,
  shapes,
  signals,
  size,
  stroke,
  taps,
  wave,
} from '@waterfallsim/studio/scene/constellation/knobcreek'

const colors = ['#ffb454', '#59e1c2', '#ff867a', '#a9baff']
const brass = '#ffd292'
const dark = '#111823'
const row = 'display:flex;flex-wrap:wrap;align-items:center;gap:6px;justify-content:space-between;'
const grid = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(min(98px,100%),1fr));gap:6px;'
const label = 'font:700 11px/1.4 monospace;letter-spacing:.08em;text-transform:uppercase;color:' + brass + ';'
const well =
  'display:grid;gap:7px;min-width:0;background:#111a22;padding:7px;border:1px solid #485156;border-radius:6px;box-shadow:inset 0 2px 5px #0008;'
const cap =
  'padding:4px;min-height:36px;min-width:0;font:600 12px system-ui;border:1px solid #53616a;border-radius:4px;background:linear-gradient(#33424d,#25313b);box-shadow:inset 0 1px #fff2,0 2px #060c11;'
const button = (on: boolean, color = brass) =>
  cap + (on ? 'background:' + color + ';border-color:' + color + ';color:' + dark + ';' : '')
const poly = (samples: number[], height: number) =>
  samples
    .map((y, i) => (i ? 'L' : 'M') + (320 * i) / (samples.length - 1) + ' ' + (height * (1 - y)).toFixed(2))
    .join('')
const value = (e: Event) => Number((e.currentTarget as HTMLInputElement | HTMLSelectElement).value)
const slot = (n: number) => ((n % size) + size) % size
const clamp = (n: number) => Math.max(0, Math.min(1, n))

// A hand lives only on its own captured element. Re-rendering replaces the
// tick in the handler without retaining a clock, a patch or a global listener.
type Grip = HTMLButtonElement & {
  hand?: { id: number; start: number; base: number; at: number; level: number; lane: number; moved: boolean }
}

function knob({ patch: p, tick, change }: Face, i: number) {
  const selected = p.lane === i
  const ink = colors[i]!
  const phase = tick / p.cycle!
  const at = Math.floor(phase * size)
  const level = gesture(p, i, phase)
  const angle = -135 + 270 * level
  const grab = (e: PointerEvent) => {
    if (e.button !== 0 || !e.isPrimary) return
    const el = e.currentTarget as Grip
    el.setPointerCapture(e.pointerId)
    el.hand = { id: e.pointerId, start: e.clientY, base: level, at, level, lane: i, moved: false }
    change({ lane: i, cursor: slot(at) })
  }
  const move = (e: PointerEvent) => {
    const el = e.currentTarget as Grip
    const hand = el.hand
    if (!hand || hand.id !== e.pointerId || !el.hasPointerCapture(e.pointerId)) return
    const dy = hand.start - e.clientY
    if (!hand.moved && Math.abs(dy) < 2) return
    hand.moved = true
    const next = clamp(hand.base + dy / 110)
    const from = at < hand.at ? at : hand.at
    change({ ...stroke(i, from, hand.level, at, next), cursor: slot(at) })
    hand.at = at
    hand.level = next
  }
  const adjust = (e: KeyboardEvent) => {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return
    e.preventDefault()
    e.stopPropagation()
    const step = e.shiftKey ? 0.1 : 0.01
    const n = e.key === 'Home' ? 0 : e.key === 'End' ? 1 : level + (e.key === 'ArrowDown' ? -step : step)
    change({ ...stroke(i, at, level, at, n), lane: i, cursor: slot(at) })
  }
  return html`<button type="button" aria-label=${'Edit gesture ' + letters[i] + ', drag vertically to record'}
    aria-pressed=${selected} aria-keyshortcuts="ArrowUp ArrowDown Home End"
    style=${
      cap +
      'touch-action:none;user-select:none;cursor:ns-resize;padding:2px 0 5px;color:' +
      ink +
      ';background:linear-gradient(#26343f,#10161b);border-color:' +
      (selected ? ink : '#44535a')
    }
    @pointerdown=${grab} @pointermove=${move} @pointerup=${move}
    @lostpointercapture=${(e: PointerEvent) => {
      delete (e.currentTarget as Grip).hand
    }}
    @keydown=${focusedKey(adjust)} @click=${(e: MouseEvent) => {
      if (!e.detail) change({ lane: i })
    }}>
    <svg viewBox="-42 -41 84 78" style="display:block;width:100%;max-height:98px;pointer-events:none" aria-hidden="true">
      <circle r="29" fill="#090e14" stroke="#4d5c65" stroke-width="1.5"/>
      ${Array.from(
        { length: 19 },
        (_, j) => svg`<path transform=${'rotate(' + (j * 15 - 135) + ')'}
        d=${j % 3 ? 'M0 -32V-35' : 'M0 -32V-38'} stroke=${j <= level * 18 ? ink : '#607079'} stroke-width="2"/>`,
      )}
      <circle r="25" fill="none" stroke=${ink} stroke-width="3.5"
        stroke-dasharray=${level * 37.5 * Math.PI + ' 160'} transform="rotate(135)"/>
      <circle r="21" cy="2" fill="#000"/>
      <circle r="20" fill="#34434c" stroke="#849097"/>
      <path d="M-18 0A18 18 0 0 1 18 0Z" fill="#51616a"/>
      <circle r="14.5" fill="#1c252e" stroke="#121b24" stroke-width="2"/>
      <path d="M0 -3V-18" stroke="#fff7dd" stroke-width="3.5" stroke-linecap="round" transform=${'rotate(' + angle + ')'}/>
      <circle r="4" fill=${ink}/>
      <rect x="-10" y="29" width="20" height="4" rx="2" fill=${selected ? ink : '#080d10'}/>
    </svg>
    <span style="font:700 11px monospace">${letters[i]} ${Math.round(100 * level)}%</span>
  </button>`
}

function trace({ patch: p, tick, change }: Face) {
  const lane = p.lane!,
    cursor = p.cursor!
  const ink = colors[lane]!
  const current = p[key(lane, cursor)]!
  const clock = tick / p.cycle!
  const path = poly(
    [...points, size].map(i => p[key(lane, i)]! / 100),
    100,
  )
  const draw = (e: PointerEvent) => {
    const el = e.currentTarget as Grip
    const rect = el.getBoundingClientRect()
    const at = Math.min(size - 1, Math.round(size * clamp((e.clientX - rect.left) / rect.width)))
    const y = clamp((1.08 * (rect.bottom - e.clientY)) / rect.height - 0.04)
    if (e.type === 'pointerdown') {
      if (!e.isPrimary || e.button !== 0) return
      el.setPointerCapture(e.pointerId)
      el.hand = { id: e.pointerId, at, level: y, lane, moved: false, base: y, start: 0 }
    }
    const hand = el.hand
    if (!hand || hand.id !== e.pointerId || hand.lane !== lane || !el.hasPointerCapture(e.pointerId)) return
    change({ ...stroke(lane, hand.at, hand.level, at, y), cursor: at })
    hand.at = at
    hand.level = y
  }
  const adjust = (e: KeyboardEvent) => {
    const step = e.shiftKey ? 10 : 1
    const name = key(lane, cursor)
    switch (e.key) {
      case 'ArrowLeft':
        change({ cursor: slot(cursor - 1) })
        break
      case 'ArrowRight':
        change({ cursor: slot(cursor + 1) })
        break
      case 'ArrowDown':
        change({ [name]: Math.max(0, current - step) })
        break
      case 'ArrowUp':
        change({ [name]: Math.min(100, current + step) })
        break
      case 'Home':
        change({ [name]: 0 })
        break
      case 'End':
        change({ [name]: 100 })
        break
      default:
        return
    }
    e.preventDefault()
    e.stopPropagation()
  }
  const edit = (transform: (j: number) => number) =>
    change(Object.fromEntries(points.map(j => [key(lane, j), transform(j)])))
  return html`<div style=${row}>
    <span style=${label + 'color:' + ink}>Gesture ${letters[lane]}</span>
    <span>Point ${cursor + 1} · ${current}%</span>
  </div>
  <button type="button" role="slider" aria-label=${'Draw gesture ' + letters[lane] + ', left and right select a point'}
    aria-valuemin="0" aria-valuemax="100" aria-valuenow=${current} aria-valuetext=${'Point ' + (cursor + 1) + ', ' + current + '%'}
    @pointerdown=${draw} @pointermove=${draw} @pointerup=${draw} @keydown=${focusedKey(adjust)}
    @lostpointercapture=${(e: PointerEvent) => {
      delete (e.currentTarget as Grip).hand
    }}
    style="min-width:0;border:1px solid #607075;padding:0;cursor:crosshair;background:#071317;touch-action:none;user-select:none">
    <svg viewBox="0 -4 320 108" preserveAspectRatio="none" aria-hidden="true"
      style="display:block;width:100%;height:clamp(98px,29cqw,152px);pointer-events:none">
      ${points.map(j => svg`<path d=${'M' + j * 10 + ' 0V100'} stroke="#91bfb9" opacity=${j % 4 ? 0.1 : 0.34}/>`)}
      ${[0, 25, 50, 75, 100].map(y => svg`<path d=${'M0 ' + y + 'H320'} stroke="#91bfb9" stroke-dasharray="3 3" opacity=".4"/>`)}
      <path d=${path + 'L320 100H0Z'} fill=${ink} opacity=".15"/>
      <path d=${path} stroke=${ink} fill="none" stroke-width="2" vector-effect="non-scaling-stroke"/>
      <path d=${'M' + cursor * 10 + ' 0V100'} stroke=${ink} opacity=".8"/>
      <path d=${'M' + cursor * 10 + ' ' + (100 - current) + 'h.1'} stroke=${ink} stroke-width="8" stroke-linecap="round" vector-effect="non-scaling-stroke"/>
      <path d=${'M' + 320 * (clock - Math.floor(clock)) + ' -4V104'} stroke="#fff9de" stroke-width="2" vector-effect="non-scaling-stroke"/>
    </svg>
  </button>
  <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px">
    <button type="button" style=${cap} @click=${() => edit(j => p[key(lane, size - 1 - j)]!)}>Reverse</button>
    <button type="button" style=${cap} @click=${() => edit(j => 100 - p[key(lane, j)]!)}>Invert</button>
    <button type="button" style=${cap} @click=${() => edit(() => current)}>Flatten</button>
  </div>`
}

function select({ patch, change }: Face, name: string, text: string, options: string[]) {
  return html`<label style="display:grid;min-width:0;gap:3px">
    <span style="overflow-wrap:anywhere">${text}</span>
    <select style="width:100%;min-height:36px;padding:3px;background:#080f16;text-overflow:ellipsis" aria-label=${text}
      @change=${(e: Event) => change({ [name]: value(e) })}>
      ${options.map((title, i) => html`<option value=${i} ?selected=${patch[name] === i}>${title}</option>`)}
    </select>
  </label>`
}

function slider({ patch, change }: Face, name: string, text: string, max: number, min = 0, timed = false) {
  const n = patch[name]!
  const display = timed ? (n ? n / 4 + ' steps' : 'Off') : n + (max === 100 ? '%' : '')
  return html`<label style="display:grid;gap:2px;min-width:0">
    <span style=${row + 'gap:2px'}>${text}<output style="color:#ffe0ac">${display}</output></span>
    <input type="range" min=${min} max=${max} .value=${String(n)} aria-valuetext=${display} aria-label=${text}
      style="height:34px;width:100%;margin:0" @input=${(e: Event) => change({ [name]: value(e) })}/>
  </label>`
}

function sequence(state: Face) {
  const { patch: p, tick, change } = state
  const cycle = Math.floor(tick / p.cycle!)
  const playing = ((cycle % 8) + 8) % 8
  const active = contact(p, cycle)
  const edit = p.card!
  const chosen = p['slot' + edit]!
  return html`<div style=${well}>
    <div style=${row}>
      <span style=${label}>Relay</span>
      <span>${active < 0 ? 'Rest' : (active === playing ? 'Playing ' : 'Holding ') + letters[p['slot' + active]!]}</span>
    </div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(176px,100%),1fr));gap:4px">
      ${[0, 4].map(
        start => html`<div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px">
        ${cards.slice(start, start + 4).map(i => {
          const lane = p['slot' + i]!,
            color = colors[lane]!
          return html`<button type="button" aria-label=${'Edit relay step ' + (i + 1) + ', dial ' + letters[lane] + ', chance ' + p['odds' + i] + '%'}
            aria-pressed=${edit === i} style=${button(edit === i, color) + 'padding:4px 1px;font:700 11px monospace;'}
            @click=${() => change({ card: i })}>
            <span style=${'display:block;height:4px;margin:0 4px 4px;border-radius:3px;background:' + (i === playing ? '#fff' : '#07131a80')}></span>
            ${i + 1} <b style=${'color:' + (edit === i ? dark : color)}>${letters[lane]}</b>
            <span style="display:block;margin-top:2px">${p['odds' + i]}%</span>
          </button>`
        })}
      </div>`,
      )}
    </div>
    <div style=${grid}>
      ${select(state, 'slot' + edit, 'Step ' + (edit + 1) + ' dial', letters)}
      ${slider(state, 'odds' + edit, 'Chance', 100)}
    </div>
    <div style=${row}>
      <span style=${'color:' + colors[chosen]}>Dial ${letters[chosen]} · ${p.cycle} steps</span>
      <button type="button" style=${cap} @click=${() => change({ seed: (p.seed! + 1) % 65536 })}>Redraw · ${p.seed}</button>
    </div>
  </div>`
}

function waves(state: Face) {
  const { patch: p, tick } = state
  const clock = tick / p.cycle!
  const origin = Math.floor(clock)
  const samples = Array.from({ length: 97 }, (_, i) => origin + i / 96)
  const x = samples.map(t => wave(p, t, 0))
  const y = samples.map(t => wave(p, t, 1))
  const z = x.map((a, i) => pair(a, y[i]!, p.operator!))
  const ratioNames = ratios.map(n => n + '×')
  return html`<div style=${well}>
    <div style=${row}>
      <span style=${label}>Wave pair</span>
      <span style="color:#59e1c2">X</span><span style="color:#a9baff">Y</span>
      <span style="color:#ffb454">${operators[p.operator!]}</span>
    </div>
    <svg viewBox="0 -4 320 68" preserveAspectRatio="none" style="display:block;width:100%;height:62px;background:#070e16;border-radius:4px"
      role="img" aria-label="Wave X, wave Y and their combined signal">
      <path d="M0 30H320M80 0V60M160 0V60M240 0V60" stroke="#4b6777" stroke-dasharray="3 4"/>
      ${[x, y, z].map(
        (line, i) => svg`<path d=${poly(line, 60)} fill="none" stroke=${colors[[1, 3, 0][i]!]}
        stroke-width=${i === 2 ? 2.5 : 1.3} vector-effect="non-scaling-stroke"/>`,
      )}
      <path d=${'M' + (clock - origin) * 320 + ' -4V64'} stroke="white"/>
    </svg>
    <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px">
      ${[0, 1].map(
        i => html`${select(state, 'wave' + i, i ? 'Wave Y' : 'Wave X', shapes)}
        ${select(state, 'ratio' + i, i ? 'Rate Y' : 'Rate X', ratioNames)}`,
      )}
    </div>
    ${select(state, 'operator', 'Combine waves', operators)}
  </div>`
}

function routing(state: Face) {
  const { patch: p, tick, change, targets } = state
  const selected = p.tap!
  const data = signals(p, tick)
  const choices = taps.map(i => 'Tap ' + (i + 1))
  const cc = midiCC(p, tick, selected)
  return html`<div style=${well}>
    <div style=${row}>
      <span style=${label}>Tap ${selected + 1}</span>
      <button type="button" style=${cap} title="Use this source for every tap, keeping each tap’s timing and range"
        @click=${() => change(Object.fromEntries(taps.map(i => ['input' + i, p['input' + selected]!])))}>Send source to all</button>
    </div>
    <div style="display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:3px">
      ${taps.map(i => {
        const n = data[i]!,
          percent = Math.round(n * 100)
        return html`<button type="button" aria-pressed=${selected === i} aria-label=${'Edit tap ' + (i + 1) + ', ' + inputs[p['input' + i]!] + ', ' + percent + '%'}
          @click=${() => change({ tap: i })} style=${button(i === selected) + 'padding:4px 0;font:700 11px monospace'}>
          ${i + 1}
          <svg viewBox="0 0 20 50" style="display:block;margin:3px auto;width:20px;height:48px" aria-hidden="true">
            <rect width="20" height="50" rx="3" fill="#060d12"/>
            ${Array.from(
              { length: 12 },
              (_, j) => svg`<rect x="3" y=${45 - 4 * j} width="14" height="2.8" rx=".7"
              fill=${n * 12 <= j ? '#20313a' : j < 8 ? '#59e1c2' : j < 10 ? '#ffd27b' : '#fe8e74'}/>`,
            )}
          </svg>
          ${percent}%
        </button>`
      })}
    </div>
    <div style=${grid}>
      ${select(state, 'input' + selected, 'Tap source', inputs)}
      ${select(state, 'format' + selected, 'Signal', formats)}
      ${slider(state, 'delay' + selected, 'Delay', 64, 0, true)}
      ${slider(state, 'hold' + selected, 'Hold', 32, 0, true)}
      ${slider(state, 'low' + selected, 'Start', 100)}
      ${slider(state, 'high' + selected, 'End', 100)}
    </div>
    ${
      p['format' + selected] === 3
        ? html`<div style=${grid}>
      ${slider(state, 'channel', 'CC channel', 16, 1)}
      ${slider(state, 'cc' + selected, 'Controller', 127)}
    </div>
    <div style=${row}><span>CC preview</span><output>${cc.map(n => n.toString(16).padStart(2, '0').toUpperCase()).join(' ')}</output></div>`
        : null
    }
    <div style=${label + 'border-top:1px solid #40505b;padding-top:7px'}>Output feeds</div>
    <div style=${grid}>
      ${letters.map(
        (_, i) => html`<div style="display:grid;gap:3px;min-width:0">
        ${select(state, 'wire' + i, 'Output ' + (i + 1), choices)}
        <span style="font:11px/1.3 system-ui;color:#b6d8db;overflow-wrap:anywhere">${targets[i]?.name || 'Unassigned'}</span>
      </div>`,
      )}
    </div>
  </div>`
}

export const face: Draw =
  state => html`<section style="min-width:0;display:grid;gap:8px;padding:6px;border:1px solid #826043;border-radius:6px;
  background:linear-gradient(125deg,#443628,#1d262a 48%,#28343e);font:12px/1.35 system-ui;color:#edf3ee;font-variant-numeric:tabular-nums">
  <div style=${row}><span style=${label}>Dial bank</span><span>Drag a dial to record</span></div>
  <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px">
    ${letters.map((_, i) => knob(state, i))}
  </div>
  <div style=${well}>${trace(state)}</div>
  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(228px,100%),1fr));gap:7px;align-items:start">
    ${sequence(state)}${waves(state)}
  </div>
  ${routing(state)}
</section>`
