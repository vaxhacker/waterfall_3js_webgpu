import { choiceMenu } from '@waterfallmusic/sdk/choice'
import { focusedKey } from '@waterfallsim/sdk/input/focus'
import { html, svg } from 'lit'
import { rangeInput } from '@waterfallsim/sdk/controls'
import type { Draw, Face } from '@waterfallmusic/sdk/constellation/faces/types'
import {
  capacity,
  column,
  copy,
  gate,
  height,
  mapAt,
  paint,
  paste,
  phase,
  resize,
  roll,
  selection,
} from '@waterfallmusic/sdk/constellation/chophouse'

const ink = '#163b3e'
const red = '#ae302a'
const cream = '#fff6db'
const colors = ['#ff856d', '#ffc461', '#63dfc2', '#87cafa']
const checks =
  'height:14px;background:conic-gradient(#17363a 25%,#fff4d5 0 50%,#17363a 0 75%,#fff4d5 0) 0 0/14px 14px'
const tools = [
  ['Step', 'M1 14V6H9V13H16V2H23'],
  ['Bend', 'M1 14C18 14 7 2 23 2'],
  ['Draw', 'M1 13Q6 -5 10 8T23 2'],
  ['Select', 'M1 6V2H6M18 2H23V6M23 10V14H18M6 14H1V10'],
]

function keycap(active = false, enabled = true) {
  return `padding:3px 5px;font:750 clamp(11px,2.8cqi,13px)/1.15 system-ui;
    outline-color:#1686b0;border-radius:5px;border:1px solid ${active ? '#173338' : '#b09a77'};
    background:${active ? '#195454' : 'linear-gradient(#fffdf4,#ffe9bd)'};
    color:${active ? cream : ink};box-shadow:inset 0 1px #fff6,0 2px ${active ? '#092d30' : '#b8996c'};
    opacity:${enabled ? 1 : 0.58};cursor:${enabled ? 'pointer' : 'default'}`
}

function cup(tick: number) {
  const steam = Math.sin((tick * Math.PI) / 2)
  return html`<svg viewBox="0 0 100 73" aria-hidden="true" style="width:clamp(58px,18cqi,95px);display:block">
    <path d="M4 25Q45 8 91 22L69 65H23Z" fill="#f5bb56"/>
    <path d="M7 27l2 8 7 2-7 2-2 8-2-8-5-2 5-2ZM82 5l2 8 7 2-7 2-2 8-2-8-7-2 7-2Z" fill=${red}/>
    <g stroke=${ink} stroke-width="2.5" stroke-linejoin="round">
      <ellipse cx="46" cy="60" rx="41" ry="8.4" fill="#57bbac"/>
      <ellipse cx="46" cy="57" rx="40" ry="7" fill=${cream}/>
      <path d="M66 33C90 17 95 51 61 52L64 45Q87 39 66 39Z" fill="#e9533d"/>
      <path d="M18 29Q18 54 34 58H56Q71 53 71 29Z" fill="#ec503b"/>
      <ellipse cx="44.5" cy="29" rx="26.5" ry="6" fill=${cream}/>
      <ellipse cx="45" cy="30" rx="21" ry="3.4" fill="#5f301e" stroke="none"/>
      <path d="M24 36Q26 47 32 51M54 53Q61 51 64 44" fill="none" stroke-linecap="round" stroke=${cream}/>
      <path d="M45 38l2 6 6 1-6 2-2 6-2-6-6-2 6-1Z" stroke="none" fill=${cream}/>
      ${[33, 44, 55].map(
        (x, i) => svg`<path fill="none" stroke-linecap="round"
        d=${`M${x} 20c${9 * steam} -7 ${-9 * steam} -9 0 ${i === 1 ? -18 : -13}`}/>`,
      )}
    </g>
  </svg>`
}

