import { LitElement, html, type PropertyValues } from 'lit'
import { sceneIndex, type Cue } from '../sim/tours'
import { foundation } from './foundation'
import { emit } from './fields'
import sequence from './styles/tour-sequence.css'
import './thumbnail'

// Only the selected cue needs a full scene select and timing controls.
export class TourSequence extends LitElement {
  static override properties = { cues: { attribute: false }, active: { type: Number } }
  static override styles = [...foundation, sequence]
  declare cues: readonly Cue[]
  declare active: number
  protected override updated(changes: PropertyValues<this>) {
    if (changes.has('active')) {
      const strip = this.renderRoot.querySelector('nav')
      const button = this.renderRoot.querySelector<HTMLButtonElement>('[aria-current=step]')
      if (!strip || !button) return
      const right = button.offsetLeft + button.offsetWidth - strip.clientWidth
      strip.scrollLeft = Math.max(right, Math.min(button.offsetLeft, strip.scrollLeft))
    }
  }
  protected override render() {
    return html`<nav aria-label="Tour scenes">
      ${this.cues.map(
        ({ scene }, i) =>
          html`<button
            aria-current=${this.active === i ? 'step' : 'false'}
            aria-label=${`Edit scene ${i + 1} · ${scene}`}
            @click=${() => emit(this, 'edit-cue', i)}
          >
            <scene-thumb .index=${sceneIndex(scene)}></scene-thumb>
            <span>${i + 1}</span>
          </button>`,
      )}
    </nav>`
  }
}
customElements.define('tour-sequence', TourSequence)
