import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, LitElement, nothing } from 'lit'
import { createRef, ref } from 'lit/directives/ref.js'
import { logger } from '@waterfallsim/studio/scene/event-log'
import { gistURL, readGist, type GistRef } from '@waterfallsim/studio/scene/gist'
import { openFile, openText, recognise } from '@waterfallsim/studio/scene/incoming'
import { renamedScenes } from '@waterfallsim/studio/scene/config'
import { sceneStarsKey } from '@waterfallsim/studio/scene/scene-finder'
import type { SharedDocument } from '@waterfallsim/studio/scene/shared-document'
import type { Tour } from '@waterfallsim/studio/scene/tours'
import { emit } from '@waterfallsim/studio/ui/events'
import { communityID } from '@waterfallsim/studio/ui/community-client'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { icon } from '@waterfallsim/studio/ui/icons'
import { addStars } from '@waterfallsim/studio/ui/library-controls'
import '@waterfallsim/studio/ui/shared-contents'
import { counted, problemText, shareBase } from '@waterfallsim/studio/ui/sharing-text'
import styles from './styles/sharing-form.css'
import { keepTours } from '@waterfallsim/studio/ui/tours'

/** What the person agreed to open. */
export type OpenRequest = { title: string } & ({ scene: string } | { tour: Tour })

const kinds = {
  community: 'A Community scene. Look inside opens the shared preview.',
  gist: 'A gist. Look inside fetches it from GitHub.',
  link: 'A WaterfallSim link.',
  json: 'The text of a scene, tour or pack.',
  unknown: 'Not a gist address, a WaterfallSim link or the text of a scene.',
}

/** One box for everything people send. It shows what is inside and changes
 * nothing until the person chooses. */
export class OpenPanel extends LitElement {
  static override styles = [...foundation, styles]
  static override properties = {
    text: { state: true },
    found: { state: true },
    chosen: { state: true },
    notice: { state: true },
    busy: { state: true },
    dropping: { state: true },
  }
  declare private text: string
  declare private found: SharedDocument | undefined
  declare private chosen: number
  declare private notice: string
  declare private busy: string
  declare private dropping: boolean
  private readonly picker = createRef<HTMLInputElement>()
  private request?: AbortController

