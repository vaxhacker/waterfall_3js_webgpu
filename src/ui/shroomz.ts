/** SHROOMZ keeps its field photos, example mushrooms and black light local
 * to this window. Browsing the album never changes the scene. */
import { html, nothing, type PropertyValues } from 'lit'
import type { VideoFeed } from '../gpu/video-monitor'
import type { Parameter, Settings } from '../sim/settings'
import { focusWindow } from './events'
import type { FaceChoice } from './face-picker'
import type { Field } from './fields'
import { icon } from './icons'
import { InstrumentPanel } from './instrument-panel'
import { LastLook } from './last-look'
import { matchesRecipe } from './preset-picker'
import type { ProgramBar } from './program-bar'
import { fieldPicture } from './shroom-album'
import { fieldPhotos, morePhotos, type MushroomKind, type Photograph, photosFor, type Specimen, specimensFor } from './shroom-photos'
import { shroomzMark } from './shroomz-mark'
import { blendShrooms, nameLimit, type SavedShrooms, savedShrooms, shroomSnapshot, shuffleShrooms, storeShrooms, varyShrooms } from './shroomz-play'
import {
  pageNames, type ShroomGroup, type ShroomLook, type ShroomPage, shroomGroups, shroomLooks, shroomPageFor, shroomPages,
  shroomsPlanted, shroomzIdle, shroomzKeys,
} from './shroomz-settings'
import './maker-mark'
import './program-bar'
import './shroom-glass'
import './shroom-pad'
import './shroom-row'
import styles from './styles/shroomz.css'

const looks: readonly FaceChoice<string>[] = Object.keys(shroomLooks).map(id => ({ id, label: id }))
const personal = (name: string) => `mine/${name}`

type View = 'photo' | 'live' | 'dark'

