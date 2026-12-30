import { html, svg } from 'lit'
import type { Draw, Face } from '@waterfallsim/studio/ui/constellation/types'
import type { Patch } from '@waterfallsim/studio/scene/constellation/types'
import {
  flight, flyLoop, hold, interval, knot, knotCount, octaves, sampleWave,
  period, pin, position, waveform, waveNames, type Point,
} from '@waterfallsim/studio/scene/constellation/windover'

const ink = '#16384a'
const cream = '#fff1ce'
const red = '#c94130'
const gold = '#ffc657'
const knots = Array.from({ length: knotCount }, (_, i) => i)
const px = (x: number) => 24 + 432 * x / 127
const py = (y: number) => 226 - 202 * y / 127

function steer(e: PointerEvent, change: Face['change']) {
  const pad = e.currentTarget as SVGSVGElement
  if (!e.isPrimary) return
  if (e.type === 'pointerdown') {
    if (e.button !== 0) return
    pad.setPointerCapture(e.pointerId)
    pad.focus({ preventScroll: true })
  } else if (!pad.hasPointerCapture(e.pointerId)) return
  const r = pad.getBoundingClientRect()
  if (!r.width || !r.height) return
  e.preventDefault()
  change(hold({
    x: ((e.clientX - r.left) * 480 / r.width - 24) * 127 / 432,
    y: (226 - (e.clientY - r.top) * 250 / r.height) * 127 / 202,
  }))
}

function keyboard(e: KeyboardEvent, point: Point, change: Face['change']) {
  const step = e.shiftKey ? 0.1 : 1
  const { x, y } = point
  let next: Point
  switch (e.key) {
    case 'ArrowUp': next = { x, y: y + step }; break
    case 'ArrowDown': next = { x, y: y - step }; break
    case 'ArrowRight': next = { x: x + step, y }; break
    case 'ArrowLeft': next = { x: x - step, y }; break
    case 'Home': next = { x: 0, y }; break
    case 'End': next = { x: 127, y }; break
    default: return
  }
  e.preventDefault()
  e.stopPropagation()
  change(hold(next))
}

type WaveInput = HTMLInputElement & { patchAtLoad: Patch }

async function loadWave(e: Event, change: Face['change']) {
  const input = e.currentTarget as WaveInput
  const patch = input.patchAtLoad
  const file = input.files?.[0]
  if (!file) return
  input.value = ''
  const status = input.parentElement!.querySelector<HTMLElement>('[role="status"]')!
  const button = input.parentElement!.querySelector('button')!
  button.disabled = true
  status.textContent = 'Reading waveform…'
  try {
    if (file.size > 8 * 1024 * 1024) throw Error('Choose a clip up to 8 MB.')
    const ctx = new OfflineAudioContext(1, 1, 44100)
    const decoded = await ctx.decodeAudioData(await file.arrayBuffer())
    const data = sampleWave(decoded)
    if (!input.isConnected) return
    if (patch !== input.patchAtLoad) {
      status.textContent = 'The patch changed. Load the file again to apply it.'
      return
    }
    status.textContent = ''
    change(data)
  } catch (error) {
    status.textContent = error instanceof Error && error.message.startsWith('Choose ')
      ? error.message : 'Could not read the clip. Try a short WAV file.'
  } finally {
    button.disabled = false
  }
}

function wheel(tick: number) {
  const angle = tick % 64 * 360 / 64
  return svg`<g transform="translate(73 130)">
    <path d="M-21 48L0 0L21 48Z" fill="none" stroke=${ink} stroke-width="4"/>
    <circle r="38" fill="none" stroke=${ink} stroke-width="2.2"/>
    <circle r="33" fill="none" stroke=${red} stroke-width="2.4"/>
    ${Array.from({ length: 12 }, (_, i) => svg`
      <g transform="rotate(${angle + i * 30})">
        <path d="M0 0V-38L16 -28" fill="none" stroke=${ink} stroke-width="1.2"/>
        <g transform="translate(0 -38) rotate(${-angle - i * 30})">
          <path d="M-4.5 0H4.5L3 6H-3Z" fill=${[gold, '#d45339', '#2794a1'][i % 3]} stroke=${ink}/>
          <path d="M-4.5 0L0 -4L4.5 0" stroke=${ink} fill=${cream}/>
        </g>
      </g>`)}
    <circle r="6" stroke=${ink} fill=${gold} stroke-width="2"/>
    <circle r="2" fill=${red}/>
  </g>`
}

