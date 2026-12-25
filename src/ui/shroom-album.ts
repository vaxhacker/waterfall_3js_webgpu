/** Full photographs inside SHROOMZ. Browsing moves only this window's
 * filmstrip. No setting or scene is written, even when a different kind
 * is on screen as the reader goes back. */
import { html, LitElement, nothing } from 'lit'
import { keyed } from 'lit/directives/keyed.js'
import { emit, focusWindow } from './events'
import { icon } from './icons'
import { commonName, fieldPhotos, morePhotos, originalPhoto, type Photograph, photosFor, type Specimen, specimens } from './shroom-photos'
import './shroom-row'
import styles from './styles/shroom-album.css'

/** Fall back to the thumbnail if the larger picture is unavailable. Keying
 * keeps a slow download from appearing under the name of the next species. */
export function fieldPicture(photo: Photograph) {
  const smaller = (event: Event) => {
    const image = event.currentTarget as HTMLImageElement
    if (image.getAttribute('src') !== photo.small) image.src = photo.small
  }
  return keyed(photo.file, html`<img alt=${photo.alt} draggable="false" src=${photo.full}
    style=${`--focus: ${photo.position}`} @error=${smaller}>`)
}

function credit({ by, file, license }: Photograph) {
  return html`<div class="credit">
    <a href=${`https://commons.wikimedia.org/wiki/File:${file}`} target="_blank" rel="noopener noreferrer">© ${by}</a>
    <span aria-hidden="true">·</span> <a href=${`https://creativecommons.org/licenses/${license}/`} target="_blank" rel="noopener noreferrer">CC ${license.replace('/', ' ').toUpperCase()}</a>
  </div>`
}

// Arrows and swipes visit every print. The filmstrip jumps between species.
const prints = specimens.flatMap(kind => photosFor(kind).map(photo => ({ kind, photo })))

/** @fires leave-album when the reader is done */
class ShroomAlbum extends LitElement {
  static override styles = styles
  static override properties = { kind: {}, selected: { attribute: false }, zoomed: { state: true }, sheet: { state: true } }
  declare kind: Specimen
  declare private zoomed: boolean
  declare private sheet: boolean
  declare selected?: Photograph | undefined
  private swipe?: { id: number; x: number; y: number }
  private moved = false
  private drag?: { x: number; y: number; left: number; top: number }

  protected override firstUpdated() {
    const back = this.renderRoot.querySelector('button')
    if (back) focusWindow(back)
  }

  private close() { emit(this, 'leave-album', undefined) }

  private toggleSheet() {
    this.zoomed = false
    this.sheet = !this.sheet
    const toggle = this.renderRoot.querySelector<HTMLButtonElement>('.more')
    if (toggle) focusWindow(toggle)
  }

  private get photo() { return this.selected ?? fieldPhotos[this.kind] }
  private get index() { return prints.findIndex(entry => entry.photo === this.photo) }

  private show(kind: Specimen, photo: Photograph = fieldPhotos[kind]) {
    // Links and contact sheet buttons can disappear when the print changes.
    if (this.shadowRoot?.activeElement?.matches('a, .more, .choice')) {
      const back = this.renderRoot.querySelector('button')
      if (back) focusWindow(back)
    }
    this.sheet = false
    this.zoomed = false
    this.kind = kind
    this.selected = photo
  }

  private step(by: number) {
    const next = prints[(this.index + by + prints.length) % prints.length]
    if (next) this.show(next.kind, next.photo)
  }

  private contactSheet(photos: readonly Photograph[]) {
    return html`<div class="sheet">${photos.map(photo => html`
      <div>
        <button type="button" class="choice" @click=${() => this.show(this.kind, photo)}
          aria-label=${`View photo · ${photo.alt}`}>
          <img alt=${photo.alt} src=${photo.small} draggable="false">
          <span>${icon('expand', 16)}</span>
        </button>
        ${credit(photo)}
      </div>`)}
    </div>`
  }

  /** Center the detail on the point the reader chose. A key or the Zoom
   * button goes to the center. The browser handles touch panning. */
  private async zoom(event?: MouseEvent) {
    if (event?.detail && this.moved) return
    const photo = this.renderRoot.querySelector<HTMLImageElement>('.print img')
    if (!photo) return
    const box = photo.getBoundingClientRect()
    if (!box.width || !box.height) return
    const x = event?.detail ? (event.clientX - box.left) / box.width : .5
    const y = event?.detail ? (event.clientY - box.top) / box.height : .5
    this.zoomed = !this.zoomed
    await this.updateComplete
    if (!this.zoomed || !photo.isConnected) return
    const frame = this.renderRoot.querySelector('.scroll')
    if (!frame) return
    frame.scrollTo(x * photo.width - frame.clientWidth / 2, y * photo.height - frame.clientHeight / 2)
  }
  private grab(event: PointerEvent) {
    this.moved = false
    delete this.drag
    delete this.swipe
    if (!this.zoomed && event.isPrimary && event.pointerType === 'touch') {
      this.swipe = { id: event.pointerId, x: event.clientX, y: event.clientY }
    }
    if (!this.zoomed || event.pointerType !== 'mouse' || event.button !== 0) return
    const button = event.currentTarget as HTMLElement, frame = button.parentElement
    if (!frame) return
    this.drag = { x: event.clientX, y: event.clientY, left: frame.scrollLeft, top: frame.scrollTop }
    button.setPointerCapture(event.pointerId)
  }
  private pan(event: PointerEvent) {
    const button = event.currentTarget as HTMLElement
    if (!this.drag || !button.hasPointerCapture(event.pointerId)) return
    const dx = this.drag.x - event.clientX, dy = this.drag.y - event.clientY
    if (Math.abs(dx) + Math.abs(dy) > 4) this.moved = true
    if (this.moved) button.parentElement?.scrollTo(this.drag.left + dx, this.drag.top + dy)
  }

  private release(event: PointerEvent) {
    if (this.swipe?.id !== event.pointerId) return
    const dx = event.clientX - this.swipe.x, dy = event.clientY - this.swipe.y
    delete this.swipe
    if (Math.abs(dx) < 44 || Math.abs(dx) < 2 * Math.abs(dy)) return
    // Suppress the compatibility click that would zoom the new photo.
    this.moved = true
    this.step(dx < 0 ? 1 : -1)
  }

  private keys(event: KeyboardEvent) {
    if (event.altKey || event.ctrlKey || event.metaKey) return
    const target = event.target as HTMLElement
    if (this.zoomed && target.matches('.print') && event.key.startsWith('Arrow')) {
      // Let the native scroller take the arrow keys at full size.
      event.stopPropagation()
      return
    }
    switch (event.key) {
      case 'Escape':
        if (this.sheet) this.toggleSheet()
        else this.close()
        break
      case 'ArrowLeft': this.step(-1); break
      case 'ArrowRight': this.step(1); break
      default: return
    }
    event.preventDefault()
    event.stopPropagation()
  }

  protected override render() {
    const { kind, zoomed, sheet, photo } = this, others = morePhotos[kind]
    const action = zoomed ? 'Zoom out' : 'Zoom in'
    return html`<figure @keydown=${this.keys}>
      <header>
        <button type="button" aria-label="Back to SHROOMZ" @click=${this.close}>${icon('left', 17)} <b>Back</b></button>
        ${sheet ? nothing : html`<button type="button" aria-label=${action} @click=${() => this.zoom()}>
          ${icon(zoomed ? 'minus' : 'plus', 17)} <b>${zoomed ? 'Fit' : 'Zoom'}</b></button>`}
        ${others ? html`<button type="button" class="more" aria-pressed=${!!sheet}
          aria-label=${`More photos of ${commonName(kind)}`} @click=${this.toggleSheet}>
          ${sheet ? 'Close grid' : html`${icon('gallery', 15)} ${photo === fieldPhotos[kind] ? `${others.length} more` : 'Grid'}`}</button>` : nothing}
        <span role="status">${this.index + 1}/${prints.length}</span>
        <button type="button" aria-label="Previous photo" @click=${() => this.step(-1)}>${icon('left', 19)}</button>
        <button type="button" aria-label="Next photo" @click=${() => this.step(1)}>${icon('right', 19)}</button>
      </header>
      <div class="frame">${sheet && others ? this.contactSheet(others) : html`<div class="scroll">
        <button type="button" class="print" ?data-zoom=${zoomed} aria-label=${`${action} · ${photo.alt}`}
          @pointerdown=${this.grab} @pointermove=${this.pan} @pointerup=${this.release}
          @click=${this.zoom}>${fieldPicture(photo)}</button>
      </div>`}</div>
      <figcaption aria-live="polite" aria-atomic="true">
        <div><strong>${commonName(kind)}</strong> <i>${fieldPhotos[kind].species}</i></div>
        ${sheet ? html`<span>Select a photo to enlarge it.</span>` : html`
          <a class="full" href=${originalPhoto(photo)} target="_blank" rel="noopener noreferrer">
            Original · ${photo.size} ${icon('open', 15)}</a>
          ${credit(photo)}`}
      </figcaption>
      <shroom-row album .kind=${kind} @choose=${(event: CustomEvent<Specimen>) => this.show(event.detail)}></shroom-row>
    </figure>`
  }
}
customElements.define('shroom-album', ShroomAlbum)
