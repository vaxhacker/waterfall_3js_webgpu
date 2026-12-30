import { focusedKey } from '@waterfallsim/sdk/input/focus'
import { html, svg } from 'lit'
import { rangeInput } from '@waterfallsim/sdk/controls'
import type { Draw, Face } from '@waterfallmusic/sdk/constellation/faces/types'
import {
  banks,
  copy,
  pattern,
  play,
  revise,
  steps,
  total,
  trims,
  widths,
  type Bank,
  type Pattern,
} from '@waterfallmusic/sdk/constellation/longrapids'

const paints = ['#ff7653', '#f7b137', '#39b7a1', '#7bb9de', '#ef7190', '#a6c953', '#ef9860', '#ad95de']
const ink = '#162d31'
const paint = (i: number) => paints[i % paints.length]!
const row = 'display:flex;align-items:center;flex-wrap:wrap;gap:5px;'
const key =
  'border:1px solid #0c2427;padding:2px 5px;min-height:34px;border-radius:5px;' +
  'background:linear-gradient(#fff6d8,#dcc791);color:#132e32;font:800 12px system-ui;' +
  'box-shadow:inset 0 2px #ffffffe0,0 2px #0a2326,0 3px 3px #001a1d99;'
const cap = (active: boolean) =>
  key +
  (active
    ? 'background:#ffbd51;box-shadow:inset 0 2px 4px #9c491e91,0 1px #0a2326;transform:translateY(1px);'
    : '')
const readout =
  'color:#fff1a3;background:#10272b;border-radius:4px;padding:6px 7px;' +
  'font:bold 13px monospace;box-shadow:inset 0 2px 4px #0008,0 1px #a5e3c777;'
const fractions = ['¼', '½', '¾', '1', '1½', '2', '4']

// The spring stretches between a fixed drum and the traveling contact.
function spring(value: number, position: number) {
  const end = 72 + 76 * value
  const turns = Array.from(
    { length: 10 },
    () => 'l' + (end - 29) / 20 + ' -15l' + (end - 29) / 20 + ' 15',
  ).join(' ')
  const wire = 'M17 18H23L29 25.5' + turns + 'l4 -7.5h6'
  return html`<svg viewBox="0 0 180 36" aria-hidden="true" style="display:block;flex:1;min-width:52px;height:36px">
    <defs>
      <linearGradient id="rapids-brass" x2=".3" y2="1">
        <stop stop-color="#ab5622"/><stop offset=".4" stop-color="#fff5a1"/>
        <stop offset=".7" stop-color="#ffae40"/><stop offset="1" stop-color="#a46424"/>
      </linearGradient>
    </defs>
    <path d="M16 19H165" stroke="#0e3134" stroke-width="7" stroke-linecap="round"/>
    <path d="M16 18H165" stroke="#a2beb2" stroke-width="3" stroke-linecap="round"/>
    <g fill="none" stroke-linecap="round" stroke-linejoin="round">
      <path d=${wire} stroke="#09282e" stroke-width="4.5"/>
      <path d=${wire} stroke="url(#rapids-brass)" stroke-width="2.5"/>
    </g>
    ${[15, end + 12].map(
      x => svg`<g transform=${'translate(' + x + ' 18) rotate(' + position * 360 + ')'}>
      <circle r="12" fill="url(#rapids-brass)" stroke="#0c2829" stroke-width="2"/>
      <circle r="8.4" fill="#183e40" stroke="#fdefab"/>
      <path d="M-8 0H8M0-8V8" stroke="#ffdc79" stroke-width="3"/>
      <circle r="4" fill="#ff7553" stroke="#412314"/>
    </g>`,
    )}
  </svg>`
}

const x = (position: number) => position * 560
const y = (value: number) => 148 - value * 120

