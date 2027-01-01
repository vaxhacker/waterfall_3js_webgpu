import { LitElement, html, svg, nothing, type TemplateResult } from 'lit'
import { registerPlacement } from '@waterfallmusic/sdk/guitar/placement'
import { keyed } from 'lit/directives/keyed.js'
import { modelMenu, presetMenu } from '@waterfallmusic/sdk/guitar/art'
import {
  fieldCapture,
  rigDesign,
  rigFields,
  rigOutput,
  rigOptions,
  rigPrograms,
  type RigEffect,
  type RigKey,
} from '@waterfallmusic/sdk/guitar/design'
import { captures } from '@waterfallmusic/sdk/guitar/captures'
import { companion } from '@waterfallmusic/sdk/guitar/cabinet'

const styles = html`<style>
:host { display: block; min-width: 0; width: 100%; }
.music-guitar {
  container-type: inline-size;
  display: block;
  min-width: 0;
  color-scheme: dark;
  * { box-sizing: border-box; min-width: 0; }
  .chassis {
    --light: #ffbf75;
    --metal: #543b2f;
    --gap: clamp(10px, 1.7cqi, 16px);
    --knob: clamp(54px, 9cqi, 78px);
    display: grid;
    gap: var(--gap);
    padding: var(--gap);
    border: 3px solid #141414;
    border-radius: 9px;
    background: repeating-linear-gradient(#ffffff05 0 1px, #0001 1px 3px),
      linear-gradient(165deg, var(--metal), #18191b 80%);
    box-shadow: inset 0 1px #fff4;
    color: #fff4e1;
    font: 600 13px/1.25 system-ui, sans-serif;
  }
  .Pedal { --light: #8defc8; --metal: #18504b; }
  .Cabinet { --light: #ffda92; --metal: #594337; }
  .plate {
    display: grid;
    position: relative;
    grid-template-columns: 1.15fr 1fr;
    place-items: center;
    min-height: 104px;
    padding: 8px 16px;
    border-radius: 6px;
    border: 2px solid #120f0d;
    background: repeating-linear-gradient(100deg, #0006 0 5px, #ffd4970a 5px 7px, #0002 7px 9px),
      radial-gradient(ellipse at 73% 90%, #9e491d55, transparent 56%), #1d1716;
    box-shadow: inset 0 3px 8px #000a, 0 1px 1px #fff4;
    color: var(--light);
  }
  .Cabinet .plate { background: repeating-linear-gradient(0deg, #dbad7128 0 1px, transparent 2px 4px),
    repeating-linear-gradient(90deg, #211b17 0 2px, #3f3227 2px 4px); }
  .Pedal .plate { background: radial-gradient(#c3faeb24 1px, transparent 1px) 0 0 / 8px 8px, #0a2423; }
  .plate::before, .plate::after {
    content: "";
    position: absolute;
    width: 9px;
    height: 9px;
    border-radius: 50%;
    background: linear-gradient(45deg, #968b7b, #ffedce 42%, #1d150d 43% 56%, #a7957b 57%, #403424);
    box-shadow: 0 1px 2px black;
    left: 6px;
  }
  .plate::after { left: auto; right: 6px; transform: rotate(104deg); }
  .plate svg { width: 100%; height: clamp(80px, 14cqi, 124px); display: block; }
  .legend { display: grid; justify-items: center; text-align: center; gap: 5px; text-shadow: 0 2px 4px #000; }
  .legend small, h4 { text-transform: uppercase; letter-spacing: .15em; font-size: 11px; }
  .legend strong { font: italic 800 clamp(24px, 5.8cqi, 54px)/1.04 Georgia, serif; letter-spacing: -.04em; color: #fff3d5; }
  .legend span { color: #eedfc6; font: 12px ui-monospace, monospace; }
  header, .row, .pair, .tail, .bank { display: grid; gap: var(--gap); align-items: end; }
  header { grid-template-columns: max-content minmax(0, 1fr); }
  .row { grid-template-columns: minmax(0,1fr) minmax(0,1fr) auto; }
  .pair { grid-template-columns: 1fr 1fr; }
  .response { display: flex; align-items: center; gap: var(--gap); }
  .response p { text-align: left; }
  .tail { grid-template-columns: 3fr 2fr; }
  h4 { display: flex; align-items: center; gap: 9px; color: var(--light); margin: 0 0 8px; }
  h4::before, h4::after { content: ""; height: 1px; background: currentColor; opacity: .36; flex: 1; }
  .models { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,175px),1fr)); align-items:end; gap:10px; }
  .models .picker {grid-template-columns:1fr;gap:4px;}
  .picker { display: grid; grid-template-columns: auto 1fr; align-items: center; gap: 8px; }
  face-picker { display:flex;width:100%;--desk-field-bg:#151c20;--desk-field-ink:#fff4df;--silver-ink:#fff6e1;--aqua:var(--light);--menu-picture-width:52px; }
  face-picker::part(trigger){border-color:#161210;min-height:49px}
  face-picker::part(trigger):is(:hover,:focus-visible,[aria-expanded=true]){border-color:var(--light);box-shadow:0 0 0 1px var(--light)}
  button {
    width: 100%; min-height: 38px;
    padding: 6px 9px;
    border: 1px solid #100f0e;
    border-radius: 5px;
    color: #fff4e1;
    font: 650 13px system-ui, sans-serif;
    cursor: pointer;
  }
  button {
    width: auto;
    flex: 1 0 auto;
    background: linear-gradient(#393b3d, #25272a);
    box-shadow: inset 0 1px #fff2, 0 2px 2px #08090999;
  }

  button:enabled:hover { border-color: var(--light); }
  button:disabled { opacity: .6; cursor: default; }
  button[aria-pressed=true] { background: var(--light); color: #171615; box-shadow: inset 0 -3px #40280880; }
  button[role=switch]::before {
    content: ""; display: inline-block; width: 8px; height: 8px; border-radius: 50%;
    background: #080909; box-shadow: 0 1px #fff3; margin-right: 8px;
  }
  button[aria-checked=true] { color: var(--light); border-color: var(--light); }
  button[aria-checked=true]::before { background: currentColor; box-shadow: 0 0 7px currentColor; }
  .bank { gap: 6px 0; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); }
  .dial { display: grid; justify-items: center; gap: 3px; text-align: center; }
  .dial + .dial { border-left: 1px solid #ffe6c829; }
  .dial > span { display: grid; place-items: center; min-height: 2.5em; text-wrap: balance; }
  .output { --light: #fff3da; }
  .pot {
    display: grid;
    position: relative;
    place-items: center;
    width: min(100%, var(--knob));
    aspect-ratio: 1;
    border-radius: 50%;
    background: conic-gradient(from -135deg, var(--light) var(--arc), #ffffff33 0 270deg, transparent 0);
  }
  .pot::before {
    content: "";
    position: absolute;
    inset: 2px;
    border-radius: 50%;
    background: repeating-conic-gradient(from -135deg, #fffb 0deg 1deg, transparent 1deg 13.5deg), #202325;
  }
  .pot i {
    position: absolute;
    inset: 10%;
    border-radius: 50%;
    border: 2px solid #141516;
    background: radial-gradient(circle at 50% 50%, #0002 51%, #fff2 65%, #0007 68%),
      conic-gradient(#3b4041, #768083, #2b2d30, #4a565b, #282c2e, #5e6264, #34373b, #8b8d8a, #3b4041);
    box-shadow: inset 0 1px 2px #fffa, 0 2px 4px #000b;
  }
  .pot i::after {
    content: "";
    position: absolute;
    left: 47%; top: 5%;
    width: 6%; height: 33%;
    background: var(--light);
    box-shadow: 0 1px 2px #000b;
    border-radius: 2px;
    transform-origin: 50% 136.36%;
    transform: rotate(calc(var(--arc) - 135deg));
  }
  input[type=range] {
    position: absolute; inset: 0; height: 100%; width: 100%;
    margin: 0; opacity: 0; cursor: grab; touch-action: pan-y;
  }
  input[type=range]:active { cursor: grabbing; }
  .value { display: flex; justify-content: center; align-items: baseline; color: var(--light); font: 650 12px ui-monospace, monospace; }
  input[type=number] {
    appearance: textfield; font: inherit; text-align: right;
    min-height: 30px; width: 5.6ch; background: transparent; color: inherit;
    border-radius: 3px; border: 1px solid transparent; padding: 0 2px;
  }
  input[type=number]::-webkit-inner-spin-button, input[type=number]::-webkit-outer-spin-button { appearance: none; margin: 0; }
  input[type=number]:hover, input[type=number]:focus { background: #101417; border-color: currentColor; }
  button:focus-visible, .pot:focus-within, input[type=number]:focus-visible {
    outline: 2px solid #fff; outline-offset: 2px;
  }
  p { margin: 0; font-size: 12px; font-weight: 450; color: #f5e4ce; text-align: center; text-wrap: balance; }
  @container (400px <= width < 780px) {
    .models.paired { grid-template-columns: repeat(2, minmax(0,1fr)); }
  }
  @container (400px <= width < 580px) {
    .models.vintage { grid-template-columns: repeat(2, minmax(0,1fr)); }
    .models.vintage > :last-child { grid-column: 1/-1; }
  }
  @container (width >= 580px) {
    .models.vintage { grid-template-columns: repeat(6, minmax(0,1fr)); }
    .models.vintage > * { grid-column: span 2; }
    .models.vintage > :nth-last-child(-n+2) { grid-column: span 3; }
  }
  @container (width < 760px) {
    .pair { grid-template-columns: 1fr; }
    .picker{grid-template-columns:1fr;gap:4px;}
    .row { grid-template-columns: 1fr auto; }
    .row > :first-child { grid-column: 1/-1; }
  }
  @container (width < 490px) {
    .tail { grid-template-columns: 1fr; }
    .response { display: grid; gap: 6px; }
    .response p { text-align: center; }
    .picker { grid-template-columns: 1fr; gap: 4px; }
    .plate { min-height: 85px; }
    .legend small { font-size: 9px; letter-spacing: .1em; }
    .legend span { font-size: 11px; }
    button { padding-inline: 5px; font-size: 12px; }
    face-picker { --menu-picture-width: 44px; }
    .dial { font-size: 12px; }
    .value { font-size: 11px; }
    .four { grid-template-columns: repeat(2, minmax(0,1fr)); }
    .four .dial:nth-child(odd) { border: 0; }
    .five { grid-template-columns: repeat(6, minmax(0,1fr)); }
    .five .dial { grid-column: span 2; }
    .five .dial:nth-child(n+4) { grid-column: span 3; }
    .five .dial:nth-child(4) { border: 0; }
  }
  @container (width < 340px) {
    .plate, .row { grid-template-columns: 1fr; }
    .plate svg { height: 67px; }
  }
  @media (pointer: coarse) { button { min-height: 44px; } }
  @media (forced-colors: active) {
    button[aria-pressed=true], button[aria-checked=true] { outline: 2px solid Highlight; }
    .pot i::after { forced-color-adjust: none; background: ButtonText; }
  }
}
</style>`

