import { html, nothing } from 'lit'
import type { ABSlider } from './ab-slider'
import './ab-slider'
import { MixPart, refreshMix } from './mix-part'
import type { Span } from './span-slider'
import styles from './styles/mix-fader.css'

/** The A/B fader, with the loop range marked above it. */
export class MixFader extends MixPart {
  static override styles = [...super.styles, styles]

  async focusSlider() {
    await this.updateComplete
    this.renderRoot.querySelector<ABSlider>('ab-slider')?.focusSlider()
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