function levelPad({ change }: Face, line: Pattern, i: number, active: boolean) {
  const b = line.blocks[i]!
  const value = Math.round(100 * b.level)
  const set = (v: number) => change({ [line.bank + 'level' + i]: Math.min(100, Math.max(0, Math.round(v))) })
  const drag = (e: PointerEvent) => {
    const pad = e.currentTarget as HTMLElement
    if (!pad.hasPointerCapture(e.pointerId)) return
    const rect = pad.getBoundingClientRect()
    set((1 - (e.clientY - rect.top) / rect.height) * 100)
  }
  const nudge = (e: KeyboardEvent) => {
    const delta = e.shiftKey ? 10 : 1
    const keys: Record<string, number> = {
      ArrowUp: value + delta,
      ArrowRight: value + delta,
      ArrowLeft: value - delta,
      ArrowDown: value - delta,
      PageUp: value + 10,
      PageDown: value - 10,
      Home: 0,
      End: 100,
    }
    if (Object.hasOwn(keys, e.key)) {
      e.preventDefault()
      e.stopPropagation()
      set(keys[e.key]!)
    }
  }
  return html`<div role="slider" tabindex="0" aria-label=${'Step ' + (i + 1) + ' level'}
    title=${'Step ' + (i + 1) + ' · ' + value + '%'}
    aria-valuenow=${value} aria-valuemin="0" aria-valuemax="100" aria-valuetext=${value + '%'}
    aria-orientation="vertical"
    style=${
      'position:absolute;top:16.6667%;height:71.4286%;touch-action:none;cursor:ns-resize;' +
      'outline-offset:-3px;outline-color:#12292c;container:rapids-block / inline-size;' +
      'left:' +
      b.start * 100 +
      '%;width:' +
      (b.end - b.start) * 100 +
      '%'
    }
    @keydown=${focusedKey(nudge)} @pointerdown=${(e: PointerEvent) => {
      if (e.button !== 0) return
      const pad = e.currentTarget as HTMLElement
      pad.focus({ preventScroll: true })
      pad.setPointerCapture(e.pointerId)
      drag(e)
    }} @pointermove=${drag}>
      <span class="rapids-block" aria-hidden="true" style="position:absolute;inset:calc(100% + 1px) min(1px,10%) auto;
        height:calc(16.6667% - 2px);pointer-events:none;border-radius:2px;display:grid;place-items:center;
        font:bold 12px/1 monospace;color:${active ? '#fff4cb' : ink};background:${active ? ink : paint(i)}">
        <b class="rapids-index">${i + 1}</b>
      </span>
    </div>`
}

function gauge(state: Face, line: Pattern, live: ReturnType<typeof play>) {
  const moving = line.bank === live.line.bank
  const path =
    'M0 ' +
    y(line.blocks[0]!.from) +
    line.blocks.map(b => 'L' + x(b.start + b.ramp) + ' ' + y(b.to) + 'H' + x(b.end)).join('')
  return html`<div style="position:relative;border:3px solid #102a2e;border-radius:7px;background:#ffeec0;
    box-shadow:0 1px #a7ddd6;overflow:hidden">
    <svg viewBox="0 0 560 168" width="100%" preserveAspectRatio="none" aria-hidden="true"
      style="display:block;height:clamp(128px,32cqw,184px)">
      <defs>
        <linearGradient id="rapids-paper" x2="0" y2="1">
          <stop stop-color="#bd9d60"/><stop offset=".07" stop-color="#f6dda1"/>
          <stop offset=".13" stop-color="#fff5cb"/><stop offset=".85" stop-color="#ffe7b3"/>
          <stop offset="1" stop-color="#dcb077"/>
        </linearGradient>
        <pattern id="rapids-grip" width="7" height="7" patternUnits="userSpaceOnUse">
          <path d="M-2 2L2 -2M0 7L7 0M5 9L9 5" stroke="#2b202c" stroke-opacity=".23" stroke-width="2"/>
        </pattern>
      </defs>
      <rect width="560" height="168" fill="url(#rapids-paper)"/>
      <path d="M0 28H560M0 58H560M0 88H560M0 118H560M0 148H560" stroke="#775934" opacity=".3"/>
      ${steps.map(
        i => svg`<path d=${'M' + i * 35 + ' 19V148'}
        stroke="#745538" opacity=${i % 4 ? 0.1 : 0.3}/>`,
      )}
      <path d=${Array.from({ length: 81 }, (_, i) => 'M' + i * 7 + ' 0v' + (i % 5 ? 6 : i % 10 ? 11 : 17)).join('')}
        stroke="#553a23" stroke-width="1.6"/>
      ${line.blocks.map((b, i) => {
        const width = x(b.end - b.start)
        const gap = Math.min(1.5, width / 10)
        const height = y(0) - y(b.level) + 4
        const active = moving && i === live.index
        return svg`<g transform=${'translate(' + x(b.start) + ' 0)'}>
          <rect x=${gap} y=${y(b.level)} width=${width - 2 * gap} height=${height} rx="3"
            fill=${paint(i)} stroke=${ink} stroke-width=${Math.min(gap, 1.2)}/>
          <rect x=${gap} y=${y(b.level)} width=${width - 2 * gap} height=${height} rx="3"
            fill="url(#rapids-grip)" opacity=${active ? 0.1 : 0.55}/>
          ${
            width > 14
              ? svg`<path d=${'M4 ' + (y(b.level) + 2) + 'H' + (width - 4)}
            stroke="#fff5d6" stroke-width="2" opacity=".7"/>`
              : null
          }
        </g>`
      })}
      <g fill="none" stroke-linejoin="round">
        <path d=${path} stroke=${ink} stroke-width="5"/>
        <path d=${path} stroke="#ffffdd" stroke-width="2"/>
      </g>
      ${
        moving
          ? svg`<g transform=${'translate(' + x(live.position) + ' 0)'}>
        <path d="M0 4V166" stroke="#10282d" stroke-width="4"/>
        <path d="M0 14V166" stroke="#ffeb8e" stroke-width="1.5"/>
        <path d="M-11 0H11V14L0 21L-11 14Z" fill="#dd432a" stroke="#412419" stroke-width="2"/>
        <circle cy="8" r="3" fill="#f6d388" stroke="#3c231d"/>
        <circle cy=${y(live.value)} r="6" fill="#ffcc50" stroke=${ink} stroke-width="3"/>
      </g>`
          : null
      }
    </svg>
    ${line.blocks.map((_, i) => levelPad(state, line, i, moving && i === live.index))}
  </div>`
}