function ticket({ patch: p, tick, change }: Face) {
  return html`<div style="display:flex;align-items:center;gap:clamp(4px,2cqi,12px)">
    ${cup(tick)}
    <div style="display:flex;flex-wrap:wrap;column-gap:9px;align-items:baseline;flex:1;min-width:0">
      <strong style="font:italic 900 clamp(21px,7cqi,36px)/1 Georgia,serif;color:${red};letter-spacing:-1px">Order</strong>
      <span style="font:bold clamp(12px,3.5cqi,18px) monospace">№${String(p.order).padStart(4, '0')}</span>
    </div>
    <svg viewBox="0 0 80 32" aria-hidden="true" style="width:clamp(0px,calc(45cqi - 128px),110px)">
      <path d="M0 12H24M0 20H24M56 12H80M56 20H80" stroke="#287d76" stroke-width="2.5"/>
      <path d="M40 1L43 12L53 16L43 20L40 31L37 20L27 16L37 12Z" fill=${red}/>
    </svg>
    <button type="button" title="Roll a new pattern" @click=${() => change(roll(p))}
      style="display:flex;gap:6px;align-items:center;justify-content:center;font:bold clamp(14px,4cqi,18px) system-ui;
      background:linear-gradient(#d64636,#ad2a27);color:white;border:1px solid #8e1918;border-radius:8px;
      box-shadow:0 3px #711c1e,inset 0 2px #fff4;outline-color:#1387aa;padding:6px clamp(7px,3cqi,19px)">
      <svg viewBox="-13 -13 26 26" width="22" height="22" aria-hidden="true">
        <g transform=${`rotate(${(p.order! % 4) * 9 - 18})`}>
          <rect x="-10" y="-10" width="20" height="20" rx="4" fill=${cream}/>
          ${[-5, 5].flatMap(x => [-5, 5].map(y => svg`<circle cx=${x} cy=${y} r="1.9" fill=${red}/>`))}
          <circle r="2" fill=${red}/>
        </g>
      </svg>Roll
    </button>
  </div>
  <label style="display:grid;align-items:center;grid-template-columns:auto minmax(0,1fr) max-content;justify-items:stretch;
    font-weight:700;gap:6px;accent-color:${red};color-scheme:light">
    Complexity
    ${rangeInput({
      label: 'Complexity',
      value: p.complexity!,
      min: 0,
      max: 100,
      step: 1,
      unit: '%',
      tip: 'Density, ghost steps and fills on the next roll',
      change: complexity => change({ complexity }),
    })}
    <output style="text-align:right;font:bold 13px monospace;color:${red}">${p.complexity}%</output>
  </label>`
}

function keyboard(e: KeyboardEvent, { patch: p, change }: Face) {
  const i = Math.min(p.cursor!, p.length! - 1)
  const { level, bend } = column(p, i)
  const dir = e.key === 'ArrowUp' || e.key === 'ArrowRight' ? 1 : -1
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'c') change(copy(p))
  else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'v') change(paste(p))
  else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    const cursor = Math.min(p.length! - 1, Math.max(0, i + dir))
    change({ cursor, anchor: e.shiftKey ? p.anchor! : cursor })
  } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'Home' || e.key === 'End') {
    const value =
      p.tool === 1
        ? (((bend || 7) - 7 + dir) * 100) / 12 + 50
        : level + dir * (p.tool === 2 ? 1 : 100 / p.rows!)
    const y = e.key === 'Home' ? 0 : e.key === 'End' ? 100 : value
    change(paint(p.tool === 3 ? { ...p, tool: 0 } : p, i, y, i, y))
  } else if (e.key === ' ' || e.key === 'Enter') {
    change({ ['g' + i]: p.tool === 1 ? gate(level, bend ? 0 : 7) : gate(level ? 0 : 100, bend) })
  } else return
  e.preventDefault()
  e.stopPropagation()
}

