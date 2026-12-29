import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { channelIndicator } from '@waterfallsim/studio/ui/channel-indicator'
import { channelStatus } from '@waterfallsim/studio/ui/channel-status'
import { appBanks } from '@waterfallsim/studio/ui/app-banks'
import { html, svg, type PropertyDeclarations } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { noSignal, type MeterReader } from '@waterfallsim/studio/scene/mixer'
import { controls, defaults, type Settings } from '@waterfallsim/studio/scene/settings'
import { formants } from '@waterfallsim/studio/scene/soundscape'
import { GestureAxis } from '@waterfallsim/studio/ui/gesture-axis'
import { InstrumentPanel } from '@waterfallsim/studio/ui/instrument-panel'
import { paintGlass } from '@waterfallsim/studio/ui/choir-glass'
import '@waterfallsim/studio/ui/stereo-meter'
import styles from './styles/choir-studio.css'

const vowels = ['oo', 'ah', 'ee']
const vowelName = (value: number) => vowels[value / 50] ?? (value < 50 ? 'oo to ah' : 'ah to ee')
const gesture = 'Drag across the singers to blend oo, ah and ee. Arrows move one step. Escape cancels a drag. Double-click to reset.'
const meterHelp = 'Choir peaks after inserts, pan and Dry gain. The light in the glass follows the left and right channels. Sends are separate.'
const toneHelp = 'Three filter centers follow the live vowel. Drift on Drone sweeps the filters around these frequencies and sets how long each singer sustains a note.'
const [vowelLabel, min, max, step, unit] = controls.audioVowel
const levelLabel = controls.audioChoir[0]
const emblem = html`<svg viewBox="0 0 44 44" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6">
  <path d="M3 38V24Q3 16 10 11Q17 16 17 24V38ZM14 16Q14 7 22 2Q30 7 30 16M27 38V24Q27 16 34 11Q41 16 41 24V38Z"/>
  <path d="M1 42H43M22 17V38M10 27V38M34 27V38" stroke-width="2.4"/>
  <path fill="currentColor" stroke="none" d="M22 5L23.7 10.5L28 12L23.7 13.5L22 19L20.3 13.5L16 12L20.3 10.5ZM10 17L13 22L10 27L7 22ZM34 17L37 22L34 27L31 22Z"/>
</svg>`

function resonances(vowel: number) {
  const centers = formants(vowel)
  // Show the centers on four octaves from 250 Hz to 4 kHz. The height
  // is fixed. Only the stereo meter displays measured signal strength.
  return html`<figure data-tip=${toneHelp} aria-description=${toneHelp}>
    <figcaption>Resonances · Hz</figcaption>
    <svg viewBox="0 0 180 50" preserveAspectRatio="none" aria-hidden="true">
      <path d="M10 6V45M50 6V45M90 6V45M130 6V45M170 6V45" stroke="currentColor" opacity=".35" stroke-dasharray="1 3"/>
      <path d="M3 43H177" stroke="currentColor" opacity=".55"/>
      ${centers.map(hz => svg`<g transform=${`translate(${10 + 40 * Math.log2(hz / 250)} 0)`}>
        <path d="M-17 43C-3 43 -11 18 0 7C11 18 3 43 17 43" fill="currentColor" fill-opacity=".1" stroke="currentColor" stroke-width="1.65"/>
        <path d="M0 1L4 7L0 13L-4 7Z" fill="currentColor"/>
      </g>`)}
    </svg>
    <div class="centers">${centers.map(hz => html`<span>${Math.round(hz)}</span>`)}</div>
  </figure>`
}