function blockKeys({ patch: p, change }: Face, line: Pattern) {
  const columns = Math.min(8, line.blocks.length)
  return html`<div class="rapids-keys" style=${'--columns:' + columns}>
    ${line.blocks.map((b, i) => {
      const name = 'Step ' + (i + 1)
      const value = Math.round(b.level * 100)
      const style =
        key +
        'outline-offset:-3px;outline-color:#102729;width:100%;padding:0;text-align:center;' +
        'appearance:none;color:#0c2224;border-radius:4px;font:bold 12px monospace;background:' +
        paint(i)
      return html`<div style="min-width:0;display:grid;gap:3px;position:relative">
        <span aria-hidden="true" style="position:absolute;inset:4px 0 auto;text-align:center;pointer-events:none;
          font:bold 12px/1 monospace;color:${ink}">${i + 1}</span>
        <select aria-label=${name + ' duration'} title=${name + ' · ' + widths[b.width]! * 25 + '%'}
          style=${style + ';cursor:pointer;min-height:42px;padding-top:12px;font:800 clamp(13px,2.6cqw,15px) system-ui'}
          @change=${(e: Event) => change({ [line.bank + 'width' + i]: Number((e.currentTarget as HTMLSelectElement).value) })}>
          ${fractions.map(
            (text, j) => html`<option style="background:#ffefba;color:#102729"
            value=${j} .selected=${j === b.width} aria-label=${widths[j]! * 25 + '%'}>×${text}</option>`,
          )}
        </select>
        ${
          p.digits
            ? html`<input aria-label=${name + ' value in percent'} inputmode="numeric" type="text" maxlength="3"
          style=${style + ';box-shadow:inset 0 2px 3px #0005;background:#fff3cf'} .value=${String(value)}
          @focus=${(e: FocusEvent) => (e.currentTarget as HTMLInputElement).select()}
          @keydown=${focusedKey((e: KeyboardEvent) => {
            const input = e.currentTarget as HTMLInputElement
            if (e.key === 'Escape') input.value = String(value)
            if (e.key === 'Enter' || e.key === 'Escape') input.blur()
          })}
          @change=${(e: Event) => {
            const input = e.currentTarget as HTMLInputElement
            const level = /^\d+$/.test(input.value) ? Math.min(100, Number(input.value)) : value
            input.value = String(level)
            change({ [line.bank + 'level' + i]: level })
          }}>`
            : null
        }
      </div>`
    })}
  </div>`
}

function memories({ patch: p, change }: Face, bank: Bank, sounding: Bank) {
  return html`<div style=${row + 'gap:4px;border-top:1px solid #9ddacb61;padding-top:8px'}>
    ${banks.map(
      (b, i) => html`<button type="button" aria-pressed=${b === bank}
      aria-label=${'Reel ' + b}
      style=${cap(b === bank) + 'flex:1;min-width:26px;font:bold 14px monospace'}
      @click=${() => change({ bank: i })}>
      <span style=${
        'display:block;margin:0 auto 2px;border-radius:2px;width:15px;height:4px;background:' +
        (sounding === b ? '#b92e17' : '#77634466')
      }></span>${b}</button>`,
    )}
    <select style=${key + ';max-width:78px'} aria-label=${'Copy reel ' + bank + ' to another reel'}
      @change=${(e: Event) => {
        const field = e.currentTarget as HTMLSelectElement
        const i = field.selectedIndex - 1
        field.selectedIndex = 0
        const target = banks[i]
        if (
          target &&
          target !== bank &&
          window.confirm('Replace reel ' + target + ' with reel ' + bank + '?')
        ) {
          change({ ...copy(p, bank, target), bank: i })
        }
      }}>
      <option>Copy ${bank}</option>
      ${banks.map(b => html`<option ?disabled=${b === bank}>To ${b}</option>`)}
    </select>
    <button type="button" style=${cap(!!p.chain)} aria-pressed=${!!p.chain}
      title="Play reels A through D" @click=${() => change({ chain: 1 - p.chain! })}>Chain</button>
  </div>`
}

