import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { html, nothing, type PropertyValues } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { keyed } from 'lit/directives/keyed.js'
import { repeat } from 'lit/directives/repeat.js'
import type { MacroTarget } from '@waterfallsim/studio/scene/macro-dials'
import { addArm, editArm, octopusLimit, octopusSource, octopusTarget, pictureBlocked, setSource } from '@waterfallsim/studio/scene/octopus'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'
import { slideHolds, slideRests } from '@waterfallsim/studio/scene/rock-slide'
import { settingScale } from '@waterfallsim/studio/scene/value-scale'
import { sliderLabel } from '@waterfallsim/studio/ui/catalog'
import { controlAvailable, keepsFocus } from '@waterfallsim/studio/ui/concealed'
import { SettingsPanel, type Field } from '@waterfallsim/studio/ui/fields'
import { overtaken } from '@waterfallsim/studio/ui/jump-line'
import type { MacroAssignment } from '@waterfallsim/studio/ui/macro-target'
import '@waterfallsim/studio/ui/macro-target'
import '@waterfallsim/studio/ui/parameter-picker'
import { displayValue } from '@waterfallsim/studio/ui/parameter-help'
// The California two-spot octopus rendered by the Tidepool WebGPU scene.
// Source frame ff2feaf5e, docs/reviews/tidepool/octopus.webp.
import reef from './octopus.webp'
import styles from './styles/octopus.css'

const suggestions: readonly Parameter[] = ['flow', 'mist', 'wind', 'elevation', 'audioSpray', 'gravity']
const arms = Array.from({ length: octopusLimit }, (_, i) => i)

/** Octopus is a view onto the scene's routing. Nothing in the signal path
 * depends on the window being open, visible or even loaded. */
export class OctopusStudio extends SettingsPanel {
  static override styles = [...super.styles, styles]
  static override properties = {
    live: { attribute: false }, scene: { attribute: false }, choosing: { state: true },
  }
  declare live?: Settings
  declare scene?: object
  declare private choosing?: boolean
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
    if (changed.has('scene') || changed.has('editVisit') || (previous && previous.octopus.source !== this.settings.octopus.source))
      this.choosing = false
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
  override disconnectedCallback() {
    this.pending = undefined
    super.disconnectedCallback()
  }

  /** A jump from the inspector opens the assigned arm without touching
   * the source, even when the source belongs to a different app. */
  async reveal(field: Field) {
    const owner = this.sliderVisit
    await this.updateComplete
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
      return html`<parameter-picker ?compact=${input} .suggestions=${suggestions} .allow=${allowed}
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

  private jump(i: number) {
    const row = this.renderRoot.querySelectorAll<MacroAssignment>('macro-assignment')[i]
    if (row) row.reveal()
    else this.renderRoot.querySelector<HTMLElement>('.destinations parameter-picker')?.focus()
  }

  private tank(live: Settings) {
    const { targets } = this.settings.octopus
    return html`<div class="tank" role="group" aria-label="Destination meters">
      <img src=${reef} alt="California two-spot octopus on the Tidepool reef" width="1920" height="1080" draggable="false">
      ${arms.map(i => {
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
      })}
    </div>`
  }

  protected override render() {
    const s = this.settings, live = this.live ?? s, owner = this.sliderVisit
    const { source, targets } = s.octopus
    const master = source === 'octopusInput'
    const reading = live[source] !== s[source] ? live[source] : undefined
    // An unchanged input keeps its DOM and focus across visits. The slider
    // retires its own key and pointer gestures. Replace the assignment forms
    // so a late change from a numeric editor cannot rewire another scene.
    return html`<article>
      <header>
        <h2>${appTitles.octopus}</h2>
        <span>${targets.length} / ${octopusLimit} arms</span>
      </header>
      <div class="console">
        <section class="source" aria-label="Input">
          ${this.tank(live)}
          <div class="patch">
            <div class="heading">
              <h3>Input</h3>
              <button type="button" class="change" aria-expanded=${!!this.choosing}
                @click=${this.toggleSource}>${this.choosing ? 'Cancel' : 'Change input'}</button>
            </div>
            ${this.choosing ? this.pick(true) : nothing}
            ${keyed(source, this.slider(source, sliderLabel(source), undefined, true, undefined, undefined, reading))}
            ${master ? nothing : keyed(owner, html`<button type="button" class="restore" data-setting="octopusInput"
              @click=${() => {
                if (owner !== this.sliderVisit || source !== this.settings.octopus.source || !controlAvailable(this)) return
                this.choosing = false
                this.wire(setSource(this.settings, 'octopusInput'), 'input')
              }}>Use the Octopus dial</button>`)}
            <p>${master ? 'Turn the dial or map a signal to it. Change input to follow a scene control.'
              : 'This dial edits the scene control. Its movements here or elsewhere drive every arm.'}</p>
            <p>Master volume belongs to the listener. Use a channel level for volume changes in Octopus.</p>
          </div>
        </section>
        ${keyed(owner, html`<section class="destinations" aria-label="Destinations">
          <h3>Destinations</h3>
          <p>${targets.length ? 'Open an arm to set its range, reverse it or shape its curve.'
            : 'Choose a control below. Try Mist density and Crosswind together, then turn the input.'}</p>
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
          </div>`))}
          ${targets.length < octopusLimit ? this.pick(false)
            : html`<p role="status">All eight arms are connected. Remove a destination to add another.</p>`}
        </section>`)}
      </div>
    </article>`
  }
}

customElements.define('octopus-studio', OctopusStudio)
