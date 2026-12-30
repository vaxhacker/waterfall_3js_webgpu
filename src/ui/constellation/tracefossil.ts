import { focusedKey } from '@waterfallsim/sdk/input/focus'
import { html, svg } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { AsyncDirective, directive } from 'lit/async-directive.js'
import { rangeInput } from '@waterfallsim/sdk/controls'
import type { Draw, Face } from '@waterfallsim/studio/ui/constellation/types'
import type { Patch } from '@waterfallsim/studio/scene/constellation/types'
import {
  address, fragment, frames, imprint, listen, periods, position, resize, retime, source, steps, valueAt, waves,
} from '@waterfallsim/studio/scene/constellation/tracefossil'

const gold = '#ffd28d'
const foam = '#a4eedb'
const ink = '#192726'
const cream = '#fff0c9'
const rail = 'display:flex;align-items:center;gap:6px;flex-wrap:wrap'
const meter = 'font:600 clamp(11px,2.4cqw,13px) ui-monospace,monospace'
const switchStyle = 'min-height:36px;padding:4px 6px;font:700 12px system-ui;border-radius:5px;border:1px solid #181e19;'
  + 'box-shadow:inset 0 1px #fffc,inset 0 -3px #33241540,0 2px 2px #0007;outline-offset:-3px;'
const shell = switchStyle + 'color:#152523;background:linear-gradient(#fff4d1,#dfb980);color-scheme:light'
const coral = switchStyle + 'color:#2c1b16;background:linear-gradient(#ffbf8b,#f77b53)'
const jade = switchStyle + 'color:#10221f;background:linear-gradient(#b3fced,#69beaf)'
const percent = (u: number) => Math.round(100 * u) + '%'
const coord = (n: number) => n.toFixed(2)
const bound = (v: number, max: number) => Math.max(0, Math.min(max, Math.round(v)))

/** The only live buffer reference belongs to this mounted button. Snapshot
 * synchronously on press, so future analyser writes cannot change the imprint. */
class Capture extends AsyncDirective {
  private arrived = 0
  private patch: Patch | undefined
  private window: Float32Array | undefined
  private subscription: AbortController | undefined

  private connect() {
    const controller = new AbortController()
    this.subscription = controller
    listen((patch, samples) => {
      if (patch === this.patch) {
        this.arrived = performance.now()
        this.window = samples
      }
    }, controller.signal)
  }

  protected override disconnected() {
    this.subscription?.abort()
    this.subscription = undefined
    this.window = undefined
  }

  protected override reconnected() {
    this.connect()
  }

  render({ patch, change }: Face) {
    if (this.isConnected && !this.subscription) this.connect()
    if (this.patch !== patch) this.window = undefined
    this.patch = patch
    const capture = (e: Event) => {
      const message = statusLine(e)
      if (!this.window || performance.now() - this.arrived > 300) {
        message.textContent = 'No live strip signal'
        return
      }
      try {
        change(imprint(this.window))
        message.textContent = ''
      } catch {
        message.textContent = 'Silent input. Imprint unchanged.'
      }
    }
    return html`<button type="button" style=${coral} title="Capture the input strip during mapped playback"
      @click=${capture}><span aria-hidden="true" style="color:#882914">●</span> Capture strip</button>`
  }
}
const captureButton = directive(Capture)

function statusLine(e: Event) {
  return (e.currentTarget as HTMLElement).closest('section')!.querySelector<HTMLElement>('[role="status"]')!
}

type Picker = HTMLInputElement & { ownerPatch: Patch }
async function readFile(e: Event, file: File | undefined, { change, patch }: Face) {
  if (!file) return
  const picker = (e.currentTarget as HTMLElement).closest('section')!.querySelector<Picker>('input[type=file]')!
  if (picker.disabled) return
  picker.value = ''
  const message = statusLine(e)
  if (!/\.wav$/i.test(file.name) || file.size > 8 * 1024 * 1024) {
    message.textContent = 'WAV only, up to 8 MB.'
    return
  }
  picker.disabled = true
  message.textContent = 'Reading WAV…'
  try {
    const ctx = new OfflineAudioContext(1, 1, 48000)
    const clip = await ctx.decodeAudioData(await file.arrayBuffer())
    if (!picker.isConnected) return
    if (picker.ownerPatch !== patch) {
      message.textContent = 'Patch changed. WAV discarded.'
      return
    }
    // Mix every channel, as Capture strip does.
    const mono = new Float32Array(clip.length)
    for (let c = 0; c < clip.numberOfChannels; c++) {
      const channel = clip.getChannelData(c)
      for (let i = 0; i < mono.length; i++) mono[i]! += channel[i]! / clip.numberOfChannels
    }
    change(imprint(mono))
    message.textContent = ''
  } catch {
    message.textContent = 'Silent or unreadable WAV. Imprint unchanged.'
  } finally {
    picker.disabled = false
  }
}

