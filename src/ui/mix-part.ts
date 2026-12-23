import { css, LitElement, type PropertyDeclarations } from 'lit'
import type { Crossfader, Side } from '../sim/crossfader'
import { presets } from '../sim/settings'
import { emit } from './events'
import { foundation } from './foundation'

const shown = new Set<MixPart>()
/** The A/B mix moves by itself and has controls in more than one window.
 * Draw all of them again after it changed. */
export function refreshMix() {
  for (const part of shown) part.requestUpdate()
}

/** Any element that shows or edits the open A/B mix. Edits go straight to the
 * Crossfader. By default a part has no box of its own, so what is in it takes
 * its place in the grid or row of the owner.
 *
 * @fires crossfade after an edit that changes the picture. The detail is
 * `active` when the scene in front was replaced.
 */
export abstract class MixPart extends LitElement {
  static override properties: PropertyDeclarations = { mix: { attribute: false } }
  static override styles = [...foundation, css`:host { display: contents }`]
  declare mix: Crossfader

  override connectedCallback() {
    super.connectedCallback()
    shown.add(this)
  }
  override disconnectedCallback() {
    shown.delete(this)
    super.disconnectedCallback()
  }
  protected changed(replace?: 'active') {
    refreshMix()
    emit(this, 'crossfade', replace)
  }
  protected name(side: Side) {
    return presets[this.mix.slot(side).index]?.name ?? ''
  }
}