// The illustrations identify the selected hardware, even with audio stopped.
function valves(hot: number) {
  return svg`<defs>
    <linearGradient id="wg-glass">
      <stop stop-color="#ab9c80"/><stop offset=".13" stop-color="#493326"/><stop offset=".35" stop-color="#241c19"/>
      <stop offset=".74" stop-color="#120f10"/><stop offset="1" stop-color="#a49484"/>
    </linearGradient>
    <radialGradient id="wg-ember"><stop stop-color="#ffe088"/><stop offset=".36" stop-color="#ff7d28"/>
      <stop offset="1" stop-color="#f83c0a" stop-opacity="0"/></radialGradient>
  </defs>
  ${[40, 105, 170].map(
    (x, i) => svg`<g transform="translate(${x} 0)">
    <path d="M-22 80V23Q-22 15 -10 13L0 9L10 13Q22 15 22 23V80Z" fill="url(#wg-glass)" stroke="#d8c7a897"/>
    <path d="M-7 77V22M7 77V22" stroke="#98826b" stroke-width="3"/>
    <rect x="-15" y="26" width="30" height="38" rx="2" fill="#130f0e" stroke="#b38153"/>
    <path d="M-11 28V61H11V28M-4 28V61H4V28" fill="none" stroke="#564538" stroke-width="3"/>
    <g opacity=${hot}>
      <ellipse cy="65" rx="27" ry="19" fill="url(#wg-ember)"/>
      <ellipse cy="26" rx="20" ry="10" fill="url(#wg-ember)"/>
      <path d="M-3 65V27H3V65" fill="none" stroke="#ff8b3d" stroke-width="1.8"/>
    </g>
    <path d="M-19 26V55M16 18Q19 21 19 30" stroke="#fff4d599" stroke-width="2" stroke-linecap="round"/>
    <rect x="-23" y="76" width="46" height="9" rx="2" fill="url(#wg-glass)" stroke="#150f0d"/>
    <path d="M-21 78H21" stroke="#ddc3a6"/>
    <path d="M-13 85V90M-6 85V90M6 85V90M13 85V90" stroke="#c59961" stroke-width="3"/>
    <text y="50" text-anchor="middle" font-size="10" fill="#ffedcb">V${i + 1}</text>
  </g>`,
  )}`
}

