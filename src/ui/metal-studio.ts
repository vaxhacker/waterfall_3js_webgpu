import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { appBanks } from '@waterfallsim/studio/ui/app-banks'
import { channelIndicator } from '@waterfallsim/studio/ui/channel-indicator'
import { channelStatus } from '@waterfallsim/studio/ui/channel-status'
import { watchMeter } from '@waterfallsim/studio/ui/window-stack'
import { html, type PropertyDeclarations, type PropertyValues } from 'lit'
import { metalCenter, metalDials } from '@waterfallsim/studio/scene/metal-design'
import type { MeterReader } from '@waterfallsim/studio/scene/mixer'
import { controls, type Settings } from '@waterfallsim/studio/scene/settings'
import { GestureAxis } from '@waterfallsim/studio/ui/gesture-axis'
import { InstrumentPanel } from '@waterfallsim/studio/ui/instrument-panel'
import { drawRibbon } from '@waterfallsim/studio/ui/metal-ribbon'
import '@waterfallsim/studio/ui/stereo-meter'
import styles from './styles/metal-studio.css'

const presetTip = 'Set the sweep, focus and ring ratio together. Keeps a level you set, Root pitch and mixer settings.'
const dryTip = 'Metal dry peaks after inserts, pan and Dry gain. Sends and Master are separate.'
const depthTip = metalDials.advice.audioMetalDepth +
  ' Drag up on the metal, tap the right scale or use the arrow keys. Shift slows a drag. Escape cancels. Double-click to reset.'
const previewTip = 'Three seconds of filter motion before ring modulation. The copper line follows the centre frequency. High focus thins the metal.'
const ratioTip = 'Ring ratio multiplies Root pitch. The triangle wobbles 84 Hz above and below the result.'
const [, low, high, step] = metalDials.controls.audioMetalDepth
const depthLabel = 'Sweep depth'

const logo = html`<svg viewBox="0 0 190 38" aria-hidden="true">
  <defs>
    <linearGradient id="foil" x2="0" y2="1">
      <stop stop-color="#9baecb"/><stop offset=".36" stop-color="#fff"/>
      <stop offset=".51" stop-color="#c6d0e2"/><stop offset=".55" stop-color="#7d8ba6"/>
      <stop offset="1" stop-color="#e7f1ff"/>
    </linearGradient>
  </defs>
  <g transform="translate(10 2) skewX(-14)" fill="url(#foil)">
    <path d="M0 34V0h13l9 17 9-17h13v34H33V15l-9 17h-4l-9-17v19Z
      M48 0h32v8H59v5h18v7H59v6h21v8H48Z M83 0h35v9h-12v25H95V9H83Z
      M108 34l15-34h15l15 34h-12l-10.5-26L120 34Z M155 0h11v25h18v9h-29Z"/>
    <path d="M124 34l6.5-16 6.5 16Z" fill="#ff8a48"/>
  </g>
</svg>`

type Dial = Exclude<keyof typeof metalDials.controls, 'audioMetalDepth'> | 'audioNoise'
type Grip = { id: number, target: HTMLInputElement, axis: GestureAxis, value: number, y: number, travel: number }