export class ShroomzStudio extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  static override properties = {
    live: { attribute: false }, watchVideo: { attribute: false }, scene: { attribute: false }, origin: { attribute: false },
    view: { state: true }, album: { state: true }, covers: { state: true },
    page: { state: true }, previous: { state: true }, blend: { state: true }, saved: { state: true }, temporary: { state: true },
  }
  declare live?: Settings
  declare watchVideo?: VideoFeed | undefined
  /** Stands for the scene on screen. Another one is another object. */
  declare scene?: object | undefined
  /** That scene as it was loaded. */
  declare origin?: Settings | undefined
  declare private view: View
  declare private page: ShroomPage
  declare private previous: ShroomLook | undefined
  declare private blend: { from: ShroomLook, to: ShroomLook, at: number, result: ShroomLook } | undefined
  declare private saved: SavedShrooms[]
  declare private temporary: boolean
  declare private album: Specimen | undefined
  declare private covers: Partial<Record<Specimen, Photograph>>
  private readonly last = new LastLook()

  constructor() {
    super()
    this.view = 'photo'
    this.covers = {}
    this.page = 'Grove'
    this.saved = savedShrooms()
  }
  protected override willUpdate(changes: PropertyValues<this>) {
    super.willUpdate(changes)
    if (changes.has('settings') || changes.has('scene')) this.last.follow(this.settings, changes.has('scene'))
    if (changes.has('scene')) this.previous = undefined
    // A direct edit or undo becomes the new right end. Never pick up Live modulation.
    if (this.blend && (!this.previous || (changes.has('settings') && !matchesRecipe(this.settings, this.blend.result)))) this.blend = undefined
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

  /** Swap always goes back to the values before the most recent choice.
   * Turning a slider afterwards also changes what a second swap brings back. */
  private change(patch: Partial<ShroomLook>, name?: string) {
    if (matchesRecipe(this.settings, patch)) return
    this.blend = undefined
    this.previous = shroomSnapshot(this.settings)
    if (name) this.last.apply(name, patch, this.settings, this.origin)
    else this.last.follow(this.settings, true)
    this.showEdit()
    this.tune({ ...patch })
  }

  private mix(event: Event) {
    if (!this.previous) return
    const from = this.blend?.from ?? this.previous
    const to = this.blend?.to ?? shroomSnapshot(this.settings)
    const at = (event.currentTarget as HTMLInputElement).valueAsNumber
    const result = blendShrooms(from, to, at)
    this.blend = { from, to, at, result }
    this.previous = matchesRecipe(result, from) ? to : from
    if (!matchesRecipe(this.settings, result)) {
      this.showEdit()
      this.tune({ ...result })
    }
  }

  private apply(id: string) {
    const look = this.saved.find(row => personal(row.name) === id)?.look ?? shroomLooks[id]
    if (look) this.change(look, id)
  }

  private async save() {
    const bar = this.renderRoot.querySelector<ProgramBar>('program-bar')
    if (!bar) return
    const scene = this.scene, look = shroomSnapshot(this.settings)
    const taken = (name: string) => this.saved.some(row => row.name.toLowerCase() === name.toLowerCase())
    const name = await bar.ask({
      label: 'Look name', placeholder: 'Name this look', limit: nameLimit,
      check: draft => ({ action: taken(draft) ? 'Replace' : 'Save' }),
    })
    if (!name || this.scene !== scene || !this.isConnected) return
    this.saved = [{ name, look }, ...this.saved.filter(row => row.name.toLowerCase() !== name.toLowerCase())]
    this.temporary = !storeShrooms(this.saved)
    this.last.apply(personal(name), look, this.settings, this.origin)
  }

  /** Only an edit in this window calls up the model. Automation and changes
   * from other windows must never interrupt someone looking at a photo. */
  private showEdit() {
    if (this.watchVideo && this.view === 'photo') this.view = 'live'
  }

  /** A jump from Explorer or search brings the controls back first. */
  openSetting(key: Field) {
    this.album = undefined
    this.page = shroomPageFor(key)
  }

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
    this.renderRoot.querySelector('.groups flow-slider')?.shadowRoot?.querySelector('input')?.focus({ preventScroll: true })
  }

  private preview() {
    const s = this.settings
    const mine = this.saved.find(row => matchesRecipe(s, row.look))
    const matching = mine ? personal(mine.name) : looks.find(({ id }) => matchesRecipe(s, shroomLooks[id] ?? {}))?.id
    const options = this.saved.length ? [...looks, ...this.saved.map(({ name }) => ({ id: personal(name), label: name, group: 'My looks' }))] : looks
    const photo = this.view === 'photo'
    return html`<div class="picture">
        ${photo ? this.photos(s.mushroom) : html`<shroom-glass ?dark=${this.view === 'dark'}
          .watchVideo=${this.watchVideo} label=${`Live model of ${s.mushroom}`}></shroom-glass>`}
        <header>
          <h2 aria-label="SHROOMZ">${shroomzMark}</h2>
          <program-bar label="Look" placeholder="Choose a look" .options=${options} .value=${matching ?? this.last.name}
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

  private blendTrack() {
    if (!this.previous) return nothing
    const from = this.blend?.from ?? this.previous, to = this.blend?.to ?? this.settings
    const at = this.blend?.at ?? 100
    const a = from.fungi ? from.mushroom : 'Empty', b = to.fungi ? to.mushroom : 'Empty'
    const ends = a === b ? ['Previous', 'New'] : [a, b]
    return html`<label class="blend" data-tip="Blend two looks. The mushroom kind switches halfway. Save look keeps the mix.">
      <strong>Blend</strong><span>${ends[0]}</span>
      <input type="range" min="0" max="100" step="1" .value=${String(at)}
        aria-label="Blend looks" aria-valuetext=${`${100 - at}% ${ends[0]}, ${at}% ${ends[1]}`} @input=${this.mix}>
      <span>${ends[1]}</span><output>${at}%</output>
    </label>`
  }

  private tools() {
    const planted = shroomsPlanted(this.settings)
    return html`<div class="tools">
      <nav aria-label="SHROOMZ controls">
        ${pageNames.map(page => html`<button type="button" aria-pressed=${this.page === page}
          @click=${() => { this.page = page }}>${page}</button>`)}
      </nav>
      <div class="play" role="group" aria-label="Explore looks">
        <button type="button" class="shuffle" data-tip="Plant a new look with a fresh shape, palette and motion."
          @click=${() => this.change(shuffleShrooms())}>${icon('shuffle', 15)} Shuffle</button>
        <button type="button" ?disabled=${!planted} data-tip=${`Try a small change to the ${this.page} controls, keeping this kind.`}
          @click=${() => this.change(varyShrooms(this.settings, this.page))}>${icon('similar', 15)} Vary</button>
        <button type="button" ?disabled=${!this.previous} data-tip="Switch between the current look and the previous one."
          @click=${() => { if (this.previous) this.change(this.previous) }}>${icon('swap', 15)} Swap</button>
        <button type="button" data-tip="Name this look and keep it in the look picker on this device."
          @click=${this.save}>${icon('star', 15)} Save look</button>
      </div>
      ${this.blendTrack()}
      ${this.temporary ? html`<small role="status">Storage unavailable. Your looks will last until this window closes.</small>` : nothing}
    </div>`
  }

  private controls() {
    const { page } = this
    if (page === 'Grove') return shroomPages.Grove.map(group => this.group(group))
    const [a, b] = shroomPages[page], planted = shroomsPlanted(this.settings)
    return html`${this.group(a)}${this.group(b)}
      <section class="pad" aria-label=${`${page} pad`}>
        <h3>${page} pad</h3>
        <shroom-pad .settings=${this.settings} .live=${this.live} .page=${page} ?inert=${!planted}></shroom-pad>
        ${planted ? nothing : html`<span>Plant or shuffle to play</span>`}
      </section>`
  }

  protected override render() {
    if (this.album) return html`<article class="album" aria-label="SHROOMZ photos">
      <shroom-album .kind=${this.album} .selected=${this.covers[this.album]} @leave-album=${this.leaveAlbum}></shroom-album>
    </article>`
    return html`<article aria-label="SHROOMZ" data-page=${this.page} ?data-live=${this.view !== 'photo'}>
      ${this.preview()}
      <div class="kinds">
        <shroom-row data-setting="mushroom" .kind=${this.settings.mushroom}
          @choose=${(event: CustomEvent<MushroomKind>) => this.tune({ mushroom: event.detail })}></shroom-row>
        <div class="mark">${this.pin('mushroom', 'Kind of mushroom')}</div>
      </div>
      ${this.tools()}
      <div class="groups" @tune=${this.showEdit}>${this.controls()}</div>
      <maker-mark></maker-mark>
    </article>`
  }
}
customElements.define('shroomz-studio', ShroomzStudio)
