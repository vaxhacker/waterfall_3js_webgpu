import { choiceMenu } from '@waterfallmusic/sdk/choice'
import { html, svg } from 'lit'
import { focusedKey } from '@waterfallsim/sdk/input/focus'
import { device, indexAt, lanes, selection, type Lane } from '@waterfallmusic/sdk/constellation/chopmarina'
import { sampleNames } from '@waterfallmusic/sdk/constellation/legowelt'
import { waveform } from '@waterfallmusic/sdk/constellation/gritmill'
import type { Patch } from '@waterfallmusic/sdk/constellation/types'
import type { Surface } from '@waterfallmusic/sdk/constellation/faces/surface'
import type { Draw, Face } from '@waterfallmusic/sdk/constellation/faces/types'

const colors = ['#76e6c7', '#ffac92', '#ffd773', '#98caff']
const decks = ['A', 'B', 'C', 'D']
const indicators: Record<Lane, [string, string, string]> = {
  player: ['Player', '', colors[0]!],
  slice: ['Slice', '', colors[2]!],
  stretchStep: ['Stretch', '%', colors[3]!],
  pitchStep: ['Pitch', 'st', '#dbbcff'],
  gate: ['Gate', '%', colors[0]!],
  ratchet: ['Ratchet', '×', colors[1]!],
}
const fields = new Map(device.dials.map(d => [d.key, d]))

// The samples and their peak envelopes are immutable, even during a program change.
const traces = new WeakMap<readonly number[], string>()
function trace(peaks: readonly number[]) {
  const previous = traces.get(peaks)
  if (previous) return previous
  const path = peaks
    .map((peak, i) => {
      const h = Math.round(19 * Math.sqrt(peak)) + 1
      return `M${(224 * (i + 0.5)) / peaks.length} ${46 - h}v${2 * h}`
    })
    .join('')
  traces.set(peaks, path)
  return path
}

function deck(p: Patch, i: number, slice: number) {
  const source = p['card' + i]!
  const { peaks, seconds } = waveform(source)
  const count = p.slices!
  const width = 224 / count
  const x = (slice - 1) * width
  const mast = Math.max(15, Math.min(209, x + width / 2))
  const name = `Loop ${decks[i]}, ${seconds.toFixed(2)} seconds, ${count} slices`
  return html`<div class="cm-wave" title=${sampleNames[source] + ' · ' + seconds.toFixed(2) + ' s'}
    style="--flag:${colors[i]}" data-active=${!!slice}>
    <svg viewBox="0 0 224 68" preserveAspectRatio="none" role="img"
      aria-label=${name + (slice ? ', slice ' + slice : '')}>
      <path fill="#11374a" d="M0 22Q7 18 14 22T28 22T42 22T56 22T70 22T84 22T98 22T112 22T126 22T140 22T154 22T168 22T182 22T196 22T210 22T224 22V68H0Z"/>
      ${Array.from(
        { length: count },
        (_, j) => svg`<path d="M${j * width} 19V68"
        stroke="currentColor" opacity=${j % 4 ? 0.29 : 0.6} stroke-dasharray=${j % 4 ? '2 2' : 'none'}/>`,
      )}
      <path d=${trace(peaks)} stroke-width="1.5" stroke="currentColor"/>
      ${
        slice
          ? svg`
        <rect x=${x + 1} y="23" width=${width - 2} height="44" fill="#fff9c6" fill-opacity=".23" stroke="#fff9dd" stroke-width="2"/>
        <g transform="translate(${mast} 0)">
          <path d="M-14 18H14L8 23H-9Z" fill="currentColor"/>
          <path d="M-11 16L-1 1V16ZM1 6L10 16H1Z" fill="#fff5cd"/>
          <path d="M1 1H9L1 5Z" fill="#ff997b"/>
        </g>`
          : svg`<path d="M8 10h18m3 0h8m148 0h10m4 0h17" stroke="currentColor" opacity=".46"/>`
      }
    </svg>
  </div>`
}

