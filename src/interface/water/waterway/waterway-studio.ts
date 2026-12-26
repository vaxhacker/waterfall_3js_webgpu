import { html, nothing } from 'lit'
import type { VideoFeed } from '../../../renderer/windows/video-monitor'
import { destinations, entrances, match, rivers, route, routePatch, type Route } from '../../../simulation/water/waterway/waterway'
import { emit, SettingsPanel } from '../../settings/fields'
import '../../controls/picture-picker'
import '../../scenes/pictures/scene-glass'
import atlas from './waterway.webp'
import { advice } from '../../settings/advice'
import focus from '../../controls/focus.css'
import styles from './waterway.css'

const parts = ['source', 'entry', 'destination'] as const
type Part = typeof parts[number]
const labels = { source: 'Upstream', entry: 'Entrance', destination: 'Destination' }
const options = { source: [...rivers, 'Hidden'], entry: entrances, destination: destinations } as const
const fields = { source: 'waterwaySource', entry: 'waterwayEntry', destination: undefined } as const
const pictures = [...entrances, ...rivers, ...destinations, 'Hidden']
const picture = (name: string) => ({
  name,
  image: `url("${atlas}") center ${100 * pictures.indexOf(name) / (pictures.length - 1)}% / 100% auto no-repeat`,
})
const editors = [
  ['river', 'Upstream River'], ['headworks', 'HEADWORKS'], ['designer', 'Waterfall Designer'],
  ['resort', 'Riveria'], ['hall', 'Liminal Spaces'],
] as const
const store = 'cascade.waterways.v1'
type Saved = { name: string; route: Route }
function library(): Saved[] {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(store) ?? '[]')
    if (Array.isArray(data)) return data.filter(item => typeof item?.name === 'string' &&
      parts.every(key => (options[key] as readonly string[]).includes(item.route?.[key]) ||
        (key !== 'destination' && item.route?.[key] === 'Match')))
  } catch { /* Storage can be disabled in an offline window. */ }
  return []
}