function move(e: PointerEvent) {
  const panel = e.currentTarget as SVGSVGElement
  if (!e.isPrimary) return
  if (e.type === 'pointerdown') {
    if (e.button !== 0) return
    panel.focus({ preventScroll: true })
    panel.setPointerCapture(e.pointerId)
  } else if (!panel.hasPointerCapture(e.pointerId)) return
  const r = panel.getBoundingClientRect()
  if (r.width && r.height) return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }
}

function shift(e: KeyboardEvent, value: number, max: number, set: (n: number) => void) {
  const delta = e.shiftKey ? 10 : 1
  switch (e.key) {
    case 'ArrowUp': case 'ArrowRight': value += delta; break
    case 'ArrowDown': case 'ArrowLeft': value -= delta; break
    case 'PageUp': value += Math.ceil(max / 8); break
    case 'PageDown': value -= Math.ceil(max / 8); break
    case 'Home': value = 0; break
    case 'End': value = max; break
    default: return
  }
  e.preventDefault()
  e.stopPropagation()
  set(bound(value, max))
}

// Brass pickup, shell inlay and a tide of concentric cut grooves.
const platter = svg`
  <defs>
    <linearGradient id="fr-brass" x1="0" y1="0" x2=".7" y2="1">
      <stop stop-color="#eeb965"/><stop offset=".23" stop-color="#fff9d4"/>
      <stop offset=".34" stop-color="#b9763a"/><stop offset=".53" stop-color="#fff7c0"/>
      <stop offset=".8" stop-color="#a06533"/><stop offset="1" stop-color="#e6b777"/>
    </linearGradient>
    <radialGradient id="fr-shell" cx=".36" cy=".25" r=".82">
      <stop stop-color="#ffd687"/><stop offset=".54" stop-color="#f88d56"/>
      <stop offset="1" stop-color="#9a3b25"/>
    </radialGradient>
    <linearGradient id="fr-wax" x1=".22" y1="0" x2=".7" y2="1">
      <stop stop-color="#0c1013"/><stop offset=".4" stop-color="#243434"/>
      <stop offset=".52" stop-color="#091014"/><stop offset="1" stop-color="#192829"/>
    </linearGradient>
  </defs>
  <circle cy="3" r="94" fill="#000" opacity=".62"/>
  <circle r="94" fill="url(#fr-brass)" stroke="#251e14" stroke-width="2"/>
  <circle r="90" fill="url(#fr-wax)" stroke="#090e12" stroke-width="2"/>
  <path d="M0 0L-87 -22A90 90 0 0 1 -66 -61ZM0 0L84 32A90 90 0 0 1 58 69Z"
    fill="#b2ece1" opacity=".11"/>
  <path d="M0 0L-79 -42L-74 -51ZM0 0L75 50L67 60Z" fill="#fffbdf" opacity=".12"/>
  ${Array.from({ length: 19 }, (_, i) => svg`<circle r=${41 + i * 2.5} fill="none"
    stroke=${i % 5 === 0 ? '#dfc590' : '#78b6af'} opacity=${i % 5 === 0 ? .42 : .26} stroke-width=".86"/>`)}`

const ammonite = svg`
  <circle r="38" fill="url(#fr-shell)" stroke="#060b0e" stroke-width="3"/>
  <circle r="34" stroke="#802f23" fill="none" stroke-dasharray="1 2" stroke-width="2"/>
  <g stroke="#622d21" stroke-linecap="round">
    <path fill="#ffdda2" stroke-width="1.7" d="M-20 24C-39 6-23-25-1-26C25-28 33 5 15 17C1 27-18 15-13-1C-10-14 9-15 11-2Q12 6 3 9Q-1 11-3 6Q4 3 2-2Q-6-4-6 4C-4 20 20 11 16-4C9-27-23-14-17 6L-7 16Z"/>
    <path fill="none" stroke-width="1.5" d="M-27 10Q-20 12-16 9M-27 3Q-23 5-18 3M-25-5Q-22-1-17-2M-21-12Q-20-8-15-6M-15-19Q-15-14-11-10M-9-23Q-10-17-6-12M-1-25Q-4-17-1-13M7-25Q3-20 4-13M14-22Q10-18 9-11M20-17Q14-15 13-8M24-10Q19-11 16-5M25-3Q21-5 17-1M24 5Q21 1 17 2M21 11Q20 7 15 6M16 16Q15 11 12 10M10 19Q10 14 7 12M3 20L3 13M-4 18L-2 11M-10 13L-5 8"/>
  </g>
  <circle r="5" fill="url(#fr-brass)" stroke="#361c18" stroke-width="1.7"/>
  <circle r="2" fill="#1e2929"/>
  <path d="M-4-88L0-80L4-88Z" fill=${gold}/>`

