import { html, nothing } from 'lit'
import { opposite, type Crossfader } from '@waterfallsim/studio/scene/crossfader'
import { videoKeys } from '@waterfallsim/studio/ui/video-transport'
import { icon } from '@waterfallsim/studio/ui/icons'
import { MixPiece } from '@waterfallsim/studio/ui/mix-part'
import actions from './styles/mix-actions.css'
import button from './styles/mix-button.css'

/** Sweep, loop or stop the fader, and swap the two scenes. */
export class MixTransport extends MixPiece {
  static override styles = [...super.styles, button, actions]

  protected reads(mix: Crossfader) {
    return [mix.running, mix.waiting, mix.switcher, mix.loop, mix.near, ...Object.values(mix.sweep)]
  }
  protected override render() {
    const { mix } = this
    if (!mix) return nothing
    const next = opposite(mix.near)
    return html`<div>
      ${mix.switcher ? videoKeys(mix, () => this.changed()) : html`<button
        class="transport"
        aria-label=${mix.running ? 'Stop sweep' : mix.loop ? 'Start loop' : `Sweep to ${next}`}
        title=${mix.running ? 'Hold the mix here.' : mix.loop ? `Loop ${mix.sweep.from / 10}–${mix.sweep.to / 10}% · ${mix.sweep.pattern}. Grab the fader to stop.` : `Glide to scene ${next}. Drag the fader to take over.`}
        @click=${() => {
          if (mix.running) mix.stop()
          else mix.play()
          this.changed()
        }}
      >
        ${icon(mix.running ? 'pause' : 'play', 14)}<span>${mix.running ? 'Stop' : mix.loop ? 'Loop' : 'Sweep'}</span>
      </button>`}
      <button
        aria-label="Swap scenes"
        title="Reverse the fader and keep this view."
        @click=${() => {
          mix.swap()
          this.changed()
        }}
      >
        ${icon('swap', 17)}
      </button>
    </div>`
  }
}
customElements.define('mix-transport', MixTransport)
