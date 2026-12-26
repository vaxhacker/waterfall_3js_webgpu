import { html, nothing, type PropertyDeclarations } from 'lit'
import type { Crossfader } from '../sim/crossfader'
import { MixPiece } from './mix-part'
import './transition-tools'

/** Both the A/B rail and Explorer edit the same pair. Choosing a morph
 * restores its own shape. Opening the video picker alone changes nothing. */
class MixTools extends MixPiece {
  static override properties: PropertyDeclarations = { settings: { type: Boolean }, video: { type: Boolean } }
  declare settings: boolean
  declare video: boolean

  protected reads(mix: Crossfader) {
    return [mix.mode, mix.coverage, mix.switcher]
  }
  private morph() {
    const { mix } = this
    if (mix.switcher || mix.coverage || mix.mode === 'Match') {
      mix.clearSwitcher()
      delete mix.coverage
      if (mix.mode === 'Match') mix.mode = 'Soft morph'
      this.changed()
    }
  }
  protected override render() {
    const { mix } = this
    if (!mix) return nothing
    const active = mix.switcher ? 'video' : !mix.coverage && mix.mode !== 'Match' ? 'morph' : undefined
    return html`<transition-tools .active=${active}
      .open=${this.video ? 'video' : this.settings && active === 'morph' ? 'morph' : undefined}
      @choose-morph=${this.morph}
    ></transition-tools>`
  }
}
customElements.define('mix-tools', MixTools)
