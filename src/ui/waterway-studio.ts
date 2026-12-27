import { html, nothing } from 'lit'
import type { VideoFeed } from '../gpu/video-monitor'
import { sceneBase } from '../sim/scene-base'
import type { Settings } from '../sim/settings'
import { destinations, entrances, match, rivers, route, routePatch, basinPatch, basinName, waterwaySettings, type Route } from '../sim/waterway'
import { emit, SettingsPanel } from './fields'
import { waterwayMap } from './waterway-map'
import './scene-glass'
import focus from './styles/focus.css'
import styles from './styles/waterway.css'

const parts = ['source', 'entry', 'destination'] as const
type Part = typeof parts[number]
const labels = { source: 'Upstream', entry: 'Entrance', destination: 'Basin' }
const options = { source: [...rivers, 'Hidden'], entry: entrances, destination: destinations } as const
const fields = { source: 'waterwaySource', entry: 'waterwayEntry', destination: undefined } as const
const editors = [
  ['river', 'Upstream River'], ['headworks', 'HEADWORKS'], ['designer', 'Waterfall Designer'], ['resort', 'Riveria'], ['hall', 'Liminal Spaces'], ['chroma', 'Chroma Flow'],
] as const

// Read earlier combinations without creating a second scene library.
type Saved = { name: string; route: Route }
function library(): Saved[] {
  try {
    const data: unknown = JSON.parse(localStorage.getItem('cascade.waterways.v1') ?? '[]')
    if (Array.isArray(data)) return data.filter(item => typeof item?.name === 'string' &&
      parts.every(key => (options[key] as readonly string[]).includes(item.route?.[key]) ||
        (key !== 'destination' && item.route?.[key] === 'Match')))
  } catch { /* A private window may have no storage. */ }
  return []
}

const waterways = ['waterwaySource', 'waterwayEntry', 'riverEnabled', 'region', 'cityBasin', 'citySluice',
  'hallBypass', 'hallBays', 'hallCut', 'resortEnabled', 'resortReplace', 'resortRail', 'resortShades',
  'resortConcrete', 'resortRust'] as const
const title = (name: string) => name === 'Hidden' ? 'No river' : name
type Preview = { name: string; patch: Partial<Settings>; from: Settings }

class WaterwayStudio extends SettingsPanel {
  static override properties = {
    watchVideo: { attribute: false }, origin: { attribute: false }, scene: { attribute: false }, preview: { state: true },
  }
  static override styles = [focus, styles]
  declare watchVideo?: VideoFeed
  declare origin?: Settings
  declare scene?: object
  declare private preview?: Preview | undefined
  private readonly saved = library()
  private opened?: Settings

  protected override willUpdate(changed: Map<PropertyKey, unknown>) {
    if (!this.opened || changed.has('scene')) {
      this.opened = this.settings
      this.preview = undefined
    }
    const pending = this.preview
    if (pending && waterways.some(key => pending.from[key] !== this.settings[key])) this.preview = undefined
  }

  private apply(patch: Partial<Settings>) {
    this.preview = undefined
    const delta = Object.fromEntries(waterways.filter(key => key in patch && patch[key] !== this.settings[key])
      .map(key => [key, patch[key]]))
    if (Object.keys(delta).length) this.tune(delta)
  }

  private plan(name: string, patch: Partial<Settings>) {
    this.preview = { name, patch, from: this.settings }
  }

  private edit(part: Part, name: string) {
    if (part === 'destination') {
      if (name === basinName(this.settings)) this.preview = undefined
      else this.plan(name, basinPatch(this.settings, name as Route['destination']))
    } else {
      this.apply(routePatch(this.settings, { [part]: name }))
    }
  }

