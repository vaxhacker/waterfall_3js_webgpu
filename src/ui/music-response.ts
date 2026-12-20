import { html, nothing } from 'lit'
import { MusicAudition, musicResponses } from '../sim/music-motion'
import { musicLooks } from '../sim/music-looks'
import { musicTour } from '../sim/music-tour'
import { firstSceneLane } from '../sim/scene-signals'
import { matchesRecipe } from './recipes'
import type { Parameter, Settings } from '../sim/settings'
import { SettingsPanel, emit } from './fields'
import styles from './styles/music-response.css'

/** A single edit changes detector and destinations atomically. Choosing an
 * instrument never requests a device or changes listening volume. */
export class MusicResponse extends SettingsPanel {
  static override properties = { base: { attribute: false } }
  static override styles = [...super.styles, styles]
  declare base: Settings
  private readonly audition = new MusicAudition()

  private apply(event: CustomEvent<string>) {
    const recipe = [...musicResponses, ...musicLooks].find((r) => r.name === event.detail)
    if (recipe) this.tune(this.audition.apply(this.base, recipe))
  }

  private restore() {
    const patch = this.audition.restore(this.base)
    if (patch) this.tune(patch)
  }

  protected override render() {
    const keys = Object.entries(this.base.routes).filter(([key, mask]) =>
      (mask & 16) && (this.base.chainLanes[key as Parameter] ?? 0) < firstSceneLane)
    const active = keys.some(([key]) => !key.startsWith('audio'))
    const ours = this.audition.owns(this.base)
    return html`<div class="heading"><strong>React to music</strong>
        ${ours ? html`<button @click=${this.restore} aria-label="Undo music response">Undo</button>` : nothing}
      </div>
      <small role="status">${
        !keys.length
          ? 'Listening only. Pick a response to move the water.'
          : !active
            ? 'Only sound is routed. Pick a response for the picture.'
            : !this.base.chainDepth
              ? 'Depth is zero. Raise it to move the scene.'
              : this.base.chainAdapt
                ? 'Auto sensitivity follows the track. Depth sets the motion.'
                : 'Fixed sensitivity. Pick a response to follow changes in volume.'
      }</small>
      <recipe-buttons grid subject="Music response" .recipes=${musicResponses}
        .settings=${ours ? this.base : undefined}
        @tune=${(e: Event) => e.stopPropagation()}
        @recipe-applied=${this.apply}></recipe-buttons>
      <strong>Three-band visuals</strong>
      <recipe-buttons grid subject="Three-band visuals" .recipes=${musicLooks}
        .settings=${ours ? this.base : undefined}
        @tune=${(e: Event) => e.stopPropagation()}
        @recipe-applied=${this.apply}></recipe-buttons>
      <small>${musicLooks.find((look) => ours && matchesRecipe(this.base, look.patch))?.description ??
        'Add colour, transparent fractals or light trails. Existing routes stay connected.'}</small>
      ${this.slider('chainDepth', 'Depth')}
      <button @click=${() => emit(this, 'play-tour', musicTour)}
        data-tip="Play eight editable scenes with this input. Macro 1 adjusts intensity."
        aria-description="Play eight editable scenes with this input. Macro 1 adjusts intensity.">
        Play ${musicTour.name}
      </button>
    `
  }
}
customElements.define('music-response', MusicResponse)
