import { html, LitElement, nothing } from 'lit'
import type { VideoFeed } from '../gpu/video-monitor'
import type { CameraRig } from '../sim/camera'
import { fitCrop, pictureAspect } from '../sim/scene-crop'
import { icon } from './icons'
import './scene-glass'
import focus from './styles/focus.css'
import styles from './styles/tidepool-album.css'
import { albums } from './tidepool-photos'

type Album = keyof typeof albums
const names = Object.keys(albums) as Album[]
const number = (n: number) => String(n).padStart(2, '0')

/** A field photograph is independent of the simulation. Only the Scene
 * switch attaches a feed, and the crop never moves the player's camera. */
export class TidepoolAlbum extends LitElement {
  static override styles = [focus, styles]
  static override properties = {
    rig: { attribute: false }, watchVideo: { attribute: false },
    album: { state: true }, index: { state: true }, scene: { state: true }, zoom: { state: true },
  }
  declare rig?: CameraRig
  declare watchVideo?: VideoFeed
  declare private album: Album
  declare private index: number
  declare private scene: boolean
  declare private zoom: boolean

  constructor() {
    super()
    this.album = 'Tide pools'
    this.index = 0
    this.scene = this.zoom = false
  }

  showHabitat(name: string) {
    // A player watching the live scene should see the result there.
    if (this.scene && this.watchVideo) return
    const index = albums['Pond & sea'].findIndex(item => item.habitat === name)
    if (index >= 0) this.select('Pond & sea', index)
  }

  private select(album: Album, index = 0) {
    this.scene = this.zoom = false
    this.album = album
    this.index = index
  }
  private step(by: number) {
    const count = albums[this.album].length
    this.select(this.album, (this.index + count + by) % count)
  }
  private async toggleZoom() {
    this.zoom = !this.zoom
    await this.updateComplete
    const plate = this.renderRoot.querySelector('.plate')
    if (plate && this.zoom) {
      plate.scrollLeft = (plate.scrollWidth - plate.clientWidth) / 2
      plate.scrollTop = (plate.scrollHeight - plate.clientHeight) / 2
    }
  }
  private get dialog() { return this.renderRoot.querySelector('dialog') }
  private readonly crop = (shape: number) =>
    fitCrop(this.rig ? pictureAspect(this.rig.camera) : 16 / 9, shape, .5, .73)

  private readonly keys = (e: KeyboardEvent) => {
    if (e.altKey || e.metaKey || e.ctrlKey) return
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault()
      this.step(e.key === 'ArrowRight' ? 1 : -1)
    }
    e.stopPropagation()
  }
  private arrows() {
    return html`<div class="arrows">
      <button aria-label="Previous photograph" @click=${() => this.step(-1)}>${icon('left')}</button>
      <span>${number(this.index + 1)} / ${number(albums[this.album].length)}</span>
      <button aria-label="Next photograph" @click=${() => this.step(1)}>${icon('right')}</button>
    </div>`
  }
  protected override render() {
    const photo = albums[this.album][this.index]
    if (!photo) return nothing
    const live = this.scene && this.watchVideo
    return html`<figure>
      ${live ? html`<scene-glass label="Current camera view" .cut=${this.crop} .watchVideo=${live}></scene-glass>` :
        html`<button class="photo" aria-label=${`Enlarge ${photo.title}`} @keydown=${this.keys}
          @click=${() => this.dialog?.showModal()}>
          <img src=${photo.image} alt=${photo.note} style=${`object-position:${photo.focus}`}>
          <span class="expand">${icon('expand', 18)}</span>
        </button>`}
      <nav aria-label="Picture source">
        ${names.map(name => html`<button aria-pressed=${!live && this.album === name}
          @click=${() => this.select(name)}>${name}</button>`)}
        ${this.watchVideo ? html`<button aria-pressed=${!!live} @click=${() => { this.scene = true }}>Scene</button>` : nothing}
      </nav>
      ${live ? nothing : html`<figcaption>
        <div aria-live="polite"><small>Field photo</small><strong>${photo.title}</strong></div>
        ${this.arrows()}
      </figcaption>`}
    </figure>
    <dialog aria-label="Field photograph" @keydown=${this.keys} @close=${() => { this.zoom = false }}>
      <div class="viewer">
        <header><b>${this.album}</b>${this.arrows()}
          <button aria-label="Close photograph" @click=${() => this.dialog?.close()}>${icon('close')}</button></header>
        <div class="plate">
          <button aria-label="Zoom photograph" aria-pressed=${this.zoom} @click=${this.toggleZoom}>
            <img src=${photo.image} alt=${photo.note}>
          </button>
        </div>
        <footer aria-live="polite">
          <strong>${photo.title}</strong>
          <p>${photo.note}</p>
          <a target="_blank" rel="noopener noreferrer" href=${photo.source}>${photo.author}</a>
          · <a target="_blank" rel="noopener noreferrer" href=${photo.licenseUrl}>${photo.license}</a> · Resized for display
        </footer>
      </div>
    </dialog>`
  }
}
customElements.define('tidepool-album', TidepoolAlbum)