function speakers(index: number, position: number, condenser: boolean, blend: number) {
  const cones =
    index < 2
      ? [[75, 48]]
      : index === 2
        ? [
            [46, 48],
            [106, 48],
          ]
        : [
            [53, 27],
            [97, 27],
            [53, 69],
            [97, 69],
          ]
  const r = [29, 36, 28, 20, 17][index]!
  function mic(x: number, y: number, angle: number, wide: boolean, strength: number) {
    return svg`<g opacity=${0.4 + 0.6 * strength} transform="translate(${x} ${y}) rotate(${angle})">
      <path d="M0 0H-26" stroke="currentColor" stroke-dasharray="3 3"/>
      <path d="M38 0H82" stroke="#c6b18e" stroke-width="3"/>
      <rect x="1" y=${wide ? -10 : -7} width=${wide ? 20 : 13} height=${wide ? 20 : 14} rx="5" fill="#e3d5b5" stroke="#08090a"/>
      <rect x=${wide ? 19 : 12} y="-6" width="25" height="12" rx="2" fill="#433b36" stroke="#fcdaa5"/>
      <path d="M5 -6V6M9 -6V6M18 0H32" stroke="#8b7863" stroke-width="2"/>
    </g>`
  }
  return svg`<defs><radialGradient id="wg-cone"><stop stop-color="#c1aa83"/><stop offset=".32" stop-color="#544237"/>
    <stop offset=".34" stop-color="#120f0c"/><stop offset=".76" stop-color="#695f50"/>
    <stop offset=".81" stop-color="#161617"/><stop offset=".9" stop-color="#635747"/><stop offset="1" stop-color="#171616"/>
    </radialGradient></defs>
    <rect x="12" y="3" width="127" height="90" rx="6" fill="#1f1b19" stroke="#ad895c" stroke-width="3"/>
    ${cones.map(([x, y]) => svg`<circle cx=${x} cy=${y} r=${r} fill="url(#wg-cone)" stroke="#a19074"/>`)}
    <path d="M21 12h3m103 0h3M21 84h3m103 0h3" stroke="#e0cba5" stroke-width="3"/>
    ${blend ? mic(121, 65, 19, !condenser, blend) : ''}
    ${mic(position === 2 ? 165 : 122, position === 1 ? 34 : 47, position === 1 ? -26 : 0, condenser, 1 - blend)}`
}

