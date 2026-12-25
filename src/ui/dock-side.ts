import { html, LitElement } from 'lit'
import { emit } from './events'
import { foundation } from './foundation'
import segments from './styles/segments.css'
import styles from './styles/dock-side.css'
import { savedSide, saveSide } from './window-desk'

/** Which side of a tablet apps open at. Left-handed people hold it the other
 * way round. This browser keeps the choice. */
export class DockSide extends LitElement {
  static override styles = [...foundation, segments, styles]
  static override properties = { side: { state: true } }
  declare private side: ReturnType<typeof savedSide>

  constructor() {
    super()
    this.side = savedSide()
  }
  private choose(side: typeof this.side) {
    if (side === this.side) return
    this.side = side
    saveSide(side)
    emit(this, 'swap-sides', null)
  }
  protected override render() {
    return html`<span id="name">Apps open at the</span>
      <div class="segments" role="group" aria-labelledby="name">
        ${(['left', 'right'] as const).map((side) => html`<button type="button" aria-pressed=${side === this.side}
          @click=${() => this.choose(side)}>${side === 'left' ? 'Left' : 'Right'}</button>`)}
      </div>`
  }
}
customElements.define('dock-side', DockSide)
