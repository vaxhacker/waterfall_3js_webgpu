import { html, nothing } from 'lit'
import { MusicAudition, musicResponses } from '../sim/music-motion'
import { musicLooks, type MusicLook } from '../sim/music-looks'
import { musicTour } from '../sim/music-tour'
import { addChainRoutes, chainPresets, sceneSuggestions, splitFalls, suggestedRoutes, waterfallMotion, waterfallSound, type Suggestions } from '../sim/sidechain-presets'
import { signalCheck } from '../sim/visualizer'
import { detectorDefaults } from '../sim/sidechain'
import { controls, type Parameter, type Settings } from '../sim/settings'
import type { Source } from '../sim/input-source'
import { SettingsPanel, emit } from './fields'
import { display, percent, routeKeys, signalName, targetLabel } from './input-routing'
import { matchesRecipe } from './preset-picker'
import tools from './styles/input-tools.css'
import styles from './styles/music-response.css'

type Scope = 'Detector only' | 'Targets only' | 'Detector and targets' | 'Include picture'
type Response = Suggestions & {
  name: string; group: string; scope: Scope; description: string; detector?: MusicLook; music?: boolean
}
const detectors: Response[] = chainPresets.map(r => ({
  ...r, name: r === signalCheck ? 'Quiet sound response' : r.name,
  group: 'Detector presets', scope: r === signalCheck ? 'Detector and targets' : 'Detector only', detector: r,
}))
const responses: Response[] = [
  ...detectors,
  ...[...musicResponses, ...musicLooks].map((r: MusicLook): Response => ({
    ...r, group: r.picture ? 'Music and picture' : 'Music', detector: r, music: true,
    scope: r.picture ? 'Include picture' : 'Detector and targets',
  })),
  ...[
    { ...waterfallMotion, title: 'Waterfall motion' },
    { ...waterfallSound, title: 'Waterfall sound' },
    { ...splitFalls, title: 'Split the falls' },
    ...sceneSuggestions,
  ].map((r): Response => ({
    ...r, name: r.title, group: 'Water and scene', scope: 'Targets only',
    description: r.title.startsWith('Waterfall') || r.title === 'Split the falls'
      ? 'Use Water as the source for the waterfall pickup. Audio uses the same slots as music bands.'
      : 'Independent scene signals. Enable playback in Mixer to hear the sound. A Synth trigger can play a new note.',
  })),
]
const groups = [...new Set(responses.map(r => r.group))]

export class ResponseState {
  audition = new MusicAudition()
  selected: Response | undefined
  scope: Scope = 'Detector only'
  choose(name: string) {
    this.selected = responses.find(r => r.name === name)
    this.scope = this.selected?.scope ?? 'Detector only'
  }
}

/** Preset selection is only a proposal. Recalculate against the current
 * authored settings on Apply, preserving hand edits made in other windows. */
function resolve(s: Settings, response: Response, state: ResponseState) {
  const scope = state.scope
  const audition = state.audition.fork()
  const detector = response.detector
  const patch: Partial<Settings> = {}
  const music = response.music && detector && scope !== 'Detector only'
  if (music && detector) {
    // Headroom depends on the depth that will actually be in force.
    // A targets-only edit cannot release the preceding look's picture.
    const { picture, ...rest } = detector
    const program = scope === 'Include picture' ? detector : scope === 'Targets only'
      ? { ...rest, patch: { ...rest.patch, chainDepth: s.chainDepth } } : rest
    const { routes, routeAmounts, routeRanges, chainLanes, ...values } = audition.apply(s, program)
    Object.assign(patch, { routes, routeAmounts, routeRanges, chainLanes })
    if (scope === 'Include picture') Object.assign(patch, values)
    else if (scope !== 'Targets only') Object.assign(patch, program.patch)
  } else {
    if (detector && scope !== 'Targets only') Object.assign(patch, detector.patch)
    if (scope !== 'Detector only') {
      const routeRanges = { ...s.routeRanges }
      for (const { key } of suggestedRoutes(s, response)) {
        if (!routeRanges[key]?.[16]) continue
        const ranges = { ...routeRanges[key] }
        delete ranges[16]
        if (Object.keys(ranges).length) routeRanges[key] = ranges
        else delete routeRanges[key]
      }
      Object.assign(patch, addChainRoutes(s, response), { routeRanges })
    }
  }
  const changed = (Object.keys(patch) as Parameter[]).filter(key => Object.hasOwn(controls, key) && patch[key] !== s[key])
  const all = { ...s, ...patch }
  const routes = routeKeys(all).filter(key => !((s.routes[key] ?? 0) & 16) ||
    s.routeAmounts[key]?.[16] !== all.routeAmounts[key]?.[16] || s.chainLanes[key] !== all.chainLanes[key])
  const removed = routeKeys(s).filter(key => !((all.routes[key] ?? 0) & 16))
  const kept = (Object.keys(response.suggestions) as Parameter[]).filter(key => !routes.includes(key) && ((s.routes[key] ?? 0) & 16))
  return { patch, all, changed, routes, removed, kept, audition, music }
}

