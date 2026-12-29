import { html, LitElement } from 'lit'
import { styleMap } from 'lit/directives/style-map.js'
import { focusedKey } from '@waterfallsim/sdk/input/focus'
import { emit } from '@waterfallsim/studio/ui/events'
import styles from './styles/command-appearance.css'

export interface ColorScheme {
  name: string
  accent: string
  background: string
}
export interface Appearance {
  scheme: string
  opacity: number
}

/** A controlled appearance editor. Supply swatches in display order, default
 * first. The owner decides which surface to tint and where to keep the choice.
 *
 * @fires appearance-change chosen scheme and background opacity in percent
 * @fires appearance-done the editor can be closed
 */
export class CommandAppearance extends LitElement {
  static override styles = styles
  static override properties = {
    schemes: { attribute: false }, scheme: {}, opacity: { type: Number },
  }
  declare schemes: readonly ColorScheme[]
  declare scheme: string
  declare opacity: number

  constructor() {
    super()
    this.schemes = []
    this.scheme = ''
    this.opacity = 100
  }

  private change(scheme: string, opacity: number) {
    emit<Appearance>(this, 'appearance-change', { scheme, opacity })
  }
  private readonly done = () => emit(this, 'appearance-done', null)
  private readonly keys = (event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      this.done()
    }
    // Keep the simulator shortcuts out of the range and swatch controls.
    event.stopPropagation()
  }
  protected override render() {
    return html`<div @keydown=${focusedKey(this.keys)}>
      <div class="choices" role="group" aria-label="Color scheme">
        ${this.schemes.map(({ name, background, accent }) => html`
          <button type="button" aria-pressed=${name === this.scheme}
            style=${styleMap({ '--paper': background, '--ink': accent })}
            @click=${() => this.change(name, this.opacity)}>${name}</button>`)}
      </div>
      <div class="controls">
        <label>Opacity
          <input type="range" aria-label="Background opacity" min="20" max="100" step="5"
            .value=${String(this.opacity)} aria-valuetext=${`${this.opacity}%`}
            @input=${(e: Event) => this.change(this.scheme, (e.target as HTMLInputElement).valueAsNumber)}>
          <output>${this.opacity}%</output>
        </label>
        <span class="reduced">Opaque by system preference</span>
        <button type="button" aria-label="Reset appearance"
          @click=${() => this.change(this.schemes[0]?.name ?? this.scheme, 100)}>Reset</button>
        <button type="button" @click=${this.done}>Done</button>
      </div>
    </div>`
  }
}
customElements.define('command-appearance', CommandAppearance)
