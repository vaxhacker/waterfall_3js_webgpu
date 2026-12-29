import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { channelIndicator } from '@waterfallsim/studio/ui/channel-indicator'
import { channelStatus } from '@waterfallsim/studio/ui/channel-status'
import { html, svg, type PropertyDeclarations, type PropertyValues } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { noSignal, type MeterReader } from '@waterfallsim/studio/scene/mixer'
import { controls, type Settings } from '@waterfallsim/studio/scene/settings'
import { appBanks } from '@waterfallsim/studio/ui/app-banks'
import { paintFjord } from '@waterfallsim/studio/ui/drone-fjord'
import { GestureAxis } from '@waterfallsim/studio/ui/gesture-axis'
import { InstrumentPanel } from '@waterfallsim/studio/ui/instrument-panel'
import '@waterfallsim/studio/ui/stereo-meter'
import styles from './styles/drone-studio.css'

type Pair = Pick<Settings, 'audioDetune' | 'audioDrift'>
interface Drag {
  id: number
  target: HTMLElement
  ruler: keyof Pair | undefined
  axes: Record<keyof Pair, GestureAxis>
  offsetX: number
  offsetY: number
}

const [, minSpread, maxSpread, spreadStep] = controls.audioDetune
const [, minDrift, maxDrift, driftStep] = controls.audioDrift
const spread = (s: Pair) => (s.audioDetune - minSpread) / (maxSpread - minSpread)
const elevation = (s: Pair) => (s.audioDrift - minDrift) / (maxDrift - minDrift)
const pair = (audioDetune: number, audioDrift: number): Pair => ({ audioDetune, audioDrift })
const same = (a: Pair, b: Pair) => a.audioDetune === b.audioDetune && a.audioDrift === b.audioDrift

const logo = html`<svg viewBox="0 0 60 43" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
  <path d="M3 32L20 10L32 25L39 17L56 38H4M14 32L20 24L26 32H40L35 26M8 42H52"/>
  <circle cx="31" cy="8" r="6"/><circle cx="39" cy="8" r="6"/>
</svg>`
const gesture = 'Drag suns apart to detune, up for slower swells. Tap the sky or slide one ruler. Left and right arrows change Detune, up and down change Drift. Shift steps by ten. Escape cancels a drag. Solid suns follow modulation. Dashed rings mark your settings. Both controls also shape Choir.'
const meterTip = 'Measured Drone peaks after inserts, pan and Dry gain. The glow in the sky follows these peaks. Sends and Master processing are excluded.'
const programTip = 'Changes Detune and Drift for Drone and Choir. Keeps levels you set, root pitch, routes and sends.'
const swellTip = 'Twenty seconds of the six Drone volume envelopes, each starting at the same phase. The times give the fastest and slowest full cycles.'

// These are targets from sound-studio, not analyser data or a running clock.
// Index 1 is the lower of the two root oscillators. It moves by −88% of
// Detune, so even their mean pitch can move a little as they separate.
function tuning(root: number, cents: number) {
  const low = root * 2 ** (-.88 * cents / 1200)
  const high = root * 2 ** (cents / 1200)
  const help = `Predicted pitches of the two root voices at ${root} Hz. The difference is their beat rate. The other four voices have higher pitches.`
  return html`<div class="pitch" role="group" aria-label="Root pair preview" aria-description=${help} data-tip=${help}>
    <span>Lower tone<strong>${low.toFixed(2)} Hz</strong></span>
    <span>Beat rate<strong>${cents ? `${(high - low).toFixed(2)} Hz` : 'Unison'}</strong></span>
    <span>Upper tone<strong>${high.toFixed(2)} Hz</strong></span>
  </div>`
}

// Reuse one curve, stretched to each cycle length. A changing Drift
// setting only updates six transforms, even at the fastest modulation rate.
const period = (drift: number, voice: number) => drift / (1 + Math.sqrt(voice + 1) * .7)
const samples = 24
const cycles = Math.ceil(20 / period(minDrift, 5))
const wave = Array.from({ length: cycles * samples + 1 }, (_, x) => {
  const gain = .55 + .44 * Math.sin(Math.PI * 2 * x / samples)
  return `${x ? 'L' : 'M'}${x} ${(11 - gain * 10).toFixed(1)}`
}).join('')

function envelopes(drift: number) {
  const periods = Array.from({ length: 6 }, (_, i) => period(drift, i))
  const range = `${Math.min(...periods).toFixed(1)}–${Math.max(...periods).toFixed(1)} s`
  return html`<div class="swells" role="img" aria-label=${`Drone swell cycles · ${range}`} aria-description=${swellTip} data-tip=${swellTip}>
    <div><span>Swell cycles</span><strong>${range}</strong><span>20 s preview</span></div>
    <svg viewBox="0 0 320 72" preserveAspectRatio="none" aria-hidden="true">
      ${periods.map((seconds, i) => svg`<path d=${wave} vector-effect="non-scaling-stroke"
        transform=${`translate(0 ${12 * i}) scale(${seconds * 16 / samples} 1)`}/>`)}
    </svg>
  </div>`
}