function record({ patch, tick, change }: Face, phase: number) {
  const set = (at: number) => change(retime(patch, tick, {}, at))
  const scrub = (e: PointerEvent) => {
    const point = move(e)
    if (!point || Math.hypot(point.x - .5, point.y - .5) < .09) return
    set((1.25 + Math.atan2(point.y - .5, point.x - .5) / (2 * Math.PI)) % 1)
  }
  // One key press stores n / 360, which can read back just below n.
  const degree = Math.floor(phase * 360 + 1e-6) % 360
  return html`<svg viewBox="-102 -102 204 204" tabindex="0" role="slider" aria-label="Record position"
    aria-valuemin="0" aria-valuemax="359" aria-valuenow=${degree} aria-valuetext=${percent(phase)}
    @pointerdown=${scrub} @pointermove=${scrub}
    @keydown=${focusedKey((e: KeyboardEvent) => shift(e, degree, 359, n => set(n / 360)))}
    style="width:100%;display:block;cursor:grab;touch-action:none;user-select:none;outline-offset:-3px;border-radius:50%">
    ${platter}
    <g transform="rotate(${phase * 360})">${ammonite}</g>
    <circle cx="78" cy="-72" r="18" fill="#101719" stroke="#0c1111" stroke-width="3"/>
    <circle cx="78" cy="-72" r="16" fill="url(#fr-brass)" stroke="#604628" stroke-width="1.4"/>
    <circle cx="78" cy="-72" r="10" fill=${ink} stroke="#5f422c" stroke-width="2"/>
    <g fill="none" stroke-linejoin="round" stroke-linecap="round">
      <path d="M80-82L73-18L49 33" stroke="#060a0a" stroke-width="13"/>
      <path d="M80-84L73-20L49 31" stroke="url(#fr-brass)" stroke-width="9"/>
      <path d="M78-86L71-21L48 29" stroke="#fff7d8" stroke-width="2"/>
    </g>
    <g transform="translate(50 31) rotate(25)">
      <rect x="-9" y="-10" width="18" height="27" fill="#171717" rx="2"/>
      <rect x="-7" y="-9" width="14" height="17" fill="url(#fr-shell)" rx="2"/>
      <path d="M-5-5H5M-5-1H5" stroke="#713119" stroke-width="2"/>
      <circle cy="13" r="2" fill=${foam}/>
    </g>
  </svg>`
}

const y = (v: number) => coord(94 - 88 * v)
const firstLane = (targets: Face['targets']) => targets.findIndex(v => v.name !== 'Unassigned')

function trace(p: Patch, lane: number, base: number) {
  const out = (u: number) => valueAt(p, u, lane, base)
  const count = steps[p.steps!]!
  const points = count || 192
  let path = ''
  for (let i = 0; i < points; i++) {
    const x = coord(i * 256 / points)
    const h = y(out(count ? (i + .5) / points : i / points))
    path += (i ? 'L' : 'M') + x + ' ' + h
    if (count) path += 'H' + coord((i + 1) * 256 / points)
  }
  if (!count) path += 'L256 ' + y(out(1 - 1e-8))
  return svg`<path d="M0 ${y(p.relative ? base : .5)}H256" stroke=${foam} opacity=".65" stroke-dasharray="3 3"/>
      <path d="${path}V${y(p.relative ? base : .5)}H0Z" fill=${gold} opacity=".13"/>
      <path d=${path} stroke=${gold} stroke-width="5" opacity=".15" fill="none" vector-effect="non-scaling-stroke"/>
      <path d=${path} stroke=${gold} stroke-width="2" fill="none" vector-effect="non-scaling-stroke"/>`
}

