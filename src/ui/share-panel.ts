import { emit } from '@waterfallsim/studio/ui/events'
import { canPublish } from '@waterfallsim/studio/ui/community-client'
import { html, LitElement, nothing, type PropertyValues } from 'lit'
import { gistPage } from '@waterfallsim/studio/scene/gist'
import { loadStars } from '@waterfallsim/studio/ui/library-controls'
import { savedSceneNames, sceneStarsKey } from '@waterfallsim/studio/scene/scene-finder'
import { presets } from '@waterfallsim/studio/scene/settings'
import { shareURL, tourURL } from '@waterfallsim/studio/scene/share'
import { fileName, packText, sceneText, tourText } from '@waterfallsim/studio/scene/shared-document'
import { presetIndex } from '@waterfallsim/studio/scene/config'
import { sameTour, tourDuration, tourHasFolders, tours, withoutTourFolders, type Tour } from '@waterfallsim/studio/scene/tours'
import { beginCopy } from '@waterfallsim/studio/ui/clipboard'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import '@waterfallsim/studio/ui/gist-short-link'
import { icon } from '@waterfallsim/studio/ui/icons'
import { saveJSON } from '@waterfallsim/studio/ui/json-files'
import '@waterfallsim/studio/ui/manual-copy'
import '@waterfallsim/studio/ui/pick-list'
import type { PickItem } from '@waterfallsim/studio/ui/pick-list'
import { counted, problemText, shareBase } from '@waterfallsim/studio/ui/sharing-text'
import styles from './styles/sharing-form.css'
import { builtInTours, savedTours } from '@waterfallsim/studio/ui/tours'

type Subject = 'scene' | 'tour' | 'pack'
const onTouch = matchMedia('(pointer: coarse)')

/** Give away the current scene, one tour or a pack: as a link, as text for a
 * gist or as a file. Reads only what the browser already keeps. */
export class SharePanel extends LitElement {
  static override styles = [...foundation, styles]
  static override properties = {
    visit: { attribute: false },
    scene: { attribute: false },
    tour: { attribute: false },
    includeFolders: { state: true },
    subject: { state: true },
    chosen: { state: true },
    picked: { state: true },
    notice: { state: true },
    manual: { state: true },
    pasting: { state: true },
  }
  /** Changes each time the window opens. */
  declare visit: number
  /** The scene as JSON, taken when the window opened. */
  declare scene: string
  /** The tour that is playing. */
  declare tour?: Tour
  declare private subject: Subject
  declare private chosen: Tour
  declare private picked: ReadonlySet<string>
  declare private notice: string
  declare private manual: string
  /** After a trip to GitHub, keep the field for the gist's address. */
  declare private pasting: boolean
  declare private includeFolders: boolean
  private sceneName = 'This scene'
  private hasFolders = false
  private get sharedScene() {
    if (this.includeFolders || !this.hasFolders) return this.scene
    return JSON.stringify(JSON.parse(this.scene), (key, value) => key === 'explorerFolders' ? undefined : value)
  }
  private saved: Tour[] = []
  private builtIn = tours
  private get packTours() {
    return this.saved.filter((_, i) => this.picked.has('tour-' + i))
  }
  private get offersFolders() {
    if (this.subject === 'tour') return tourHasFolders(this.chosen)
    if (this.subject === 'scene') return this.hasFolders
    return (this.picked.has('scene') && this.hasFolders) || this.packTours.some(tourHasFolders)
  }
  private sharedTour(tour: Tour) {
    return this.includeFolders ? tour : withoutTourFolders(tour)
  }
  /** Playing now, unless it is one of the others. */
  private playing: Tour[] = []
  private favorites: string[] = []
  private url?: Promise<string>
  private revision = 0

