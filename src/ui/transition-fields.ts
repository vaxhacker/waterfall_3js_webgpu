import { LitElement, html, nothing } from 'lit'
import { transitions, type SlideOptions, type Transition } from '../sim/slides'
import { emit } from './events'
import { foundation } from './foundation'
import styles from './styles/transition-fields.css'

const groups = {
  Morpheus: ['Soft morph', 'Cascade morph'],
  'Cuts & fades': ['Cut', 'Match', 'Fade'],
  'Scene effects': ['Iris', 'Wipe', 'Bitshift', 'Ring mod'],
} satisfies Record<string, Transition[]>
const halves = { out: 'Out', in: 'In' } as const

/** The kind of a transition and the length of its two halves. The shape of a
 * morph has <morph-controls>. For a scene of a tour, the halves are typed and
 * share their row with whatever stands inside this element.
 *
 * @fires transition-change what changed
 */
export class TransitionFields extends LitElement {
  static override styles = [...foundation, styles]
  static override properties = {
    video: { type: Boolean },
    options: { attribute: false }, label: {}, heading: {}, cue: { type: Number, reflect: true },
  }
  declare options: SlideOptions
  /** Only a cue leading to another scene offers the video picker. */
  declare video?: boolean

  private select(e: Event) {
    const input = e.currentTarget as HTMLSelectElement
    if (input.value !== 'Video transition') return this.change({ mode: input.value as Transition })
    // The selection is a request to browse. Keep the current exit until Apply.
    input.value = this.options.mode
    emit(this, 'choose-video', input)
  }
  /** The name of the list for a screen reader. */
  declare label: string
  /** A line above the list. */
  declare heading?: string
  /** The number of the scene that this leads out of. */
  declare cue?: number

  private change(patch: Partial<SlideOptions>) {
    emit(this, 'transition-change', patch)
  }
  private range(key: keyof typeof halves) {
    const seconds = this.options[key]
    return html`<label>${halves[key]}<input type="range" min="0" max="10" step=".05" .value=${String(seconds)}
      @input=${(e: Event) => this.change({ [key]: (e.currentTarget as HTMLInputElement).valueAsNumber })}
      /><output>${seconds.toFixed(2)}s</output></label>`
  }
  private typed(key: keyof typeof halves) {
    const seconds = this.options[key]
    return html`<label>${halves[key]} · s<input type="number" aria-label=${`${halves[key]} seconds ${this.cue}`}
      min="0" max="10" step=".01" .value=${String(seconds)}
      @change=${(e: Event) => {
        const input = e.currentTarget as HTMLInputElement
        const value = Number.isFinite(input.valueAsNumber) ? Math.min(10, Math.max(0, input.valueAsNumber)) : seconds
        input.value = String(value)
        if (value !== seconds) this.change({ [key]: value })
      }}></label>`
  }
  protected override render() {
    const { mode } = this.options
    const keys = mode === 'Cut' ? [] : (['out', 'in'] as const)
    const kind = html`<label class="kind">
      ${this.heading ? html`<span>${this.heading}</span>` : nothing}
      <select aria-label=${this.label} data-tip=${mode === 'Video transition' ? 'Combine two finished scenes with a wipe or move.' : transitions[mode]}
        @change=${this.select}>
        ${this.cue === undefined ? Object.keys(transitions).map(name =>
          html`<option .selected=${name === mode}>${name}</option>`) : html`
          ${Object.entries(groups).map(([label, modes]) => html`<optgroup label=${label}>
            ${modes.map(name => html`<option .selected=${name === mode}>${name}</option>`)}
          </optgroup>`)}
          ${this.video || mode === 'Video transition' ? html`<optgroup label="Toaster">
            <option value="Video transition" ?disabled=${!this.video} .selected=${mode === 'Video transition'}>
              ${this.options.video?.name ?? 'Wipes & moves…'}
            </option>
          </optgroup>` : nothing}
        `}
      </select>
    </label>`
    return this.cue === undefined ? html`${kind}${keys.map((key) => this.range(key))}`
      : html`<div class="times"><slot></slot>${keys.map((key) => this.typed(key))}</div>${kind}`
  }
}
customElements.define('transition-fields', TransitionFields)