function monitor({ patch: p, targets }: Face, phase: number) {
  const assigned = firstLane(targets)
  const lane = Math.max(0, assigned)
  const base = assigned < 0 ? .5 : targets[lane]!.value
  const value = valueAt(p, phase, lane, base)
  const stroke = phase * 256
  return html`<div style="background:linear-gradient(145deg,#172d2a,#061d1d);border:1px solid #bc9966;border-radius:6px;
    min-width:0;box-shadow:inset 0 3px 6px #000b,0 1px #ffe6a98f;padding:8px;display:grid;gap:6px">
    <div style="${rail};justify-content:space-between;${meter};color:${foam}">
      <span>${assigned >= 0 ? 'OUT ' + (lane + 1) : 'LOOP'}</span>
      <span style="color:${gold}">${percent(value)}</span>
    </div>
    <svg viewBox="0 0 256 100" preserveAspectRatio="none" role="img" aria-label="Modulation curve"
      style="display:block;width:100%;height:clamp(59px,17cqw,118px);overflow:visible">
      <path d="M0 6H256M0 28H256M0 72H256M0 94H256M32 6V94M64 6V94M96 6V94M128 6V94M160 6V94M192 6V94M224 6V94"
        fill="none" stroke="#98d0ae" opacity=".25"/>
      ${guard([p, lane, base], () => trace(p, lane, base))}
      <path d="M${stroke} 0V100" stroke=${foam} stroke-width="1.4" vector-effect="non-scaling-stroke"/>
      <circle cx=${stroke} cy=${y(value)} r="4" stroke=${ink} fill=${foam} stroke-width="1.3"/>
    </svg>
  </div>`
}

function waveform(p: Patch) {
  // Render the signed extrema in temporal order to keep single-sample clicks visible.
  let line = ''
  for (let i = 0; i < frames; i += 4) {
    let low = i, high = i
    for (let j = i + 1; j < i + 4; j++) {
      if (source(p, j) < source(p, low)) low = j
      if (source(p, j) > source(p, high)) high = j
    }
    for (const j of [Math.min(low, high), Math.max(low, high)]) {
      line += (line ? 'L' : 'M') + j / 4 + ' ' + coord(36 - 29 * source(p, j))
    }
  }
  return line
}

function overview({ patch: p, change, targets }: Face, phase: number) {
  const { start, length } = fragment(p)
  const max = frames - length
  const set = (sample: number) => change({ start: bound(sample, max) })
  const scroll = (e: PointerEvent) => {
    const point = move(e)
    if (point) set(point.x * frames - length / 2)
  }
  const width = length / 4
  const x = start / 4
  const head = x + width * address(p, phase, Math.max(0, firstLane(targets)))
  return html`<svg viewBox="0 0 512 72" role="slider" aria-label="Fragment start" tabindex=${max ? 0 : -1}
    aria-valuemin="0" aria-valuemax=${max} aria-valuenow=${start} aria-disabled=${!max}
    aria-description=${max ? 'Move the fragment across the recording' : 'Full recording selected at minimum zoom'}
    aria-valuetext=${'Sample ' + (start + 1) + ' through ' + (start + length)}
    preserveAspectRatio="none" style="display:block;width:100%;height:clamp(48px,13cqw,75px);background:#132a2a;
      touch-action:${max ? 'none' : 'auto'};cursor:${max ? 'ew-resize' : 'default'};border:1px solid #ba985e;border-radius:4px;user-select:none"
    @pointerdown=${max ? scroll : null} @pointermove=${max ? scroll : null}
    @keydown=${focusedKey((e: KeyboardEvent) => shift(e, start, max, set))}>
    <defs>
      <path id="fr-trace" d=${guard([p], () => waveform(p))} fill="none" vector-effect="non-scaling-stroke"/>
      <clipPath id="fr-cut"><rect x=${x} y="0" width=${width} height="72"/></clipPath></defs>
    <path d="M0 36H512M64 0V72M128 0V72M192 0V72M256 0V72M320 0V72M384 0V72M448 0V72"
      stroke=${foam} opacity=".25" fill="none"/>
    <use href="#fr-trace" stroke="#72b0a6" stroke-width="1.5" vector-effect="non-scaling-stroke"/>
    <rect x=${x} width=${width} height="72" fill="#d4994a" opacity=".24"/>
    <use href="#fr-trace" clip-path="url(#fr-cut)" stroke=${gold} stroke-width="1.8" vector-effect="non-scaling-stroke"/>
    <rect x=${x} y="1.5" width=${width} height="69" fill="none" stroke=${gold} stroke-width="2.8"/>
    <path d="M${head} 0V72" stroke=${cream} stroke-width="1.5" vector-effect="non-scaling-stroke"/>
    <path d="M${head - 6} 0h12l-6 10Z" fill=${cream}/>
  </svg>`
}

