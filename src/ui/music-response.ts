import { html, nothing } from 'lit'
import { musicTour } from '@waterfallsim/studio/scene/music-tour'
import { detectorDefaults } from '@waterfallsim/studio/scene/sidechain'
import { sceneSuggestions } from '@waterfallsim/studio/scene/sidechain-presets'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'
import type { Source } from '@waterfallsim/studio/scene/input-source'
import { SettingsPanel, emit } from '@waterfallsim/studio/ui/fields'
import { targetLabel } from '@waterfallsim/studio/ui/input-routing'
import { detectors, groups, resolve, responses, type Response, type ResponseState } from '@waterfallsim/studio/ui/music-choices'
import { matchesRecipe } from '@waterfallsim/studio/ui/preset-picker'
import tools from './styles/input-tools.css'
import panel from './styles/route-panel.css'
import selectStyle from './styles/device-select.css'
import styles from './styles/music-response.css'

export class MusicResponse extends SettingsPanel {
  static override properties = { sensor: { type: Boolean }, base: { attribute: false }, state: { attribute: false }, mode: {} }
  static override styles = [...super.styles, tools, styles, panel, selectStyle]
  declare sensor: boolean
  declare base: Settings
  declare state: ResponseState
  declare mode?: Source

  private choose(name: string) {
    this.state.choose(name)
    const response = this.state.selected
    // Choosing a sound response is one undoable edit. A second gesture
    // is always required before adding routes or changing the picture.
    if (response?.detector && !matchesRecipe(this.base, response.detector.patch))
      emit(this, 'input-edit', { name, patch: response.detector.patch })
    this.requestUpdate()
  }
  private map(response: Response, picture = false) {
    const { patch, audition, music } = resolve(this.base, response, this.state, picture ? 'Include picture' : 'Targets only')
    if (music) this.state.audition = audition
    emit(this, 'input-edit', { name: (picture ? 'Look · ' : 'Map · ') + response.name, patch })
  }
  private mappings(response: Response) {
    const { routes, removed, kept } = resolve(this.base, response, this.state, 'Targets only')
    const names = (keys: Parameter[]) => keys.map(key => targetLabel(this.base, key)).join(', ')
    const picture = response.detector?.picture && resolve(this.base, response, this.state, 'Include picture').changed.length > 0
    const replacing = removed.length > 0
    const shared = this.sensor && this.mode && this.mode !== 'Water' && !sceneSuggestions.some(r => r.title === response.name)
    return html`<div class="mapping">
      <small role="status">
        ${routes.length ? 'Suggested controls · ' + names(routes) : kept.length ? 'Mapped · ' + names(kept) : nothing}
        ${replacing ? 'Replaces mappings for ' + names(removed) + '.' : nothing}
        ${shared ? this.mode + ' stays connected.' : nothing}
      </small>
      ${routes.length || replacing ? html`<button class="route-key" @click=${() => this.map(response)}>Map controls</button>` : nothing}
      ${picture ? html`<button class="route-key" aria-description=${response.description}
        @click=${() => this.map(response, true)}>Map and change picture</button>` : nothing}
    </div>`
  }
  protected override render() {
    const selected = this.state.selected
    if (this.sensor) return html`<details>
      <summary>Route presets</summary>
      <div class="suggestions">${responses.filter(r => r.group === 'Water and scene').map(r =>
        html`<button class="route-key" aria-pressed=${selected === r}
          @click=${() => this.choose(selected === r ? '' : r.name)}>${r.name}</button>`)}
      </div>
      ${selected ? this.mappings(selected) : nothing}
    </details>`
    const active = selected?.detector && matchesRecipe(this.base, selected.detector.patch)
      ? selected : detectors.find(r => matchesRecipe(this.base, r.detector!.patch))
    const shown = groups.filter(name => name !== 'Water and scene')
    return html`<div class="presets">
      <label class="select">Response preset
        <select aria-label="Response preset" aria-description="Change how Sens0R follows sound. Keep existing mappings and picture."
          @change=${(e: Event) => this.choose((e.currentTarget as HTMLSelectElement).value)}>
          <option disabled value="" .selected=${!active}>${matchesRecipe(this.base, detectorDefaults) ? 'Default' : 'Custom'}</option>
          ${shown.map(name => html`<optgroup label=${name === 'Detector presets' ? 'Sound' : name}>${responses.filter(r => r.group === name)
            .map(r => html`<option value=${r.name} .selected=${active === r}>${r.name}</option>`)}</optgroup>`)}
        </select>
      </label>
      <button class="link" aria-label=${'Play ' + musicTour.name}
        aria-description="Play a seven-scene tour with the current input. Sidechain depth controls how far the scene moves."
        @click=${() => emit(this, 'play-tour', musicTour)}>Play music tour</button>
    </div>
    ${active ? this.mappings(active) : nothing}`
  }
}
customElements.define('music-response', MusicResponse)
