import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { keysOf, emitter } from '@waterfallsim/studio/scene/picture-devices'
import { observeSize } from '@waterfallsim/studio/ui/observe-size'
import { html, nothing, type PropertyValues } from 'lit'
import type { DesignTransit } from '@waterfallsim/studio/scene/designer-flow'
import type { Family } from '@waterfallsim/studio/scene/mote-air'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'
import type { Quench } from '@waterfallsim/studio/scene/steam'
import type { MoteClocks } from '@waterfallsim/studio/scene/mote-clocks'
import '@waterfallsim/studio/ui/brass-gauge'
import '@waterfallsim/studio/ui/brass-regulator'
import { ChamberAir, type LayerReading, type Readings } from '@waterfallsim/studio/ui/dryft-air'
import { desk, deskLayer, type DeskView, findView } from '@waterfallsim/studio/ui/dryft-desk'
import '@waterfallsim/studio/ui/dryft-picture'
import type { OpenLayer } from '@waterfallsim/studio/ui/dryft-picture'
import { pipework, type Tap } from '@waterfallsim/studio/ui/dryft-pipes'
import { type DryftStation, tubeCurve } from '@waterfallsim/studio/ui/dryft-station'
import { emit, type Field, SettingsPanel } from '@waterfallsim/studio/ui/fields'
import '@waterfallsim/studio/ui/glass-tube'
import { instrumentFor } from '@waterfallsim/studio/ui/instrument-catalog'
import '@waterfallsim/studio/ui/maker-plate'
import { revealSetting } from '@waterfallsim/studio/ui/reveal'
import { SettingHandle } from '@waterfallsim/studio/ui/setting-handle'
import styles from './styles/dryft.css'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'

const mix: DeskView = { at: 'mix' }
/** Below this width the console stacks under the picture. */
const narrow = 940

/** DRYFT edits the particle layers of the scene. They drift in
 * a vessel that the tubes feed. Eight tubes set how many, and the console beside
 * them opens the controls of one layer at a time. */
export class DryftStudio extends SettingsPanel {
  static override styles = [...super.styles, styles]
  static override properties = {
    live: { attribute: false }, running: { type: Boolean }, preview: { type: Boolean },
    readTime: { attribute: false }, readTransit: { attribute: false }, readQuench: { attribute: false }, readMotes: { attribute: false },
    view: { state: true }, active: { state: true }, noted: { state: true }, full: { state: true }, phone: { state: true },
  }
  declare live?: Settings
  declare running?: boolean
  declare preview?: boolean
  declare readTime?: () => number
  declare readTransit?: () => DesignTransit
  declare readQuench?: () => Quench
  declare readMotes?: () => MoteClocks
  declare private view: DeskView
  declare private active: Parameter | undefined
  /** The layer of the handle under the pointer. */
  declare private noted: Family | undefined
  declare private full: boolean
  declare private phone: boolean
  private drawn = -1
  private width = 0
  private readonly air = new ChamberAir(() => ({
    settings: this.settings, live: this.live ?? this.settings, seconds: this.readTime?.() ?? 0, quench: this.readQuench?.(), transit: this.readTransit?.(), clocks: this.readMotes?.(),
  }))

  constructor() {
    super()
    observeSize(this, entries => {
      const width = entries.at(-1)?.contentRect.width ?? 0
      if (!width || width === this.width) return
      this.width = width
      this.phone = width < narrow
      this.requestUpdate()
    })
    this.view = mix
    this.phone = this.full = false
    // Counts are read four times a second. The tubes redraw on a change.
    new VisibleMeter(this, 250, () => !this.preview, () => {
      if (this.air.sync().revision !== this.drawn) this.requestUpdate()
    })
  }
  /** Modulation reaches the counts through the meter, and the handles with
   * every picture. */
  protected override shouldUpdate(changes: PropertyValues<this>) {
    if (this.hasUpdated && changes.size === 1 && changes.has('live') && (this.running || this.preview)) return false
    return super.shouldUpdate(changes)
  }

