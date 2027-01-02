import { LitElement, html, nothing } from 'lit'
import type { MixSource } from '@waterfallsim/studio/scene/signal-mix'
import { numberField } from '@waterfallsim/studio/ui/number-field'
import { labelWords } from '@waterfallsim/studio/ui/screen-words'
import '@waterfallsim/studio/ui/signal-scope'
import shared from './styles/signal-controls.css'
import terminal from './styles/signal-terminal.css'
import styles from './styles/mix-source.css'

export const levelText = (value?: number) => value === undefined ? '—' : Math.round(value * 100) + '%'

/** A source strip owns only disclosure state. The mixer owns ordering,
 * solo exclusivity and the decision to replace or append a source. */
export class MixSourceRow extends LitElement {
  static override styles = [shared, styles, terminal]
  static override properties = {
    source: { attribute: false }, label: {}, letter: {}, color: {}, value: { type: Number }, time: { type: Number },
    solo: { type: Boolean }, paused: { type: Boolean }, choosing: { type: Boolean }, expanded: { state: true },
  }
  declare source: MixSource
  declare label: string
  declare letter: string
  declare color: string
  declare value?: number
  declare time?: number
  declare paused: boolean
  declare solo: boolean
  declare choosing: boolean
  declare private expanded: boolean

  private change(patch: Partial<MixSource>) {
    this.dispatchEvent(new CustomEvent('source-edit', { detail: { ...this.source, ...patch } }))
  }
  private readonly words = labelWords(this)
  async showShape() {
    this.expanded = true
    await this.updateComplete
  }
  override focus() { this.renderRoot.querySelector('button')?.focus() }
  protected override render() {
    const { source, label, letter, value, time } = this
    const name = letter + ' ' + label
    const shape = (key: 'attack' | 'release' | 'manual', text: string, max: number) =>
      numberField(this.words(letter + ' ' + text, text), source[key], 0, max, text, n => this.change({ [key]: n }), false, undefined, true)
    return html`<div class="row" style="--signal-tint:${this.color}">
      <button class="name" aria-label="Replace ${name}" aria-expanded=${this.choosing}
        @click=${() => this.dispatchEvent(new Event('replace-source'))}>
        <b>${letter}</b><span>${label}</span>⌄
      </button>
      <div class="meter">
        <signal-scope small .identity=${source.lane} .colors=${[this.color]} .paused=${this.paused}
          .sample=${time === undefined ? undefined : { time, values: [value] }}></signal-scope>
        <output aria-label="${name} level" aria-live="off">${levelText(value)}</output>
      </div>
      <div class="weight">
        <small class="weight-label">Weight</small>
        <input aria-label="${name} weight" type="range" min="0" max="100" step="0.1" .value=${String(source.weight)}
          @input=${(e: Event) => this.change({ weight: (e.target as HTMLInputElement).valueAsNumber })}>
        ${numberField(letter + ' weight', source.weight, 0, 100, 'Relative weight in percent', n => this.change({ weight: n }), false, undefined, true)}
        <small>%</small>
      </div>
      <div class="tools">
        <button class="mute" aria-pressed=${source.mute} aria-label="Mute ${name}" title="Mute"
          @click=${() => this.change({ mute: !source.mute })}>${this.words('M', 'Mute')}</button>
        <button aria-pressed=${this.solo} aria-label="Solo ${name}" title="Solo"
          @click=${() => this.dispatchEvent(new Event('solo-source'))}>${this.words('S', 'Solo')}</button>
        <button aria-expanded=${!!this.expanded} aria-label="${this.words('Shape', 'Timing')} ${name}"
          @click=${() => { this.expanded = !this.expanded }}>${this.words('Shape', 'Timing')}</button>
        <button class="remove" aria-label="Remove ${name}" @click=${() => this.dispatchEvent(new Event('remove-source'))}>×</button>
      </div>
      ${this.expanded ? html`<div class="shape">
        ${source.lane === 'Manual' ? shape('manual', 'Level (%)', 100) : nothing}
        ${shape('attack', 'Attack (ms)', 5000)}
        ${shape('release', 'Release (ms)', 5000)}
        <small>0 ms follows the original signal.</small>
      </div>` : nothing}
    </div>`
  }
}
customElements.define('mix-source', MixSourceRow)