class WaterwayStudio extends SettingsPanel {
  static override properties = {
    watchVideo: { attribute: false }, selectedPart: { state: true }, locks: { state: true },
    saved: { state: true }, message: { state: true },
  }
  static override styles = [focus, styles]
  declare watchVideo?: VideoFeed
  declare private selectedPart: Part
  declare private locks: Set<Part>
  declare private saved: Saved[]
  declare private message: string
  constructor() {
    super()
    this.selectedPart = 'source'
    this.locks = new Set()
    this.saved = library()
    this.message = ''
  }
  private choose(change: Partial<Route>) {
    this.message = ''
    this.tune(routePatch(this.settings, change))
  }
  private lock(key: Part) {
    const locks = new Set(this.locks)
    if (!locks.delete(key)) {
      locks.add(key)
      const r = route(this.settings)
      // Pin the actual object, so changing the basin cannot move a match.
      if (r[key] === 'Match') this.choose({ [key]: match(r)[key] })
    }
    this.locks = locks
  }
  private shuffle(keys: readonly Part[]) {
    const now = match(route(this.settings))
    const changes: Partial<Route> = {}
    for (const key of keys) if (!this.locks.has(key)) {
      const other = options[key].filter(name => name !== now[key])
      Object.assign(changes, { [key]: other[Math.floor(Math.random() * other.length)] })
    }
    this.choose(changes)
  }
  private keep(items: Saved[], text: string) {
    try {
      localStorage.setItem(store, JSON.stringify(items))
      this.saved = items
      this.message = text
    } catch { this.message = 'Storage unavailable. Save the scene to keep these choices.' }
  }
  private save(event: SubmitEvent) {
    event.preventDefault()
    const form = event.currentTarget as HTMLFormElement
    const name = String(new FormData(form).get('name')).trim()
    if (!name) return
    if (this.saved.some(item => item.name === name)) {
      this.message = 'That name is taken. Choose another name.'
      return
    }
    this.keep([...this.saved, { name, route: route(this.settings) }], 'Saved on this device.')
    form.reset()
  }
  protected override render() {
    const r = route(this.settings), current = match(r), part = this.selectedPart
    const title = labels[part]
    const selected = current[part]
    const direct = r.source === 'Hidden' && r.entry === 'Match'
    return html`<main>
      <header><svg viewBox="0 0 54 38" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3">
        <path d="M4 24V17a14 14 0 0 1 28 0v5M11 21v-4a7 7 0 0 1 14 0v5"/>
        <path d="M2 28Q8 24 15 28T28 28T41 28T53 28M2 34Q8 30 15 34T28 34T41 34T53 34"/>
        <circle cx="43" cy="12" r="6" stroke="none" fill="#ffbd67"/></svg>
        <h1>WATERWAY</h1>
        <button class="shuffle" ?disabled=${this.locks.size === 3} @click=${() => this.shuffle(parts)}>⇄ Shuffle</button>
      </header>
      <section class="overview">
        <figure>
          ${this.watchVideo ? html`<scene-glass label="Current waterway" .watchVideo=${this.watchVideo}></scene-glass>` :
            html`<div class="still" style=${`background:${picture(r.destination).image}`}></div>`}
          ${this.settings.riverEnabled && this.watchVideo ? html`<button class="upstream"
            title="Move the scene camera upstream" @click=${() => emit(this, 'upstream', null)}>River view ↗</button>` : nothing}
          <figcaption>${this.watchVideo ? '● Scene camera' : 'Destination preview'}</figcaption>
        </figure>
        <div class="parts">${parts.map(key => html`
          <part-selector .label=${labels[key]} .choice=${direct && key === 'entry'
              ? { ...picture('Hidden'), name: 'Scene intake' } : picture(current[key])} .active=${part === key}
            .locked=${this.locks.has(key)} .automatic=${r[key] === 'Match'} .field=${fields[key]}
            .hint=${fields[key] ? advice[fields[key]] : 'Choose the landscape and basin below the waterfall.'}
            @choose-part=${() => { this.selectedPart = key }} @roll-part=${() => this.shuffle([key])}
            @lock-part=${() => this.lock(key)}></part-selector>`)}</div>
      </section>
      <section>
        <div class="bar"><h2>${title}</h2>
          ${part === 'destination' ? html`<small>Replaces the current basin</small>` : html`
            <button aria-pressed=${r[part] === 'Match'} title="Follow the destination when it changes"
              @click=${() => {
                if (this.locks.has(part)) this.lock(part)
                this.choose({ [part]: 'Match' })
              }}>↳ Match destination</button>`}
        </div>
        <picture-picker .choices=${options[part].map(picture)} .current=${direct && part === 'entry' ? '' : selected} .label=${title}
          @picture-choice=${(event: CustomEvent<string>) => this.choose({ [part]: event.detail })}></picture-picker>
        ${part === 'entry' && direct ? html`<p>Direct feed uses the scene’s own intake. Pick a picture to replace it.</p>` : nothing}
        ${part === 'source' ? html`<p>Hidden feeds the fall directly. The other choices turn on Upstream River.</p>` : nothing}
      </section>
      <nav aria-label="Edit in another app">${editors.map(([app, name]) => html`
        <button @click=${() => emit(this, 'open-instrument', app)}>${name} ↗</button>`)}</nav>
      <section class="library">
        <form @submit=${this.save}>
          <input required maxlength="42" name="name" placeholder="Name this combination" aria-label="Combination name">
          <button>Save combination</button>
        </form>
        <span role="status">${this.message}</span>
        ${this.saved.map(item => html`<div class="saved">
          <button @click=${() => this.choose(item.route)}>${item.name}
            <small>${parts.map(key => item.route[key] === 'Match' ? 'Auto' : item.route[key]).join(' → ')}</small></button>
          <button aria-label=${`Remove ${item.name}`} @click=${() => this.keep(this.saved.filter(x => x !== item), 'Removed.')}>×</button>
        </div>`)}
      </section>
    </main>`
  }
}
customElements.define('waterway-studio', WaterwayStudio)
