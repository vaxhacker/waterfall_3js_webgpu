import { html, nothing } from 'lit'
import type { Crossfader } from '@waterfallsim/studio/scene/crossfader'
import type { ABSlider } from '@waterfallsim/studio/ui/ab-slider'
import '@waterfallsim/studio/ui/ab-slider'
import { MixPiece, refreshMix } from '@waterfallsim/studio/ui/mix-part'
import type { Span } from '@waterfallsim/studio/ui/span-slider'
import styles from './styles/mix-fader.css'

/** The A/B fader, with the loop range marked above it. */
export class MixFader extends MixPiece {
  static override styles = [...super.styles, styles]

  async focusSlider() {
    await this.updateComplete
    this.renderRoot.querySelector<ABSlider>('ab-slider')?.focusSlider()
  }
  protected reads(mix: Crossfader) {
    return [mix.dial, mix.loop, mix.sweep.from, mix.sweep.to, this.name('A'), this.name('B')]
  }
  protected override render() {
    const { mix } = this
    if (!mix) return nothing
    return html`<ab-slider
      .position=${mix.dial}
      .range=${mix.loop ? mix.sweep : undefined}
      @span-change=${(event: CustomEvent<Span>) => {
        mix.sweep = { ...mix.sweep, ...event.detail }
        this.changed()
      }}
      @scrub=${(e: CustomEvent<number>) => mix.follow(e.detail)}
      .a=${this.name('A')}
      .b=${this.name('B')}
      @seek=${(e: CustomEvent<number>) => {
        mix.seek(e.detail)
        this.changed()
      }}
      @pointerdown=${() => {
        if (mix.running) {
          mix.stop()
          refreshMix()
        }
      }}
    ></ab-slider>`
  }
}
customElements.define('mix-fader', MixFader)
