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
import type { TidepoolViewer } from './tidepool-viewer'
import { reefActive, reefGroups, reefKeys, reefNames, sites } from '../sim/intertidal'
import './tidepool-viewer'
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
  private previous: Partial<Settings> | undefined

  private dive(close: boolean) {
    const viewer = this.renderRoot.querySelector<TidepoolViewer>('tidepool-viewer')
    const s = this.settings
    const name = close ? reefNames.find(n => n === viewer?.specimen) : undefined
    const [x, y, z, size] = name ? sites[name] : [0, -.58, 0, 2.9] as const
    const moving = name?.includes('sculpin')
    const shot = {
      frameX: x - .53, frameZ: s.reefZ + z + (moving ? .08 : 0), frameY: Math.round((y + size * .17) * 100) / 100,
      framePitch: 12, frameYaw: 0, frameRadius: moving ? .71 : Math.max(.45, Math.round(size * 26) / 20),
      path: 'Manual', roll: 0, intro: 0, breath: 0, inverted: false,
      diveEnabled: true, diveHeight: Math.min(-.2, Math.round((y + .36) * 100) / 100), diveLoop: false, diveEase: 0, diveWet: 0,
      diveBubbles: 0, clearWater: 3.9, absorption: .1, macroRatio: 0, lensMm: name ? 35 : 28,
      lensProfile: 'Original', followFocus: true, aperture: moving ? 1 : name ? 5 : 0, bankGuard: 0,
    } satisfies Partial<Settings>
    this.previous ??= Object.fromEntries((Object.keys(shot) as (keyof Settings)[]).map(key => [key, s[key]]))
    const population: Partial<Settings> = {}
    if (name) {
      for (const key of reefKeys) {
        const i = (reefGroups[key] as readonly string[]).indexOf(name)
        if (i >= 0 && s[key] < i + 1) population[key] = i + 1
      }
    }
    this.tune({ ...shot, ...population })
    viewer?.watchScene()
    this.requestUpdate()
  }
  private restore() {
    if (this.previous) this.tune(this.previous)
    this.previous = undefined
    this.requestUpdate()
  }

  constructor() {
    super()
    this.page = pages[0]
  }
  protected override willUpdate(changes: PropertyValues<this>) {
    super.willUpdate(changes)
    if (changes.has('scene')) this.previous = undefined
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
    if (name === 'Living reef') this.page = pages.find(p => p.id === 'Reef') ?? this.page
    this.last.apply(name, look.patch, this.settings, this.origin)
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
      <tidepool-viewer .watchVideo=${this.watchVideo} .rig=${this.rig}></tidepool-viewer>
      ${live.hardFloor ? html`<p role="status">Hard floor hides plants, frogs and reef residents.
        <button @click=${() => this.tune({ hardFloor: false })}>Switch to pool</button></p>` : nothing}
      <studio-tabs label="Pool controls" .tabs=${tabs} .selected=${this.page.id}
        @change-view=${(e: CustomEvent<string>) => { this.page = pages.find(p => p.id === e.detail) ?? this.page }}>
        <div class="groups" style="--columns:${groups.length}">
          ${groups.map(([name, keys]) => html`<section aria-label=${name}><h3>${name}</h3>
            ${keys.map((key: Parameter) => this.liveLevel(key, { live, inPlace: true }))}
          </section>`)}
        </div>
      </studio-tabs>
      <footer>
        ${!live.hardFloor && this.watchVideo && this.page.id === 'Reef' ? html`<div class="dives">
          <button ?disabled=${!reefActive(s)} @click=${() => this.dive(false)}>Dive to reef</button>
          <button title="Add the selected Macro species if needed and move the camera to it"
            @click=${() => this.dive(true)}>Stock &amp; focus</button>
        </div>` : html`<span>${this.page.help}</span>`}
        ${this.previous ? html`<button @click=${this.restore}>Restore view</button>` : nothing}
        <maker-mark></maker-mark></footer>
    </article>`
  }
}
customElements.define('tidepool-studio', TidepoolStudio)