export class DroneStudio extends InstrumentPanel {
  static override properties: PropertyDeclarations = { base: { attribute: false }, meterLevels: { attribute: false } }
  static override styles = [...super.styles, styles]
  declare base?: Settings
  declare meterLevels?: MeterReader
  private drag?: Drag
  private waiting = false
  private glow: HTMLElement | null = null

  private get written() { return this.base ?? this.settings }

  protected override firstUpdated() {
    const plate = this.renderRoot.querySelector('canvas')
    if (plate) paintFjord(plate)
    this.glow = this.renderRoot.querySelector('.glow')
  }
  protected override updated(changes: PropertyValues<this>) {
    if (this.glow && (changes.has('meterLevels') || !this.running || !this.settings.audioPad))
      this.glow.style.opacity = '0'
  }
  override disconnectedCallback() {
    this.release()
    super.disconnectedCallback()
  }

  // Share the stereo meter's visibility-gated poll. Never run an animation
  // clock or construct an audio graph in the instrument window.
  private readonly dry: MeterReader = bus => {
    const waiting = this.settings.audioPadEnter >= .5 && !!this.readVoice?.()?.waiting
    if (this.waiting !== waiting) {
      this.waiting = waiting
      this.requestUpdate()
    }
    const values = this.meterLevels?.(bus) ?? noSignal
    if (this.glow) this.glow.style.opacity = Math.min(1, Math.sqrt(Math.max(...values) * 4)).toFixed(2)
    return values
  }

  private status() {
    const s = this.settings
    const status = channelStatus(s, this.running, 'Drone', s.audioPad ? '' : 'Raise Drone level', 'Drone', this.outputs)
    if (status) return status
    return s.audioPadEnter >= .5 && this.waiting ? 'Waiting for bar' : ''
  }

  private edit(cents: number, seconds: number, event?: PointerEvent | KeyboardEvent) {
    const s = this.written
    const next = pair(Math.min(maxSpread, Math.max(minSpread, cents)), Math.min(maxDrift, Math.max(minDrift, seconds)))
    // A ruler never owns its neighbour. A stationary sun axis can also
    // receive a fresh edit while the other one continues to move.
    const drag = this.drag
    if (drag) for (const key of ['audioDetune', 'audioDrift'] as const) {
      next[key] = drag.ruler && drag.ruler !== key ? s[key] : drag.axes[key].move(next[key], s[key])
    }
    if (same(s, next)) return
    if (event) for (const key of ['audioDetune', 'audioDrift'] as const) {
      if (next[key] === s[key]) continue
      if (!this.manual.begin(event, key, s[key])) return
      this.manual.move(key, next[key])
    }
    this.editOwn(next)
  }

  private start(event: PointerEvent) {
    if (this.drag || event.button !== 0 || event.ctrlKey || !event.isPrimary) return
    const target = event.currentTarget as HTMLElement
    const area = target.querySelector('.plot')?.getBoundingClientRect()
    if (!area?.width || !area.height) return
    const hit = event.target as HTMLElement
    const ruler = hit.closest('.times') ? 'audioDrift' : hit.closest('.scale') ? 'audioDetune' : undefined
    const s = this.written
    const start = pair(s.audioDetune, s.audioDrift)
    // Catch either sun without jumping when its edge is grabbed. Tapping
    // elsewhere sets the pair absolutely, with unison on the centre line.
    const dx = event.clientX - area.left - area.width / 2
    const signedWidth = (dx < 0 ? -1 : 1) * area.width / 2
    const x = (v: Pair) => dx - spread(v) * signedWidth
    const y = (v: Pair) => event.clientY - area.bottom + elevation(v) * area.height
    const near = (v: Pair) => Math.hypot(x(v), y(v)) < Math.min(24, area.width / 14)
    // Grabbing a moving sun should never copy its modulation into the scene.
    const grab = !ruler && (near(start) || near(this.settings))
    this.drag = {
      id: event.pointerId, target, ruler,
      axes: { audioDetune: new GestureAxis(start.audioDetune), audioDrift: new GestureAxis(start.audioDrift) },
      offsetX: grab ? x(start) : 0, offsetY: grab ? y(start) : 0,
    }
    target.focus({ preventScroll: true })
    this.gestures.capture(event, () => this.release(), this.cancel)
    if (!grab) this.move(event)
  }
  private move(event: PointerEvent) {
    const drag = this.drag
    if (!drag || drag.id !== event.pointerId) return
    const area = drag.target.querySelector('.plot')?.getBoundingClientRect()
    if (!area?.width || !area.height) return
    const x = Math.abs(2 * (event.clientX - drag.offsetX - area.left) / area.width - 1)
    const y = (area.bottom - event.clientY + drag.offsetY) / area.height
    const cents = minSpread + Math.round(x * (maxSpread - minSpread) / spreadStep) * spreadStep
    const seconds = minDrift + Math.round(y * (maxDrift - minDrift) / driftStep) * driftStep
    this.edit(cents, seconds, event)
  }
  private release() {
    const drag = this.drag
    if (drag) {
      this.manual.end('audioDrift')
      this.manual.end('audioDetune')
    }
    delete this.drag
    if (drag?.target.hasPointerCapture(drag.id)) drag.target.releasePointerCapture(drag.id)
  }
  private readonly cancel = () => {
    const drag = this.drag
    if (!drag) return
    this.release()
    const s = this.written
    this.edit(drag.axes.audioDetune.cancel(s.audioDetune), drag.axes.audioDrift.cancel(s.audioDrift))
  }
  private end(event: PointerEvent) {
    if (this.drag?.id !== event.pointerId) return
    if (event.type === 'pointerup') this.release()
    else this.cancel()
  }
  private key(event: KeyboardEvent) {
    if (event.metaKey || event.altKey || event.ctrlKey) return
    const step = event.shiftKey ? 10 : 1
    let { audioDetune, audioDrift } = this.written
    switch (event.key) {
      case 'ArrowLeft': audioDetune -= step * spreadStep; break
      case 'ArrowRight': audioDetune += step * spreadStep; break
      case 'ArrowDown': audioDrift -= step * driftStep; break
      case 'ArrowUp': audioDrift += step * driftStep; break
      case 'Home': audioDetune = minSpread; break
      case 'End': audioDetune = maxSpread; break
      case 'Escape':
        if (!this.drag) return
        this.cancel()
        break
      default: return
    }
    event.preventDefault()
    event.stopPropagation()
    if (!this.drag && event.key !== 'Escape') this.edit(audioDetune, audioDrift, event)
  }

