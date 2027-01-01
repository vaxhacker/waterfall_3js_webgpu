import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, LitElement, nothing, svg, type PropertyValues, type TemplateResult } from 'lit'
import { emit } from '@waterfallsim/studio/ui/events'
import styles from './styles/picture-choice.css'

/** `name` is what a short label stands for. */
export interface PictureOption<T extends string = string> { id: T; label: string; name?: string; picture: TemplateResult }

/** Stroke a small filter, routing or modulation diagram in the selected ink. */
export function choicePath(line: string, box = '0 0 34 18') {
  return html`<svg viewBox=${box} aria-hidden="true" fill="none" stroke="currentColor"
    stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${svg`<path d=${line}/>`}</svg>`
}

const steps: Partial<Record<string, number>> = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }

/** A few choices side by side, each a picture above its name. Set `--columns`
 * for more than one row or `--choice-tracks` for uneven ones, `--picture-shape` for their width over height,
 * `--picture-width` for pictures narrower than their column, and
 * color it with `--choice-on`, `--choice-off` and `--choice-picked`, which a
 * picture gets as `--picture-ink`. `--choice-paper` and `--choice-frame`, a
 * shadow, go behind the chosen one.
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
  protected override updated(changed: PropertyValues<this>) {
    // A reset can change the selected radio after focus has returned.
    // Only move it within a group that still owns the keyboard.
    if (changed.has('value') && this.shadowRoot?.activeElement?.ariaChecked === 'false')
      this.renderRoot.querySelector<HTMLButtonElement>('button[aria-checked="true"]')?.focus({ preventScroll: true })
  }
  protected override render() {
    const any = this.options.some(({ id }) => id === this.value)
    return html`<div role="radiogroup" aria-label=${this.label} aria-description=${this.hint ?? nothing} @keydown=${inputDispatcher.focused(this.keys)}>${this.options.map(({ id, label, name, picture }, i) => {
      const on = id === this.value
      return html`<button type="button" role="radio" data-id=${id} data-setting=${on && this.setting || nothing} data-tip=${this.hint ?? nothing}
        aria-label=${name ?? label} aria-description=${on && this.hint || nothing} aria-checked=${on} tabindex=${on || !any && !i ? 0 : -1} @click=${() => emit(this, 'choose', id)}>${picture}<span>${label}</span></button>`
    })}</div>`
  }
}
customElements.define('picture-choice', PictureChoice)
