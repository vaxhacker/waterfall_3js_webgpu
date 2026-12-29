import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { appBanks } from '@waterfallsim/studio/ui/app-banks'
import { channelIndicator } from '@waterfallsim/studio/ui/channel-indicator'
import { channelStatus } from '@waterfallsim/studio/ui/channel-status'
import { html, nothing, type PropertyValues } from 'lit'
import { noSignal, type MeterReader } from '@waterfallsim/studio/scene/mixer'
import { controls, defaults, type Settings } from '@waterfallsim/studio/scene/settings'
import { advice } from '@waterfallsim/studio/ui/advice'
import { forge, glass, hallmark, paints, rose } from '@waterfallsim/studio/ui/belfry'
import { GestureAxis } from '@waterfallsim/studio/ui/gesture-axis'
import { InstrumentPanel } from '@waterfallsim/studio/ui/instrument-panel'
import '@waterfallsim/studio/ui/stereo-meter'
import styles from './styles/bells-studio.css'

const plates = {
  audioBells: { art: glass, name: 'chime' },
  audioBellWidth: { art: rose, name: 'spread' },
  audioHammer: { art: forge, name: 'forge' },
} as const
type Key = keyof typeof plates
const dryTip = 'Bells left and right peaks after inserts, pan and Dry gain. Excludes sends and Master processing.'
const clockTip = 'Glass rings every 13 sixteenth notes, with occasional extra strikes. These diamonds follow the clock, including rests.'
const hammerTip = 'The hammer needs Water forge, Tide wheel and nonzero Wheel speed in this scene. Its level changes the next blow.'
const spreadTip = 'Move away from the centre to widen both sounds on the next strike. Left and right glints follow the measured dry peaks.'
const steps = Array.from({ length: 13 }, () => html`<i></i>`)

type Drag = {
  id: number
  key: Key
  input: HTMLInputElement
  rail: DOMRect
  axis: GestureAxis
  offset: number
}

function forgeNeeds(s: Settings) {
  if (!s.oreForge) return 'Needs Water forge'
  if (!s.tideWheel) return 'Needs Tide wheel'
  if (!s.tideDrive) return 'Wheel speed at zero'
  return ''
}

/** Three native ranges share their artwork, exact values and routes.
 * Only the hands and the clock read the deck. No note playback or timers. */