  private sky() {
    const s = this.settings, base = this.written
    const position = (v: Pair) => `--spread:${spread(v) * 50}%;--height:${elevation(v) * 100}%`
    const help = `Detune ${base.audioDetune} cents. Drift period ${base.audioDrift} seconds. ${gesture}`
    return html`<section class="display">
      <div class="gesture"><b>Drone + Choir</b><span>↔ Drag apart to detune</span><span>↑ Lift for slower swells</span></div>
      <div class="sky" tabindex="0" role="group" aria-label="Drone and Choir twin suns"
        data-tip=${gesture} aria-description=${help} aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown Home End"
        @pointerdown=${this.start} @pointermove=${this.move} @pointerup=${this.end}
        @pointercancel=${this.end} @lostpointercapture=${this.end} @keydown=${inputDispatcher.focused(this.key)} @blur=${this.cancel}>
        <canvas aria-hidden="true"></canvas>
        <div class="glow"></div>
        <div class="plot" aria-hidden="true">
          <div class="orbit" ?data-unison=${!s.audioDetune} style=${position(s)}>
            <i class="sun low"></i><i class="sun high"></i>
          </div>
          <div class="orbit origin" ?hidden=${same(base, s)} style=${position(base)}>
            <i class="sun low"></i><i class="sun high"></i>
          </div>
          <div class="times" data-tip="Slide up or down to change only Drift for Drone and Choir."><span>${maxDrift} s</span><span>${minDrift} s</span></div>
          <div class="scale" data-tip="Slide toward the centre for unison. This ruler changes only Detune for Drone and Choir."><span>${maxSpread} ct</span><span>Unison</span><span>${maxSpread} ct</span></div>
        </div>
      </div>
      ${tuning(s.audioRoot, s.audioDetune)}
    </section>`
  }

  protected override render() {
    const s = this.settings
    const status = this.status()
    return html`<section class="chassis" aria-label="${appTitles.drone} · Drone">
      <header>
        <h2>${logo}${appTitles.drone}</h2>
        <div>Six-voice drone<span data-tip="The shared root pitch is set on Master.">Root ${Math.round(s.audioRoot)} Hz</span></div>
      </header>
      <section class="output" aria-label="Drone output">
        ${this.dial('audioPad', 'Drone level')}
        <div class="monitor">
          ${channelIndicator(s, 'Drone', status)}
          <div class="meter" data-tip=${meterTip}>
            Dry peaks · dBFS
            <stereo-meter bus="Drone" label="Drone dry" .reader=${this.running && s.audioPad && this.meterLevels ? this.dry : undefined}></stereo-meter>
          </div>
        </div>
        ${this.indexed('audioPadEnter', 'Enter')}
      </section>
      ${this.sky()}
      <section class="shared" aria-label="Shared with Choir">
        <preset-picker .scene=${this.scene} instant compact subject="Drone + Choir" .bank=${appBanks.drone} .settings=${this.written} hint=${programTip}></preset-picker>
        <div class="controls">
          ${this.dial('audioDetune', 'Detune')}
          ${this.dial('audioDrift', 'Drift period')}
        </div>
        <p>Drift shapes Choir phrasing. Detune affects new Choir notes.</p>
        ${guard([s.audioDrift], () => envelopes(s.audioDrift))}
      </section>
    </section>`
  }
}
customElements.define('drone-studio', DroneStudio)