export class MusicResponse extends SettingsPanel {
  static override properties = { sensor: { type: Boolean }, base: { attribute: false }, state: { attribute: false }, mode: {} }
  static override styles = [...super.styles, tools, styles]
  declare sensor: boolean
  declare base: Settings
  declare state: ResponseState
  declare mode?: Source

  show(name: string) {
    this.state.choose(name)
    this.requestUpdate()
  }
  private apply(response: Response) {
    const { patch, audition, music } = resolve(this.base, response, this.state)
    if (music) this.state.audition = audition
    emit(this, 'input-edit', { name: response.name, patch })
  }
  private plan(response: Response) {
    const s = this.base
    const { changed, routes, kept, removed, all } = resolve(s, response, this.state)
    const scopes: Scope[] = response.detector ? ['Detector only', 'Targets only', 'Detector and targets'] : ['Targets only']
    if (response.detector?.picture) scopes.push('Include picture')
    const picture = changed.filter(key => !key.startsWith('chain'))
    const detector = changed.length - picture.length
    const any = !!(changed.length || routes.length || removed.length)
    const label = (key: Parameter) => targetLabel(s, key)
    return html`<section>
      <small>${response.description}</small>
      ${this.sensor && this.mode && this.mode !== 'Water' && !sceneSuggestions.some(r => r.title === response.name)
        ? html`<small>${this.mode} stays connected. These targets will follow it until you switch to Water.</small>` : nothing}
      <div class="scope">
        ${scopes.length > 1 ? html`<label>Apply to
          <select aria-label="Response scope"
            @change=${(e: Event) => { this.state.scope = (e.currentTarget as HTMLSelectElement).value as Scope; this.requestUpdate() }}>
            ${scopes.map(scope => html`<option .selected=${scope === this.state.scope}>${scope}</option>`)}
          </select>
        </label>` : nothing}
        <button class="primary" ?disabled=${!any} @click=${() => this.apply(response)}>Apply response</button>
      </div>
      <div class="note" role="status">${any
        ? this.sensor ? `${routes.length} new or changed targets` : `${detector} detector changes · ${routes.length} new or changed targets · ${picture.length} picture edits` +
          (removed.length ? ' · ' + removed.length + ' removals' : '')
        : 'No changes to apply.'}
      </div>
      ${this.state.scope === 'Detector only' ? html`<small>Suggested targets · ${suggestedRoutes(s, response)
        .map(({ key, amount }) => label(key) + ' ' + percent(amount)).join(', ') || 'Already connected'}. Choose Targets only to add them.</small>` : nothing}
      ${routes.map(key => html`<div class="line"><span>${signalName(all.chainLanes[key] ?? 0, this.mode)} → ${label(key)}</span>
        <b>${percent(all.routeAmounts[key]?.[16] ?? 1)}</b>${s.routeRanges[key]?.[16] ? ' · replaces saved range' : ''}</div>`)}
      ${removed.length ? html`<small>Remove previous response from ${removed.map(label).join(', ')}.</small>` : nothing}
      ${kept.length ? html`<small>Keep linked · ${kept.map(label).join(', ')}</small>` : nothing}
      ${changed.length ? html`<div class="changes">${changed.map(key => html`<div>
        <span>${label(key)}</span> <b>${display(key, s[key])} → ${display(key, all[key])}</b>
      </div>`)}</div>` : nothing}
    </section>`
  }
  protected override render() {
    const base = this.base
    const current = detectors.find(r => matchesRecipe(base, r.detector!.patch))
    const selected = this.state.selected
    const shown = groups.filter(name => (name === 'Water and scene') === !!this.sensor)
    return html`${!this.sensor ? html`<div class="line"><strong>Response</strong><small>Detector · ${current?.name ?? (matchesRecipe(base, detectorDefaults) ? 'Default' : 'Custom')}</small></div>` : nothing}
      <label>${this.sensor ? 'Route preset' : 'Response preset'}
        <select aria-label="Response preset" aria-description="Review suggested changes before adding or replacing routes."
          @change=${(e: Event) => this.show((e.currentTarget as HTMLSelectElement).value)}>
          <option value="" .selected=${!selected}>Choose a response…</option>
          ${shown.map(name => html`<optgroup label=${name}>${responses.filter(r => r.group === name)
            .map(r => html`<option value=${r.name} .selected=${selected === r}>${r.name}</option>`)}</optgroup>`)}
        </select>
      </label>
      ${selected ? this.plan(selected) : nothing}
      ${!this.sensor ? html`<section>
        <strong>Music tour</strong>
        <small>Loads eight scenes. Macro 1 adjusts intensity. The current input stays connected.</small>
        <button @click=${() => emit(this, 'play-tour', musicTour)}>Play ${musicTour.name}</button>
      </section>` : nothing}`
  }
}
customElements.define('music-response', MusicResponse)