// Resolve the column against the rendered strip. Sixteen steps split into two
// rows on a phone. Capture on one strip keeps a drag out of adjacent lanes.
function paint(event: PointerEvent, state: Face, lane: Lane, count: number, min: number, max: number) {
  const strip = event.currentTarget
  if (!(strip instanceof HTMLElement)) return
  if (event.type === 'pointerdown') {
    if (!event.isPrimary || event.button !== 0) return
    strip.setPointerCapture(event.pointerId)
  } else if (!strip.hasPointerCapture(event.pointerId)) return

  const { left, width, top, height } = strip.getBoundingClientRect()
  if (!width || !height) return
  const columns = getComputedStyle(strip).gridTemplateColumns.split(' ').length
  const rows = Math.ceil(count / columns)
  const row = Math.max(0, Math.min(rows - 0.001, (rows * (event.clientY - top)) / height))
  const col = Math.max(0, Math.min(columns - 1, Math.floor((columns * (event.clientX - left)) / width)))
  const index = Math.floor(row) * columns + col
  if (index >= count) return
  const cell = strip.children[index]
  if (event.type === 'pointerdown' && cell instanceof HTMLElement) cell.focus({ preventScroll: true })
  const y = Math.min(1, Math.max(0, (0.92 - (row % 1)) / 0.84))
  const raw = min + Math.round((max - min) * y)
  const value = lane === 'stretchStep' && Math.abs(raw - 100) < 7 ? 100 : raw
  const key = lane + index
  if (state.patch[key] !== value) state.change({ [key]: value })
}

function editor(state: Face, lane: Lane) {
  const { patch: p, change, tick } = state
  const [name, unit, color] = indicators[lane]
  const lengthKey = lane + 'Length'
  const count = p[lengthKey]!
  const current = indexAt(p, lane, tick)
  const { min, max } = fields.get(lane + '0')!
  const draw = (event: PointerEvent) => paint(event, state, lane, count, min, max)
  function reverse() {
    const edits: Patch = {}
    for (let i = 0; i < count; i++) edits[lane + i] = p[lane + (count - 1 - i)]!
    change(edits)
  }
  function step(i: number) {
    const key = lane + i
    const value = p[key]!
    const label = name + ' step ' + (i + 1)
    const text = lane === 'player' ? (decks[value - 1] ?? '–') : String(value)
    const wrapped = lane === 'slice' && value > p.slices!
    const spoken =
      lane === 'player'
        ? value
          ? 'Loop ' + text
          : 'Rest'
        : wrapped
          ? `${value}, plays slice ${1 + ((value - 1) % p.slices!)}`
          : text + ' ' + unit
    const tint = lane === 'player' ? (colors[value - 1] ?? '#95a8b0') : color
    const fill = 4 + (86 * (value - min)) / (max - min)
    function keyDown(e: KeyboardEvent) {
      let next = value
      if (e.key === 'Home') next = min
      else if (e.key === 'End') next = max
      else if (e.key === 'ArrowUp' || e.key === 'ArrowRight') next++
      else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') next--
      else if (e.key === 'PageUp') next += 10
      else if (e.key === 'PageDown') next -= 10
      else return
      e.preventDefault()
      e.stopPropagation()
      change({ [key]: Math.max(min, Math.min(max, next)) })
    }
    return html`<span class="cm-step" tabindex="0" role="slider" aria-orientation="vertical"
      style="--flag:${tint};--fill:${fill}%" aria-label=${label} aria-valuemin=${min} aria-valuemax=${max}
      aria-valuenow=${value} aria-valuetext=${spoken} aria-current=${current === i}
      title=${label + ' · ' + spoken} @keydown=${focusedKey(keyDown)}>
      <small>${i + 1}</small><b>${text}</b>
      ${wrapped ? html`<em>↻${1 + ((value - 1) % p.slices!)}</em>` : null}
    </span>`
  }
  return html`<div class="cm-lane" style="--flag:${color}" role="group" aria-label=${name}>
    <div class="cm-tools">
      <strong>${name} ${unit}</strong>
      ${choiceMenu(
        html,
        {
          label: name + ' length',
          hint: name + ' length in steps',
          min: 1,
          choices: Array.from({ length: fields.get(lengthKey)!.max }, (_, i) => String(i + 1)),
        },
        count,
        n => change({ [lengthKey]: n }),
      )}
      <button type="button" title=${'Reverse ' + name + ' steps'} aria-label=${'Reverse ' + name + ' steps'}
        @click=${reverse}>
        <svg viewBox="0 0 20 18" width="18" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M2 5H17L13 1M18 13H3L7 17"/>
        </svg>
      </button>
    </div>
    <div class="cm-strip" style="--count:${count};--half:${Math.min(count, 8)};--quarter:${Math.min(count, 4)}"
      @pointerdown=${draw} @pointermove=${draw}>
      ${Array.from({ length: count }, (_, i) => step(i))}
    </div>
  </div>`
}

