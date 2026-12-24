import { html, LitElement, nothing, type TemplateResult } from 'lit'
import { emit } from './events'
import styles from './styles/picture-choice.css'

export interface PictureOption<T extends string = string> { id: T; label: string; picture: TemplateResult }

const steps: Partial<Record<string, number>> = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }

/** A few choices side by side, each a picture above its name. Set `--columns`
 * for more than one row, `--picture-shape` for their width over height,
 * `--picture-width` for pictures narrower than their column, and
 * color it with `--choice-on`, `--choice-off` and `--choice-picked`, which a
 * picture gets as `--picture-ink`.
 * @fires choose with the id */
export class PictureChoice<T extends string = string> extends LitElement {
  static override styles = styles
  static override properties = { options: { attribute: false }, value: {}, label: {}, hint: {}, setting: {} }
  declare options: readonly PictureOption<T>[]
  declare value?: T | undefined
  declare label: string
  declare hint?: string
  /** The setting it stands for, so a search can find it. */
  declare setting?: string

  constructor() {
    super()
    this.options = []
    this.label = ''
  }
  private readonly keys = (event: KeyboardEvent) => {
    const step = steps[event.key], { options } = this, at = Math.max(0, options.findIndex(({ id }) => id === this.value))
    const to = event.key === 'Home' ? 0 : event.key === 'End' ? options.length - 1 : step && (at + step + options.length) % options.length
    if (to === undefined || event.ctrlKey || event.altKey || event.metaKey) return
    event.preventDefault()
    event.stopPropagation()
    emit(this, 'choose', options[to]!.id)
    this.renderRoot.querySelectorAll('button')[to]?.focus({ preventScroll: true })
  }
  protected override render() {
    const any = this.options.some(({ id }) => id === this.value)
    return html`<div role="radiogroup" aria-label=${this.label} aria-description=${this.hint ?? nothing} @keydown=${this.keys}>${this.options.map(({ id, label, picture }, i) => {
      const on = id === this.value
      return html`<button type="button" role="radio" data-id=${id} data-setting=${on && this.setting || nothing} data-tip=${this.hint ?? nothing}
        aria-label=${label} aria-description=${on && this.hint || nothing} aria-checked=${on} tabindex=${on || !any && !i ? 0 : -1} @click=${() => emit(this, 'choose', id)}>${picture}<span>${label}</span></button>`
    })}</div>`
  }
}
customElements.define('picture-choice', PictureChoice)