function clipping(type: number) {
  const path = [
    'M3 48Q19 20 39 19T77 48T115 77T153 48T191 19L207 25',
    'M3 48L16 20H63L92 76H138L168 20H207',
    'M3 48V14H73V70H89V80H151V14H207',
  ][type]
  return svg`<path d="M2 48H208M51 6V90M105 6V90M159 6V90" stroke="#8efdd64a"/>
    <path d="M3 48Q41 -31 77 48T153 48T227 48" fill="none" stroke="#c5fff0a3" stroke-dasharray="3 3"/>
    <path d=${path} fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>`
}

// The capture display is the selected primary impulse, at its original
// sample rate. Preserve narrow transients by drawing each column's extent.
const plots = new WeakMap<Int16Array, string>()
function impulse(samples: Int16Array) {
  let path = plots.get(samples)
  if (!path) {
    let peak = 1
    for (const x of samples) peak = Math.max(peak, Math.abs(x))
    path = ''
    for (let i = 0; i < 200; ++i) {
      let low = 0,
        high = 0
      for (
        let j = Math.floor((i * samples.length) / 200);
        j < Math.floor(((i + 1) * samples.length) / 200);
        ++j
      ) {
        low = Math.min(low, samples[j]!)
        high = Math.max(high, samples[j]!)
      }
      path += `M${5 + i} ${48 - (42 * high) / peak}V${48 - (42 * low) / peak}`
    }
    plots.set(samples, path)
  }
  return svg`<rect x="1" y="1" width="208" height="94" rx="4" fill="#17120e" stroke="#aa865b"/>
    <path d="M5 48H205M55 5V91M105 5V91M155 5V91" stroke="#ffdd954d"/>
    <path d=${path} stroke="currentColor" stroke-width="1.3"/>`
}

