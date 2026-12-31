import { choiceMenu } from '@waterfallmusic/sdk/choice'
import type { Dial, Face, Patch } from '@waterfallmusic/sdk/devices/types'
import {
  diceModes,
  editedCells,
  editLane,
  type Lane,
  laneNames,
  laneRange,
  lanes,
  pasteSlot,
  readLane,
  resetLane,
  resetPattern,
  riffleDials,
  rollLane,
  setLink,
  switchSlot,
} from '@waterfallmusic/sdk/devices/riffle-state'

const orders = ['Order L', 'Order R', 'Dir L', 'Dir R']
const faders = riffleDials.filter(d => ['smooth', 'wet', 'gain'].includes(d.key))
function options(key: string) {
  const dial = riffleDials.find(d => d.key === key)
  if (!dial) throw RangeError(key)
  const { min, max } = dial
  return Array.from({ length: max - min + 1 }, (_, i) => String(min + i))
}
const steps = options('steps')
const patterns = options('slot')
const lengths = ['1 bar', '½ bar', '¼ bar']

function valueText(lane: Lane, value: number) {
  switch (lane) {
    case 'leftDir':
    case 'rightDir':
      return ['Forward', 'Reverse', 'Mute'][value] ?? String(value)
    case 'stutter':
      return `×${value}`
    case 'pitch':
      return `${(value > 0 ? '+' : '') + value} st`
    case 'shift':
      return `${value} Hz`
    case 'pan':
      return value === 0 ? 'Center' : (value < 0 ? 'L ' : 'R ') + Math.abs(value)
    case 'amp':
    case 'gate':
      return `${value}%`
    default:
      return String(value)
  }
}

// Keep the formatter stable so a tick between columns doesn't redraw the grid.
const formats = new Map(lanes.map(lane => [lane, (value: number) => valueText(lane, value)] as const))

// One path per lane key. Signed values spread out from the center line.
function miniature(values: number[], min: number, max: number) {
  const zero = min < 0 ? 9 : 18
  return values
    .map((v, i) => {
      const y = min < 0 ? 9 - Math.round((9 * v) / max) : 16 - Math.round((16 * (v - min)) / (max - min))
      return `M${i * 4} ${zero}V${y === zero ? y - 1 : y}h3V${zero}Z`
    })
    .join('')
}