function board(state: Face) {
  const { patch: p, change, tick } = state
  const { first, last } = selection(p)
  const count = p.length!
  // Eight gates share a strip. Pair strips only when each gate gets at least 24 pixels.
  const group = Math.min(count, 8)
  const strips = Math.ceil(count / group)
  const pair = !p.expanded && strips > 1
  const minStrip = 8 * 24
  const width = pair ? 240 : 480
  const w = width / group
  const x = phase(p, tick)
  const cursor = Math.min(p.cursor!, count - 1)
  const { level, bend } = column(p, cursor)
  const tool = tools[p.tool!]![0]!
  const status = p.tool === 1 ? (bend ? 'Bend ' + (bend - 7) : 'Flat') : level + '%'

  function draw(e: PointerEvent) {
    const node = e.currentTarget as HTMLDivElement
    const start = e.type === 'pointerdown'
    if (start) {
      if (!e.isPrimary || e.button !== 0) return
      node.focus({ preventScroll: true })
      node.setPointerCapture(e.pointerId)
    } else if (!node.hasPointerCapture(e.pointerId)) return
    const box = node.getBoundingClientRect()
    const perRow = pair && box.width >= 2 * minStrip ? 2 * group : group
    const rows = Math.ceil(count / perRow)
    const y = Math.max(0, Math.min(rows * 120 - 0.001, (rows * 120 * (e.clientY - box.top)) / box.height))
    const col = Math.min(perRow - 1, Math.max(0, Math.floor(((e.clientX - box.left) * perRow) / box.width)))
    const step = Math.min(count - 1, Math.floor(y / 120) * perRow + col)
    const value = Math.min(100, Math.max(0, Math.round(110 - (y % 120))))
    const from = start ? (e.shiftKey && p.tool === 3 ? p.anchor! : step) : Number(node.dataset.col)
    const lastValue = start ? value : Number(node.dataset.level)
    if (!start && from === step && lastValue === value && p.tool !== 3) return
    node.dataset.col = String(p.tool === 3 ? from : step)
    node.dataset.level = String(value)
    change(paint(p, from, lastValue, step, value))
  }

  function bar(i: number) {
    const color = colors[Math.floor(i / 4) % colors.length]!
    const selected = i >= first && i <= last
    const playing = i === Math.floor(x)
    const cell = column(p, i)
    const top = 110 - cell.level
    const curve = !cell.bend
      ? `M2 ${top}H${w - 2}`
      : Array.from({ length: 17 }, (_, n) => {
          const y = 110 - height(p, i, n / 16)
          return `${n ? 'L' : 'M'}${2 + ((w - 4) * n) / 16} ${y.toFixed(2)}`
        }).join('')
    return svg`<g transform=${`translate(${(i % group) * w} 0)`}>
      <rect y="3" width=${w - 1} height="113" fill=${playing ? '#fff6d326' : selected ? '#ffbc7624' : '#ffffff05'}/>
      <path d="M0 6V114" stroke=${i % 4 ? '#487273' : '#85abaa'} stroke-width=${i % 4 ? 0.5 : 1.5}/>
      <path d=${curve + `V112H2Z`} fill=${color} fill-opacity=${playing ? 1 : 0.82}/>
      <path d=${curve} fill="none" stroke=${playing ? cream : color} stroke-width="3" stroke-linejoin="round"/>
      <path d=${`M4 ${top + 2}V110`} stroke="#fff" opacity=".24" stroke-width="2"/>
      ${
        selected
          ? svg`<rect x="1" y="3" width=${w - 2} height="113" stroke=${cream} stroke-width="1.7"
        stroke-dasharray="4 3" fill="none"/>`
          : null
      }
      ${
        playing
          ? svg`<path transform=${`translate(${(x % 1) * w} 0)`} d="M0 1V118"
        stroke="#fff6c7" stroke-width="2"/>`
          : null
      }
      ${p.tool === 1 ? svg`<circle cx=${w / 2} cy=${110 - height(p, i, 0.5)} r="4.5" fill=${cream} stroke=${ink}/>` : null}
    </g>`
  }

  const size = p.expanded ? 'clamp(154px,38cqi,225px)' : 'clamp(110px,28cqi,158px)'
  const columns = pair ? `repeat(auto-fill,minmax(min(100%,max(50%,${minStrip}px)),1fr))` : 'minmax(0,1fr)'
  const description = 'Left and right move. Shift extends selection. Up and down edit. Enter toggles.'
  return html`<div style="background:linear-gradient(#102c31,#193f41);border-radius:6px;padding:5px;
    border:2px solid #546767;box-shadow:inset 0 2px 4px #0008,0 1px #fff">
    <div tabindex="0" role="slider" aria-label=${`${tool}, gate ${cursor + 1} of ${count}`}
      aria-description=${description} aria-orientation="vertical" aria-valuemin="0"
      aria-valuemax=${p.tool === 1 ? 13 : 100} aria-valuenow=${p.tool === 1 ? bend : level} aria-valuetext=${status}
      @keydown=${focusedKey((e: KeyboardEvent) => keyboard(e, state))} @pointerdown=${draw} @pointermove=${draw}
      style="display:grid;grid-template-columns:${columns};cursor:crosshair;touch-action:none;user-select:none">
      ${Array.from(
        { length: strips },
        (_, row) => html`<svg aria-hidden="true" viewBox=${`0 0 ${width} 120`}
        preserveAspectRatio="none" style="display:block;width:100%;min-width:0;height:${size}">
        ${Array.from(
          { length: p.rows! + 1 },
          (_, i) => svg`<path d=${`M0 ${10 + (100 * i) / p.rows!}H${width}`}
          stroke="#bde2d0" stroke-opacity=".17" stroke-width=".8"/>`,
        )}
        ${Array.from({ length: Math.min(group, count - row * group) }, (_, i) => bar(row * group + i))}
      </svg>`,
      )}
    </div>
    <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:3px;color:${cream};
      font:bold 11px monospace;border-top:1px solid #4a6866;padding:5px 2px 1px">
      <span>Gate ${first + 1}${first === last ? '' : '–' + (last + 1)} · ${status}</span>
      <span style="color:#79e6ca">${['Gain', 'Cutoff', 'Pan'][p.target!]} ${Math.round(mapAt(p, tick) * 100)}%</span>
    </div>
  </div>`
}