export const face: Draw = state => {
  const { patch: p, change, tick } = state
  const bank = banks[p.bank!]!
  const live = play(p, tick)
  const line = live.line.bank === bank ? live.line : pattern(p, bank)
  const lock = p[bank + 'lock']!
  const beats = Number((line.ticks / 4).toFixed(4))
  return html`<section style="background:linear-gradient(115deg,#377b74,#225754 48%,#143e42);
    border:1px solid #81afa0;border-radius:9px;padding:8px;box-shadow:inset 0 2px #d4ffea45,inset 0 -3px #031b2099;
    display:grid;grid-template-columns:minmax(0,1fr);gap:8px;color:#ffefcc">
    <style>
      .rapids-keys { display:grid; gap:4px 3px; grid-template-columns:repeat(var(--columns),minmax(0,1fr)) }
      @container (width < 340px) {
        .rapids-keys { grid-template-columns:repeat(min(4,var(--columns)),minmax(0,1fr)) }
      }
      @container rapids-block (width < 18px) { .rapids-index { display:none } }
      .rapids-keys > div:focus-within, :focus > .rapids-block {
        outline:2px solid #fff5cb; outline-offset:0; border-radius:4px
      }
    </style>
    <header style=${row + 'flex-wrap:nowrap'}>
      <div style=${readout} aria-label="Loop length">${beats} ${beats === 1 ? 'beat' : 'beats'}</div>
      ${spring(live.value, live.position)}
      <div style=${readout} aria-label="Live output">${live.line.bank} ${Math.round(live.value * 100)}%</div>
    </header>
    ${gauge(state, line, live)}
    ${blockKeys(state, line)}
    <div style=${row + 'margin-top:2px'}>
      <label style="font:bold 12px system-ui">Steps
        <select style=${key} @change=${(e: Event) =>
          change({ [bank + 'count']: Number((e.currentTarget as HTMLSelectElement).value) })}>
          ${steps.map(
            i => html`<option style="color:#102729;background:#ffefba"
            .selected=${i + 1 === line.blocks.length}>${i + 1}</option>`,
          )}
        </select>
      </label>
      <button type="button" style=${cap(!!lock) + 'flex:1'} aria-pressed=${!!lock}
        title="Lock loop length" @click=${() => change({ [bank + 'lock']: lock ? 0 : total(p, bank) })}>Lock length</button>
      <button type="button" style=${cap(!!p.digits) + 'flex:1'} aria-pressed=${!!p.digits}
        title="Numeric step values" @click=${() => change({ digits: 1 - p.digits! })}>Digits</button>
    </div>
    <div style=${row}>
      ${(
        [
          ['rollWidths', 'Roll time', 'Randomize step durations'],
          ['equal', 'Even', 'Equalize durations'],
          ['rollLevels', 'Roll levels', 'Randomize step levels'],
          ['flat', 'Flat', 'Match the first level'],
        ] as const
      ).map(
        ([
          action,
          text,
          tip,
        ]) => html`<button type="button" title=${tip} style=${key + 'flex:auto;padding:2px 4px'}
          @click=${() => change(revise(p, bank, action))}>${text}</button>`,
      )}
    </div>
    ${memories(state, bank, live.line.bank)}
    <div class="parameters" style="margin:2px 0 0;grid-template-columns:repeat(auto-fit,minmax(min(100%,max(151px,30%)),1fr));
      gap:2px 10px">
      ${trims.map(([key, label, max, min]) => {
        const value = p[bank + key]!
        const tip = key === 'bend' ? 'Negative for logarithmic, positive for exponential' : label
        return html`<div style="min-width:0"><label title=${tip}><span>${label}<output style="color:#ffdc87">${value}%</output></span>
          ${rangeInput({ label, value, min, max, step: 1, unit: '%', tip, change: n => change({ [bank + key]: n }) })}
        </label>${state.sockets?.(bank + key)}</div>`
      })}
    </div>
  </section>`
}