const postcard = svg`
  <defs>
    <linearGradient id="kite-sky" x2="0" y2="1">
      <stop stop-color="#52aaa9"/><stop offset=".54" stop-color="#a8d9be"/>
      <stop offset="1" stop-color="#ffce8b"/>
    </linearGradient>
    <linearGradient id="kite-bay" x2="0" y2="1">
      <stop stop-color="#499c9c"/><stop offset="1" stop-color="#135870"/>
    </linearGradient>
    <pattern id="kite-dots" width="4" height="4" patternUnits="userSpaceOnUse">
      <circle cx="1" cy="1" r=".72" fill="#224054" opacity=".14"/>
      <circle cx="3" cy="3" r=".72" fill="#fff3ca" opacity=".22"/>
    </pattern>
  </defs>
  <path d="M0 0H480V176H0Z" fill="url(#kite-sky)"/>
  <path d="M0 19L141 75L66 0H109L141 75L162 0H198L141 75L318 0H403L141 75L480 47V66L141 75L480 116V145L141 75L343 176H265L141 75L177 176H127L141 75L0 167V138L141 75L0 53Z"
    fill="#ffedb7" opacity=".24"/>
  <circle cx="141" cy="75" r="34" fill="#ffdc82" stroke="#fff4cc" stroke-width="3"/>
  <path fill=${cream} d="M-2 47H21Q25 31 45 36Q60 9 86 37Q105 32 116 48H-2Z
    M82 94Q94 85 119 88Q129 78 145 87Q168 87 185 94Z
    M291 40Q310 34 334 35Q347 23 359 30Q381 3 400 30Q427 21 436 35Q465 35 480 40Z"/>
  <path stroke=${cream} stroke-width="2" opacity=".88" d="M27 54H134M14 61H52M124 100H210M264 46H369M399 45H473M314 51H344"/>
  <path fill="none" stroke=${ink} stroke-width="2.7" stroke-linecap="round"
    d="M185 60q10 -1 15 8q4 -11 19 -12M219 79q7 -1 11 5q3 -7 11 -8M393 85q8 -3 15 4q3 -9 15 -11"/>
  <path d="M0 175L0 146L57 157L139 145L183 164L234 169L320 153L348 154L388 142L480 142V176Z"
    fill="#679c8d" opacity=".86"/>
  <path d="M0 174H480V250H0Z" fill="url(#kite-bay)"/>
  <path fill="#ffdf93" opacity=".86" d="M115 176H172L158 179H123ZM128 182H187L148 186H118ZM149 190H179L152 193H131ZM108 197H165L149 201H121Z"/>
  ${Array.from({ length: 30 }, (_, i) => svg`<path d="M${(i * 61) % 461} ${179 + (i * 23) % 69}h${9 + i % 6 * 4}"
    stroke=${i % 3 ? '#a8e4c8' : '#ecb572'} opacity=".7" stroke-width=${1 + i % 2}/>`)}
  <path d="M374 172L398 159L433 157L449 147L473 151L480 144V181H357Z" fill="#245060"/>
  <path d="M411 160L417 112H431L438 160Z" fill=${cream} stroke=${ink} stroke-width="2"/>
  <path d="M416 123H432L434 137H414Z" fill=${red}/>
  <path d="M413 113H435M418 111V99H430V111" stroke=${ink} stroke-width="3" fill=${gold}/>
  <path d="M412 99L424 90L436 99Z" stroke=${ink} stroke-width="2" fill=${red}/>
  <path d="M423 160V150H427V160M422 117V121H426V117" fill=${ink}/>
  <g transform="translate(302 184)">
    <path d="M-21 0H20L13 6H-14Z" fill=${ink}/>
    <path d="M-3 -4V-37L-18 -4ZM0 -4V-31Q12 -19 16 -4Z" fill=${cream}/>
    <path d="M0 -37H12L0 -33Z" fill=${red}/>
  </g>`

const boardwalk = svg`
  <g stroke=${ink} fill=${cream} stroke-width="2">
    <path d="M0 172H136V179H0Z"/>
    <path d="M13 179V203M45 179V199M77 179V197M109 179V193M131 179V189" stroke-width="5"/>
    <path d="M13 179L45 199V179L77 197V179L109 193V179L131 189V179" fill="none"/>
    <path d="M4 172V146H45V172M97 172V157H130V172"/>
    <path d="M0 146L24 130L49 146ZM92 157L113 144L134 157Z" fill=${red}/>
    <path d="M14 172V153H32V172M106 172V164H121V172" fill=${ink}/>
    <path d="M23 130V109M113 144V126M147 197V153" fill="none"/>
    <path d="M23 109l23 5l-23 5ZM113 126l18 4l-18 4ZM147 153l20 5l-20 5Z" fill=${red}/>
    <path d="M0 207L162 193L219 250H0Z" fill="#af6846"/>
    ${Array.from({ length: 10 }, (_, i) => svg`<path d="M${i * 18} ${207 - i * 1.5}L${i * 28 - 32} 252"/>`)}
    <path d="M0 195L161 184M0 199L161 188" fill="none" stroke-width="3"/>
    <path d="M16 188V211M54 186V207M91 183V202M127 181V199M159 178V196" stroke-width="5"/>
    <path d="M0 194L161 183" stroke=${cream}/>
  </g>
  <path d="M0 0H480V250H0Z" fill="url(#kite-dots)"/>`