export class MetalStudio extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  static override properties: PropertyDeclarations = {
    meterLevels: { attribute: false },
    base: { attribute: false },
  }
  declare meterLevels?: MeterReader
  declare base?: Settings
  private grip?: Grip
  private shown = true
  private stopWatching?: () => void

  override connectedCallback() {
    super.connectedCallback()
    this.stopWatching = watchMeter(this, visible => {
      const wasVisible = this.shown
      this.shown = visible
      if (this.shown && !wasVisible) this.paint()
    })
  }

  override disconnectedCallback() {
    this.stopWatching?.()
    delete this.stopWatching
    this.shown = false
    this.release()
    super.disconnectedCallback()
  }

  protected override updated(changes: PropertyValues<this>) {
    if (!this.shown || !changes.has('settings')) return
    const s = this.settings, old = changes.get('settings')
    if (old && old.audioMetalDepth === s.audioMetalDepth && old.audioMetalFocus === s.audioMetalFocus &&
      (!s.audioMetalDepth || old.audioMetalRate === s.audioMetalRate)) return
    this.paint()
  }

  private paint() {
    const canvas = this.renderRoot.querySelector('canvas')
    if (canvas) drawRibbon(canvas, this.settings)
  }

  private get status() {
    const s = this.settings
    return channelStatus(s, this.running, 'Metal', s.audioNoise ? '' : 'Raise Metal level', 'Metal strip', this.outputs)
      || (this.meterLevels ? '' : 'Meter unavailable')
  }

  private get authored() { return this.base ?? this.settings }
  private depth(value: number) {
    const current = this.authored.audioMetalDepth
    if (this.grip) value = this.grip.axis.move(value, current)
    this.manual.move('audioMetalDepth', value)
    if (value !== current) this.tune({ audioMetalDepth: value })
  }
  private begin(e: PointerEvent) {
    if (this.grip || !e.isPrimary || e.button !== 0 || e.ctrlKey) return
    e.preventDefault()
    const target = e.currentTarget as HTMLInputElement
    target.focus({ preventScroll: true })
    this.gestures.capture(e, () => this.release())
    const start = this.authored.audioMetalDepth
    const { height, bottom, right } = target.getBoundingClientRect()
    this.manual.begin(e, 'audioMetalDepth', start)
    this.grip = { id: e.pointerId, target, axis: new GestureAxis(start), value: start, y: e.clientY, travel: height }
    window.addEventListener('blur', this.release)
    // The scale accepts direct taps. A grab on the slider cap or on the
    // ribbon itself starts at the authored value to avoid a jump.
    const offset = (start - low) * height / (high - low)
    if (right - e.clientX <= 25 && Math.abs(bottom - offset - e.clientY) > 9) {
      this.grip.y = bottom - offset
      this.move(e)
    }
  }
  private move(e: PointerEvent) {
    const g = this.grip
    if (!g || g.id !== e.pointerId || !g.travel) return
    const delta = (g.y - e.clientY) * (high - low) / (g.travel * (e.shiftKey ? 8 : 1))
    if (!delta) return
    const current = this.authored.audioMetalDepth
    if (!g.axis.tracks(current)) {
      g.axis = new GestureAxis(current)
      g.value = current
    }
    g.y = e.clientY
    g.value = Math.min(high, Math.max(low, g.value + delta))
    this.depth(Math.round(g.value / step) * step)
  }
  private readonly release = (e?: Event) => {
    const g = this.grip
    if (!g || (e instanceof PointerEvent && e.pointerId !== g.id)) return
    if (e instanceof KeyboardEvent) {
      if (e.key !== 'Escape') return
      e.preventDefault()
      e.stopPropagation()
    }
    this.manual.end('audioMetalDepth')
    delete this.grip
    if (g.target.hasPointerCapture(g.id)) g.target.releasePointerCapture(g.id)
    window.removeEventListener('blur', this.release)
    if (e?.type === 'pointercancel' || e instanceof KeyboardEvent) this.depth(g.axis.cancel(this.authored.audioMetalDepth))
  }

  private sweep() {
    const s = this.settings
    const depth = Math.round(s.audioMetalDepth)
    const base = this.authored.audioMetalDepth
    const label = `${Math.round(base)} Hz`
    const moved = base !== s.audioMetalDepth
    const extent = depth ? `${metalCenter - depth}–${metalCenter + depth} Hz` : `${metalCenter} Hz`
    return html`<section class="sweep" aria-label="Noise filter">
      <div class="screen">
        <div class="scale" data-tip=${previewTip}>
          <strong>Sweep preview</strong><span>${extent}</span>
        </div>
        <div class="plot">
          <canvas width="1120" height="480" aria-hidden="true"></canvas>
          <div class="ruler" aria-hidden="true"><i style=${`bottom:${100 * base / high}%`}></i></div>
          <input type="range" id="depth" min=${low} max=${high} step=${step} .value=${String(base)}
            data-setting="audioMetalDepth" aria-orientation="vertical" aria-valuetext=${moved ? `${label} · Live ${depth} Hz` : label}
            aria-label=${depthLabel} aria-description=${depthTip} data-tip=${depthTip}
            @touchstart=${(e: TouchEvent) => e.preventDefault()}
            @pointerdown=${this.begin} @pointermove=${this.move} @pointerup=${this.release}
            @pointercancel=${this.release} @lostpointercapture=${this.release} @blur=${this.release}
            @keydown=${inputDispatcher.focused((e: KeyboardEvent) => { this.manual.begin(e, 'audioMetalDepth', base); this.release(e) })} @dblclick=${() => this.depth(metalDials.defaults.audioMetalDepth)}
            @input=${(e: Event) => this.depth((e.target as HTMLInputElement).valueAsNumber)}/>
        </div>
        <div class="ticks" aria-hidden="true"><span>0</span><span>1</span><span>2</span><span>3 s</span></div>
      </div>
      <div class="depth">
        <label for="depth" data-tip=${depthTip}>${depthLabel}</label>
        <precise-value .scene=${this.scene} param="audioMetalDepth" .value=${base} .text=${label}
          .label=${depthLabel}></precise-value>
        <span class="motion">${moved ? `Live ${depth} Hz` : '↕ Drag the metal'}</span>
        ${this.routing('audioMetalDepth', depthLabel)}
      </div>
    </section>`
  }

  private knob(key: Dial, name: string, note: string, tip?: string) {
    const base = this.authored
    const live = this.settings[key]
    const [, , , increment, unit] = controls[key]
    const digits = String(increment).split('.')[1]?.length ?? 0
    const text = base[key] === live ? note : `Live ${live.toFixed(digits)}${unit}`
    const help = key === 'audioNoise' ? 'Set the level before the Metal strip and its sends.' : metalDials.advice[key]
    return html`<div class=${`knob ${key}`}>
      <flow-slider rotary .compact=${true} .param=${key} .label=${name} .sources=${this.settings}
        .mask=${base.routes[key] ?? 0} .amounts=${base.routeAmounts?.[key]} .ranges=${base.routeRanges?.[key]}
        .value=${base[key]}>${this.pin(key, name)}</flow-slider>
      <span data-tip=${tip ?? help}>${text}</span>
    </div>`
  }

  protected override render() {
    const s = this.settings
    const status = this.status
    const period = s.audioMetalDepth ? `${(1 / s.audioMetalRate).toFixed(2)} s cycle` : 'Raise depth'
    const focus = s.audioMetalFocus < 2 ? 'Broad hiss' : s.audioMetalFocus < 6 ? 'Focused' : 'Narrow band'
    const carrier = `${Math.round(s.audioMetalRatio * this.tunedHz(s.audioRoot))} Hz`
    return html`<article aria-label=${appTitles.metal}>
      <header>
        <h2 aria-label=${appTitles.metal}>${logo}</h2>
        <span>Ring-modulated noise</span>
        <preset-picker .scene=${this.scene} instant compact subject="Metal tone" .bank=${appBanks.metal}
          .settings=${this.authored} .hint=${presetTip}></preset-picker>
      </header>
      <div class="body">
        ${this.sweep()}
        <div class="bank">
          ${this.knob('audioMetalRate', 'Sweep rate', period)}
          ${this.knob('audioMetalFocus', 'Filter focus', focus)}
          ${this.knob('audioMetalRatio', 'Ring ratio', carrier, `Root ${Math.round(this.tunedHz(s.audioRoot))} Hz. ${ratioTip}`)}
          ${this.knob('audioNoise', 'Metal level', s.audioNoise ? 'Into mixer' : 'Silent')}
        </div>
      </div>
      <footer>
        ${channelIndicator(s, 'Metal', status)}
        <div class="meter" data-tip=${dryTip}>
          <strong>Dry</strong>
          <span aria-hidden="true">L<br/>R</span>
          <stereo-meter graduated bus="Metal" label="Metal dry"
            .reader=${this.running ? this.meterLevels : undefined}></stereo-meter>
        </div>
      </footer>
    </article>`
  }
}
customElements.define('metal-studio', MetalStudio)