function sizeControls({ patch: p, change }: Face) {
  function size(key: 'length' | 'rows', label: string, max: number) {
    const edit = (count: number) => {
      change(key === 'length' ? resize(p, count) : { rows: count })
    }
    return html`<label style="display:flex;align-items:center;flex-wrap:wrap;gap:4px;justify-content:center">
      ${label}${choiceMenu(
        html,
        {
          label,
          style: keycap() + ';color-scheme:light;padding:3px',
          min: 1,
          choices: Array.from({ length: max }, (_, i) => String(i + 1)),
        },
        p[key]!,
        edit,
      )}
    </label>`
  }
  const half = p.length! > 1
  const twice = p.length! < capacity
  return html`<div style="display:flex;align-items:center;justify-content:space-between;gap:5px;flex-wrap:wrap;
    font-weight:750;padding-top:7px;border-top:1px dashed #a3855e">
    <div style="display:flex;align-items:center;gap:5px">
      <button type="button" aria-label="Halve length" aria-disabled=${!half} style="${keycap(false, half)};min-width:30px"
        title=${half ? 'Halve length' : 'Minimum length is one gate'}
        @click=${() => half && change(resize(p, Math.ceil(p.length! / 2)))}>½</button>
      ${size('length', 'Length', capacity)}
      <button type="button" aria-label="Double length" aria-disabled=${!twice} style="${keycap(false, twice)};min-width:30px"
        title=${twice ? 'Double length' : 'Maximum length is 64 gates'}
        @click=${() => twice && change(resize(p, p.length! * 2))}>×2</button>
    </div>
    ${size('rows', 'Grid levels', 16)}
  </div>`
}

export const face: Draw = state => {
  const { patch: p, change } = state
  return html`<div style="container-type:inline-size;border-radius:9px;overflow:hidden;background:${cream};color:${ink};
    border:2px solid #d4c3a1;--accent:#1787aa">
    <div style=${checks}></div>
    <div style="display:grid;grid-template-columns:minmax(0,1fr);gap:9px;padding:5px clamp(6px,2.5cqi,14px) 12px;
      background:linear-gradient(118deg,#fffcf1,#fff2ce);font:clamp(11px,2.6cqi,13px)/1.3 system-ui">
      ${ticket(state)}
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:4px" role="group" aria-label="Gate tools">
        ${tools.map(
          ([name, path], tool) => html`<button type="button" style="${keycap(p.tool === tool)};display:flex;
          align-items:center;justify-content:center;gap:3px;flex-direction:column" aria-pressed=${p.tool === tool}
          @click=${() => change({ tool })}>
          <svg viewBox="0 0 24 16" width="21" height="14" aria-hidden="true">
            <path d=${path} fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
          </svg>${name}
        </button>`,
        )}
      </div>
      ${board(state)}
      <div style="display:grid;grid-template-columns:1fr 1.3fr 1.2fr;gap:5px">
        <button type="button" style=${keycap()} title="Copy selection" @click=${() => change(copy(p))}>Copy</button>
        <button type="button" style=${keycap(false, !!p.copied)} aria-label="Paste" aria-disabled=${!p.copied}
          title=${p.copied ? 'Paste at the selected gate' : 'Clipboard empty'}
          @click=${() => p.copied && change(paste(p))}>Paste${p.copied ? ' · ' + p.copied : ''}</button>
        <button type="button" style=${keycap(!!p.expanded)} aria-pressed=${!!p.expanded}
          @click=${() => change({ expanded: 1 - p.expanded! })}>Expand</button>
      </div>
      ${sizeControls(state)}
    </div>
    <div style=${checks}></div>
  </div>`
}
