/** SHROOMZ keeps its field photos, example mushrooms and black light local
 * to this window. Browsing the album never changes the scene. */
import { html, nothing, type PropertyValues } from 'lit'
import type { VideoFeed } from '../gpu/video-monitor'
import type { Parameter, Settings } from '../sim/settings'
import { focusWindow } from './events'
import type { FaceChoice } from './face-picker'
import { icon } from './icons'
import { InstrumentPanel } from './instrument-panel'
import { LastLook } from './last-look'
import { matchesRecipe } from './preset-picker'
import { fieldPicture } from './shroom-album'
import { fieldPhotos, morePhotos, type MushroomKind, type Photograph, photosFor, type Specimen, specimensFor } from './shroom-photos'
import { shroomzMark } from './shroomz-mark'
import { type ShroomGroup, shroomGroups, shroomLooks, shroomsPlanted, shroomzIdle, shroomzKeys } from './shroomz-settings'
import './maker-mark'
import './program-bar'
import './shroom-glass'
import './shroom-row'
import styles from './styles/shroomz.css'

const looks: readonly FaceChoice<string>[] = Object.keys(shroomLooks).map((id) => ({ id, label: id }))

type View = 'photo' | 'live' | 'dark'

export class ShroomzStudio extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  static override properties = {
    live: { attribute: false }, watchVideo: { attribute: false }, scene: { attribute: false }, origin: { attribute: false },
    view: { state: true }, album: { state: true }, covers: { state: true },
  }
  declare live?: Settings
  declare watchVideo?: VideoFeed | undefined
  /** Stands for the scene on screen. Another one is another object. */
  declare scene?: object | undefined
  /** That scene as it was loaded. */
  declare origin?: Settings | undefined
  declare private view: View
  declare private album: Specimen | undefined
  declare private covers: Partial<Record<Specimen, Photograph>>
  private readonly last = new LastLook()

  constructor() {
    super()
    this.view = 'photo'
    this.covers = {}
  }
  protected override willUpdate(changes: PropertyValues<this>) {
    super.willUpdate(changes)
    if (changes.has('settings') || changes.has('scene')) this.last.follow(this.settings, changes.has('scene'))
    if (changes.has('watchVideo') && !this.watchVideo) this.view = 'photo'
  }
  protected override shouldUpdate(changes: PropertyValues<this>) {
    const previous = changes.get('live'), { live } = this
    if (changes.size !== 1 || !previous || !live) return super.shouldUpdate(changes)
    return shroomzKeys.some((key) => previous[key] !== live[key])
  }

  private group(name: ShroomGroup) {
    return html`<section aria-label=${name}><h3>${name}</h3>${Object.entries(shroomGroups[name]).map(([key, label]) =>
      this.liveLevel(key as Parameter, {
        name: key === 'gillCount' && this.settings.mushroom === 'Morel' ? 'Ridges' : label,
        live: this.live, idle: shroomzIdle(key as Parameter, this.settings), inPlace: true,
      }))}</section>`
  }
  private apply(name: string) {
    const look = shroomLooks[name] ?? {}
    this.last.apply(name, look, this.settings, this.origin)
    this.tune({ ...look })
  }

  /** Only an edit in this window calls up the model. Automation and changes
   * from other windows must never interrupt someone looking at a photo. */
  private showEdit() {
    if (this.watchVideo && this.view === 'photo') this.view = 'live'
  }

  /** A jump from Explorer or search brings the controls back first. */
  openSetting() { this.album = undefined }

  private async leaveAlbum() {
    const from = this.album
    this.album = undefined
    await this.updateComplete
    const buttons = this.renderRoot.querySelectorAll<HTMLButtonElement>('.photos button')
    const origin = [...buttons].find(button => button.dataset.kind === from) ?? buttons[0]
    if (origin) focusWindow(origin)
  }

  /** A local choice per species. Turning a print never edits a scene. */
  private turn(kind: Specimen, by: number) {
    const set = photosFor(kind), current = this.covers[kind] ?? fieldPhotos[kind]
    const next = set[(set.indexOf(current) + by + set.length) % set.length]
    if (next) this.covers = { ...this.covers, [kind]: next }
  }

  private photos(kind: MushroomKind) {
    return html`<div class="photos">${specimensFor(kind).map(name => html`
      <button type="button" data-kind=${name} aria-label=${`View full photo of ${fieldPhotos[name].species}`}
        @click=${() => { this.album = name }}>${fieldPicture(this.covers[name] ?? fieldPhotos[name])}</button>`)}
      ${kind !== 'Mixed grove' && morePhotos[kind] ? html`<div class="turn">
        <button type="button" aria-label=${`Previous ${kind} photo`} @click=${() => this.turn(kind, -1)}>${icon('left', 20)}</button>
        <button type="button" aria-label=${`Next ${kind} photo`} @click=${() => this.turn(kind, 1)}>${icon('right', 20)}</button>
      </div>` : nothing}
    </div>`
  }

  private count(kind: MushroomKind) {
    if (kind === 'Mixed grove' || !morePhotos[kind]) return nothing
    const set = photosFor(kind), index = set.indexOf(this.covers[kind] ?? fieldPhotos[kind])
    return html`<small role="status">${index + 1}/${set.length}</small>`
  }

  private caption(kind: MushroomKind) {
    if (this.view !== 'photo') return this.view === 'dark' ? 'Under black light' : 'Live model'
    if (kind === 'Mixed grove') return specimensFor(kind).join(' · ')
    return html`${kind === 'Prism' ? 'Inspired by ' : nothing}<i>${fieldPhotos[kind].species}</i>`
  }

  private views() {
    const dark = this.view === 'dark'
    return html`<div role="group" aria-label="Mushroom preview" class="views">
      <button type="button" aria-pressed=${this.view === 'photo'} @click=${() => { this.view = 'photo' }}>
        ${icon('camera', 16)} Photo</button>
      <button type="button" ?disabled=${!this.watchVideo} aria-pressed=${this.view === 'live'} @click=${() => { this.view = 'live' }}>
        ${icon('eye', 16)} Live</button>
      <button type="button" ?disabled=${!this.watchVideo} class="lamp" aria-pressed=${dark} title="Show the model under black light without changing the scene"
        @click=${() => { this.view = dark ? 'live' : 'dark' }}>${icon('star', 15)} Black light</button>
    </div>`
  }

  /** The button goes away, so the number of mushrooms takes over its focus. */
  private async plant() {
    this.tune({ fungi: 32 })
    await this.updateComplete
    this.renderRoot.querySelector('[data-param=fungi] flow-slider')?.shadowRoot?.querySelector('input')?.focus({ preventScroll: true })
  }

  private preview() {
    const s = this.settings, matching = looks.find(({ id }) => matchesRecipe(s, shroomLooks[id] ?? {}))?.id
    const photo = this.view === 'photo'
    return html`<div class="picture">
        ${photo ? this.photos(s.mushroom) : html`<shroom-glass ?dark=${this.view === 'dark'}
          .watchVideo=${this.watchVideo} label=${`Live model of ${s.mushroom}`}></shroom-glass>`}
        <header>
          <h2 aria-label="SHROOMZ">${shroomzMark}</h2>
          <program-bar label="Look" placeholder="Choose a look" .options=${looks} .value=${matching ?? this.last.name}
            .note=${matching || !this.last.name ? undefined : 'edited'} @choose=${(event: CustomEvent<string>) => this.apply(event.detail)}></program-bar>
        </header>
        <div class="legend">
          <div class="caption">
            <strong>${s.mushroom} ${photo ? html`${icon('expand', 16)}${this.count(s.mushroom)}` : nothing}</strong>
            <span>${this.caption(s.mushroom)}</span>
          </div>
          ${shroomsPlanted(s) ? nothing : html`<button type="button" class="plant" aria-label="Plant mushrooms" @click=${this.plant}>Plant<span> mushrooms</span></button>`}
          ${this.views()}
        </div>
      </div>`
  }

  protected override render() {
    if (this.album) return html`<article class="album" aria-label="SHROOMZ photos">
      <shroom-album .kind=${this.album} .selected=${this.covers[this.album]} @leave-album=${this.leaveAlbum}></shroom-album>
    </article>`
    return html`<article aria-label="SHROOMZ">
      ${this.preview()}
      <div class="kinds">
        <shroom-row data-setting="mushroom" .kind=${this.settings.mushroom}
          @choose=${(event: CustomEvent<MushroomKind>) => this.tune({ mushroom: event.detail })}></shroom-row>
        <div class="mark">${this.pin('mushroom', 'Kind of mushroom')}</div>
      </div>
      <div class="groups" @tune=${this.showEdit}>
        ${this.group('Patch')}
        ${this.group('Cap')}
        <div>${this.group('Stem')}${this.group('Glow')}</div>
      </div>
      <maker-mark></maker-mark>
    </article>`
  }
}
customElements.define('shroomz-studio', ShroomzStudio)