function kite(point: Point, tick: number) {
  const x = px(point.x)
  const y = py(point.y)
  const breeze = Math.sin(tick * Math.PI / 4)
  const line = `M159 179Q${(159 + x) / 2 + 24} ${(179 + y) / 2 + 54} ${x} ${y}`
  return svg`
    <path d=${line} stroke=${cream} stroke-width="3" fill="none"/>
    <path d=${line} stroke=${ink} stroke-width="1.5" fill="none"/>
    <path d="M${x} 7V243M7 ${y}H473" stroke=${cream} stroke-width="2.5" fill="none" opacity=".8"/>
    <path d="M${x} 7V243M7 ${y}H473" stroke=${ink} stroke-width="1" fill="none"/>
    <g transform="translate(${x} ${y}) rotate(${15 + 6 * breeze})">
      <path d="M0 22q13 5 1 14t${4 * breeze} 23" fill="none" stroke=${ink} stroke-width="1.7"/>
      <path d="M-4 22L11 33L12 23L-5 31ZM-13 37L3 48V38L-12 46Z" fill=${red} stroke=${ink}/>
      <path d="M0 -21L18 0L0 24L-18 0Z" fill=${cream} stroke=${cream} stroke-width="6"/>
      <path d="M0 -21L18 0H0L0 24L-18 0H0Z" fill=${red}/>
      <path d="M0 -21L18 0L0 24L-18 0ZM0 -21V24M-18 0H18" stroke=${ink} stroke-width="2" fill="none"/>
      <circle r="4.4" fill=${cream} stroke=${ink} stroke-width="2"/>
    </g>`
}

function playingArea(state: Face, point: Point) {
  const { change, patch: p, tick } = state
  const coords = knots.map(i => {
    const v = p.loop ? flight(p, i * period(p) / knotCount) : knot(p, i)
    return { x: px(v.x), y: py(v.y) }
  })
  const span = octaves[p.scale!]!
  const lines = span <= 2 ? 8 : span === 4 ? 8 : 10
  const route = coords.map(({ x, y }) => x + ',' + y).join(' ')
  const selected = coords[p.slot!]!
  return html`
    <svg viewBox="0 0 480 250" tabindex="0" role="group" aria-roledescription="two-axis pad"
      aria-label="Kite. Up raises pitch, right increases swell. Shift with arrows for fine control. Home mutes and End gives full swell."
      style="width:100%;display:block;cursor:crosshair;touch-action:none;user-select:none;outline-offset:-4px"
      @pointerdown=${(e: PointerEvent) => steer(e, change)}
      @pointermove=${(e: PointerEvent) => steer(e, change)}
      @keydown=${(e: KeyboardEvent) => keyboard(e, point, change)}>
      ${postcard}${wheel(tick)}${boardwalk}
      <g fill="none" stroke=${ink}>
        <rect x="24" y="24" width="432" height="202" opacity=".5"/>
        ${Array.from({ length: 11 }, (_, i) => svg`
          <path d="M${24 + i * 43.2} 24V226" opacity=".35"/>
          <path d="M${24 + i * 43.2} 17v7M${24 + i * 43.2} 226v7" stroke-width="2"/>`)}
        ${Array.from({ length: lines + 1 }, (_, i) => svg`
          <path d="M24 ${24 + i * 202 / lines}H456" opacity=${i === lines / 2 ? 0.58 : 0.35}/>
          <path d="M17 ${24 + i * 202 / lines}h7M456 ${24 + i * 202 / lines}h7" stroke-width="2"/>`)}
      </g>
      <polygon points=${route} stroke=${cream} stroke-width="4" fill="none" opacity=".85"/>
      <polygon points=${route} stroke=${ink} stroke-width="2" stroke-dasharray="3 4" fill="none"/>
      ${coords.map(({ x, y }) => svg`<circle cx=${x} cy=${y} r="3.7" fill=${cream} stroke=${ink} stroke-width="1.9"/>`)}
      ${kite(point, tick)}
      <g transform="translate(${selected.x} ${selected.y})" stroke-linecap="round">
        <path d="M0 0h.01" vector-effect="non-scaling-stroke" stroke=${cream} stroke-width="15"/>
        <path d="M0 0h.01" vector-effect="non-scaling-stroke" stroke=${ink} stroke-width="13"/>
        <path d="M0 0h.01" vector-effect="non-scaling-stroke" stroke=${gold} stroke-width="8"/>
      </g>
      <rect x="1.5" y="1.5" width="477" height="247" stroke=${ink} fill="none" stroke-width="3"/>
    </svg>`
}

