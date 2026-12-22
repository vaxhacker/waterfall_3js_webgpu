import { html, LitElement } from 'lit'
import { emit } from '../events'
import focus from '../styles/focus.css'
import styles from '../styles/step-wizard.css'

/** The stages of a process: where the picture is, and Back and Next. */
export class StepWizard extends LitElement {
  static override styles = [focus, styles]
  static override properties = { label: {}, steps: { attribute: false }, current: { type: Number }, loop: { type: Boolean } }
  declare label: string
  declare steps: readonly string[]
  declare current: number
  /** The last stage leads back to the first. */
  declare loop: boolean

  constructor() {
    super()
    this.label = ''
    this.steps = []
    this.current = 0
    this.loop = false
  }
  private go(by: number) {
    const { length } = this.steps
    emit(this, 'step', (this.current + by + length) % length)
  }
  protected override render() {
    const { steps, current, loop } = this
    return html`<div role="group" aria-label=${this.label}>
      <ol>${steps.map((name, i) => html`<li>
        <button type="button" class="stage" aria-current=${i === current ? 'step' : 'false'} @click=${() => emit(this, 'step', i)}><b>${i + 1}</b>${name}</button>
      </li>`)}</ol>
      <span class="move">
        <button type="button" ?disabled=${!loop && !current} @click=${() => this.go(-1)}>&lt; Back</button>
        <button type="button" ?disabled=${!loop && current === steps.length - 1} @click=${() => this.go(1)}>Next &gt;</button>
      </span>
    </div>`
  }
}
customElements.define('step-wizard', StepWizard)
