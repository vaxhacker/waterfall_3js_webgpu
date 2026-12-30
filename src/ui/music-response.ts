import { html, nothing } from 'lit'
import { musicTour } from '@waterfallsim/studio/scene/music-tour'
import { detectorDefaults } from '@waterfallsim/studio/scene/sidechain'
import { sceneSuggestions, suggestedRoutes } from '@waterfallsim/studio/scene/sidechain-presets'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'
import type { Source } from '@waterfallsim/studio/scene/input-source'
import { SettingsPanel, emit } from '@waterfallsim/studio/ui/fields'
import { display, percent, signalName, targetLabel } from '@waterfallsim/studio/ui/input-routing'
import { detectors, groups, resolve, responses, type Response, ResponseState, type Scope } from '@waterfallsim/studio/ui/music-choices'
import { matchesRecipe } from '@waterfallsim/studio/ui/preset-picker'
import tools from './styles/input-tools.css'
import panel from './styles/route-panel.css'
import pickers from './styles/route-picker.css'
import styles from './styles/music-response.css'

export class MusicResponse extends SettingsPanel {
  static override properties = { sensor: { type: Boolean }, detectorOnly: { type: Boolean }, base: { attribute: false }, state: { attribute: false }, mode: {} }
  static override styles = [...super.styles, tools, styles, panel, pickers]
  declare sensor: boolean
  declare detectorOnly: boolean
  declare base: Settings
  declare state: ResponseState
  declare mode?: Source

  show(name: string) {
    this.state.choose(name)
    this.requestUpdate()
  }
  private proposal(response: Response) {
    // A proposal retained across hosts may contain visual targets. Resolve the
    // preview and Apply from the same detector-only scope in an audio host.
    return resolve(this.base, response, this.detectorOnly ? new ResponseState() : this.state)
  }
  private apply(response: Response) {
    const { patch, audition, music } = this.proposal(response)
    if (music) this.state.audition = audition
    emit(this, 'input-edit', { name: response.name, patch })
  }
  private plan(response: Response) {
    const s = this.base
    const { changed, routes, kept, removed, all } = this.proposal(response)
    const scopes: Scope[] = response.detector ? ['Detector only', 'Targets only', 'Detector and targets'] : ['Targets only']
    if (response.detector?.picture) scopes.push('Include picture')
    const picture = changed.filter(key => !key.startsWith('chain'))
    const detector = changed.length - picture.length
    const any = !!(changed.length || routes.length || removed.length)
    const label = (key: Parameter) => targetLabel(s, key)
    return html`<section>
      <small>${this.detectorOnly ? 'Apply detector settings and keep the current mappings.' : response.description}</small>
      ${this.sensor && this.mode && this.mode !== 'Water' && !sceneSuggestions.some(r => r.title === response.name)
        ? html`<small>${this.mode} stays connected. These targets will follow it until you switch to Water.</small>` : nothing}
      <div class="scope">
        ${!this.detectorOnly && scopes.length > 1 ? html`<label class="route-picker">Apply to
          <select aria-label="Response scope"
            @change=${(e: Event) => { this.state.scope = (e.currentTarget as HTMLSelectElement).value as Scope; this.requestUpdate() }}>
            ${scopes.map(scope => html`<option .selected=${scope === this.state.scope}>${scope}</option>`)}
          </select>
        </label>` : nothing}
        <button class="primary route-key" ?disabled=${!any} @click=${() => this.apply(response)}>Apply response</button>
      </div>
      <div class="note" role="status">${any
        ? this.detectorOnly ? `${detector} detector changes`
          : this.sensor ? `${routes.length} new or changed targets` : `${detector} detector changes · ${routes.length} new or changed targets · ${picture.length} picture edits` +
          (removed.length ? ' · ' + removed.length + ' removals' : '')
        : 'No changes to apply.'}
      </div>
      ${!this.detectorOnly && this.state.scope === 'Detector only' ? html`<small>Suggested targets · ${suggestedRoutes(s, response)
        .map(({ key, amount }) => label(key) + ' ' + percent(amount)).join(', ') || 'Already connected'}. Choose Targets only to add them.</small>` : nothing}
      ${routes.map(key => html`<div class="line"><span>${signalName(all.chainLanes[key] ?? 0, this.mode)} → ${label(key)}</span>
        <b>${percent(all.routeAmounts[key]?.[16] ?? 1)}</b>${s.routeRanges[key]?.[16] ? ' · replaces saved range' : ''}</div>`)}
      ${removed.length ? html`<small>Remove previous response from ${removed.map(label).join(', ')}.</small>` : nothing}
      ${!this.detectorOnly && kept.length ? html`<small>Keep linked · ${kept.map(label).join(', ')}</small>` : nothing}
      ${changed.length ? html`<div class="changes">${changed.map(key => html`<div>
        <span>${label(key)}</span> <b>${display(key, s[key])} → ${display(key, all[key])}</b>
      </div>`)}</div>` : nothing}
    </section>`
  }
  protected override render() {
    const base = this.base
    const current = detectors.find(r => matchesRecipe(base, r.detector!.patch))
    const selected = this.detectorOnly && this.state.selected && !detectors.includes(this.state.selected)
      ? undefined : this.state.selected
    if (this.sensor) return html`<details>
      <summary>Route presets</summary>
      <div class="suggestions">${responses.filter(r => r.group === 'Water and scene').map(r =>
        html`<button class="route-key" aria-pressed=${selected === r}
          @click=${() => this.show(selected === r ? '' : r.name)}>${r.name}</button>`)}
      </div>
      ${selected ? this.plan(selected) : nothing}
    </details>`
    const shown = this.detectorOnly ? [...new Set(detectors.map(r => r.group))] : groups.filter(name => name !== 'Water and scene')
    return html`<div class="line"><strong>Response</strong><small>Detector · ${current?.name ?? (matchesRecipe(base, detectorDefaults) ? 'Default' : 'Custom')}</small></div>
      <label class="route-picker">Response preset
        <select aria-label="Response preset" aria-description="Review suggested changes before adding or replacing routes."
          @change=${(e: Event) => this.show((e.currentTarget as HTMLSelectElement).value)}>
          <option value="" .selected=${!selected}>Choose a response…</option>
          ${shown.map(name => html`<optgroup label=${name}>${responses.filter(r => r.group === name)
            .map(r => html`<option value=${r.name} .selected=${selected === r}>${r.name}</option>`)}</optgroup>`)}
        </select>
      </label>
      ${selected ? this.plan(selected) : nothing}
      ${this.detectorOnly ? nothing : html`<section>
        <strong>Music tour</strong>
        <small>Loads seven scenes. Macro 1 adjusts intensity. The current input stays connected.</small>
        <button @click=${() => emit(this, 'play-tour', musicTour)}>Play ${musicTour.name}</button>
      </section>`}`
  }
}
customElements.define('music-response', MusicResponse)