// A rotary range keeps its native keyboard behavior. Drag from the current
// value in either axis, accumulating small changes and respecting Shift
// even if the modifier changes in the middle of the gesture.
//
// Where a finger must also scroll past the dials, set touch-action: pan-y.
// A finger then has to move clearly sideways before it turns the dial, and
// only sideways movement counts. The browser scrolls for the rest.
const sideways = 8
interface Grab {
  id: number
  x: number
  y: number
  value: number
  travel: number
  scrolls: boolean
  waiting: boolean
  input: HTMLInputElement
  primary: boolean
}
class RotaryDrag {
  /** Wheel travel that has not yet made a whole step. */
  private spin = 0
  private grab?: Grab
  // A range also jumps to wherever a finger lands on its hidden track.
  private readonly holdStill = (event: Event) => {
    if (!event.isTrusted || !this.grab) return
    event.stopImmediatePropagation()
    this.grab.input.valueAsNumber = this.grab.value
  }

  private focus(grab: Grab) {
    // Another finger may turn its own dial without blurring a text editor.
    if (!grab.primary) return
    grab.input.focus({ preventScroll: true })
  }

  start(event: PointerEvent, value: number) {
    if (event.button !== 0 || event.ctrlKey) return
    event.preventDefault()
    if (this.grab && this.grab.id !== event.pointerId) return
    const target = event.currentTarget as HTMLInputElement
    const style = getComputedStyle(target)
    const scrolls = event.pointerType === 'touch' && style.touchAction === 'pan-y'
    const travel = Number(style.getPropertyValue('--dial-travel')) || 130
    target.setPointerCapture(event.pointerId)
    this.end()
    target.addEventListener('input', this.holdStill, true)
    this.grab = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      value,
      scrolls,
      travel,
      waiting: scrolls,
      input: target,
      primary: event.isPrimary !== false,
    }
    if (!scrolls) this.focus(this.grab)
  }

  move(event: PointerEvent) {
    const grab = this.grab
    if (!grab || grab.id !== event.pointerId) return
    const { input } = grab
    if (!input.isConnected || input.disabled) return
    // A plain click or a repeated coordinate must never round the reading.
    if (event.type === 'pointerup') {
      if (!Number.isFinite(event.clientX) || !Number.isFinite(event.clientY)) return
      if (event.clientX === grab.x && event.clientY === grab.y) return
    } else if (event.currentTarget !== input) return
    if (grab.waiting) {
      const across = Math.abs(event.clientX - grab.x)
      if (across < sideways || across < Math.abs(event.clientY - grab.y)) return
      grab.waiting = false
      grab.x += Math.sign(event.clientX - grab.x) * sideways
      this.focus(grab)
      if (this.grab !== grab) return
    }
    const min = Number(input.min),
      max = Number(input.max),
      step = Number(input.step)
    const delta = event.clientX - grab.x - (grab.scrolls ? 0 : event.clientY - grab.y)
    grab.x = event.clientX
    grab.y = event.clientY
    if (!delta) return
    const travel = event.shiftKey ? 880 : grab.travel
    grab.value = Math.min(max, Math.max(min, grab.value + (delta * (max - min)) / travel))
    // Let the input enforce its step, including ranges that start between
    // integer values. Use the same tune path as an arrow key.
    const next = min + Math.round((grab.value - min) / step) * step
    const previous = input.valueAsNumber
    input.valueAsNumber = Math.max(min, Math.min(max, next))
    if (input.valueAsNumber !== previous) input.dispatchEvent(new Event('input'))
  }

  end(event?: PointerEvent) {
    if (event && this.grab?.id !== event.pointerId) return
    this.grab?.input.removeEventListener('input', this.holdStill, true)
    delete this.grab
  }

  /** A wheel turns the control that has focus. Over any other control it
   * keeps scrolling the panel, so passing by never changes a value. */
  wheel(event: WheelEvent) {
    const input = event.currentTarget as HTMLInputElement
    const root = input.getRootNode() as Document | ShadowRoot
    // Browsers report a wheel turned with Shift as a sideways one.
    const travel = event.deltaY || event.deltaX
    if (root.activeElement !== input || event.ctrlKey || !travel) return
    event.preventDefault()
    const step = Number(input.step),
      range = Number(input.max) - Number(input.min)
    // One notch is a fiftieth of the range. A trackpad sends many small parts of one.
    this.spin -=
      (travel / (event.deltaMode ? 3 : 100)) * Math.max(step, range * (event.shiftKey ? 0.002 : 0.02))
    const steps = Math.trunc(this.spin / step)
    if (!steps) return
    this.spin -= steps * step
    const previous = input.valueAsNumber
    if (steps > 0) input.stepUp(steps)
    else input.stepDown(-steps)
    if (input.valueAsNumber !== previous) input.dispatchEvent(new Event('input'))
  }
}

