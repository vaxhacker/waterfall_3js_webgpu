import { html, nothing } from 'lit'
import { MusicAudition, musicResponses } from '../sim/music-motion'
import type { Settings } from '../sim/settings'
import { SettingsPanel } from './fields'
import './recipes'
import styles from './styles/music-response.css'

/** A single edit changes detector and destinations atomically. Choosing an
 * instrument never requests a device or changes listening volume. */
export class MusicResponse extends SettingsPanel {
  static override properties = { base: { attribute: false } }
  static override styles = [...super.styles, styles]
  declare base: Settings
  private readonly audition = new MusicAudition()

  private apply(event: CustomEvent<string>) {
    const recipe = musicResponses.find((r) => r.name === event.detail)
    if (recipe) this.tune(this.audition.apply(this.base, recipe))
  }

  private restore() {
    const patch = this.audition.restore(this.base)
    if (patch) this.tune(patch)
  }

  protected override render() {
    const keys = Object.entries(this.base.routes).filter(([, mask]) => mask & 16)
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
      ${this.slider('chainDepth', 'Depth')}
    `
  }
}
customElements.define('music-response', MusicResponse)
