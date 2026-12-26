import { html, nothing, type PropertyValues } from 'lit'
import type { Parameter, Settings } from '../sim/settings'
import type { Field } from './fields'
import { InstrumentPanel } from './instrument-panel'
import { LastLook } from './last-look'
import { matchesRecipe } from './preset-picker'
import { pages, tidepoolKeys } from './tidepool-app'
import { emptyPool, habitats, occupied, starter } from './tidepool-looks'
import type { VideoFeed } from '../gpu/video-monitor'
import type { CameraRig } from '../sim/camera'
import type { TidepoolAlbum } from './tidepool-album'
import './tidepool-album'
import './program-bar'
import './studio-tabs'
import './maker-mark'
import styles from './styles/tidepool.css'

type Page = typeof pages[number]
const choices = habitats.map(({ name }) => ({ id: name, label: name }))
const tabs = pages.map(({ id, help }) => ({ id, help }))

export class TidepoolStudio extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  static override properties = {
    watchVideo: { attribute: false }, rig: { attribute: false },
    live: { attribute: false }, origin: { attribute: false }, scene: { attribute: false }, page: { state: true },
  }
  declare rig?: CameraRig
  declare watchVideo?: VideoFeed
  declare live?: Settings
  declare origin?: Settings
  declare scene?: object
  declare private page: Page
  private readonly last = new LastLook()

  constructor() {
    super()
    this.page = pages[0]
  }
  protected override willUpdate(changes: PropertyValues<this>) {
    super.willUpdate(changes)
    if (changes.has('settings') || changes.has('scene')) this.last.follow(this.settings, changes.has('scene'))
  }
  protected override shouldUpdate(changes: PropertyValues<this>) {
    const previous = changes.get('live'), { live } = this
    if (changes.size !== 1 || !previous || !live) return super.shouldUpdate(changes)
    return previous.hardFloor !== live.hardFloor || tidepoolKeys.some(key => previous[key] !== live[key])
  }
  openSetting(field: Field) {
    const page = pages.find(p => Object.values(p.groups).some((keys: readonly string[]) => keys.includes(field)))
    if (page) this.page = page
  }
  private apply(name: string) {
    const look = habitats.find(h => h.name === name)
    if (!look) return
    this.last.apply(name, look.patch, this.settings, this.origin)
    this.renderRoot.querySelector<TidepoolAlbum>('tidepool-album')?.showHabitat(name)
    this.tune({ ...look.patch })
  }
  protected override render() {
    const s = this.settings, live = this.live ?? s
    const empty = !occupied(s)
    const match = habitats.find(h => matchesRecipe(s, h.patch))?.name
    const groups = Object.entries(this.page.groups)
    return html`<article aria-label="Tidepool">
      <header>
        <h2>Tidepool<svg viewBox="0 0 156 10" aria-hidden="true"><path d="M1 7Q25 0 59 5T111 5T155 4Q134 3 115 7T60 8T1 7"/></svg></h2>
        <program-bar label="Habitat" placeholder="Choose a habitat" .options=${choices}
          .value=${match ?? (empty ? undefined : this.last.name)}
          .note=${!empty && !match && this.last.name ? 'edited' : undefined}
          @choose=${(e: CustomEvent<string>) => this.apply(e.detail)}></program-bar>
        <button class="stock" title=${empty ? "Apply Sunlit shallows" : "Set populations to zero and keep their other settings"} ?data-empty=${empty} @click=${() => empty ? this.apply(starter.name) : this.tune({ ...emptyPool })}>
          ${empty ? 'Add pool life' : 'Remove pool life'}</button>
      </header>
      <tidepool-album .watchVideo=${this.watchVideo} .rig=${this.rig}></tidepool-album>
      ${live.hardFloor ? html`<p role="status">Hard floor hides plants and frogs.
        <button @click=${() => this.tune({ hardFloor: false })}>Switch to pool</button></p>` : nothing}
      <studio-tabs label="Pool controls" .tabs=${tabs} .selected=${this.page.id}
        @change-view=${(e: CustomEvent<string>) => { this.page = pages.find(p => p.id === e.detail) ?? this.page }}>
        <div class="groups" style="--columns:${groups.length}">
          ${groups.map(([name, keys]) => html`<section aria-label=${name}><h3>${name}</h3>
            ${keys.map((key: Parameter) => this.liveLevel(key, { live, inPlace: true }))}
          </section>`)}
        </div>
      </studio-tabs>
      <footer><span>${this.page.help}</span><maker-mark></maker-mark></footer>
    </article>`
  }
}
customElements.define('tidepool-studio', TidepoolStudio)