// Preserve each gesture across the host's patch and playhead renders.
const hands = new WeakMap<HTMLInputElement, RotaryDrag>()
function hand(e: Event) {
  const input = e.currentTarget as HTMLInputElement
  let drag = hands.get(input)
  if (!drag) {
    drag = new RotaryDrag()
    hands.set(input, drag)
  }
  return drag
}

type Patch = Record<string, number>
type Choice = keyof typeof rigOptions
export function guitarFace(
  effect: RigEffect,
  patch: Patch,
  change: (values: Patch) => void,
  /** The titlebar around it shows the power and the presets. */
  titled = false,
  readPatch: () => Patch = () => patch,
): TemplateResult {
  const { controls, defaults, advice } = rigDesign
  const read = (k: RigKey) => patch[k] ?? defaults[k]
  // Several inputs can reach the rack before Lit draws the next patch.
  const current = (k: RigKey) => readPatch()[k] ?? defaults[k]
  const index = (k: Choice) => Math.round(read(k))
  const item = (k: Choice) => rigOptions[k][index(k)]
  const edit = (k: RigKey) => (value: number) => change({ [k]: value })
  const amp = effect === 'Amp'
  const cab = effect === 'Cabinet'
  const power = rigOutput[effect].bypass
  const bypassed = read(power) >= 0.5
  const circuit = index('audioAmpCircuit')
  const field = cab && index('audioCabCapture') === fieldCapture
  // Public template users can render the Cabinet without installing the full rack.
  if (field && typeof customElements !== 'undefined') registerPlacement(customElements)
  const pair = index('audioAmpPreamp') === 2
  const stock = !!circuit && !index('audioAmpPreamp')
  const direct = stock && index('audioAmpInput') === 1
  const stages = pair || stock
  const models = circuit && stages ? 'models vintage' : pair || circuit ? 'models paired' : 'models'
  const primary = captures[index('audioCabCapture') - 1]
  const programs: Record<string, Patch> = rigPrograms[effect]
  const names = Object.keys(programs)
  const chosen = names.find(name => {
    const program = programs[name]!
    return rigFields[effect].every(k => !(k in program) || read(k) === program[k])
  })
  const header = () => html`<header>
    <button type="button" role="switch" aria-checked=${!bypassed} aria-label=${effect}
      data-setting=${power} title=${advice[power]} @click=${() => edit(power)(Number(current(power) < 0.5))}>
      ${effect} · ${bypassed ? 'Off' : 'On'}
    </button>
    <div class="picker">Preset
      ${presetMenu(effect, chosen, name => {
        if (programs[name]) change({ ...programs[name] })
      })}
    </div>
  </header>`

  function plate() {
    const tube = rigOptions.audioAmpPower[index('audioAmpPower') || circuit]
    const name = amp
      ? item(circuit ? 'audioAmpCircuit' : 'audioAmpVoice')
      : cab
        ? (primary?.name.split(' · ')[0] ?? item('audioCabSpeaker'))
        : item('audioPedalType')
    const detail = amp
      ? [
          item('audioAmpValve'),
          pair ? (index('audioAmpValve2') ? item('audioAmpValve2') : item('audioAmpValve')) : '',
          circuit ? tube : 'Push-pull',
        ]
          .filter(Boolean)
          .join(' · ')
      : cab
        ? primary
          ? `${primary.name.split(' · ')[1]} · ${primary.rate / 1000} kHz`
          : field
            ? 'Field Recorder · stereo'
            : `${item('audioCabPosition')} · ${item('audioCabMic')}`
        : ['Feedback diodes', 'Shunt diodes', 'Biased gate'][index('audioPedalType')]
    return html`<div class="plate">
      <div class="legend"><small>${amp ? 'Valve amplifier' : cab ? (primary ? 'Measured impulse' : 'Speaker cabinet') : 'Drive pedal'}</small>
        <strong>${name}</strong><span>${detail}</span></div>
      <svg aria-hidden="true" viewBox="0 0 210 96">${
        amp
          ? valves(bypassed ? 0 : 0.55 + (0.45 * (read('audioAmpMaster') + 12)) / 36)
          : cab
            ? primary
              ? impulse(primary.samples)
              : speakers(
                  index('audioCabSpeaker'),
                  index('audioCabPosition'),
                  index('audioCabMic') === 1,
                  read('audioCabBlend') / 100,
                )
            : clipping(index('audioPedalType'))
      }</svg>
    </div>`
  }

  function picker(k: Exclude<Choice, 'audioCabSolo'>) {
    const label = controls[k][0]
    return html`<div class="picker" title=${advice[k]}>${label}
      ${modelMenu(k, index, edit(k))}
    </div>`
  }

  function toggle(k: RigKey) {
    const on = read(k) >= 0.5
    return html`<button type="button" role="switch" aria-checked=${on}
      data-setting=${k} title=${advice[k]} aria-description=${advice[k]}
      @click=${() => edit(k)(Number(current(k) < 0.5))}>${controls[k][0]}</button>`
  }

  function knob(k: RigKey) {
    const [label, min, max, step, unit] = controls[k]
    const value = read(k),
      set = edit(k)
    const tip =
      primary && k === 'audioCabBlend'
        ? 'Crossfade to the second measured cabinet and microphone.'
        : advice[k]
    return html`<div class="dial" data-setting=${k} title=${tip}>
      <span>${label}</span>
      <div class="pot" style=${'--arc:' + ((270 * (value - min)) / (max - min)) + 'deg'}>
        <i aria-hidden="true"></i>
        <input type="range" min=${min} max=${max} step=${step} .value=${String(value)}
          aria-label=${label} aria-description=${tip} aria-valuetext=${value + ' ' + unit}
          @pointerdown=${(e: PointerEvent) => hand(e).start(e, current(k))}
          @pointermove=${(e: PointerEvent) => hand(e).move(e)}
          @pointerup=${(e: PointerEvent) => hand(e).move(e)}
          @lostpointercapture=${(e: PointerEvent) => hand(e).end(e)}
          @wheel=${(e: WheelEvent) => hand(e).wheel(e)}
          @input=${(e: Event) => set((e.currentTarget as HTMLInputElement).valueAsNumber)}>
      </div>
      <div class="value"><input type="number" required aria-label=${label + ' value ' + unit}
        aria-description=${tip} min=${min} max=${max} step=${step} .value=${String(value)}
        @keydown=${(event: KeyboardEvent) => {
          if (event.key !== 'Enter' && event.key !== 'Escape') return
          event.stopPropagation()
          event.preventDefault()
          const field = event.currentTarget as HTMLInputElement
          if (event.key === 'Escape') field.value = String(current(k))
          field.blur()
        }}
        @change=${(event: Event) => {
          const field = event.currentTarget as HTMLInputElement
          const previous = current(k)
          if (!field.reportValidity()) field.value = String(previous)
          else if (field.valueAsNumber !== previous) set(field.valueAsNumber)
        }}>${unit}</div>
    </div>`
  }

  function group(title: string, ...keys: RigKey[]) {
    const bank = keys.length === 5 ? 'bank five' : keys.length === 4 ? 'bank four' : 'bank'
    return html`<div class=${title === 'Output' ? 'output' : nothing}><h4>${title}</h4>
      <div class=${bank} style=${`--n:${keys.length}`}>${keys.map(k => keyed(k, knob(k)))}</div></div>`
  }

  function banks() {
    if (amp)
      return html`
      <div class="row">${picker('audioAmpCircuit')}${circuit ? picker('audioAmpPower') : picker('audioAmpVoice')}${toggle('audioAmpMono')}</div>
      <div class=${models}>
        ${picker('audioAmpPreamp')}${picker('audioAmpValve')}${pair ? picker('audioAmpValve2') : nothing}
        ${stock ? picker('audioAmpInput') : nothing}${circuit ? picker('audioAmpOutputModel') : nothing}${picker('audioAmpQuality')}
      </div>
      <div class="pair">
        ${group(
          'Preamp',
          'audioAmpGrid',
          'audioAmpCathode',
          'audioAmpSag',
          'audioAmpFollow',
          ...(direct ? [] : ['audioAmpRecovery' as const]),
        )}
        ${group('Tone', 'audioAmpBass', 'audioAmpMid', 'audioAmpTreble', 'audioAmpPresence')}
      </div>
      <div class="tail">
        ${group(
          'Stages',
          ...(stages ? ['audioAmpCascade' as const] : []),
          'audioAmpMaster',
          ...(circuit ? ['audioAmpIron' as const] : []),
          'audioAmpLoad',
        )}
        ${group('Output', 'audioAmpTrim', 'audioAmpMix')}
      </div>`
    if (cab)
      return html`
      <div class="row">${picker('audioCabCapture')}${picker('audioCabSpeaker')}${toggle('audioCabMono')}</div>
      ${
        field
          ? html`<div class="response">${toggle('audioCabResponse')}<p>${read('audioCabResponse') >= 0.5 ? 'Tone follows mic angle, distance and level.' : 'Original mic response.'}</p></div>
            <music-mics .speaker=${item('audioCabSpeaker')} .patch=${patch} .change=${change}></music-mics>`
          : primary
            ? html`
       <div class="pair">${picker('audioCabSecond')}
        <p>Mic B · ${captures[index('audioCabSecond') ? index('audioCabSecond') - 1 : companion[index('audioCabCapture') - 1]!]!.name}. The recordings fix mic placement. Speaker controls Motion only.</p>
       </div>`
            : html`<div class="pair">${picker('audioCabMic')}${picker('audioCabPosition')}</div>`
      }
      <div class="tail">
        ${field ? group('Cabinet', 'audioCabMotion', 'audioCabRoom') : group('Cabinet', 'audioCabMotion', 'audioCabRoom', 'audioCabBlend', 'audioCabDelay')}
        ${group('Output', 'audioCabTrim', 'audioCabMix')}
      </div>`
    return html`
      <div class="row">${picker('audioPedalType')}${picker('audioPedalFreq')}${toggle('audioPedalSub')}</div>
      <div class="models">${picker('audioPedalValve')}${picker('audioPedalQuality')}</div>
      ${group(
        'Input',
        'audioPedalGain',
        'audioPedalFocus',
        'audioPedalWidth',
        'audioPedalDynamics',
        ...(index('audioPedalValve') ? ['audioPedalRecovery' as const] : []),
      )}
      <div class="tail">
        ${group('Tone', 'audioPedalBass', 'audioPedalMid', 'audioPedalTreble')}
        ${group('Output', 'audioPedalTrim', 'audioPedalMix')}
      </div>`
  }

  return html`<div class="music-guitar">${styles}
    <section class=${'chassis ' + effect} aria-label=${effect}>${titled ? nothing : header()}${field ? nothing : plate()}${banks()}</section>
  </div>`
}

// Isolate the physical controls from the surrounding rack's button and
// slider styles. Changing tracks reuses no state beyond the current drag.
class MusicGuitar extends LitElement {
  static override properties = {
    effect: {},
    patch: { attribute: false },
    readPatch: { attribute: false },
    change: { attribute: false },
    titled: { type: Boolean },
  }
  declare effect: RigEffect
  declare patch: Patch
  declare readPatch?: () => Patch
  declare change: (values: Patch) => void
  declare titled?: boolean
  protected override render() {
    if (!this.effect || !this.patch) return nothing
    return guitarFace(this.effect, this.patch, this.change, this.titled, this.readPatch ?? (() => this.patch))
  }
}
export function registerGuitar(registry: CustomElementRegistry = customElements) {
  registerPlacement(registry)
  if (!registry.get('music-guitar')) registry.define('music-guitar', MusicGuitar)
}
