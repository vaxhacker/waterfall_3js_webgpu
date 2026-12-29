import { css, LitElement, type CSSResultArray, type PropertyDeclarations, type PropertyValues } from 'lit'
import type { Crossfader, Side } from '@waterfallsim/studio/scene/crossfader'
import { presets } from '@waterfallsim/studio/scene/settings'
import { emit } from '@waterfallsim/studio/ui/events'
import { keyStyles } from '@waterfallsim/studio/ui/control-styles'
import { foundation } from '@waterfallsim/studio/ui/foundation'

const parts = new Set<MixPart>()
/** The A/B mix moves by itself and has controls in more than one window. Call
 * this after it changed. Only parts in sight that show something else now
 * draw again. */
export function refreshMix() {
  for (const part of parts) part.refresh()
}

/** Any element that shows or edits the open A/B mix. Edits go straight to the
 * Crossfader.
 *
 * @fires crossfade after an edit that changes the picture. The detail is
 * `active` when the scene in front was replaced, `kept` when the blend became it.
 */
export abstract class MixPart extends LitElement {
  static override properties: PropertyDeclarations = { mix: { attribute: false } }
  static override styles: CSSResultArray = [...foundation]
  declare mix: Crossfader
  private drawn: readonly unknown[] = []

  /** Everything of the mix that this part draws. */
  protected abstract reads(mix: Crossfader): readonly unknown[]
  /** Nobody can see it. Its owner calls refreshMix when that changes. */
  get resting() {
    return false
  }

  override connectedCallback() {
    super.connectedCallback()
    parts.add(this)
    // The mix can have moved while this was off the page.
    if (this.hasUpdated) this.refresh()
  }
  override disconnectedCallback() {
    parts.delete(this)
    super.disconnectedCallback()
  }
  refresh() {
    if (!this.mix || this.resting) return
    const now = this.reads(this.mix)
    if (now.length !== this.drawn.length || now.some((value, i) => value !== this.drawn[i])) this.requestUpdate()
  }
  protected override willUpdate(_changed: PropertyValues<this>) {
    this.drawn = this.mix ? this.reads(this.mix) : []
  }
  protected changed(replace?: 'active' | 'kept') {
    refreshMix()
    emit(this, 'crossfade', replace)
  }
  protected name(side: Side) {
    return presets[this.mix.slot(side).index]?.name ?? ''
  }
}

/** A part inside another. It has no box, so what is in it takes its place in
 * the grid or row of the owner. It keeps the owner's type and colors, which
 * the window theme can set on the glass around it. */
export abstract class MixPiece extends MixPart {
  static override styles = [...keyStyles, css`:host {
    display: contents;
    color: inherit;
    font: inherit;
    letter-spacing: inherit;
    --inherited-aqua: inherit;
    --ui-label: inherit;
    --ui-detail: inherit;
    --ui-stroke: inherit;
    --ui-on-accent: inherit;
    --ui-muted: inherit;
    --ui-hover: inherit;
    --ui-radius: inherit;
  }`]
  override get resting() {
    const root = this.getRootNode()
    return root instanceof ShadowRoot && root.host instanceof MixPart && root.host.resting
  }
}
