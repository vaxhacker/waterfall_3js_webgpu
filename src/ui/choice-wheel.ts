import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, LitElement } from 'lit'
import { emit } from '@waterfallsim/studio/ui/events'
import { icon } from '@waterfallsim/studio/ui/icons'
import styles from './styles/choice-wheel.css'

/** One of many named states, turned a step at a time in its own place. For a
 * list too long for a `key-rack`. Nothing opens over the picture.
 *
 * @fires choose with the new index
 * @fires pick-setting when the name is pressed */
export class ChoiceWheel extends LitElement {
  static override styles = styles
  static override properties = {
    options: { attribute: false }, value: { type: Number }, label: {}, hint: {}, setting: {}, picked: { type: Boolean, reflect: true },
  }
  declare options: readonly string[]
  declare value: number
  declare label: string
  declare hint: string
  /** The setting it stands for, so a search can find it. */
  declare setting: string
  declare picked: boolean

  constructor() {
    super()
    this.options = []
    this.value = 0
    this.label = this.hint = this.setting = ''
    this.picked = false
  }
  private step(way: number) {
    const { length } = this.options
    emit(this, 'choose', (this.value + way + length) % length)
  }
  private readonly keys = (event: KeyboardEvent) => {
    const way = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[event.key]
    if (!way) return
    event.preventDefault()
    event.stopPropagation()
    this.step(way)
  }
  protected override render() {
    const { label } = this
    return html`<button type="button" aria-label=${`Previous ${label}`} @click=${() => this.step(-1)}>${icon('left', 16)}</button>
      <button type="button" class="name" data-setting=${this.setting} aria-label=${`${label}: ${this.options[this.value]}`}
        aria-description=${this.hint} data-tip=${this.hint} @keydown=${inputDispatcher.focused(this.keys)}
        @click=${() => emit(this, 'pick-setting', this.setting)}>${this.options[this.value]}</button>
      <button type="button" aria-label=${`Next ${label}`} @click=${() => this.step(1)}>${icon('right', 16)}</button>`
  }
}
customElements.define('choice-wheel', ChoiceWheel)
