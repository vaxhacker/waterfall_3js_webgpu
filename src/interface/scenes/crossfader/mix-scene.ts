import { html, nothing, type PropertyDeclarations } from 'lit'
import type { Crossfader, Side } from '../../../simulation/scenes/crossfader/crossfader'
import { sideFlashes } from '../../../simulation/tours/transitions/flashes'
import { emit } from '../../controls/events'
import { icon } from '../../controls/icons'
import { MixPiece } from './mix-part'
import '../pictures/thumbnail'
import styles from './mix-scene.css'

/** One scene of the mix. Press it to choose another.
 *
 * @fires choose-endpoint the side to replace
 */
export class MixScene extends MixPiece {
  static override properties: PropertyDeclarations = { side: {} }
  static override styles = [...super.styles, styles]
  declare side: Side

  override focus(options?: FocusOptions) {
    this.renderRoot.querySelector('button')?.focus(options)
  }
  protected reads(mix: Crossfader) {
    return [mix.slot(this.side).index, sideFlashes(mix, this.side)]
  }
  protected override render() {
    const { mix, side } = this
    if (!mix) return nothing
    const { index } = mix.slot(side)
    const name = this.name(side)
    return html`<button
      class="slot slot-${side}"
      aria-label=${`Choose scene ${side} · ${name}`}
      title=${`Search the library to replace ${name} on ${side}.`}
      aria-haspopup="dialog"
      @click=${() => emit(this, 'choose-endpoint', side)}
    >
      <scene-thumb .index=${index}></scene-thumb>
      <b>${side}</b>
      ${sideFlashes(mix, side) ? html`<small>Flashes</small>` : nothing}
      <span><strong>${name}</strong>${icon('up', 14)}</span>
    </button>`
  }
}
customElements.define('mix-scene', MixScene)