  constructor() {
    super()
    this.scene = this.notice = this.manual = ''
    this.subject = 'scene'
    this.chosen = tours[0]!
    this.picked = new Set()
    this.includeFolders = true
    this.pasting = false
  }
  protected override willUpdate(changes: PropertyValues) {
    if (changes.has('scene') && this.scene) {
      // An A/B slot may carry folders even when the visible side has none.
      this.hasFolders = false
      const scene = JSON.parse(this.scene, (key, value) => {
        if (key === 'explorerFolders' && value?.length) this.hasFolders = true
        return value
      })
      this.sceneName = presets[presetIndex(scene.preset)]?.name ?? 'This scene'
    }
    if (changes.has('visit')) {
      this.includeFolders = true
      this.saved = savedTours()
      this.builtIn = builtInTours()
      this.favorites = [...loadStars(sceneStarsKey, savedSceneNames)]
      this.subject = this.tour ? 'tour' : 'scene'
      const own = this.tour ? this.saved.findIndex(tour => sameTour(tour, this.tour!)) : -1
      const known = this.tour && (this.saved[own] ?? this.builtIn.find(tour => sameTour(tour, this.tour!)))
      this.playing = this.tour && !known ? [this.tour] : []
      this.chosen = known ?? this.tour ?? this.saved[0] ?? this.builtIn[0]!
      this.picked = new Set(['scene', ...(own < 0 ? [] : ['tour-' + own])])
    }
    const refresh = ['visit', 'scene', 'tour', 'subject', 'chosen', 'includeFolders'].some(key => changes.has(key))
    if (refresh) {
      // Ready before the click: the clipboard and the share sheet only
      // answer while the browser still counts it as one.
      this.url = this.makeURL()
      this.url.catch(() => {})
    }
    if (refresh || changes.has('picked')) {
      this.revision++
      this.pasting = false
      this.notice = this.manual = ''
    }
  }
  private get name() {
    return this.subject === 'tour' ? this.chosen.name : this.subject === 'pack' ? 'waterfall pack' : this.sceneName
  }
  private async makeURL() {
    if (this.subject === 'scene') return shareURL(this.sharedScene, shareBase())
    if (this.subject === 'tour') return tourURL(this.sharedTour(this.chosen), shareBase())
    return ''
  }
  /** The Open tab can add tours at the front while a pack is being prepared.
   * Keep the same selections, including the choice about scene folders. */
  refreshLibrary() {
    const saved = savedTours()
    const picked = new Set<string>()
    if (this.picked.has('scene')) picked.add('scene')
    this.favorites = [...loadStars(sceneStarsKey, savedSceneNames)]
    if (this.favorites.length && this.picked.has('favorites')) picked.add('favorites')
    this.saved.forEach((tour, i) => {
      if (!this.picked.has('tour-' + i)) return
      const index = saved.findIndex(item => sameTour(item, tour))
      if (index >= 0) picked.add('tour-' + index)
    })
    if (this.saved.includes(this.chosen) || this.playing.includes(this.chosen)) {
      this.chosen = saved.find(item => sameTour(item, this.chosen)) ?? this.playing[0] ?? saved[0] ?? this.builtIn[0]!
    }
    this.playing = this.playing.filter(tour => !saved.some(item => sameTour(item, tour)))
    this.saved = saved
    this.picked = picked
  }
  private items(): PickItem[] {
    return [
      { id: 'scene', label: this.sceneName, detail: 'The current scene' },
      ...this.saved.map((tour, i) => ({
        id: 'tour-' + i, label: tour.name, detail: `Saved tour · ${counted(tour.cues.length, 'stop')} · ${tourDuration(tour)}`,
      })),
      ...(this.favorites.length
        ? [{ id: 'favorites', label: 'Favorite scenes', detail: counted(this.favorites.length, 'scene') }]
        : []),
    ]
  }
  private text(format: 'gist' | 'file') {
    try {
      if (this.subject === 'scene') return sceneText(this.sharedScene)
      if (this.subject === 'tour') return tourText(this.sharedTour(this.chosen), format)
      return packText({
        ...(this.picked.has('scene') ? { scene: this.sharedScene } : {}),
        tours: this.packTours.map(tour => this.sharedTour(tour)),
        favorites: this.picked.has('favorites') ? this.favorites : [],
      })
    } catch (error) {
      this.notice = problemText(error, 'This selection could not be saved.')
      return undefined
    }
  }

  /** True once the clipboard holds the text. Otherwise show it, selected. */
  private async copy(text: string, latest = beginCopy()) {
    const revision = this.revision
    const current = () => latest() && revision === this.revision
    this.notice = this.manual = ''
    try {
      await navigator.clipboard.writeText(text)
      return current()
    } catch {
      if (current()) this.manual = text
      return false
    }
  }
  private async withLink(use: (url: string) => Promise<void>, latest = () => true) {
    const revision = this.revision
    const current = () => latest() && revision === this.revision
    let url: string
    try {
      url = await this.url!
    } catch {
      if (current()) this.notice = 'This is too much for a link. Use Share to Gist or Save file.'
      return
    }
    if (current()) await use(url)
  }
  private copyLink = () => {
    const latest = beginCopy()
    return this.withLink(async url => {
      if (await this.copy(url, latest)) this.notice = 'Link copied.'
    }, latest)
  }
  private send = () => this.withLink(async url => {
    try {
      await navigator.share({ title: this.name, url })
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError'))
        this.notice = 'Your device could not share this. Use Copy link.'
    }
  })
  private gist = async () => {
    const text = this.text('gist')
    if (!text) return
    this.pasting = true
    const copied = await this.copy(text)
    // Copy first: a page that has lost the focus may not use the clipboard.
    if (!copied) return
    this.notice = `Copied. On the GitHub page, paste it, name the file ${fileName(this.name)} and save.`
    window.open(gistPage, '_blank', 'noopener,noreferrer')
  }
  private save = () => {
    const text = this.text('file')
    if (!text) return
    saveJSON(text, this.subject === 'scene' ? '' : this.subject)
    if (this.subject === 'scene') emit(this, 'scene-export', text)
    this.notice = 'File saved.'
  }