  protected override render() {
    const s = this.settings, r = route(s), current = match(r), plan = this.preview
    const next = plan ? { ...s, ...plan.patch } : s
    const shown = route(next), look = match(shown)
    const direct = r.source === 'Hidden' && r.entry === 'Match'
    const original = this.origin ?? this.opened ?? s
    const modified = waterways.some(key => original[key] !== s[key])
    const basin = basinName(s)
    const placement = sceneBase(next) === 'landscape' ? shown.fit ? 'Fits existing banks' : next.region : 'Replaces landscape'
    const builtForest = current.source === 'Forest river' && sceneBase(s) !== 'landscape'
    const summary = [title(look.source), shown.source === 'Hidden' && shown.entry === 'Match' ? 'Scene intake' : look.entry, basinName(next)]
    return html`<main @keydown=${(e: KeyboardEvent) => {
      if (e.key === 'Escape' && this.preview) {
        e.stopPropagation()
        this.preview = undefined
      }
    }}>
      <header>
        <h1>Waterway</h1>
        ${this.watchVideo ? html`<scene-glass label="Live scene" .watchVideo=${this.watchVideo}></scene-glass>` : nothing}
        <button @click=${() => { this.preview = undefined; emit(this, 'history-move', -1) }} title="Undo the last scene edit">↶ Undo</button>
        <button ?disabled=${!modified} @click=${() => this.plan('Original waterway', original)}>Restore original</button>
      </header>
      ${waterwayMap(shown)}
      <div class="parts">${parts.map((part, i) => {
        const field = fields[part]
        const value = part === 'destination' ? basin : part === 'entry' && direct ? 'Scene intake' : current[part]
        const list: readonly string[] = part === 'entry' && r.source === 'Hidden' ? ['Scene intake', ...entrances] : options[part]
        return html`<section role="group" aria-label=${labels[part]}>
          <h2>${labels[part]}</h2>
          <strong>${summary[i]}</strong>
          ${list.map(name => html`<button class="choice" aria-label=${title(name)} aria-pressed=${name === value}
            data-setting=${name === list[0] ? field ?? nothing : nothing}
            aria-description=${field ? waterwaySettings.advice[field] : nothing}
            ?data-preview=${plan && summary[i] === title(name) && value !== name}
            @click=${() => {
              if (name === value) this.preview = undefined
              else this.edit(part, name === 'Scene intake' ? 'Match' : name)
            }}>${title(name)}</button>`)}
        </section>`
      })}</div>
      <div class="review" aria-live="polite">
        ${plan ? html`<span>Preview · ${plan.name} · ${placement}${s.cityBasin && !next.cityBasin ? ' · Clears city basin' : ''}${s.citySluice && !next.citySluice ? ' · Clears sluice' : ''}</span>
          <button @click=${() => { this.preview = undefined }}>Cancel</button>
          <button class="apply" @click=${() => this.apply(plan.patch)}>Apply ${plan.name === 'Original waterway' ? 'original' : plan.name}</button>` :
          html`<span>${r.source === 'Hidden' ? 'Water starts at the falls' : builtForest ? 'Built banks' : 'River on'} · ${placement}</span>
            ${builtForest ? html`<button @click=${() => this.plan('natural banks',
              sceneBase(s) === 'gallery' ? { hallCut: 1 } : { resortReplace: 0 })}>Fit to banks</button>` : nothing}
            ${s.riverEnabled && this.watchVideo ? html`<button @click=${() => emit(this, 'upstream', null)}>River view ↗</button>` : nothing}`}
      </div>
      <nav aria-label="Edit in another app">${editors.map(([app, name]) => html`
        <button @click=${() => emit(this, 'open-instrument', app)}>${name} ↗</button>`)}</nav>
      ${this.saved.length ? html`<label>Earlier combinations
        <select @change=${(e: Event) => {
          const pick = e.currentTarget as HTMLSelectElement
          const item = this.saved[pick.selectedIndex - 1]
          if (item) this.plan(item.name, routePatch(s, item.route))
          pick.selectedIndex = 0
        }}><option>Preview…</option>${this.saved.map(item => html`<option>${item.name}</option>`)}</select>
      </label>` : nothing}
    </main>`
  }
}
customElements.define('waterway-studio', WaterwayStudio)