// In Sim the two source rows are a read-only score. Keep the active columns
// independent even when both rows have the same number of steps.
function score({ patch: p, tick }: Face, lane: 'player' | 'slice') {
  const count = p[lane + 'Length']!
  const current = indexAt(p, lane, tick)
  const [name] = indicators[lane]
  return html`<div class="cm-score">
    <b>${name}</b>
    <div style="grid-template-columns:repeat(${count},minmax(0,1fr))">
      ${Array.from({ length: count }, (_, i) => {
        const value = p[lane + i]!
        const tag = lane === 'player' ? (decks[value - 1] ?? '–') : 1 + ((value - 1) % p.slices!)
        const color = lane === 'player' ? (colors[value - 1] ?? '#bfd4df') : '#ffdc86'
        return html`<span style="--flag:${color}" aria-current=${i === current}>${tag}</span>`
      })}
    </div>
  </div>`
}

export const face: Draw = state => {
  const now = selection(state.patch, state.tick)
  const active = now.gate ? now.player : 0
  return html`${decks.map((_, i) => deck(state.patch, i, active === i + 1 ? now.slice : 0))}
    <div class="cm-now">
      <b style="color:${colors[active - 1] ?? '#ffbfd0'}">${active ? 'Loop ' + decks[active - 1] : 'Rest'}</b>
      <span>Slice ${now.slice}</span>
      <span title="Stretch">${Math.round(now.stretch)}%</span>
      <span>${now.pitch > 0 ? '+' : ''}${now.pitch} st</span>
      <span>Gate ${now.gate}%</span>
      <span title="Ratchet">× ${now.ratchet}</span>
    </div>
    ${state.editor ? lanes.map(lane => editor(state, lane)) : html`${score(state, 'player')}${score(state, 'slice')}`}`
}