  private choice(subject: Subject, label: string, detail: string) {
    return html`<label class="choice">
      <input type="radio" name="subject" .checked=${this.subject === subject}
        @change=${() => {
          this.subject = subject
        }} />
      <span><b>${label}</b><small>${detail}</small></span>
    </label>`
  }
  private tourChoice() {
    const groups = [['Playing', this.playing], ['Saved', this.saved], ['Built in', this.builtIn]] as const
    const all = groups.flatMap(([, list]) => list)
    return html`<select aria-label="Tour to share" @change=${(event: Event) => {
      this.chosen = all[Number((event.currentTarget as HTMLSelectElement).value)]!
    }}>
      ${groups.map(([label, list]) => list.length ? html`<optgroup label=${label}>
        ${list.map(tour => html`<option value=${all.indexOf(tour)} .selected=${tour === this.chosen}>${tour.name}</option>`)}
      </optgroup>` : nothing)}
    </select>`
  }
  protected override render() {
    const pack = this.subject === 'pack'
    const empty = pack && !this.picked.size
    const sheet = !pack && onTouch.matches && 'share' in navigator
    return html`<div class="choices" role="radiogroup" aria-label="What to share">
        ${this.choice('scene', this.sceneName, 'The current scene')}
        ${this.choice('tour', 'A tour', this.tour ? 'The one playing, or any other' : 'One of yours or a built-in one')}
        ${this.subject === 'tour' ? this.tourChoice() : nothing}
        ${this.choice('pack', 'Several together', 'Your saved tours, favorite scenes and the current scene')}
      </div>
      ${pack ? html`<pick-list label="Put in the pack" .items=${this.items()} .picked=${this.picked}
        @pick=${(event: CustomEvent<ReadonlySet<string>>) => {
          this.picked = event.detail
        }}></pick-list>
        ${this.saved.length ? nothing : html`<p>You have no saved tours yet. Save one in the Tour Editor to add it here.</p>`}` : nothing}
      ${this.offersFolders
        ? html`<label class="choice"><input type="checkbox" .checked=${this.includeFolders}
          @change=${(e: Event) => { this.includeFolders = (e.target as HTMLInputElement).checked }}>
          <span><b>Include scene folders</b><small>My folders stay on this device.</small></span></label>` : nothing}
      ${canPublish && this.subject === 'scene' ? html`<div class="buttons">
        <button type="button" @click=${this.save}>${icon('json', 16)}Save JSON</button>
        <button type="button" class="primary" @click=${() => emit(this, 'review-publication', null)}>Publish to Community</button>
      </div><p class="about">JSON stays on your device. Review your title and tags before publishing.</p>`
        : html`<p class="about"><b>Save file</b> downloads here. <b>Share to Gist</b> copies the text and opens GitHub.
        You publish there. Anyone with the address can read even a secret gist.</p>`}
      <div class="buttons">
        ${pack ? nothing : html`<button type="button" class="primary" @click=${this.copyLink}>${icon('link', 16)}Copy link</button>`}
        ${sheet ? html`<button type="button" @click=${this.send}>${icon('share', 16)}Send…</button>` : nothing}
        <button type="button" class=${pack ? 'primary' : nothing} ?disabled=${empty} @click=${this.gist}>${icon('open', 16)}Share to Gist</button>
        ${canPublish && this.subject === 'scene' ? nothing : html`<button type="button" ?disabled=${empty} @click=${this.save}>${icon('json', 16)}Save file</button>`}
      </div>
      <div class="result" role="status">${this.notice ? html`<p>${this.notice}</p>` : nothing}</div>
      ${this.manual ? html`<manual-copy .text=${this.manual}></manual-copy>` : nothing}
      ${this.pasting ? html`<p class="next">No new tab? <a href=${gistPage} target="_blank" rel="noopener noreferrer">Open gist.github.com</a></p>
        <gist-short-link></gist-short-link>` : nothing}
      ${pack ? nothing : html`<p class="about"><b>Link</b> · Holds everything itself and uploads nothing.${this.subject === 'scene' ? ' Leaves out thrown objects.' : ''}</p>`}
`
  }
}
customElements.define('share-panel', SharePanel)
