import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { html, nothing, type PropertyValues } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { keyed } from 'lit/directives/keyed.js'
import { repeat } from 'lit/directives/repeat.js'
import type { MacroTarget } from '@waterfallsim/studio/scene/macro-dials'
import { addArm, editArm, octopusLimit, octopusSource, octopusTarget, pictureBlocked, playOctopus, setSource } from '@waterfallsim/studio/scene/octopus'
import { firstSceneLane, scoreSource } from '@waterfallsim/studio/scene/scene-signals'
import { editRoute, setConnection, sidechainConnection } from '@waterfallsim/studio/scene/routing'
import type { Sidechain } from '@waterfallsim/studio/scene/sidechain'
import { draftFrame, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import { slideHolds, slideRests } from '@waterfallsim/studio/scene/rock-slide'
import { settingScale } from '@waterfallsim/studio/scene/value-scale'
import { sliderLabel } from '@waterfallsim/studio/ui/catalog'
import { controlAvailable, keepsFocus } from '@waterfallsim/studio/ui/concealed'
import { SettingsPanel, type Field } from '@waterfallsim/studio/ui/fields'
import { emit, sidechainBankReady } from '@waterfallsim/studio/ui/events'
import { depthFor, newConnection, percent, predict, signalName, simulationSources } from '@waterfallsim/studio/ui/input-routing'
import type { SidechainValue } from '@waterfallsim/studio/ui/sidechain-fields'
import '@waterfallsim/studio/ui/sidechain-fields'
import { overtaken } from '@waterfallsim/studio/ui/jump-line'
import type { MacroAssignment } from '@waterfallsim/studio/ui/macro-target'
import '@waterfallsim/studio/ui/macro-target'
import '@waterfallsim/studio/ui/parameter-picker'
import { labelWords } from '@waterfallsim/studio/ui/screen-words'
import { displayValue } from '@waterfallsim/studio/ui/parameter-help'
// The California two-spot octopus rendered by the Tidepool WebGPU scene.
// Source frame ff2feaf5e, docs/reviews/tidepool/octopus.webp.
import reef from './octopus.webp'
import type { OctopusMix } from '@waterfallsim/studio/ui/octopus-mix'
import '@waterfallsim/studio/ui/octopus-mix'
import terminal from './styles/signal-terminal.css'
import styles from './styles/octopus.css'

const suggestions: readonly Parameter[] = ['flow', 'mist', 'wind', 'elevation', 'audioSpray', 'gravity']
const arms = Array.from({ length: octopusLimit }, (_, i) => i)

// Stable saved IDs. Display names come from the same catalog as the full picker.
const kick = 30
const shortcuts = [12, 8, kick] as const
const connected = (base: Settings, key: Parameter) => !!((base.routes[key] ?? 0) & 16)
const formatted = (key: Parameter, value: number) => displayValue(key, settingScale(key).round(value))

// Ask the same arm evaluator used in playback. This includes the current
// pivot, reversed or stepped curves and picture restrictions. Isolate the
// shared SC here. The live controls show the sum with all other drivers.
function projection(base: Settings) {
  const key = base.octopus.source
  const { lane, amount, range } = sidechainConnection(base, key)
  const { quiet, peak } = predict(base, key, lane, amount, range)
  const at = (value: number) => {
    const frame = draftFrame(base)
    frame[key] = value
    playOctopus(base, frame)
    return frame
  }
  return { base, quiet: at(quiet), peak: at(peak) }
}

/** Octopus is a view onto the scene's routing. Nothing in the signal path
 * depends on the window being open, visible or even loaded. */
export class OctopusStudio extends SettingsPanel {
  static override styles = [...super.styles, styles, terminal]
  static override properties = {
    manual: { state: true }, live: { attribute: false }, scene: { attribute: false }, choosing: { state: true }, mapping: { state: true }, editingArm: { state: true },
  }
  declare live?: Settings
  declare scene?: object
  declare private manual: boolean | undefined
  declare private choosing?: boolean
  declare private mapping?: boolean
  declare private editingArm: Parameter | undefined
  private chain: Sidechain | undefined
  private readonly simulation = simulationSources(this)
  private readonly words = labelWords(this)
  private preview: ReturnType<typeof projection> | undefined
  private readonly refresh = () => this.requestUpdate()
  private pending: {
    visit: object | undefined
    before: Settings['octopus']
    after: Settings['octopus']
    focus: 'input' | 'last' | number
    current: () => boolean
  } | undefined

  protected override get sliderVisit() { return this.scene ?? this.editVisit }

  protected override willUpdate(changed: PropertyValues<this>) {
    super.willUpdate(changed)
    const previous = changed.get('settings')
    if (changed.has('scene') || changed.has('editVisit') || (previous && previous.octopus.source !== this.settings.octopus.source)) {
      this.choosing = false
      this.mapping = false
      this.editingArm = undefined
    }
    if (this.editingArm && !this.settings.octopus.targets.some(t => t.key === this.editingArm))
      this.editingArm = undefined
    // A live meter update doesn't change either endpoint.
    if (this.preview?.base !== this.settings)
      this.preview = !this.settings.octopus.mix && connected(this.settings, this.settings.octopus.source) ? projection(this.settings) : undefined
  }

  /** A last assignment removes the picker. A removal takes its own
   * button with it. Wait for the parent to return the matching routing
   * before moving focus, even when the edit crosses several Lit hosts. */
  private wire(patch: Partial<Settings>, focus: 'input' | 'last' | number) {
    if (!patch.octopus || !controlAvailable(this)) return
    this.pending = { visit: this.sliderVisit, before: this.settings.octopus, after: patch.octopus, focus, current: keepsFocus(this) }
    this.tune(patch)
  }
  protected override updated(changed: PropertyValues<this>) {
    super.updated(changed)
    const job = this.pending
    if (!job) return
    const current = this.settings.octopus
    if (this.sliderVisit === job.visit && current === job.before) return
    this.pending = undefined
    const { after, focus } = job
    if (!job.current() || !controlAvailable(this) || this.sliderVisit !== job.visit || current.source !== after.source ||
        current.targets.length !== after.targets.length ||
        current.targets.some((t, i) => t.key !== after.targets[i]?.key)) return
    if (focus === 'last') {
      const row = this.renderRoot.querySelectorAll<MacroAssignment>('macro-assignment')[octopusLimit - 1]
      if (row) void row.updateComplete.then(() => {
        if (job.current() && this.sliderVisit === job.visit && controlAvailable(row) && this.settings.octopus.source === after.source &&
            row.target.key === after.targets[octopusLimit - 1]?.key && !overtaken(this)) row.reveal()
      })
    } else {
      const button = focus === 'input' ? this.renderRoot.querySelector<HTMLButtonElement>('.change')
        : this.renderRoot.querySelectorAll<HTMLButtonElement>('.port')[focus]
      if (!button || !controlAvailable(button)) return
      button.focus({ preventScroll: true })
      button.scrollIntoView({ block: 'nearest' })
    }
  }
  override connectedCallback() {
    super.connectedCallback()
    emit(this, 'get-chain', (chain: Sidechain) => { this.chain = chain })
    this.chain?.addEventListener('status', this.refresh)
    this.refresh()
  }
  override disconnectedCallback() {
    this.chain?.removeEventListener('status', this.refresh)
    this.chain = undefined
    this.pending = undefined
    super.disconnectedCallback()
  }

  /** A jump from the inspector opens the assigned arm without touching
   * the source, even when the source belongs to a different app. */
  // A fresh scene opens on the signal mixer. A jump to its manual dial
  // can switch views without assigning an arm or replacing a live mix.
  openSetting(field: Field) {
    if (field === 'octopusInput' && !this.settings.octopus.mix && !overtaken(this)) this.manual = true
  }

  async reveal(field: Field) {
    const owner = this.sliderVisit
    await this.updateComplete
    const mix = this.renderRoot.querySelector<OctopusMix>('octopus-mix')
    if (mix && owner === this.sliderVisit && !overtaken(this)) return mix.reveal(field)
    const row = [...this.renderRoot.querySelectorAll<MacroAssignment>('macro-assignment')]
      .find(item => item.target.key === field)
    if (!row) return false
    await row.updateComplete
    if (owner !== this.sliderVisit || !controlAvailable(row) || row.target.key !== field || overtaken(this)) return false
    row.reveal(true)
    return true
  }

  private async toggleSource() {
    const owner = this.sliderVisit, current = keepsFocus(this)
    this.choosing = !this.choosing
    await this.updateComplete
    if (!current() || !controlAvailable(this) || owner !== this.sliderVisit) return
    this.renderRoot.querySelector<HTMLElement>(this.choosing ? '.source parameter-picker' : '.change')?.focus()
  }

  private readonly cancelPicker = (event: KeyboardEvent) => {
    // SearchField uses the first Escape to clear a nonempty query.
    if (event.key !== 'Escape' || event.defaultPrevented || !this.choosing) return
    event.preventDefault()
    event.stopPropagation()
    void this.toggleSource()
  }

  private pick(input: boolean) {
    const { source, targets } = this.settings.octopus
    const owner = this.sliderVisit
    // Rebuild the choices only when the available keys change.
    return guard([owner, source, ...targets.map(t => t.key)], () => {
      const allowed = (key: string): key is Parameter => key !== source && !targets.some(t => t.key === key)
        && (input ? octopusSource(key) : octopusTarget(key, source))
      return html`<parameter-picker compact browse .suggestions=${suggestions} .allow=${allowed}
        .label=${input ? 'Find an input…' : 'Add a destination…'}
        @keydown=${inputDispatcher.focused(input ? this.cancelPicker : nothing)}
        @choose-parameter=${(event: CustomEvent<Parameter>) => {
          if (owner !== this.sliderVisit || !(event.currentTarget instanceof Element) ||
              !controlAvailable(event.currentTarget) || !allowed(event.detail) ||
              source !== this.settings.octopus.source || (input && !this.choosing)) return
          if (input) {
            this.choosing = false
            this.wire(setSource(this.settings, event.detail), 'input')
          } else {
            const patch = addArm(this.settings, event.detail)
            if (patch.octopus?.targets.length === octopusLimit) this.wire(patch, 'last')
            else this.tune(patch)
          }
        }}></parameter-picker>`
    })
  }

  // A first patch should work with sound off and undo in one step. Leave
  // existing inputs and even dormant calibrations for the user to restore.
  private starter() {
    const s = this.settings, owner = this.sliderVisit
    const key = 'octopusInput'
    if (!this.simulation() || s.octopus.source !== key || s.octopus.targets.length || s.routes[key] ||
        s.routeAmounts[key]?.[16] !== undefined || s.routeRanges[key]?.[16] || s.chainLanes[key]) return nothing
    return html`<button class="starter" type="button" @click=${(e: Event) => {
      if (owner !== this.sliderVisit || s !== this.settings || !(e.currentTarget instanceof HTMLElement) ||
          !controlAvailable(e.currentTarget) || !sidechainBankReady(this)) return
      const draft = draftFrame(s)
      Object.assign(draft, addArm(draft, 'mist'))
      const pair = addArm(draft, 'wind')
      const { amount } = newConnection(s, key, kick)
      this.wire({ ...pair, ...editRoute(s, { key, bit: 16, lane: kick, amount }) }, 0)
    }}>Try Kick → Mist + Crosswind</button>`
  }

  private jump(i: number) {
    const row = this.renderRoot.querySelectorAll<MacroAssignment>('macro-assignment')[i]
    if (row) row.reveal()
    else this.renderRoot.querySelector<HTMLElement>('.destinations parameter-picker')?.focus()
  }

  private tank(live: Settings) {
    const { source, targets } = this.settings.octopus
    return html`<div class="tank" role="group" aria-label="Destination meters">
      <img src=${reef} alt="California two-spot octopus on the Tidepool reef" width="1920" height="1080" draggable="false">
      <div class="brand">
        <h2>${appTitles.octopus}</h2>
        <span>${sliderLabel(source)} → ${targets.length} / ${octopusLimit} arms</span>
      </div>
      <div class="ports">${arms.map(i => {
        const arm = targets[i], free = i === targets.length
        const value = arm ? live[arm.key] : 0
        const scale = arm && settingScale(arm.key)
        const amount = scale ? Math.round(100 * scale.to(value)) : 0
        const name = arm && scale ? sliderLabel(arm.key) + ' · ' + displayValue(arm.key, scale.round(value)) : ''
        return html`<button type="button" class="port" ?disabled=${!arm && !free} ?data-connected=${!!arm}
          aria-label=${arm ? 'Edit arm ' + (i + 1) + ' · ' + sliderLabel(arm.key) : free ? 'Add a destination' : 'Arm ' + (i + 1) + ' free'}
          aria-description=${name || (free ? 'Choose a control for the next free arm.' : nothing)}
          data-tip=${name || (free ? 'Add a destination' : nothing)}
          style=${'--level:' + amount + '%'} @click=${() => this.jump(i)}>
          <span>${free ? '+' : i + 1}</span>
        </button>`
      })}</div>
    </div>`
  }

  // Route edits go through the same guarded path as every SC socket. A
  // numeric draft, an old picker or a late pointer-up must never reconnect
  // a source on the next visit, even if the two scenes look identical.
  private routeEditor(key: Parameter) {
    const base = this.settings, owner = this.sliderVisit, source = base.octopus.source
    const mode = this.chain?.mode, identity = this.chain?.identity
    const current = (e: Event) => owner === this.sliderVisit && source === this.settings.octopus.source &&
      (key === source || this.settings.octopus.targets.some(t => t.key === key)) && identity === this.chain?.identity &&
      mode === this.chain?.mode && e.currentTarget instanceof HTMLElement && controlAvailable(e.currentTarget) &&
      sidechainBankReady(this)
    const write = (e: Event, next: SidechainValue) => {
      if (!current(e)) return
      emit(this, 'route-amount', { key, bit: 16, lane: next.lane, amount: next.amount, range: next.range ?? null })
    }
    const fields = () => keyed(identity, html`<sidechain-fields .base=${base} .param=${key} .label=${sliderLabel(key)}
        .active=${connected(base, key)} .value=${sidechainConnection(base, key)}
        @tune=${(e: Event) => { if (!current(e)) e.stopPropagation() }}
        @sc-edit=${(e: CustomEvent<SidechainValue>) => write(e, e.detail)}></sidechain-fields>`)
    return { current, write, fields }
  }

  private sidechain(live: Settings) {
    const base = this.settings, mode = this.chain?.mode
    const key = base.octopus.source, label = sliderLabel(key)
    const value = sidechainConnection(base, key)
    const { lane, amount, range } = value
    const active = connected(base, key)
    const saved = lane || range || base.routeAmounts[key]?.[16] !== undefined
    const name = signalName(lane, mode), depth = depthFor(base, lane)
    const offline = lane < firstSceneLane && !mode
    const { current, write, fields } = this.routeEditor(key)
    const quick = (e: Event, next: SidechainValue) => {
      if (connected(this.settings, key)) return
      this.renderRoot.querySelector<HTMLButtonElement>('.mapping')?.focus({ preventScroll: true })
      write(e, next)
    }
    const preview = this.preview
    return html`<section class="sidechain" aria-label="Sidechain">
      <div class="heading">
        <h3>Sidechain</h3>
        <button class="mapping" type="button" aria-expanded=${!!this.mapping}
          @click=${() => { this.mapping = !this.mapping }}>${this.mapping ? 'Close editor' : active ? 'Edit mapping' : 'All sources'}</button>
      </div>
      ${this.mapping ? fields()
        : preview ? html`<div class="signal">
          <strong>${name}</strong>
          <span>→ ${label}</span>
        </div>
        <div class="travel">
          <span>Quiet<b>${formatted(key, preview.quiet[key])}</b></span>
          <span>Live<b>${formatted(key, live[key])}</b></span>
          <span>Peak<b>${formatted(key, preview.peak[key])}</b></span>
        </div>
        <route-amount .label=${'Sidechain amount · ' + label} .amount=${amount}
          @edit-amount=${(e: CustomEvent<number>) => write(e, { ...value, amount: e.detail })}></route-amount>
        ${offline ? html`<p role="status">Input disconnected. Open ${appTitles.input} to connect a source.</p>`
          : preview.quiet[key] === preview.peak[key] ? html`<p role="status">${!depth ? 'Shared depth is zero.'
            : !amount ? 'Amount is zero.' : 'No travel. Reverse the amount or widen the range.'}</p>`
          : depth !== 100 ? html`<p>Shared depth ${depth}%</p>` : nothing}`
        : html`<p>Pick a signal to move ${label} and every linked arm.</p>
          ${saved && !offline ? html`<button type="button" class="reconnect"
            @click=${(e: Event) => quick(e, value)}>Reconnect ${name} · ${percent(amount)}</button>` : nothing}
          <div class="quick">${shortcuts.filter(id => scoreSource(id) || this.simulation()).map(id => html`<button type="button"
            @click=${(e: Event) => quick(e, newConnection(base, key, id))}>${signalName(id)}</button>`)}</div>`}
      <div class="links">
        ${active ? html`<button type="button" class="disconnect" @click=${(e: Event) => {
          if (!current(e)) return
          this.renderRoot.querySelector<HTMLButtonElement>('.mapping')?.focus({ preventScroll: true })
          this.mapping = false
          this.tune(setConnection(this.settings, key, 16, false))
        }}>Disconnect</button>` : nothing}
      </div>
    </section>`
  }

  private armSignal(t: MacroTarget) {
    const s = this.settings, key = t.key, own = connected(s, key)
    const blocked = pictureBlocked(s, key)
    const replaces = own && s.routeRanges[key]?.[16] && Math.abs(s.routeAmounts[key]?.[16] ?? 1) === 1
    const low = this.preview?.quiet[key] ?? t.low, high = this.preview?.peak[key] ?? t.high
    const open = this.editingArm === key
    return html`<div class="arm-signal">
      <span>${blocked ? 'Picture skipped' : formatted(key, low) + ' → ' + formatted(key, high)}</span>
      <button type="button" ?data-connected=${own} aria-label=${'Sidechain for ' + sliderLabel(key)}
        aria-expanded=${open} data-tip=${'Edit a separate sidechain for ' + sliderLabel(key)}
        @click=${() => { this.editingArm = open ? undefined : key }}>${open ? 'Close SC' : own
          ? 'SC · ' + signalName(s.chainLanes[key] ?? 0, this.chain?.mode) : this.words('+ SC', 'Sidechain')}</button>
      ${replaces ? html`<small>Full SC range overrides this arm. Lower its amount to blend.</small>` : nothing}
    </div>
    ${open ? this.armEditor(key) : nothing}`
  }

  private armEditor(key: Parameter) {
    const editor = this.routeEditor(key), own = connected(this.settings, key)
    return html`<div class="arm-editor">
      ${editor.fields()}
      <div class="links">
        ${own ? html`<button type="button" class="disconnect" @click=${(e: Event) => {
          if (!editor.current(e)) return
          const mix = this.renderRoot.querySelector<OctopusMix>('octopus-mix')
          if (mix) mix.focusDriver()
          else this.renderRoot.querySelector<HTMLButtonElement>('.arm-signal button[aria-expanded=true]')?.focus()
          this.editingArm = undefined
          this.tune(setConnection(this.settings, key, 16, false))
        }}>Disconnect</button>` : nothing}
      </div>
    </div>`
  }

  /** Reveal an existing view without rewiring the input or assigning an arm. */
  async inspectRouting(manual: boolean) {
    if (this.settings.octopus.mix || overtaken(this)) return
    this.manual = manual
    await this.updateComplete
  }

  // Each routing view replaces the button that opened it. Restore the keyboard
  // to the corresponding control only while the same scene still owns focus.
  private async switchRouting(manual: boolean) {
    const owner = this.sliderVisit, current = keepsFocus(this)
    this.editingArm = undefined
    this.manual = manual
    await this.updateComplete
    const mix = this.renderRoot.querySelector<OctopusMix>('octopus-mix')
    if (mix) await mix.updateComplete
    if (!current() || owner !== this.sliderVisit || !controlAvailable(this)) return
    if (manual) this.renderRoot.querySelector<HTMLButtonElement>('.change')?.focus()
    else mix?.focusRouting()
  }

  private mixer() {
    const base = this.settings, owner = this.sliderVisit, device = this.chain?.identity
    const current = () => owner === this.sliderVisit && base.octopus === this.settings.octopus &&
      device === this.chain?.identity && controlAvailable(this)
    return keyed(owner, html`<octopus-mix .base=${base} .live=${this.live ?? base}
      .device=${device} .mode=${this.chain?.mode} .editing=${this.editingArm}
      @manual-routing=${() => {
        if (!current() || base.octopus.mix?.sources.length) return
        if (base.octopus.mix) this.tune({ octopus: { source: base.octopus.source, targets: base.octopus.targets } })
        void this.switchRouting(true)
      }}
      @arm-driver=${(e: CustomEvent<Parameter | undefined>) => { if (current()) this.editingArm = e.detail }}
      @assign=${(e: CustomEvent<{ before: Settings['octopus'], octopus: Settings['octopus'] }>) => {
        if (!current() || e.detail.before !== base.octopus || !sidechainBankReady(this)) return
        this.tune({ octopus: e.detail.octopus })
      }}>${this.editingArm ? keyed(this.editingArm, this.armEditor(this.editingArm)) : nothing}</octopus-mix>`)
  }

  protected override render() {
    const s = this.settings, live = this.live ?? s, owner = this.sliderVisit
    const { source, targets } = s.octopus
    const master = source === 'octopusInput'
    const manual = this.manual ?? (!master || !!targets.length || !!s.routes[source])
    if (s.octopus.mix || !manual) return this.mixer()
    const reading = live[source] !== s[source] ? live[source] : undefined
    // An unchanged input keeps its DOM and focus across visits. The slider
    // retires its own key and pointer gestures. Replace the assignment forms
    // so a late change from a numeric editor cannot rewire another scene.
    return html`<article>
      ${this.tank(live)}
      <div class="links"><button @click=${() => this.switchRouting(false)}>
        Mix sources</button><span>Blend envelopes before mapping them to controls.</span></div>
      <div class="console">
        <div class="controller">
          <section class="source" aria-label="Input">
            <div class="heading">
              <h3>Input</h3>
              <button type="button" class="change" aria-expanded=${!!this.choosing}
                @click=${this.toggleSource}>${this.choosing ? 'Cancel' : 'Change input'}</button>
            </div>
            ${this.choosing ? html`${this.pick(true)}
              <p>Changing input leaves each sidechain on its original control.</p>` : nothing}
            ${keyed(source, this.slider(source, sliderLabel(source), undefined, false, undefined, undefined, reading))}
            ${master ? nothing : keyed(owner, html`<button type="button" class="restore" data-setting="octopusInput"
              @click=${() => {
                if (owner !== this.sliderVisit || source !== this.settings.octopus.source || !controlAvailable(this)) return
                this.choosing = false
                this.wire(setSource(this.settings, 'octopusInput'), 'input')
              }}>Use the Octopus dial</button>`)}
            ${master ? nothing : html`<p>Editing this input also changes ${sliderLabel(source)} in the scene.</p>`}
          </section>
          ${keyed(owner, keyed(source, this.sidechain(live)))}
        </div>
        ${keyed(owner, html`<section class="destinations" aria-label="Destinations">
          <div class="heading"><h3>Destinations</h3><span>${targets.length} / ${octopusLimit}</span></div>
          <p>${targets.length ? this.preview ? 'Quiet → peak shows the shared sidechain alone. Open an arm to shape its range.'
            : 'Open an arm to edit its range, reverse it or shape its curve.'
            : 'Choose controls below, then move the input or pick a sidechain.'}</p>
          ${this.starter()}
          ${slideHolds(source, s) || targets.some(t => slideHolds(t.key, s))
            ? html`<p role="status">${sliderLabel('lip')} · ${slideRests}</p>` : nothing}
          ${targets.some(t => pictureBlocked(s, t.key)) ? html`<p role="status">Picture input skips
            ${targets.filter(t => pictureBlocked(s, t.key)).map(t => sliderLabel(t.key)).join(', ')}. Manual edits still work.</p>` : nothing}
          ${keyed(source, repeat(targets, t => t.key, (t, i) => html`<div class="arm">
            <span aria-hidden="true">${i + 1}</span>
            <macro-assignment .target=${t} .written=${s[t.key]} .value=${live[t.key]}
              @edit-assignment=${(event: CustomEvent<MacroTarget | null>) => {
                const current = this.settings.octopus
                if (owner !== this.sliderVisit || source !== current.source || !(event.currentTarget instanceof Element) ||
                    !controlAvailable(event.currentTarget) || !current.targets.includes(t)) return
                const patch = editArm(this.settings, t.key, event.detail)
                if (event.detail) this.tune(patch)
                else this.wire(patch, i)
              }}></macro-assignment>
            ${guard([s, t, this.chain?.mode, this.chain?.identity, this.editingArm === t.key], () => this.armSignal(t))}
          </div>`))}
          ${targets.length < octopusLimit ? this.pick(false)
            : html`<p role="status">All eight arms are connected. Remove a destination to add another.</p>`}
        </section>`)}
      </div>
      <footer>Master volume belongs to the listener. Use a channel level instead.
        ${this.preview || targets.some(t => connected(s, t.key)) ? ' Save the scene to keep SC connections.' : nothing}</footer>
    </article>`
  }
}

customElements.define('octopus-studio', OctopusStudio)