  async reveal(field: Field) {
    if (keysOf(emitter).some(k => k === field)) {
      this.full = false
      await this.updateComplete
      const panel = this.renderRoot.querySelector('details')
      if (panel) panel.open = true
      return revealSetting(this, field)
    }
    const view = findView(field, this.view)
    if (!view) return false
    await this.open(view, view.at === 'layer' && deskLayer(view.layer).amount === field ? undefined : field as Parameter)
    // The vane becomes inert as soon as the narrow wind desk opens.
    // Its regulator stays reachable through the first resize.
    const station = field === 'moteWind' ? this.renderRoot.querySelector<DryftStation>('dryft-station') : null
    return revealSetting(station ?? this, field)
  }
  private get tubes() { return [...this.renderRoot.querySelectorAll<HTMLElement>('glass-tube')] }

  /** Change what the console shows. The tubes slide to their new places. */
  private async open(view: DeskView, active?: Parameter) {
    this.full = false
    const moves = (view.at === 'mix') !== (this.view.at === 'mix') || view.at !== this.view.at ||
      (view.at === 'layer' && this.view.at === 'layer' && view.layer !== this.view.layer)
    const still = !moves || matchMedia('(prefers-reduced-motion: reduce)').matches
    const before = still ? [] : this.tubes.map(tube => tube.getBoundingClientRect())
    this.view = view
    this.active = active
    this.noted = undefined
    await this.updateComplete
    if (still) return
    this.tubes.forEach((tube, i) => {
      const from = before[i], to = tube.getBoundingClientRect()
      if (!from?.height || !to.height) return
      const x = from.x + from.width / 2 - to.x - to.width / 2, y = from.bottom - to.bottom
      tube.animate([{ transform: `translate(${x}px, ${y}px) scale(${from.height / to.height})` }, { transform: 'none' }], { duration: 245, easing: 'cubic-bezier(.22,.68,.22,1)' })
    })
  }
  /** One level up, with focus on the control that opened this one. */
  private async close() {
    const { view } = this
    if (view.at === 'mix') return
    if (view.at === 'engine' && view.from) return this.open(view.from)
    const focused = this.shadowRoot?.activeElement
    await this.open(mix)
    const opener = view.at === 'layer' ? this.renderRoot.querySelector(`glass-tube[data-layer=${view.layer}]`)?.shadowRoot?.querySelector('button')
      : this.renderRoot.querySelector('dryft-picture')?.shadowRoot?.querySelectorAll<HTMLElement>('.corners button')[view.at === 'presets' ? 0 : 1]
    // A press on the picture leaves the focus where it was.
    if (focused?.localName !== 'dryft-picture') opener?.focus({ preventScroll: true })
  }
  private readonly keys = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || event.defaultPrevented) return
    if (this.full) {
      event.stopPropagation()
      this.full = false
      return
    }
    if (this.view.at === 'mix') return
    event.stopPropagation()
    void this.close()
  }
  private press(layer: Family) {
    const { view } = this
    void (view.at === 'layer' && view.layer === layer ? this.close() : this.open({ at: 'layer', layer, page: 0 }))
  }
  private openCause(field: Field) {
    if (instrumentFor(field) === 'dryft') void this.reveal(field)
    // Its owner may be another app or a folder of settings.
    else emit(this, instrumentFor(field) ? 'open-apps' : 'open-section', field)
  }

  /** Only the pull that lit the fire can put it back. A second control
   * can be used while this one is held, including one in another app. */
  private readonly fires = new WeakMap<object, { start: number, fire: boolean, doused: boolean, last: number, lit: boolean }>()
  /** Embers and their ash rise from the campfire. Asking for more lights it.
   * A drag that is taken back leaves the fire as it was. A reset or a preset
   * sends more than the one amount and is left alone. */
  private readonly light = (event: CustomEvent<Partial<Settings>>) => {
    const [key, more] = Object.keys(event.detail), { settings: s } = this
    if (more || (key !== 'cinders' && key !== 'fireAsh')) return
    const source = event.composedPath()[0]
    const pull = source instanceof SettingHandle ? source.adjustment : undefined
    let held = pull && this.fires.get(pull)
    if (pull && (!held || held.last !== s[key] || held.lit !== s.fire)) {
      held = { start: s[key], fire: s.fire, doused: this.air.doused, last: s[key], lit: s.fire }
      this.fires.set(pull, held)
    }
    const amount = event.detail[key]!, asked = amount > (held?.start ?? s[key])
    const fire = asked || (held?.fire ?? s.fire)
    if (held) {
      held.last = amount
      held.lit = fire
    }
    if (asked && this.air.doused) emit(this, 'hearth-action', 'relight')
    if (held?.doused && !asked && !this.air.doused) emit(this, 'hearth-action', 'douse')
    if (fire === s.fire) return
    event.stopPropagation()
    emit(this, 'tune', { ...event.detail, fire })
  }

  /** Keep existing amounts, shapes and weather. The two campfire tubes
   * need a burning source, just as when raised by hand. */
  private mixAll() {
    const fill = { groundFog: 68, impactMist: 96, ash: 160, fireAsh: 80, cinders: 180, pollen: 280, fireflies: 64, glitter: 115 }
    const patch: Partial<Settings> = { fire: true }
    for (const { amount } of desk) if (!this.settings[amount]) patch[amount] = fill[amount]
    if (this.air.doused) emit(this, 'hearth-action', 'relight')
    this.tune(patch)
  }
  private why({ state, cause, live }: LayerReading) {
    return state === 'closed' ? 'Closed' : cause && !live ? cause[0]!.toUpperCase() + cause.slice(1) : ''
  }
  private tube(readings: Readings, i: number) {
    const { id, name, amount, hue } = desk[i]!, reading = readings.find(item => item.id === id)!, { view } = this
    const chosen = view.at === 'layer' && view.layer === id, why = this.why(reading)
    return html`<div class="channel" ?data-chosen=${chosen} ?data-noted=${this.noted === id} style=${`--hue:${hue}`} data-name=${name}>
      <glass-tube data-layer=${id} .scene=${this.editVisit} .param=${amount} .value=${this.settings[amount]} .live=${reading.live} .label=${name} .note=${why}
        .hue=${hue} .curve=${tubeCurve} ?open=${chosen} @open-tube=${() => this.press(id)}></glass-tube>
      ${view.at === 'mix' ? html`<button type="button" class="label" tabindex="-1" @click=${() => this.press(id)}><b>${name}</b>
        <span class="set">${reading.configured}</span><span class="live" ?data-silent=${!!why}>${why || reading.live}</span></button>` : nothing}
    </div>`
  }
  /** The name and the two readings of what the console shows. */
  private identity(readings: Readings, set: number, total: number) {
    const { view } = this
    if (view.at !== 'layer') return html`<div class="identity"><h2>${view.at === 'presets' ? 'Presets' : 'Motion'}</h2>
      <p>${this.phone ? nothing : html`<span>${set} set</span>`}<span class="live">${total} live</span></p></div>`
    const { name, amount, hue } = deskLayer(view.layer), reading = readings.find(item => item.id === view.layer)!, why = this.why(reading)
    return html`<div class="identity" style=${`--hue:${hue}`}>
      <h2><button type="button" @click=${() => void this.close()} aria-label=${`${name}, back to the mixer`}>${name}</button></h2>
      <p><brass-regulator bare .scene=${this.editVisit} .param=${amount} .value=${this.settings[amount]} label="" .hue=${'#f9ead8'}></brass-regulator><span>set</span>
        ${reading.field && why ? html`<button type="button" class="reason" title="" @click=${() => this.openCause(reading.field!)}>${reading.live} live · ${why}</button>`
          : html`<span class=${why ? 'reason' : 'live'}>${reading.live} live${why ? ` · ${why}` : ''}</span>`}</p></div>`
  }
  /** Taps stand over the tubes, which share the rack evenly. */
  private pipes(readings: Readings) {
    const { view, width } = this
    if (this.phone || !width) return nothing
    const mixing = view.at === 'mix', left = mixing ? 246 : 224, room = mixing ? width - 19 - left : 324
    const open = desk.findIndex(({ id }) => view.at === 'layer' && view.layer === id), wide = open < 0 ? 0 : 72
    const each = (room - wide) / (open < 0 ? 8 : 7)
    let x = left
    const taps = desk.map(({ id, hue }, i): Tap => {
      const w = i === open ? wide : each
      x += w
      return { x: x - w / 2, hue, live: !!readings.find(item => item.id === id)?.live, chosen: i === open || id === this.noted }
    })
    const flowing = taps.some(tap => tap.live), level = mixing || open >= 0 ? 10 : 51
    return html`<svg class="pipes" aria-hidden="true">${pipework(taps, 189, level, tap => mixing ? 23 : tap.chosen && open >= 0 ? 21 : 75, flowing)}</svg>`
  }

  protected override render() {
    const { settings: s, air, view, phone } = this, readings = air.readings(), live = this.live ?? s
    this.drawn = air.revision
    const total = readings.reduce((sum, item) => sum + item.live, 0), set = readings.reduce((sum, item) => sum + item.configured, 0)
    const hue = view.at === 'layer' ? deskLayer(view.layer).hue : '#d4adff'
    return html`<article aria-label=${appTitles.dryft} @tune=${this.light} ?inert=${this.preview} ?data-phone=${phone} ?data-full=${this.full} ?data-open=${view.at !== 'mix'} style=${`--hue:${hue}`} @keydown=${inputDispatcher.focused(this.keys)}
      @open-view=${(e: CustomEvent<DeskView>) => void this.open(e.detail)} @close-desk=${() => void this.close()}
      @pick-setting=${(e: CustomEvent<Parameter | undefined>) => { this.active = e.detail }} @open-cause=${(e: CustomEvent<Field>) => this.openCause(e.detail)}>
      <div class="rim"><dryft-picture .scene=${this.editVisit} .settings=${s} .live=${live} .air=${air} .readings=${readings} .view=${view} .active=${this.active} .phone=${phone}
        .full=${this.full} @toggle-vat=${() => { this.full = !this.full; this.noted = undefined }}
        @mix-all=${this.mixAll} @open-layer=${(e: CustomEvent<OpenLayer>) => void this.open({ at: 'layer', layer: e.detail.layer, page: 0 }, e.detail.key)}
        @open-vane=${() => void (view.at === 'engine' ? this.close() : this.open({ at: 'engine', page: 0 }, 'moteWind'))}
        @open-desk=${(e: CustomEvent<'presets' | 'engine'>) => void (view.at === e.detail ? this.close() : this.open(e.detail === 'engine' ? { at: 'engine', page: 0 } : { at: 'presets' }))}
        @note-layer=${(e: CustomEvent<Family | undefined>) => { this.noted = e.detail }}></dryft-picture></div>
      <section class="deck" aria-label="Airborne particles" ?inert=${this.full}>
        <div class="meter"><brass-gauge ?strip=${phone} label="Particles aloft" caption="ALOFT" .value=${total} .room=${set}>
          ${phone ? html`<span class="key">Set <i>/</i> <em>Live</em></span>` : nothing}</brass-gauge></div>
        <maker-plate></maker-plate>
        ${view.at === 'mix' ? html`<div class="key"><span>Set</span><span>Live</span></div>` : nothing}
        <div class="rack">${desk.map((_, i) => this.tube(readings, i))}</div>${this.pipes(readings)}
        ${view.at === 'mix' ? nothing : html`${this.identity(readings, set, total)}
          <dryft-station .editVisit=${this.editVisit} .settings=${s} .pins=${this.pins} .view=${view} .active=${this.active} .air=${air} .readings=${readings} .phone=${phone}></dryft-station>`}
      </section>
    </article>
    <details class="nozzle" ?hidden=${this.full} ?inert=${this.preview}>
      <summary>Particle emitter · ${s.emitCount ? s.emitCount + ' in flight' : 'Off'}</summary>
      <div><button type="button" @click=${() => this.tune({ emitCount: s.emitCount ? 0 : 320 })}>${s.emitCount ? 'Stop jet' : 'Start jet'}</button>
        <button type="button" @click=${() => this.tune({ ...emitter.defaults, emitCount: 170, emitShape: 5, emitSize: 0.13, emitHue: 45 })}>Star fountain</button>
        <button type="button" @click=${() => this.tune({ ...emitter.defaults, emitCount: 480, emitPull: 0.27, emitShape: 3, emitHue: 178, emitGravity: 0, emitCurl: 0.7 })}>Orbit</button>
      </div>
      <div class="jet">${this.sliders(...keysOf(emitter))}</div>
    </details>`
  }
}
customElements.define('dryft-studio', DryftStudio)
