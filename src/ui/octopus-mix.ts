import { html, LitElement, nothing } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { repeat } from 'lit/directives/repeat.js'
import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { addArm, editArm, octopusLimit, octopusTarget, pictureBlocked } from '@waterfallsim/studio/scene/octopus'
import { emptyMix, mixReading, mixSource, type SignalMix } from '@waterfallsim/studio/scene/signal-mix'
import type { MacroTarget } from '@waterfallsim/studio/scene/macro-dials'
import type { Settings, Parameter } from '@waterfallsim/studio/scene/settings'
import type { Request } from '@waterfallsim/studio/scene/input-source'
import { sliderLabel } from '@waterfallsim/studio/ui/catalog'
import { controlAvailable, keepsFocus } from '@waterfallsim/studio/ui/concealed'
import { signalName, simulationSources } from '@waterfallsim/studio/ui/input-routing'
import type { ModulationDestination } from '@waterfallsim/studio/ui/modulation-destination'
import '@waterfallsim/studio/ui/modulation-destination'
import { octopusMark } from '@waterfallsim/studio/ui/octopus-mark'
import { closeOutside } from '@waterfallsim/studio/ui/floating-choice'
import { labelWords } from '@waterfallsim/studio/ui/screen-words'
import '@waterfallsim/studio/ui/signal-mixer'
import '@waterfallsim/studio/ui/parameter-picker'
import shared from './styles/signal-controls.css'
import terminal from './styles/signal-terminal.css'
import styles from './styles/octopus-mix.css'

const suggestions: readonly Parameter[] = ['mist', 'spray', 'audioTekherFM', 'audioSynthFM', 'wind', 'flow']

/** The scene adapter. Only this layer knows about Octopus assignments,
 * the old input dial, connection priority or the eight-arm limit. */
export class OctopusMix extends LitElement {
  static override styles = [shared, styles, terminal]
  static override properties = {
    base: { attribute: false }, live: { attribute: false }, device: { attribute: false },
    mode: {}, editing: {}, picking: { state: true },
  }
  declare base: Settings
  declare live: Settings
  declare device?: object
  declare mode?: Request
  declare editing?: Parameter
  declare private picking: boolean
  private readonly simulation = simulationSources(this)
  private readonly words = labelWords(this)

  constructor() {
    super()
    closeOutside(this, () => this.renderRoot.querySelector('parameter-picker'), () => { this.picking = false })
  }