export const surface: Surface = p => html`<section class="cm-marina">
  <style>
    .cm-marina {
      --accent:#76e6c7;--light:#afffea;--hull:#0c2739;--seam:#4c7982;--corner:4px;
      --letter:'Trebuchet MS',system-ui,sans-serif;--legend:bold 12px var(--letter);
      font:var(--legend);color:#ecfaf6;padding:0 8px 8px;
      background:linear-gradient(#16435a,#102e40 30%,#0b2231 80%,#10354b)
    }
    .cm-bay {
      display:grid;grid-template-columns:clamp(53px,20cqi,118px) minmax(0,1fr) auto;
      align-items:center;gap:8px;margin-bottom:9px;padding:6px 0;
      border-bottom:3px double #77afad
    }
    .cm-bay>svg {display:block;width:100%}
    .cm-marina .cm-bay .instrument-name {
      color:#fff2cb;font:bold italic clamp(20px,5.9cqi,37px)/1 Georgia,serif;
      letter-spacing:-.04em;text-shadow:0 1px #e68062,0 3px #071e2f
    }
    .cm-marina .patches button {flex:auto}
    .cm-course {margin:7px 0}
    .cm-marina .cm-course>.cluster {align-items:start}
    .cm-course .channel:has(select, music-dropdown) {justify-content:flex-start}
    .cm-course .channel:has(select, music-dropdown) label {align-content:start;row-gap:6px}
    .cm-slips {display:grid;grid-template-columns:repeat(4,minmax(0,1fr));column-gap:6px}
    .cm-marina .cm-slips>.cluster,.cm-marina .cm-slips>.scope {display:contents;container-type:normal}
    .cm-marina .cm-slips .channel {order:1;padding:4px 5px 3px;border-top:3px solid var(--flag);
      border-radius:4px 4px 0 0;background:#081f30}
    .cm-marina .cm-slips .channel:nth-child(1){--flag:#76e6c7}
    .cm-marina .cm-slips .channel:nth-child(2){--flag:#ffac92}
    .cm-marina .cm-slips .channel:nth-child(3){--flag:#ffd773}
    .cm-marina .cm-slips .channel:nth-child(4){--flag:#98caff}
    .cm-marina .cm-slips .channel label>span {color:var(--flag)}
    .cm-marina .cm-slips .channel label :is(select, music-dropdown) {padding-inline:4px;background:#123247;color:#fff7df}
    .cm-wave {
      order:2;background:#081f30;padding:0 5px 5px;color:var(--flag);
      border-radius:0 0 4px 4px;margin-bottom:6px
    }
    .cm-wave>svg {width:100%;height:clamp(46px,10cqi,72px);display:block}
    .cm-wave[data-active=true] {box-shadow:inset 0 -3px var(--flag)}
    .cm-now {
      order:5;grid-column:1/-1;display:grid;grid-template-columns:repeat(6,minmax(0,1fr));
      gap:3px;font:600 12px/1.5 ui-monospace,monospace;color:#ffe7a4;
      text-align:center;background:#061a26;padding:6px 0;border-block:1px solid #3a656f
    }
    .cm-score {
      order:6;grid-column:1/-1;display:grid;grid-template-columns:54px minmax(0,1fr);
      align-items:center;gap:4px;padding:5px 0 1px
    }
    .cm-score div {display:grid;gap:1px;text-align:center;font:700 12px/21px monospace}
    .cm-score span {color:var(--flag);border-bottom:2px solid currentColor}
    .cm-score span[aria-current=true] {color:#071827;background:var(--flag);border-color:#fff6db}
    @container (max-width:340px) {
      .cm-score {grid-template-columns:minmax(0,1fr)}
      .cm-score div {font-size:10px}
    }
    .cm-lane {
      order:6;grid-column:1/-1;display:grid;grid-template-columns:99px minmax(0,1fr);
      gap:5px 8px;align-items:stretch;padding:6px 0;border-bottom:1px solid #305262
    }
    .cm-tools {
      display:flex;gap:3px 6px;align-items:center;flex-wrap:wrap;color:var(--flag)
    }
    .cm-tools strong {flex:1 0 100%;font:var(--legend)}
    .cm-tools :is(button,select, music-dropdown) {
      background:#132e3c;min-height:34px;padding:2px 5px;border-color:#547383
    }
    .cm-tools button {width:35px;display:grid;place-items:center}
    .cm-tools button:hover,.cm-tools :is(select, music-dropdown):hover {border-color:var(--flag)}
    .cm-tools :is(select, music-dropdown) {width:56px;font:600 13px monospace;color:#eef4eb}
    .cm-strip {
      --columns:var(--count);display:grid;grid-template-columns:repeat(var(--columns),minmax(0,1fr));
      gap:2px;touch-action:none;cursor:crosshair;user-select:none;-webkit-user-select:none
    }
    .cm-step {
      position:relative;isolation:isolate;display:flex;align-items:center;justify-content:center;
      min-height:58px;background:#061b29;border-radius:3px;box-shadow:inset 0 0 0 1px #345362;
      font:bold clamp(11px,2.5cqi,14px)/1 monospace;color:#fff6db
    }
    .cm-step::before {
      content:'';position:absolute;inset:auto 2px 2px;height:var(--fill);border-radius:1px;z-index:-1;
      background:linear-gradient(to bottom,color-mix(in srgb,var(--flag) 45%,#0b2d38),#123444);
      border-top:2px solid var(--flag)
    }
    .cm-step small {position:absolute;top:4px;left:0;right:0;text-align:center;font:600 10px monospace;color:#bae1e2}
    .cm-step b {padding:2px 1px;border-radius:2px;background:#041423d9;margin-top:9px}
    .cm-step[aria-current=true] {box-shadow:inset 0 0 0 2px #fff2cd}
    .cm-step[aria-current=true] small {background:#fff2cd;color:#13242b;top:0;line-height:16px}
    .cm-step em {position:absolute;bottom:1px;font:bold 10px monospace;color:#fff5ba}
    .cm-step:hover {background:#245163}
    .cm-step:focus-visible {outline:2px dashed #fff;outline-offset:-5px}
    .cm-tuning {margin:5px 0}
    @container (min-width:350px) and (max-width:665px) {
      .cm-marina .cm-tuning>.cluster {grid-template-columns:repeat(2,minmax(0,1fr))}
    }
    .cm-tuning .channel:nth-child(n+3) {--accent:#ffd773;--light:#ffeaae}
    .cm-keel {display:flex;align-items:center;gap:8px;padding-top:6px}
    .cm-keel::before,.cm-keel::after {content:'';flex:1;border-bottom:3px double #77afad}
    @container (max-width:610px) {
      .cm-slips {grid-template-columns:repeat(2,minmax(0,1fr))}
      .cm-marina .cm-slips .channel:nth-child(n+3){order:3}
      .cm-slips .cm-wave:nth-child(n+3){order:4}
      .cm-lane {grid-template-columns:minmax(0,1fr)}
      .cm-tools strong {flex:1 1 auto}
    }
    @container (max-width:490px) {
      .cm-strip {--columns:var(--half)}
      .cm-now {grid-template-columns:repeat(3,minmax(0,1fr))}
      .cm-marina .cm-course>.cluster {grid-template-columns:repeat(2,minmax(0,1fr))}
      .cm-course .channel:first-child {grid-column:1/-1}
      .cm-course .channel:nth-child(n+2) {grid-row:1}
    }
    @container (max-width:235px) {
      .cm-now {grid-template-columns:repeat(2,minmax(0,1fr))}
      .cm-bay {grid-template-columns:minmax(0,1fr) auto}
      .cm-bay>svg {display:none}
      .cm-strip {--columns:var(--quarter)}
    }
    @media (forced-colors:active) {
      .cm-step {border:1px solid ButtonText}
      .cm-step[aria-current=true] {border:3px solid Highlight}
    }
  </style>
  <div class="cm-bay">
    <svg viewBox="0 0 132 67" aria-hidden="true">
      <circle cx="48" cy="32" r="29" fill="#ffd77d"/>
      <path fill="#ff9b75" d="M21 30H76L73 41H22ZM24 44H73L65 55H30Z"/>
      <path fill="#091e30" d="M1 52L12 46 25 47 42 41 66 52 85 48 101 53 130 52V58H1Z"/>
      <path fill="#ffefcd" d="M39 19H48L53 46H34Z"/>
      <path fill="#c94f3c" d="M37 29L49 24 50 31 36 36ZM35 41L51 35 52 42 42 46H34Z"/>
      <path fill="#0a2539" d="M35 12L43 5 52 12H49V18H52V21H35V18H38V12Z"/>
      <rect x="40" y="12" width="7" height="6" fill="#fffcd5"/>
      <path d="M50 14L115 3V22L50 16Z" fill="#ffe6a7" opacity=".26"/>
      <path d="M66 18q5 -3 9 2q2 -5 9 -4M79 27q4 -2 7 1q3 -4 7 -3"
        stroke="#0b2636" stroke-width="2" fill="none"/>
      <path d="M90 45L101 25V45ZM103 31L115 45H103Z" fill="#fff1c6"/>
      <path d="M86 47H120L114 53H92Z" fill="#ff9b75"/>
      <path d="M2 55H129M8 59H34M44 59H60M82 59H112M19 63H43M63 63H94"
        stroke-width="2" stroke="#78e8ce" stroke-linecap="round"/>
    </svg>
    ${p.name}${p.power}
  </div>
  ${p.inlet}${p.notice}${p.programs}
  <div class="cm-course">${p.dials('slices rate order')}</div>
  <div class="cm-slips">${p.dials('card0 card1 card2 card3')}${p.art}</div>
  <div class="cm-tuning">${p.dials('stretch pitch soften $level', 'dial')}</div>
  ${p.performance}${p.outlets}
  <div class="cm-keel">${p.brand}</div>
</section>`