function transport({ patch: p, change, tick }: Face) {
  return html`<div style="${rail}">
    <select aria-label="Loop period" style="${shell};flex:1 1 74px"
      @change=${(e: Event) => change(retime(p, tick, { period: Number((e.currentTarget as HTMLSelectElement).value) }))}>
      ${periods.map((name, i) => html`<option value=${i} .selected=${p.period === i}>${name}</option>`)}
    </select>
    <button type="button" aria-pressed=${!!p.hold} style="${p.hold ? jade : shell};flex:1 1 46px"
      @click=${() => change(retime(p, tick, { hold: 1 - p.hold! }))}>Hold</button>
    <button type="button" style="${shell};flex:1 1 75px" @click=${() => change(retime(p, tick, {}, 0))}>Retrigger</button>
    <select aria-label="Mapping mode" title="Mod follows manual changes. Map centers on half range."
      style="${jade};flex:1 1 62px" @change=${(e: Event) => change({ relative: Number((e.currentTarget as HTMLSelectElement).value) })}>
      <option value="1" .selected=${!!p.relative}>Mod</option>
      <option value="0" .selected=${!p.relative}>Map</option>
    </select>
  </div>
  ${p.period === periods.length - 1 ? html`<label style="${rail};${meter};color:${cream}">
    Free ${rangeInput({ label: 'Free rate', tip: 'Continuous cycles per beat', min: .001, max: 1,
      step: .001, unit: 'cycles per beat', value: p.free!, change: free => change(retime(p, tick, { free })) })}
    <output>${p.free!.toFixed(3)} / beat</output>
  </label>` : null}`
}

export const face: Draw = state => {
  const { patch: p, tick, change } = state
  const phase = position(p, tick)
  const { start, length } = fragment(p)
  const file = (e: Event) => readFile(e, (e.currentTarget as HTMLInputElement).files?.[0], state)
  const drop = (e: DragEvent) => {
    e.preventDefault()
    void readFile(e, e.dataTransfer?.files[0], state)
  }
  return html`<section @dragover=${(e: DragEvent) => e.preventDefault()} @drop=${drop}
    style="display:grid;gap:9px;padding:clamp(7px,2cqw,13px);border-radius:7px;border:1px solid #ac946d;
      background:radial-gradient(#fbe0a514 .9px,transparent 1px) 0 0/5px 4px,
        repeating-linear-gradient(161deg,#15363514 1px,#070d0f23 3px,transparent 5px 11px),
        linear-gradient(145deg,#62736a,#324640 35%,#243633 73%,#495954);
      box-shadow:inset 0 2px #ffefbd66,inset 0 -4px #131b19,0 1px 4px #0009">
    <div style="display:grid;grid-template-columns:minmax(0,37fr) minmax(0,63fr);gap:6px;align-items:center">
      ${record(state, phase)}
      ${monitor(state, phase)}
    </div>
    ${transport(state)}
    <div style="display:grid;gap:7px;background:#101f20a6;border-radius:6px;padding:7px;box-shadow:inset 0 1px 3px #0008,0 1px #f2dfad44">
      <div style="${rail}">
        <select aria-label="Waveform" style="${shell};flex:1 1 72px"
          @change=${(e: Event) => change({ wave: Number((e.currentTarget as HTMLSelectElement).value) })}>
          ${waves.map((name, i) => html`<option value=${i} .selected=${p.wave === i} ?disabled=${i === 3 && !p.stored}>${name}</option>`)}
        </select>
        ${captureButton(state)}
        <button type="button" aria-label="Load WAV" title="Load a WAV up to 8 MB" style=${shell}
          @click=${(e: Event) => (e.currentTarget as HTMLElement).parentElement!.querySelector('input')!.click()}>WAV</button>
        <input type="file" hidden accept=".wav,audio/wav" .ownerPatch=${p} @change=${file}>
      </div>
      <div style="${rail};justify-content:space-between;${meter};color:${foam}">
        <span>FRAGMENT</span><output>${start + 1} – ${start + length}</output>
      </div>
      ${overview(state, phase)}
      <label style="display:grid;align-items:center;grid-template-columns:auto minmax(0,1fr) auto;gap:6px;${meter};color:${gold};min-height:30px">
        Zoom
        ${rangeInput({ label: 'Zoom', value: p.zoom!, min: 0, max: 7, step: .01, unit: 'octaves',
          tip: 'Zoom around the center of the fragment', change: v => change(resize(p, v)) })}
        <output>${(frames / length).toFixed(2)}×</output>
      </label>
    </div>
    <div role="status" style="margin-top:-7px;color:${cream};font-size:12px"></div>
  </section>`
}