export function face(state: Face) {
  const { html, patch: p, change, readPatch = () => p } = state
  const { lane: index = 0, slot = 1, dice = 2, division = 0, freeze = 0, copyFrom: copied = 0 } = p
  const lane = lanes[index] ?? 'left'
  const row = readLane(p, lane)
  const on = `${lane}On`
  const fx = index >= orders.length
  const { min, max, step } = laneRange(lane, row.length)
  const held = Math.min(freeze, row.length)
  const column = () => {
    const position = state.now?.() ?? state.tick
    if (position < 0 || !state.length) return -1
    const cycles = (state.bars ?? 1) * (1 << division)
    return Math.floor((((position * cycles) / state.length) % 1) * row.length)
  }
  const current = column()
  const playhead = current >= 0 && held && (!fx || p.freezeFx) ? held - 1 : current
  const menu = (label: string, value: number, choices: string[], choose: (n: number) => void, min = 0) =>
    choiceMenu(html, { label, choices, min }, value, choose)
  const toggle = (label: string, active: boolean, edit: () => Patch, hint: string) =>
    html`<button type="button" title=${hint} aria-pressed=${active} @click=${() => change(edit())}>${label}</button>`
  const beginEdit = () => {
    const current = readPatch()
    const values = readLane(current, lane)
    return {
      values,
      commit: (next: number[]) => change(editLane(current, lane, editedCells(values, next)), current),
    }
  }
  const link = () => {
    const current = readPatch()
    return setLink(current, !current.link)
  }
  const roll = () => {
    const current = readPatch()
    change(rollLane(current, lane, current.dice ?? dice))
  }
  const key = (id: Lane, i: number) => {
    const range = laneRange(id, row.length)
    const values = lane === id ? row : readLane(p, id)
    const off = i >= orders.length && !p[`${id}On`]
    return html`<button type="button" class="rf-key" aria-label=${laneNames[id]}
      title=${laneNames[id] + (off ? ' · Off' : '')} aria-pressed=${i === index} ?data-off=${off}
      @click=${() => change({ lane: i })}>
      <svg viewBox=${`0 0 ${4 * values.length - 1} 18`} preserveAspectRatio="none" aria-hidden="true">
        <path d=${miniature(values, range.min, range.max)} fill="currentColor"/>
      </svg>
      <span>${orders[i] ?? laneNames[id]}</span>
    </button>`
  }
  const fader = ({ key, label: name, min, max, step, unit = '', value: initial }: Dial) => {
    const value = p[key] ?? initial
    const text = value + (unit === 'dB' ? ' dB' : unit)
    return html`<label>
      <span>${name}</span><output>${text}</output>
      <input type="range" aria-label=${name} aria-valuetext=${text}
        min=${min} max=${max} step=${step} .value=${String(value)}
        @input=${(event: Event) => change({ [key]: (event.currentTarget as HTMLInputElement).valueAsNumber })}>
    </label>`
  }
  return html`
    <style>
      .riffle {
        --glow: #65e6d2;
        --amber: #ffd58e;
        --hit: 34px;
        display: grid;
        grid-template-columns: minmax(0, 1fr);
        gap: 10px;
        padding: 4px;
        color: #e6f4f4;
        font: 600 13px/1.2 system-ui, sans-serif;
        font-variant-numeric: tabular-nums;
      }
      .riffle :is(button, select, music-dropdown) {
        cursor: pointer;
        min-width: 0;
        min-height: var(--hit);
        padding: 4px 8px;
        border: 1px solid #060e12;
        border-radius: 4px;
        background: linear-gradient(#354950, #23353d);
        box-shadow: inset 0 1px #ffffff26, 0 1px #ffffff14;
        color: inherit;
        font: inherit;
        line-height: 1.1;
      }
      .riffle :is(select, music-dropdown) {
        width: 100%;
        background: #08171b;
        color: var(--glow);
        box-shadow: inset 0 1px 3px #0009, 0 1px #ffffff24;
      }
      .riffle :is(button, select, music-dropdown):hover { border-color: var(--glow) }
      .riffle :is(button, select, input):focus-visible, .riffle music-dropdown:focus-within {
        outline: 2px solid var(--amber);
        outline-offset: 1px;
      }
      .riffle button[aria-pressed=true], .riffle button:active {
        background: var(--glow);
        box-shadow: inset 0 -3px #047165;
        color: #0b2a2c;
      }
      .riffle button:disabled { opacity: .56; cursor: default }
      .riffle :is(.rf-row, .rf-keys, .rf-sliders, .rf-bank) {
        display: grid;
        align-items: center;
        gap: 5px;
      }
      .riffle .rf-row { grid-template-columns: repeat(2, minmax(0,1fr)) }
      .riffle .rf-row > div {
        display: grid; gap: 4px;
        grid-template-columns: repeat(3, minmax(0,1fr));
      }
      .riffle .rf-row label, .riffle .rf-bank label {
        display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: center; gap: 5px;
        color: #c8dbdf;
      }
      .riffle .rf-row .rf-grid { grid-template-columns: 1fr 1.16fr .74fr }
      .riffle .rf-keys { grid-template-columns: repeat(10, minmax(0,1fr)); gap: 3px }
      .riffle .rf-key {
        display: grid; gap: 5px;
        padding: 7px 2px;
        justify-items: center;
        font-size: 12px;
        background: #0a1a20;
      }
      .riffle .rf-key svg { width: 74%; height: 18px; color: var(--glow) }
      .riffle .rf-key[aria-pressed=true] svg { color: inherit }
      .riffle .rf-key[data-off] svg { opacity: .35 }
      .riffle .rf-key[data-off] span { text-decoration: line-through }
      .riffle .rf-edit {
        display: flex; gap: 5px; flex-wrap: wrap; align-items: center; justify-content: space-between;
      }
      .riffle .rf-edit > div { display: flex; align-items: center; gap: 4px; min-width: 0; min-height: var(--hit) }
      .riffle .rf-edit strong { margin-right: 4px; color: var(--glow) }
      .riffle .rf-edit :is(select, music-dropdown) { width: 104px }
      .riffle .rf-edit .rf-roll {
        display: inline-flex; gap: 5px; align-items: center; justify-content: center;
        color: #241703; background: var(--amber); box-shadow: inset 0 -2px #c29153;
      }
      .riffle music-step-lane { min-width: 0; width: 100% }
      .riffle .rf-sliders { grid-template-columns: repeat(3, minmax(0,1fr)); gap: 12px }
      .riffle .rf-sliders label {
        display: grid; grid-template-columns: auto auto; justify-content: space-between; align-items: center;
        min-width: 0;
      }
      .riffle output { font: 600 13px monospace; color: var(--glow) }
      .riffle input {
        grid-column: 1 / -1; width: 100%; min-width: 0; margin: 0;
        height: var(--hit); accent-color: var(--glow); cursor: pointer;
      }
      .riffle .rf-bank {
        padding-top: 8px; border-top: 1px solid #ffffff28;
        grid-template-columns: minmax(120px, 1fr) .6fr .7fr 1fr;
      }
      @media (pointer: coarse) { .riffle { --hit: 44px } }
      @container (width < 710px) {
        .riffle .rf-row { grid-template-columns: 1fr }
        .riffle .rf-keys { grid-template-columns: repeat(5, minmax(0,1fr)) }
      }
      @container (width < 505px) {
        .riffle { font-size: 12px; gap: 7px; padding: 0 }
        .riffle :is(button, select, music-dropdown) { padding-inline: 4px }
        .riffle .rf-row .rf-grid { grid-template-columns: 1fr 1.13fr .64fr }
        .riffle .rf-edit > div { flex: 1 0 100% }
        .riffle .rf-edit > div:last-child > * { flex-grow: 1 }
        .riffle .rf-bank { grid-template-columns: 1.2fr .8fr }
        .riffle .rf-sliders { gap: 8px }
        .riffle output { font-size: 12px }
      }
      @container (width < 340px) {
        .riffle .rf-row label, .riffle .rf-sliders label {
          grid-template-columns: 1fr; gap: 3px; text-align: center;
        }
        .riffle .rf-grid button { align-self: end }
        .riffle .rf-key { font-size: 11px }
      }
    </style>
    <section class="riffle" aria-label="Slice Print">
      <div class="rf-row">
        <div class="rf-grid">
          <label>Steps${menu('Steps', row.length, steps, n => change({ steps: n, freeze: Math.min(readPatch().freeze ?? 0, n) }), 2)}</label>
          <label>Length${menu('Length', division, lengths, n => change({ division: n }))}</label>
          ${toggle('Link', !!p.link, link, 'Link order and direction · copy left to right')}
        </div>
        <div>
          ${toggle('Freeze', !!held, () => ({ freeze: readPatch().freeze ? 0 : Math.max(1, column() + 1) }), 'Hold the current step')}
          ${menu('Freeze step', held, ['Off', ...Array.from({ length: row.length }, (_, i) => `Step ${i + 1}`)], n => change({ freeze: n }))}
          ${toggle('Freeze FX', !!p.freezeFx, () => ({ freezeFx: readPatch().freezeFx ? 0 : 1 }), 'Hold effects with the frozen step')}
        </div>
      </div>
      <div class="rf-keys" role="group" aria-label="Lanes">${lanes.map(key)}</div>
      <div class="rf-edit">
        <div role="group" aria-label=${laneNames[lane]}>
          <strong>${laneNames[lane]}</strong>
          ${fx ? toggle(p[on] ? 'On' : 'Off', !!p[on], () => ({ [on]: readPatch()[on] ? 0 : 1 }), `${laneNames[lane]} enabled`) : null}
          ${
            lane === 'stutter'
              ? ['Attack', 'Tail'].map((name, i) =>
                  toggle(
                    name,
                    p.tail === i,
                    () => ({ tail: i }),
                    i ? 'Repeat the end of the previous pass' : 'Repeat the start of the slice',
                  ),
                )
              : null
          }
        </div>
        <div>
          ${menu('Dice mode', dice, diceModes, n => change({ dice: n }))}
          <button type="button" class="rf-roll" title=${`${diceModes[dice]} · ${laneNames[lane]}`} @click=${roll}>
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
              <rect x="1" y="1" width="14" height="14" rx="3" fill="none" stroke="currentColor" stroke-width="1.5"/>
              <path stroke="currentColor" stroke-width="2.5" stroke-linecap="round" d="M4.5 4.5h0M11.5 4.5h0M8 8h0M4.5 11.5h0M11.5 11.5h0"/>
            </svg>Roll
          </button>
          <button type="button" @click=${() => change(resetLane(readPatch(), lane))}>Reset lane</button>
        </div>
      </div>
      <music-step-lane .label=${laneNames[lane]} .owner=${`${state.channel}/${slot}/${p.link}`}
        .values=${row} .min=${min} .max=${max} .step=${step}
        .position=${playhead} .format=${formats.get(lane)}
        .beginEdit=${beginEdit}
        .commit=${(values: number[]) => change(editLane(p, lane, values), p)}></music-step-lane>
      <div class="rf-sliders">${faders.map(fader)}</div>
      <div class="rf-bank">
        <label>Pattern${menu('Pattern', slot, patterns, n => change(switchSlot(readPatch(), n)), 1)}</label>
        <button type="button" @click=${() => change({ copyFrom: readPatch().slot ?? slot })}>Copy</button>
        <button type="button" ?disabled=${!copied || copied === slot}
          title=${!copied ? 'No pattern copied' : copied === slot ? 'Source pattern selected' : `Paste from pattern ${copied}`}
          @click=${() => change(pasteSlot(readPatch()))}>Paste${copied ? ` ${copied}` : ''}</button>
        <button type="button" @click=${() => change(resetPattern(readPatch()))}>Reset pattern</button>
      </div>
    </section>
  `
}