export class BellsStudio extends InstrumentPanel {
  static override properties = { base: { attribute: false }, meterLevels: { attribute: false } }
  static override styles = [...super.styles, styles]
  declare base?: Settings
  declare meterLevels?: MeterReader
  private drag?: Drag
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)')
  private cycle?: NodeListOf<HTMLElement>
  private glints?: NodeListOf<SVGCircleElement>
  private beat = -1

  private get authored() { return this.base ?? this.settings }
  private get block() {
    const s = this.settings
    const source = s.audioBells ? '' : s.audioHammer ? forgeNeeds(s) : 'Raise Glass bells'
    return channelStatus(s, this.running, 'Bells', source, 'Bells strip', this.outputs)
  }

  override disconnectedCallback() {
    this.finish(false)
    super.disconnectedCallback()
  }
  protected override firstUpdated() {
    this.cycle = this.renderRoot.querySelectorAll('.beats i')
    this.glints = this.renderRoot.querySelectorAll('.glow')
  }
  protected override updated(changes: PropertyValues<this>) {
    if (changes.has('running') || changes.has('meterLevels')) this.light(-1, noSignal)
  }
  private light(step: number, peaks: readonly [number, number]) {
    const beat = this.reduced.matches ? -1 : step % steps.length
    if (this.beat !== beat) {
      this.cycle?.[this.beat]?.classList.remove('now')
      this.cycle?.[beat]?.classList.add('now')
      this.beat = beat
    }
    this.glints?.forEach((node, i) => {
      const intensity = this.reduced.matches ? 0 : Math.min(1, Math.sqrt(5 * (peaks[i] ?? 0)))
      const alpha = intensity.toFixed(2)
      if (node.getAttribute('opacity') !== alpha) node.setAttribute('opacity', alpha)
    })
  }
  // Share StereoMeter's visibility gate. readStep returns the sounding
  // sixteenth, not the one furthest ahead in the scheduler's queue.
  private readonly dry: MeterReader = bus => {
    const levels = this.meterLevels?.(bus) ?? noSignal
    this.light(this.beatClock?.() ?? -1, levels)
    return levels
  }

  private set(key: Key, value: number) {
    const current = this.authored[key]
    if (this.drag?.key === key) value = this.drag.axis.move(value, current)
    this.manual.move(key, value)
    if (current !== value) this.tune({ [key]: value })
  }
  private down(event: PointerEvent, key: Key) {
    if (event.button || event.ctrlKey || !event.isPrimary || this.drag) return
    const input = event.currentTarget as HTMLInputElement
    const rail = input.parentElement?.querySelector('.rail')?.getBoundingClientRect()
    if (!rail?.width || !rail.height) return
    event.preventDefault()
    const width = key === 'audioBellWidth'
    const initial = this.authored[key]
    const distance = width ? Math.abs(event.clientX - rail.left - rail.width / 2) : rail.bottom - event.clientY
    const delta = distance - initial * (width ? rail.width / 2 : rail.height) / 100
    // Grab either handle without a jump. A tap elsewhere sets the
    // distance from centre (spread) or the height (source level).
    const overRail = width ? Math.abs(event.clientY - rail.top) <= 15
      : Math.abs(event.clientX - rail.left - rail.width / 2) <= rail.width / 2
    const offset = overRail && Math.abs(delta) <= (width ? 9 : 11) ? delta : 0
    input.focus({ preventScroll: true })
    this.gestures.capture(event, () => this.finish(false), this.cancel)
    this.manual.begin(event, key, initial)
    this.drag = { id: event.pointerId, key, input, rail, axis: new GestureAxis(initial), offset }
    this.move(event)
  }
  private move(event: PointerEvent) {
    if (!this.drag || this.drag.id !== event.pointerId) return
    const { key, rail, offset } = this.drag
    const position = key === 'audioBellWidth'
      ? (Math.abs(event.clientX - rail.left - rail.width / 2) - offset) * 2 / rail.width
      : (rail.bottom - event.clientY - offset) / rail.height
    const [, min, max, step] = controls[key]
    this.set(key, Math.max(min, Math.min(max, min + step * Math.round(position * (max - min) / step))))
  }
  // Chromium also moves a native range on touchstart. The picture
  // already handled the contact and uses a different scale for spread.
  private touch(event: TouchEvent) {
    if (this.drag) event.preventDefault()
  }
  private readonly cancel = () => this.finish(true)
  private release(event: PointerEvent) {
    if (this.drag?.id === event.pointerId) this.finish(event.type !== 'pointerup')
  }
  private finish(cancel: boolean) {
    if (!this.drag) return
    const { id, key, axis, input } = this.drag
    this.manual.end(key)
    delete this.drag
    if (input.hasPointerCapture(id)) input.releasePointerCapture(id)
    if (cancel) this.set(key, axis.cancel(this.authored[key]))
  }
  private keys(event: KeyboardEvent, key: Key) {
    this.manual.begin(event, key, this.authored[key])
    if (this.drag && event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      this.cancel()
    } else if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'].includes(event.key)) {
      event.stopPropagation()
    }
  }

  private plate(key: Key, caption: string, blocked = false) {
    const [label, min, max, step, unit] = controls[key]
    const { art, name } = plates[key]
    const width = key === 'audioBellWidth'
    const base = this.authored[key]
    const live = this.settings[key]
    const mapped = live !== base
    const text = Math.round(base) + unit
    const current = `Live ${Math.round(live)}${unit}`
    const tip = width ? spreadTip : key === 'audioHammer' ? hammerTip : clockTip
    const hint = [advice[key], tip, width ? 'Drag out or tap.' : 'Drag up or tap.',
      'Arrow keys adjust. Escape cancels a drag. Double-click to reset.'].join(' ')
    return html`<section class=${name} aria-label=${label} style=${`--level:${base}%;--live:${live}%;--amount:${live / 100}`}>
      <div class="face">
        ${art}
        <div class="rail" aria-hidden="true">
          <span class="slot"></span>
          ${width ? html`<b class="cap mirror"></b>` : nothing}
          <b class="cap"></b>
          ${mapped ? html`<i class="tick"></i>` : nothing}
        </div>
        ${mapped ? html`<span class="live">${current}</span>` : nothing}
        <input type="range" min=${min} max=${max} step=${step} .value=${String(base)}
          id=${key} data-setting=${key} aria-label=${label}
          aria-orientation=${width ? 'horizontal' : 'vertical'}
          aria-valuetext=${mapped ? `${text} · ${current}` : text}
          data-tip=${hint} aria-description=${hint}
          @touchstart=${this.touch}
          @pointerdown=${(event: PointerEvent) => this.down(event, key)} @pointermove=${this.move}
          @pointerup=${this.release} @pointercancel=${this.release} @lostpointercapture=${this.release}
          @keydown=${inputDispatcher.focused((e: KeyboardEvent) => this.keys(e, key))} @blur=${this.cancel}
          @input=${(event: Event) => this.set(key, (event.currentTarget as HTMLInputElement).valueAsNumber)}
          @dblclick=${() => this.set(key, defaults[key])}/>
      </div>
      <div class="legend">
        <div class="value">
          <label for=${key} data-tip=${advice[key]}>${label}</label>
          <precise-value .scene=${this.scene} .label=${label} .param=${key} .value=${base} .text=${text}></precise-value>
        </div>
        <span class="caption" ?data-warning=${blocked && live > 0} data-tip=${tip}>${caption}</span>
        ${this.routing(key, label)}
      </div>
    </section>`
  }
  protected override render() {
    const s = this.settings
    const block = this.block
    const needs = forgeNeeds(s)
    return html`<div class="case">
      ${paints}
      <header>
        <h2>${hallmark}${appTitles.bells}</h2>
        ${channelIndicator(s, 'Bells', block)}
        <preset-picker .scene=${this.scene} instant compact subject="Bells mix" .bank=${appBanks.bells} .settings=${this.authored}
          hint="Changes Glass bells, Forge hammer and Bell spread. Keeps the forge, clock and mixer settings."></preset-picker>
      </header>
      <div class="bank">
        ${this.plate('audioBells', 'Every 13 steps + extras')}
        ${this.plate('audioBellWidth', 'Drag apart · next hit')}
        ${this.plate('audioHammer', needs || 'On each forge blow', !!needs)}
      </div>
      <footer>
        <div class="clock" data-tip=${clockTip}>
          <span>Glass cycle</span><span class="beats" aria-hidden="true">${steps}</span>
          <span class="tempo">${Math.round(s.audioTempo)} BPM</span>
        </div>
        <span class="dry" data-tip=${dryTip}>Dry peaks</span>
        <stereo-meter graduated bus="Bells" label="Bells dry" data-tip=${dryTip}
          .reader=${this.running && this.meterLevels ? this.dry : undefined}></stereo-meter>
      </footer>
    </div>`
  }
}
customElements.define('bells-studio', BellsStudio)