  constructor() {
    super()
    this.text = this.notice = this.busy = ''
    this.chosen = 0
    this.dropping = false
  }
  override disconnectedCallback() {
    this.request?.abort()
    super.disconnectedCallback()
  }
  /** Forget the last find, and any answer still on its way. */
  reset(text = '') {
    this.request?.abort()
    delete this.request
    this.text = text
    this.found = undefined
    this.notice = this.busy = ''
    this.chosen = 0
  }
  /** Someone followed a short link. */
  openGist(gist: GistRef) {
    this.reset(gistURL(gist, shareBase()))
    return this.look('Fetching the gist from GitHub…', signal => readGist(gist, signal))
  }
  private async look(busy: string, read: (signal: AbortSignal) => Promise<SharedDocument>) {
    this.request?.abort()
    const request = new AbortController()
    this.request = request
    this.found = undefined
    this.notice = ''
    this.busy = busy
    try {
      const found = await read(request.signal)
      if (this.request !== request) return
      this.found = found
      this.chosen = 0
    } catch (error) {
      if (this.request !== request) return
      this.notice = problemText(error, 'This could not be opened.')
      logger('Sharing').warn('Something shared could not be opened', error)
    }
    this.busy = ''
    await this.updateComplete
    if (this.found) this.renderRoot.querySelector<HTMLElement>('.found')?.focus()
  }
  private lookInside = () => {
    const { text } = this
    if (!text.trim()) {
      this.notice = 'Paste something first, or choose a file.'
      return
    }
    const community = communityID(text)
    if (community) return emit(this, 'open-community', community)
    const gist = recognise(text).kind === 'gist'
    void this.look(gist ? 'Fetching the gist from GitHub…' : 'Reading…', signal => openText(text, signal))
  }
  private take(file: File | undefined) {
    if (!file) return
    this.text = ''
    void this.look('Reading the file…', () => openFile(file))
  }
  private open = () => {
    const { title, scene, tours } = this.found!
    if (scene && this.chosen === 0) return emit<OpenRequest>(this, 'open-shared', { title: title ?? '', scene: scene.json })
    const tour = tours[this.chosen - (scene ? 1 : 0)]
    if (tour) emit<OpenRequest>(this, 'open-shared', { title: tour.name, tour })
  }
  private keep = () => {
    const { tours, favorites } = this.found!
    let added = 0
    try {
      added = keepTours(tours)
      if (favorites.length && !addStars(sceneStarsKey, favorites, renamedScenes)) throw Error()
      const parts = [
        ...(tours.length ? [added ? `Saved ${counted(added, 'tour')}. Find ${added === 1 ? 'it' : 'them'} under Tours.` : 'You already have saved copies.'] : []),
        ...(favorites.length ? ['Added the favorite scenes to yours.'] : []),
      ]
      this.notice = parts.join(' ')
    } catch {
      this.notice = added ? `Saved ${counted(added, 'tour')}. This browser could not save the favorite scenes.`
        : 'This browser could not save them. Its storage may be full or turned off.'
      if (!added) return
    }
    emit(this, 'library-saved', null)
  }
  private preview(found: SharedDocument) {
    const { scene, tours, favorites } = found
    const keep = !tours.length ? 'Add to my favorites' : favorites.length ? 'Save tours and favorites' : 'Save to my tours'
    const openable = !!scene || tours.length > 0
    return html`<section class="found" tabindex="-1" aria-label="What is inside">
      <shared-contents .found=${found} .chosen=${this.chosen}
        @choose-row=${(event: CustomEvent<number>) => {
          this.chosen = event.detail
        }}></shared-contents>
      <div class="buttons">
        ${openable ? html`<button type="button" class="primary" @click=${this.open}>${icon('play', 14)}Open</button>` : nothing}
        ${tours.length || favorites.length ? html`<button type="button" @click=${this.keep}>${keep}</button>` : nothing}
        <button type="button" @click=${() => emit(this, 'keep-mine', null)}>Keep mine</button>
      </div>
      ${openable ? html`<p class="about">Open replaces what is on screen. You can go back to it afterwards.</p>` : nothing}
    </section>`
  }
  protected override render() {
    const { text, found, busy, notice } = this
    const kind = communityID(text) ? 'community' : text.trim() ? recognise(text).kind : undefined
    return html`<div class="drop" ?data-over=${this.dropping}
        @dragover=${(event: DragEvent) => {
          event.preventDefault()
          this.dropping = true
        }}
        @dragleave=${() => {
          this.dropping = false
        }}
        @drop=${(event: DragEvent) => {
          event.preventDefault()
          this.dropping = false
          const file = event.dataTransfer?.files[0]
          if (file) return this.take(file)
          this.reset(event.dataTransfer?.getData('text/plain') ?? '')
        }}>
        <label>
          <span>Paste a gist address, a WaterfallSim link or the text of a scene or tour</span>
          <textarea rows="3" spellcheck="false" autocapitalize="off" .value=${text}
            @input=${(event: Event) => this.reset((event.target as HTMLTextAreaElement).value)}
            @keydown=${inputDispatcher.focused((event: KeyboardEvent) => {
              if (event.key !== 'Enter' || event.shiftKey || event.isComposing || kind === 'json') return
              event.preventDefault()
              this.lookInside()
            })}></textarea>
        </label>
        ${kind && !found && !busy ? html`<p class="kind">${kinds[kind]}</p>` : nothing}
        <div class="buttons">
          <button type="button" class=${found ? nothing : 'primary'} @click=${this.lookInside}>${icon('eye', 16)}Look inside</button>
          <input type="file" accept=".json,.png,application/json,image/png" hidden ${ref(this.picker)}
            @change=${(event: Event) => {
              const field = event.target as HTMLInputElement
              const file = field.files?.[0]
              field.value = ''
              this.take(file)
            }} />
          <button type="button" @click=${() => this.picker.value?.click()}>${icon('camera', 16)}Choose a file or photo</button>
        </div>
      </div>
      ${found ? this.preview(found) : nothing}
      <div class="result" role="status">${busy || notice ? html`<p>${busy || notice}</p>` : nothing}</div>`
  }
}
customElements.define('open-panel', OpenPanel)
