import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { accentTitle } from '@waterfallsim/studio/ui/accent-title'
import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { html, nothing, type PropertyValues } from 'lit'
import { leakyPipe, leakyPipePresets } from '@waterfallsim/studio/scene/leaky-pipe-design'
import { arrival } from '@waterfallsim/studio/scene/arrival'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { emit } from '@waterfallsim/studio/ui/events'
import { InstrumentPanel } from '@waterfallsim/studio/ui/instrument-panel'
import { monitorStatus } from '@waterfallsim/studio/ui/monitor-status'
import { arrowStep, oneWay, PressDrag } from '@waterfallsim/studio/ui/press-drag'
import { spigot } from '@waterfallsim/studio/ui/spigot'
import { TitledFace } from '@waterfallsim/studio/ui/titled-face'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import styles from './styles/leaky-pipe.css'

const panelTitle = accentTitle(appTitles.leakypipe, /(.{4})$/u, part => html`<span>${part}</span>`)

class LeakyPipeStudio extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  static override properties = {
    impact: { state: true }, fall: { state: true }, modulation: { state: true }, musicInput: { attribute: false },
  }
  declare musicInput?: 'notes' | 'free' | 'gate'
  private declare impact: number
  private declare fall: number
  private readonly turn = new PressDrag()
  private readonly titled = new TitledFace(this)
  private previousRate = leakyPipe.defaults.audioLeakyPipeRate
  private declare modulation: boolean

  constructor() {
    super()
    this.impact = this.fall = 0
    this.modulation = false
    new VisibleMeter(this, 32, () => this.running && this.settings.audioLeakyPipe > 0, () => {
      const voice = this.readVoice?.()
      this.impact = voice?.level ?? 0
      this.fall = voice?.phase ?? 0
    }, () => { this.impact = this.fall = 0 })
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    super.willUpdate(changed)
    if (changed.has('musicInput')) this.turn.drop()
    this.followVolume('audioLeakyPipe', this.own.audioLeakyPipe)
    if (this.own.audioLeakyPipeRate) this.previousRate = this.own.audioLeakyPipeRate
  }
  private openValve(sound: string | number, patch: Partial<Settings> = {}, strike = false) {
    this.editOwn({
      ...patch,
      ...this.bringBack('audioLeakyPipe', sound),
    })
    if (!this.running || strike) emit(this, 'wake-voice', strike ? 'LeakyPipe' : undefined)
  }
  private closeValve() {
    this.tune(this.switchOff('audioLeakyPipe'))
  }

  private get blocked() {
    if (this.musicInput) return this.running ? '' : 'Playback stopped'
    return monitorStatus(this.settings, this.running, 'LeakyPipe', 'Strip', this.outputs)
  }
  private get notes() {
    return this.musicInput === 'notes'
  }
  // The valve stays open when the listener turns down the master.
  private get open() {
    return (this.running || !!this.musicInput) && this.voiceOn('audioLeakyPipe')
  }
  private toggleValve(name?: string) {
    if (this.open) this.closeValve()
    else this.openValve(arrival(this.own, 'audioLeakyPipe', name))
  }
  private drip() {
    if (this.open) this.playNote(0)
    else this.openValve(arrival(this.own, 'audioLeakyPipe'), this.notes ? {} : { audioLeakyPipeRate: 0 }, true)
  }
  private setRate(rate: number) {
    this.editOwn({ audioLeakyPipeRate: Math.max(0, Math.min(300, Math.round(rate))) })
  }
  private keyTurn(event: KeyboardEvent) {
    if (this.notes) return
    if (this.turn.escape(event)) return
    const step = arrowStep(event)
    if (!step) return
    event.preventDefault()
    event.stopPropagation()
    this.setRate(this.own.audioLeakyPipeRate + step[0] + step[1])
  }
  private grab(event: PointerEvent, name?: string) {
    if (this.notes) return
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
    const { open, turn, notes } = this
    const selected = leakyPipePresets.find(({ patch }) =>
      (Object.keys(patch) as (keyof typeof patch)[]).every(key => patch[key] === s[key]))
    const rate = Math.round(s.audioLeakyPipeRate)
    const mapped = (Object.keys(leakyPipe.controls) as (keyof typeof leakyPipe.controls)[])
      .some(key => s.routes[key])
    const caption = open ? 'Close valve' : 'Open valve'
    const hint = notes ? 'Press the wheel to open or close the valve.'
      : 'Press the wheel to open or close. Drag up or right for faster drops. Hold Shift for fine dragging or use the arrow keys.'
    const timing = notes ? 'MIDI notes set the drop timing.' : undefined
    const status = notes ? 'MIDI notes' : rate ? `${rate} drips/min` : 'Manual'
    return html`<article ?data-notes=${notes}>
      <header>
        <i class="screw"></i>
        <h1>${panelTitle}</h1>
        <output>${!this.voiceOn('audioLeakyPipe') ? 'Valve closed' : this.blocked || status}</output>
        <i class="screw"></i>
      </header>
      ${this.titled.on ? nothing : html`<div class="presets" role="group" aria-label="Leaks">
        ${leakyPipePresets.map(p => html`<button type="button" aria-pressed=${open && p === selected}
          @click=${() => this.openValve(p.name, p.patch)}>${p.name}</button>`)}
      </div>`}
      <section class="tank" aria-label="Tap">
        ${spigot(notes ? 0 : s.audioLeakyPipeRate, this.impact, this.fall)}
        <button type="button" class="valve" aria-label=${caption} aria-description=${hint} data-tip=${hint}
          aria-pressed=${open} @pointerdown=${(e: PointerEvent) => this.grab(e, selected?.name)}
          @pointermove=${turn.move} @pointerup=${turn.end} @pointercancel=${turn.cancel}
          @lostpointercapture=${turn.cancel} @keydown=${inputDispatcher.focused(this.keyTurn)}
          @click=${(e: MouseEvent) => { if (notes || !e.detail) this.toggleValve(selected?.name) }}>
          <span>${caption}</span></button>
        ${notes ? nothing : html`<span class="legend">↕ Rate</span>`}
        <button type="button" class="drop" @click=${this.drip} ?disabled=${this.musicInput && !this.running}
          data-tip=${notes ? 'Play one drop during playback.' : 'Play one drop. With the valve closed, this starts in Manual mode.'}>
          <span>Drip once</span></button>
      </section>
      <div class="controls" id="knobs" ?data-routes=${this.modulation || mapped}>
        ${this.dial('audioLeakyPipe', 'Volume')}
        ${this.slider('audioLeakyPipeRate', 'Rate', undefined, true, timing)}
        ${this.slider('audioLeakyPipeScatter', 'Jitter', undefined, true, timing)}
        ${this.dial('audioLeakyPipePitch', 'Plink')}
        ${this.dial('audioLeakyPipeRing', 'Hollow')}
        ${this.dial('audioLeakyPipeWidth', 'Width')}
      </div>
      <footer>
        <i class="screw"></i>
        ${notes ? nothing : html`<button type="button" class="manual" aria-pressed=${!rate}
          data-tip="Stop automatic drops. Press again to bring back the previous rate."
          @click=${() => this.editOwn({ audioLeakyPipeRate: rate ? 0 : this.previousRate })}>Manual</button>`}
        <span>${notes ? 'Middle C plays the Plink pitch' : !rate ? 'Tap the drop to play' : 'Drag the wheel to set the rate'}</span>
        <button type="button" class="manual" aria-controls="knobs" aria-expanded=${this.modulation || mapped}
          ?disabled=${mapped} data-tip=${mapped ? 'Modulation stays visible while connected.' : 'Show the modulation and sidechain sockets.'}
          @click=${() => { this.modulation = !this.modulation }}>Mod</button>
        <i class="screw"></i>
      </footer>
    </article>`
  }
}
customElements.define('leakypipe-studio', LeakyPipeStudio)
