import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { accentTitle } from '@waterfallsim/studio/ui/accent-title'
import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { html, type PropertyValues } from 'lit'
import { leakyPipe, leakyPipePresets } from '@waterfallsim/studio/scene/leaky-pipe-design'
import { arrival } from '@waterfallsim/studio/scene/arrival'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { emit } from '@waterfallsim/studio/ui/events'
import { InstrumentPanel } from '@waterfallsim/studio/ui/instrument-panel'
import { monitorStatus, stripStatus } from '@waterfallsim/studio/ui/monitor-status'
import { openStrip } from '@waterfallsim/studio/ui/open-strip'
import { arrowStep, oneWay, PressDrag } from '@waterfallsim/studio/ui/press-drag'
import { spigot } from '@waterfallsim/studio/ui/spigot'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import styles from './styles/leaky-pipe.css'

const panelTitle = accentTitle(appTitles.leakypipe, /(.{4})$/u, part => html`<span>${part}</span>`)

class LeakyPipeStudio extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  static override properties = { impact: { state: true }, fall: { state: true }, modulation: { state: true } }
  private declare impact: number
  private declare fall: number
  private readonly turn = new PressDrag()
  private previousRate = leakyPipe.defaults.audioLeakyPipeRate
  private declare modulation: boolean

  constructor() {
    super()
    this.impact = this.fall = 0
    this.modulation = false
    this.addEventListener('tune', event =>
      this.switchOn((event as CustomEvent<Partial<Settings>>).detail, 'audioLeakyPipe', 'audioMixLeakyPipeMute'))
    new VisibleMeter(this, 32, () => this.running && this.settings.audioLeakyPipe > 0, () => {
      const voice = this.readVoice?.()
      this.impact = voice?.level ?? 0
      this.fall = voice?.phase ?? 0
    }, () => { this.impact = this.fall = 0 })
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    super.willUpdate(changed)
    this.followVolume('audioLeakyPipe', this.own.audioLeakyPipe)
    if (this.own.audioLeakyPipeRate) this.previousRate = this.own.audioLeakyPipeRate
  }
  private openValve(sound: string | number, patch: Partial<Settings> = {}, strike = false) {
    this.editOwn({
      ...patch,
      ...this.bringBack('audioLeakyPipe', 'audioMixLeakyPipeMute', sound),
      ...openStrip(this.settings, 'LeakyPipe'),
    })
    if (!this.running || strike) emit(this, 'wake-voice', strike ? 'LeakyPipe' : undefined)
  }
  private closeValve() {
    this.tune({ ...this.switchOff('audioLeakyPipe', 'audioMixLeakyPipeMute'), audioMixLeakyPipeSolo: 0 })
  }

  private get blocked() {
    return monitorStatus(this.settings, this.running, 'LeakyPipe', 'Strip', this.outputs)
  }
  // The valve stays open when the listener turns down the master.
  private get open() {
    return !!this.settings.audioLeakyPipe && !stripStatus(this.settings, this.running, 'LeakyPipe', 'Strip')
  }
  private toggleValve(name?: string) {
    if (this.open) this.closeValve()
    else this.openValve(arrival(this.own, 'audioLeakyPipe', name))
  }
  private drip() {
    if (this.open) this.playNote(0)
    else this.openValve(arrival(this.own, 'audioLeakyPipe'), { audioLeakyPipeRate: 0 }, true)
  }
  private setRate(rate: number) {
    this.editOwn({ audioLeakyPipeRate: Math.max(0, Math.min(300, Math.round(rate))) })
  }
  private keyTurn(event: KeyboardEvent) {
    if (this.turn.escape(event)) return
    const step = arrowStep(event)
    if (!step) return
    event.preventDefault()
    event.stopPropagation()
    this.setRate(this.own.audioLeakyPipeRate + step[0] + step[1])
  }
  private grab(event: PointerEvent, name?: string) {
    const rate = this.own.audioLeakyPipeRate
    const travel = oneWay()
    this.turn.start(event, {
      press: () => this.toggleValve(name),
      move: (x, y) => this.setRate(rate + 1.5 * travel(x, y)),
      undo: () => this.editOwn({ audioLeakyPipeRate: rate }),
    })
  }
  override disconnectedCallback() {
    this.turn.drop()
    super.disconnectedCallback()
  }

  protected override render() {
    const s = this.settings
    const { open, turn } = this
    const selected = leakyPipePresets.find(({ patch }) =>
      (Object.keys(patch) as (keyof typeof patch)[]).every(key => patch[key] === s[key]))
    const rate = Math.round(s.audioLeakyPipeRate)
    const mapped = (Object.keys(leakyPipe.controls) as (keyof typeof leakyPipe.controls)[])
      .some(key => s.routes[key])
    const caption = open ? 'Close valve' : 'Open valve'
    const hint = 'Press the wheel to open or close. Drag up or right for faster drops. Hold Shift for fine dragging or use the arrow keys.'
    return html`<article>
      <header>
        <i class="screw"></i>
        <h1>${panelTitle}</h1>
        <output>${!s.audioLeakyPipe ? 'Valve closed' : this.blocked || (rate ? rate + ' drips/min' : 'Manual')}</output>
        <i class="screw"></i>
      </header>
      <div class="presets" role="group" aria-label="Leaks">
        ${leakyPipePresets.map(p => html`<button type="button" aria-pressed=${open && p === selected}
          @click=${() => this.openValve(p.name, p.patch)}>${p.name}</button>`)}
      </div>
      <section class="tank" aria-label="Tap">
        ${spigot(s.audioLeakyPipeRate, this.impact, this.fall)}
        <button type="button" class="valve" aria-label=${caption} aria-description=${hint} data-tip=${hint}
          aria-pressed=${open} @pointerdown=${(e: PointerEvent) => this.grab(e, selected?.name)}
          @pointermove=${turn.move} @pointerup=${turn.end} @pointercancel=${turn.cancel}
          @lostpointercapture=${turn.cancel} @keydown=${inputDispatcher.focused(this.keyTurn)}
          @click=${(e: MouseEvent) => { if (!e.detail) this.toggleValve(selected?.name) }}>
          <span>${caption}</span></button>
        <span class="legend">↕ Rate</span>
        <button type="button" class="drop" @click=${this.drip}
          data-tip="Play one drop. With the valve closed, this starts in Manual mode.">
          <span>Drip once</span></button>
      </section>
      <div class="controls" id="knobs" ?data-routes=${this.modulation || mapped}>
        ${this.dial('audioLeakyPipe', 'Volume')}
        ${this.dial('audioLeakyPipeRate', 'Rate')}
        ${this.dial('audioLeakyPipeScatter', 'Jitter')}
        ${this.dial('audioLeakyPipePitch', 'Plink')}
        ${this.dial('audioLeakyPipeRing', 'Hollow')}
        ${this.dial('audioLeakyPipeWidth', 'Width')}
      </div>
      <footer>
        <i class="screw"></i>
        <button type="button" class="manual" aria-pressed=${!rate}
          data-tip="Stop automatic drops. Press again to bring back the previous rate."
          @click=${() => this.editOwn({ audioLeakyPipeRate: rate ? 0 : this.previousRate })}>Manual</button>
        <span>${!rate ? 'Tap the drop to play' : 'Drag the wheel to set the rate'}</span>
        <button type="button" class="manual" aria-controls="knobs" aria-expanded=${this.modulation || mapped}
          ?disabled=${mapped} data-tip=${mapped ? 'Modulation stays visible while connected.' : 'Show the modulation and sidechain sockets.'}
          @click=${() => { this.modulation = !this.modulation }}>Mod</button>
        <i class="screw"></i>
      </footer>
    </article>`
  }
}
customElements.define('leakypipe-studio', LeakyPipeStudio)