  private save({ octopus }: Partial<Settings>) {
    if (!octopus || !controlAvailable(this)) return
    this.dispatchEvent(new CustomEvent('assign', { detail: { before: this.base.octopus, octopus } }))
  }
  private example() {
    const { octopus } = this.base
    if (octopus.targets.length || octopus.mix?.sources.length) return
    const mix = { ...emptyMix, sources: [mixSource(30, 70), mixSource(7, 30)] }
    const range = (key: Parameter, low: number, high: number): MacroTarget =>
      ({ key, low, high, home: this.base[key], at: 50, curve: 1, scale: 'Linear' })
    this.save({ octopus: { ...octopus, mix, targets: [range('mist', 60, 20), range('spray', 40, 100)] } })
  }
  focusDriver() {
    const rows = this.renderRoot.querySelectorAll<ModulationDestination>('modulation-destination')
    Array.from(rows).find(row => row.expanded)?.focusDriver()
  }
  focusRouting() {
    this.renderRoot.querySelector<HTMLButtonElement>('.manual-routing')?.focus()
  }
  async reveal(key: string) {
    await this.updateComplete
    const row = [...this.renderRoot.querySelectorAll<ModulationDestination>('modulation-destination')]
      .find(item => item.target.key === key)
    if (!row) return false
    await row.updateComplete
    if (!controlAvailable(row)) return false
    row.focus()
    return true
  }
  private async showPicker(enable: boolean) {
    const current = keepsFocus(this)
    this.picking = enable
    await this.updateComplete
    if (current() && controlAvailable(this))
      this.renderRoot.querySelector<HTMLElement>(enable ? 'parameter-picker' : '.add')?.focus()
  }
  private pick() {
    const { source, targets } = this.base.octopus
    return guard([source, ...targets.map(t => t.key)], () => {
      const allow = (key: string) => octopusTarget(key, source) && !targets.some(t => t.key === key)
      return html`<parameter-picker compact browse .suggestions=${suggestions} .allow=${allow} label="Find a control…"
        @keydown=${inputDispatcher.focused((e: KeyboardEvent) => {
          if (e.key !== 'Escape' || e.defaultPrevented) return
          e.preventDefault()
          e.stopPropagation()
          void this.showPicker(false)
        })}
        @choose-parameter=${(e: CustomEvent<Parameter>) => {
          if (!this.picking || !allow(e.detail) || !(e.currentTarget instanceof HTMLElement) || !controlAvailable(e.currentTarget)) return
          this.picking = false
          this.save(addArm(this.base, e.detail))
          void this.reveal(e.detail)
        }}></parameter-picker>`
    })
  }
  private destination(t: MacroTarget) {
    const { key } = t, s = this.base, open = key === this.editing
    const own = !!((s.routes[key] ?? 0) & 16)
    const replaces = own && s.routeRanges[key]?.[16] && Math.abs(s.routeAmounts[key]?.[16] ?? 1) === 1
    const instrument = key === 'audioTekherFM' ? 'Tekher · ' : key === 'audioSynthFM' ? 'Synth · ' : ''
    const name = own ? signalName(s.chainLanes[key] ?? 0, this.mode) : ''
    const notice = replaces ? name + ' replaces the mix at full SC range.' : pictureBlocked(s, key) ?
      'Picture signals are excluded from this control.' : ''
    return html`<modulation-destination .target=${t} .label=${instrument + sliderLabel(key)} .value=${this.live[key]}
      .driver=${own ? 'SC · ' + name : ''} .notice=${notice} .expanded=${open}
      @toggle-driver=${() => this.dispatchEvent(new CustomEvent('arm-driver', { detail: open ? undefined : key }))}
      @target-edit=${async (e: CustomEvent<MacroTarget | null>) => {
        if (!this.base.octopus.mix || !this.base.octopus.targets.includes(t)) return
        const index = this.base.octopus.targets.indexOf(t)
        const current = keepsFocus(this)
        this.save(editArm(this.base, key, e.detail))
        if (e.detail) return
        await this.updateComplete
        if (!current() || !controlAvailable(this)) return
        const rows = this.renderRoot.querySelectorAll<ModulationDestination>('modulation-destination')
        const next = rows[index] ?? rows[index - 1]
        if (next) next.focus()
        else this.renderRoot.querySelector<HTMLButtonElement>('.add')?.focus()
      }}>${open ? html`<slot></slot>` : nothing}</modulation-destination>`
  }
  protected override render() {
    const { targets, mix, source } = this.base.octopus
    const inputs = mix ?? emptyMix, count = inputs.sources.length
    const manual = source !== 'octopusInput' || !!this.base.routes[source] || targets.length > 0
    const scene = this.simulation()
    // The example listens to the rain and moves the mist. A host without a scene has neither.
    const allowExample = scene && !count && !targets.length && source === 'octopusInput' && !this.base.routes[source]
    return html`<div class="rack">
      <header>
        ${octopusMark}
        <div class="title"><strong>Octopus</strong><small>Modulation mixer</small></div>
        <div class="tools">
          ${allowExample ? html`<button class="add-example" @click=${this.example}>Kick + Rain example</button>` : nothing}
          ${!count ? html`<button class="manual-routing" @click=${() => this.dispatchEvent(new Event('manual-routing'))}>Manual routing</button>` : nothing}
        </div>
      </header>
      ${!this.mode && inputs.sources.some(({ lane }) => typeof lane === 'number' && lane < 4) ?
        html`<p role="status">Input disconnected. Open Input to reconnect this source.</p>` : nothing}
      ${manual && !mix ? html`<p>Adding a source switches these destinations from ${sliderLabel(source)} to the mix.
        Existing ranges stay in place.</p>` : nothing}
      <signal-mixer .mix=${inputs} .reading=${mixReading(this.live)} .mode=${this.mode} .device=${this.device}
        @mix-edit=${(e: CustomEvent<SignalMix>) => this.save({ octopus: { ...this.base.octopus, mix: e.detail } })}></signal-mixer>
      <section class="sheet" aria-label="Destinations">
        <div class="rail"><b>03</b><strong>${this.words('Destinations', 'Assigned parameters')}</strong><small>${targets.length} / ${octopusLimit}</small>
          <button class="add" ?disabled=${!count || targets.length >= octopusLimit} aria-expanded=${!!this.picking}
            @click=${() => this.showPicker(!this.picking)}>${this.picking ? 'Cancel' : this.words('+ Map control', '+ Add parameter')}</button>
        </div>
        <div class="list">${mix ? repeat(targets, t => t.key, t => this.destination(t)) : nothing}</div>
        ${this.picking && count ? this.pick() : !targets.length ? html`<p>${count ? 'Map the result to a ' + (scene ? 'scene or ' : '') + 'sound control.' :
          'Choose a source first. Each control can move in its own direction.'}</p>` : nothing}
      </section>
      <footer><small>${count ? 'M mutes · S solos · Click a source to replace it' : 'Up to three sources and eight controls'}</small>
      </footer>
    </div>`
  }
}
customElements.define('octopus-mix', OctopusMix)
