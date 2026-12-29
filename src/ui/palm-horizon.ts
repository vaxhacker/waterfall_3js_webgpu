import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, LitElement, nothing } from 'lit'
import { palmKinds, type PalmKind } from '@waterfallsim/studio/scene/palms'
import { advice } from '@waterfallsim/studio/ui/advice'
import { emit } from '@waterfallsim/studio/ui/events'
import { palmShape } from '@waterfallsim/studio/ui/palm-shapes'
import styles from './styles/palm-horizon.css'

const steps: Partial<Record<string, number>> = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }

/** The six palms on one horizon, each as tall as it is beside the others. The
 * sun stands behind the chosen one and the moon behind the one mixed in.
 * @fires choose with a kind of palm */
export class PalmHorizon extends LitElement {
  static override styles = styles
  static override properties = { kind: {}, other: {} }
  declare kind: PalmKind
  /** The second kind, while some of it grows. */
  declare other?: PalmKind | undefined

  private readonly keys = (event: KeyboardEvent) => {
    const step = steps[event.key], count = palmKinds.length
    const to = event.key === 'Home' ? 0 : event.key === 'End' ? count - 1 : step && (palmKinds.indexOf(this.kind) + step + count) % count
    if (to === undefined) return
    event.preventDefault()
    event.stopPropagation()
    emit(this, 'choose', palmKinds[to]!)
    this.renderRoot.querySelectorAll('button')[to]?.focus({ preventScroll: true })
  }
  protected override render() {
    const { kind, other } = this
    return html`<div role="radiogroup" aria-label="Kind of palm" @keydown=${inputDispatcher.focused(this.keys)}>${palmKinds.map(name => html`<button type="button"
      role="radio" aria-checked=${name === kind} ?data-second=${name === other && name !== kind} tabindex=${name === kind ? 0 : -1} ?data-entry=${name === kind}
      aria-label=${name} aria-description=${name === kind ? advice.palmKind : name === other ? 'Mixed in' : nothing} @click=${() => emit(this, 'choose', name)}>
      <svg viewBox="-39 -122 78 122" preserveAspectRatio="xMidYMax" aria-hidden="true"><path d=${palmShape(name)}/></svg><span>${name}</span></button>`)}</div>`
  }
}
customElements.define('palm-horizon', PalmHorizon)