export class ChoirStudio extends InstrumentPanel {
  static override properties: PropertyDeclarations = {
    base: { attribute: false },
    meterLevels: { attribute: false },
  }
  static override styles = [...super.styles, styles]
  declare base?: Settings
  declare meterLevels?: MeterReader
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)')
  private drag?: { input: HTMLInputElement; id: number; vowel: GestureAxis }
  private lamps: HTMLElement[] = []

  private get authored() { return this.base ?? this.settings }

  protected override firstUpdated() {
    this.lamps = Array.from(this.renderRoot.querySelectorAll('.lamp'))
    const panes = this.renderRoot.querySelectorAll('canvas')
    for (const i of [0, 1, 2] as const) {
      const pane = panes[i]
      if (pane) paintGlass(pane, i)
    }
  }
  override disconnectedCallback() {
    this.release()
    super.disconnectedCallback()
  }
  private status() {
    const s = this.settings
    return channelStatus(s, this.running, 'Choir', s.audioChoir ? '' : 'Raise Breath choir', 'Choir', this.outputs)
  }

  // Reuse the meter's visibility-gated read. The side panes respond to
  // their own channel and the center shares both. No extra animation loop.
  private readonly dry: MeterReader = id => {
    const peaks = this.meterLevels?.(id) ?? noSignal
    if (!this.reduced.matches) {
      const [left, right] = peaks
      this.lamps.forEach((lamp, i) => {
        const level = i === 0 ? left : i === 2 ? right : (left + right) / 2
        const value = String(Math.min(1, Math.round(Math.sqrt(level) * 42) / 20))
        if (lamp.style.opacity !== value) lamp.style.opacity = value
      })
    }
    return peaks
  }

  private write(value: number) {
    this.manual.move('audioVowel', value)
    if (this.authored.audioVowel !== value) this.tune({ audioVowel: value })
  }
  private input(event: Event) {
    const input = event.currentTarget as HTMLInputElement
    // Chrome also moves a native thumb on touchstart. Keep the portrait
    // coordinates during a drag and accept native keys and assistive input.
    if (this.drag) input.valueAsNumber = this.authored.audioVowel
    else this.write(input.valueAsNumber)
  }
  private start(event: PointerEvent) {
    if (this.drag || event.button || !event.isPrimary) return
    event.preventDefault()
    const input = event.currentTarget as HTMLInputElement
    input.focus({ preventScroll: true })
    this.gestures.capture(event, () => this.release())
    this.manual.begin(event, 'audioVowel', this.authored.audioVowel)
    this.drag = { input, id: event.pointerId, vowel: new GestureAxis(this.authored.audioVowel) }
    window.addEventListener('blur', this.cancel)
    this.move(event)
  }
  private move(event: PointerEvent) {
    if (this.drag?.id !== event.pointerId) return
    const { left, width } = this.drag.input.getBoundingClientRect()
    if (!width) return
    // The center of each face is a vowel stop. The outside sixths hold
    // the two end vowels, giving the small screen a larger touch target.
    const t = Math.max(0, Math.min(1, ((event.clientX - left) / width * 3 - .5) / 2))
    const value = min + Math.round((max - min) * t / step) * step
    this.write(this.drag.vowel.move(value, this.authored.audioVowel))
  }
  private release() {
    const drag = this.drag
    if (drag) this.manual.end('audioVowel')
    delete this.drag
    window.removeEventListener('blur', this.cancel)
    if (drag?.input.hasPointerCapture(drag.id)) drag.input.releasePointerCapture(drag.id)
  }
  private readonly cancel = () => {
    if (!this.drag) return
    const { vowel } = this.drag
    this.release()
    this.write(vowel.cancel(this.authored.audioVowel))
  }
  private end(event: PointerEvent) {
    if (this.drag?.id !== event.pointerId) return
    if (event.type === 'pointerup') this.release()
    else this.cancel()
  }
  private key(event: KeyboardEvent) {
    this.manual.begin(event, 'audioVowel', this.authored.audioVowel)
    if (!this.drag || event.key !== 'Escape') return
    event.preventDefault()
    event.stopPropagation()
    this.cancel()
  }
  private triptych() {
    const value = this.authored.audioVowel
    const live = this.settings.audioVowel
    const moved = value !== live
    return html`<section aria-label="Vowel">
      <div class="glasswork">
        ${vowels.map((name, i) => {
          const weight = Math.max(0, 1 - Math.abs(live / 50 - i))
          return html`<div class="pane" aria-hidden="true" style=${`--weight:${weight}`}>
            <canvas width="480" height="600"></canvas>
            <i class="lamp"></i><span>${name}</span>
          </div>`
        })}
        <div class="rail" aria-hidden="true">
          <div class="track">
            <i class="handle" style=${`left:${value}%`}></i>
            <i class="marker" ?hidden=${!moved} style=${`left:${live}%`}></i>
          </div>
        </div>
        <input id="vowel" type="range" data-setting="audioVowel" min=${min} max=${max} step=${step}
          .value=${String(value)} aria-label=${vowelLabel} aria-description=${gesture} data-tip=${gesture}
          aria-valuetext=${`${Math.round(value)}${unit} · ${vowelName(value)}`}
          @input=${this.input}
          @pointerdown=${this.start} @pointermove=${this.move} @pointerup=${this.end}
          @pointercancel=${this.end} @lostpointercapture=${this.end} @blur=${this.cancel}
          @keydown=${inputDispatcher.focused(this.key)} @dblclick=${() => this.write(defaults.audioVowel)}>
      </div>
      <div class="control">
        <label for="vowel" data-tip=${gesture}>${vowelLabel}</label>
        <precise-value .scene=${this.scene} param="audioVowel" .value=${value} .text=${Math.round(value) + unit} .label=${vowelLabel}></precise-value>
        <span class="hint" data-tip=${gesture}>${moved ? `Live ${Math.round(live)}${unit} · ${vowelName(live)}` : '↔ Drag across the singers'}</span>
        ${this.routing('audioVowel')}
      </div>
    </section>`
  }
  protected override render() {
    const s = this.settings, base = this.authored
    const block = this.status()
    const meter = this.running && this.meterLevels ? this.dry : undefined
    return html`<div class="cabinet" ?data-lit=${!!meter && !block}>
      <header>
        <h2>${emblem}${appTitles.choir}</h2>
        <preset-picker .scene=${this.scene} instant compact subject="Choir vowel" .bank=${appBanks.choir} .settings=${base}
          hint="Sets Vowel color. Keeps a level you set, tuning and routing."></preset-picker>
        ${channelIndicator(s, 'Choir', block)}
      </header>
      ${this.triptych()}
      <aside>
        <div class="gain">
          <flow-slider rotary .param=${'audioChoir'} .label=${levelLabel} .compact=${true}
            .mask=${base.routes.audioChoir ?? 0} .amounts=${base.routeAmounts?.audioChoir}
            .ranges=${base.routeRanges?.audioChoir} .sources=${s} .value=${base.audioChoir}
            >${this.pin('audioChoir', levelLabel)}</flow-slider>
          <span class="live">
            ${s.audioChoir === base.audioChoir ? '' : `Live ${Math.round(s.audioChoir)}%`}
          </span>
        </div>
        ${guard([s.audioVowel], () => resonances(s.audioVowel))}
      </aside>
      <footer>
        <div class="shared" data-tip="Master tunes the whole mix. Drift and Detune on Drone shape the pace and pitch spread of new voices.">
          <span>Master root <b>${Math.round(s.audioRoot)} Hz</b></span>
          <span>Drone <b>Drift ${Math.round(s.audioDrift)} s · Detune ${Math.round(s.audioDetune)} ct</b></span>
        </div>
        <div class="meter" data-tip=${meterHelp}>Dry peaks
          <stereo-meter graduated bus="Choir" label="Choir dry" .reader=${meter}></stereo-meter>
        </div>
      </footer>
    </div>`
  }
}
customElements.define('choir-studio', ChoirStudio)
