import { html, LitElement, nothing } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { repeat } from 'lit/directives/repeat.js'
import { isTrigger, isNote, hostDial, hostName, type ControllerTargets, output, slider, type Route } from '@waterfallsim/studio/controls/bindings'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { curve, type SceneBindings } from '@waterfallsim/studio/ui/binding-curve'
import { emit } from '@waterfallsim/studio/ui/events'
import { signalMeter, signalPercent } from '@waterfallsim/studio/ui/signal-meter'
import '@waterfallsim/studio/ui/signal-plot'
import shared from './styles/binding-controls.css'
import styles from './styles/binding-outputs.css'

export interface OutputReading {
  link: Route
  envelope: number
  signal: number
}

/** One group of outputs from any adapter. Rows keep their DOM and focus
 * when a neighbouring output changes. This view cannot edit the router. */
export class BindingOutputs extends LitElement {
  static override properties = {
    sceneFields: { attribute: false }, targets: { attribute: false }, rows: { attribute: false }, input: { type: Number }, base: { attribute: false }, live: { attribute: false },
  }
  static override styles = [shared, styles]
  declare sceneFields?: SceneBindings
  declare targets?: ControllerTargets
  declare rows: readonly OutputReading[]
  declare input: number
  declare base?: Settings
  declare live?: Settings

  constructor() {
    super()
    this.rows = []
    this.input = 0
  }
  private transfer({ link, signal }: OutputReading) {
    const command = isTrigger(link.target)
    return html`<figure class="transfer">
      <figcaption><span>${signalPercent(this.input)} in</span><b>${signalPercent(signal)} out</b></figcaption>
      <signal-plot .label=${`${this.targets ? hostName(link.target, this.targets) : this.sceneFields!.outputName(link.target, this.base)} · ${link.shape} response`}
        .response=${guard([link], () => (x: number) => output(link, x))}
        .stepped=${command || link.shape === 'Gate'} .input=${this.input} .output=${signal}></signal-plot>
      <small>${isNote(link.target) ? 'Velocity at press. Release ends this note.' : command ? `Fires at ${link.amount}% after shaping. Release to rearm.` :
        'The dot shows the live signal. The line shows the settled response.'}</small>
    </figure>`
  }
  private row({ link, envelope, signal }: OutputReading, index: number) {
    const { target, amount, shape, mode, attack, release } = link
    const field = slider(target)
    const command = isTrigger(target)
    const type = isNote(target) ? 'Hold to play' : field || hostDial(target) ? mode : command ? 'Press' : 'Motion'
    const name = this.targets ? hostName(target, this.targets) : this.sceneFields!.outputName(target, this.base)
    return html`<button class="output" aria-label=${`Edit ${name}`} ?data-live=${!!signal}
      @click=${() => emit(this, 'edit-output', index)}>
      <span class="cable"></span>
      <span class="graph">${curve(shape, command ? this.input : envelope)}<span>${shape}</span></span>
      <span class="details"><b>${name}</b>
        <span>${type}${isNote(target) ? ' · velocity' : command ? ' · fires once' : mode === 'Absolute' ? ' · position' : ` · ${attack} / ${release} ms`}</span>
        ${field && this.base ? this.sceneFields!.routeReading(field, this.base, this.live ?? this.base) : nothing}
      </span>
      <span class="amount"><b>${command ? '≥' : target.startsWith('-') ? '−' : ''}${amount}%</b>
        <small>${signal ? `${signalPercent(signal)} out` : 'Edit'}</small></span>
      ${signalMeter(`${name} output`, signal)}
    </button>`
  }
  protected override render() {
    const { rows } = this
    return html`<div class="outputs">
      ${repeat(rows, row => row.link.target, (row, index) => this.row(row, index))}
      ${rows.length === 1 && rows[0] ? this.transfer(rows[0]) : nothing}
      ${!rows.length ? html`<p>${this.targets?.notes ? 'Free input · add a note, dial or command.' :
        this.targets ? 'Free input · add a dial or command.' : 'This input is free. Connect it to a slider, camera movement or command.'}</p>` : nothing}
    </div>`
  }
}
customElements.define('binding-outputs', BindingOutputs)