function waveStrip({ patch: p, change }: Face) {
  const trace = waveform(p).map((v, i) => i + ',' + (18 - 14 * v)).join(' ')
  return html`
    <div style="display:grid;grid-template-columns:minmax(40px,1fr) auto auto;gap:6px;align-items:center;background:${ink};padding:6px">
      <svg viewBox="0 0 127 36" preserveAspectRatio="none" role="img"
        aria-label=${waveNames[p.wave!] + ' waveform'}
        style="display:block;width:100%;height:32px;background:#092737;border-radius:4px;box-shadow:0 1px #ffffff58">
        <path d="M0 18H127M32 0V36M64 0V36M96 0V36" stroke="#85bfaa" opacity=".32"/>
        <polyline points=${trace} stroke="#ffd387" fill="none" stroke-width="2" vector-effect="non-scaling-stroke"/>
      </svg>
      <select aria-label="Waveform" style="font-weight:700;background:${cream};color:${ink};font-size:12px;padding:3px"
        @change=${(e: Event) => change({ wave: Number((e.currentTarget as HTMLSelectElement).value) })}>
        ${waveNames.map((name, i) => html`<option value=${i} ?disabled=${i === 3 && !p.loaded} ?selected=${p.wave === i}>${name}</option>`)}
      </select>
      <button type="button" style="background:${red};color:white;font:bold 12px system-ui;padding:4px 8px;border-color:#ffb78a"
        title="Use one cycle from the first five seconds of a local sound, up to 8 MB"
        @click=${(e: Event) => (e.currentTarget as HTMLElement).parentElement!.querySelector('input')!.click()}>Load wave</button>
      <input hidden type="file" accept="audio/*" .patchAtLoad=${p}
        @change=${(e: Event) => loadWave(e, change)}>
      <div role="status" style="grid-column:1/-1;font-size:12px;color:${cream};margin-bottom:-6px"></div>
      ${p.loaded ? html`<small style="grid-column:1/-1;color:${cream}">One cycle stored. A new program or reset clears it.</small>` : null}
    </div>`
}

export const face: Draw = state => {
  const { patch: p, change, tick } = state
  const point = position(p, tick)
  const semitones = interval(p, point.y)
  const text = (semitones >= 0 ? '+' : '') + semitones.toFixed(1)
  const button = 'font:bold 12px system-ui;padding:5px 6px;color:#fff8df;border:1px solid #173046;box-shadow:0 2px 0 #092737,inset 0 1px #ffffff47;'
  return html`
    <section style="border-radius:6px;padding:5px;background:repeating-linear-gradient(125deg,#bd4634 0 10px,#ffedc5 10px 17px,#266676 17px 27px,#ffedc5 27px 34px);box-shadow:inset 0 1px 2px #fff9">
      <div style="padding:5px;background:${cream};box-shadow:0 0 0 1px #173a4a85">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:3px;flex-wrap:wrap;background:${ink};color:${cream};font:bold clamp(11px,2.9cqw,14px) monospace;padding:6px 7px">
          <span>Pitch <b style="color:${gold}">${text} st</b></span>
          <span>Swell <b style="color:${gold}">${Math.round(point.x / 127 * 100)}%</b></span>
        </div>
        ${playingArea(state, point)}
        <div style="display:grid;grid-template-columns:1fr auto auto;gap:5px;align-items:center;padding:6px 0 8px">
          <button type="button" style="${button}background:#aa3728"
            title=${p.loop ? 'Freeze at the current position' : 'Return the wheels to centre and follow the eight knots'}
            @click=${() => change(p.loop ? hold(point) : flyLoop())}>${p.loop ? 'Hold kite' : 'Fly loop'}</button>
          <select aria-label="Recall knot and hold kite" title="Recall knot and hold kite"
            style="background:#f8da96;color:${ink};border-color:${ink};padding:3px;font:bold 12px system-ui"
            @change=${(e: Event) => {
              const slot = Number((e.currentTarget as HTMLSelectElement).value)
              change({ ...hold(knot(p, slot)), slot })
            }}>
            ${knots.map(i => html`<option value=${i} ?selected=${p.slot === i}>Knot ${i + 1}</option>`)}
          </select>
          <button type="button" title="Store the current pitch and swell here, then select the next knot"
            style="${button}background:${ink}" @click=${() => change(pin(p.slot!, point))}>Pin here</button>
        </div>
        ${waveStrip(state)}
      </div>
    </section>`
}
