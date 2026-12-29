import { durationInput } from '@waterfallsim/sdk/controls'
import { LitElement, html, nothing } from 'lit'
import { transitions, type SlideOptions, type Transition } from '@waterfallsim/studio/scene/slides'
import { emit } from '@waterfallsim/studio/ui/events'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import styles from './styles/transition-fields.css'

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
    options: { attribute: false }, label: {}, heading: {}, cue: { type: Number, reflect: true },
  }
  declare options: SlideOptions
  /** The name of the list for a screen reader. */
  declare label: string
  /** Destination of the timed exit. */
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
    return html`<label>${halves[key]} · s${durationInput({
      label: `${halves[key]} seconds ${this.cue}`, seconds,
    }, value => this.change({ [key]: value }))}</label>`
  }
  protected override render() {
    const { mode } = this.options
    const keys = mode === 'Cut' ? [] : (['out', 'in'] as const)
    if (this.cue !== undefined) return html`
      <div class="times"><slot></slot>${keys.map(key => this.typed(key))}</div>
      <span class="destination">${this.heading}</span>`
    return html`<label class="kind">
      <select aria-label=${this.label} data-tip=${mode === 'Video transition' ? nothing : transitions[mode]}
        @change=${(e: Event) => this.change({ mode: (e.currentTarget as HTMLSelectElement).value as Transition })}>
        ${Object.keys(transitions).map(name => html`<option .selected=${name === mode}>${name}</option>`)}
      </select>
    </label>${keys.map(key => this.range(key))}`
  }
}
customElements.define('transition-fields', TransitionFields)
