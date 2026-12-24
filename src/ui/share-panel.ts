import { html, LitElement, nothing, type PropertyValues } from 'lit'
import { gistPage } from '../sim/gist'
import { loadStars } from './library-controls'
import { savedSceneNames, sceneStarsKey } from '../sim/scene-finder'
import { presets } from '../sim/settings'
import { cardURL, shareURL, tourURL } from '../sim/share'
import { fileName, packText, sceneText, tourText } from '../sim/shared-document'
import { presetIndex } from '../sim/config'
import type { Intro } from '../sim/tour-intro'
import { sameStops, sameTour, tourDuration, tours, withIntro, type Tour } from '../sim/tours'
import { beginCopy } from './clipboard'
import { emit } from './events'
import { foundation } from './foundation'
import './gist-short-link'
import { icon } from './icons'
import { saveJSON } from './json-files'
import './manual-copy'
import './pick-list'
import type { PickItem } from './pick-list'
import { counted, problemText, shareBase } from './sharing-text'
import styles from './styles/sharing-form.css'
import './tour-intro'
import { savedTours } from './tours'

type Subject = 'scene' | 'tour' | 'card' | 'pack'
const onTouch = matchMedia('(pointer: coarse)')

/** Give away the current scene, one tour or a pack: as a link, as text for a
 * gist or as a file. A greeting card is a tour with a message, as a link only.
 * Reads only what the browser already keeps.
 *
 * @fires try-card with the tour, to see the card as it will open
 */
export class SharePanel extends LitElement {
  static override styles = [...foundation, styles]
  static override properties = {
    visit: { attribute: false },
    scene: { attribute: false },
    tour: { attribute: false },
    subject: { state: true },
    chosen: { state: true },
    cardTour: { state: true },
    words: { state: true },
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
  /** The tour picked for a card. Until then, the one that is chosen. */
  declare private cardTour: Tour | undefined
  /** The message of a card, null once it was cleared. Until someone types, the title of the tour. */
  declare private words: Intro | null | undefined
  declare private picked: ReadonlySet<string>
  declare private notice: string
  declare private manual: string
  /** After a trip to GitHub, keep the field for the gist's address. */
  declare private pasting: boolean
  private saved: Tour[] = []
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
    this.pasting = false
  }
  protected override willUpdate(changes: PropertyValues) {
    if (changes.has('visit')) {
      this.saved = savedTours()
      this.favorites = [...loadStars(sceneStarsKey, savedSceneNames)]
      // A card that is being written stays, also after a look at it.
      if (this.subject !== 'card') this.subject = this.tour ? 'tour' : 'scene'
      const own = this.tour ? this.saved.findIndex(tour => sameTour(tour, this.tour!)) : -1
      const known = this.tour && (this.saved[own] ?? tours.find(tour => sameTour(tour, this.tour!)))
      this.playing = this.tour && !known ? [this.tour] : []
      this.chosen = known ?? this.tour ?? this.saved[0] ?? tours[0]!
      this.cardTour = this.cardTour && this.latest(this.cardTour)
      this.picked = new Set(['scene', ...(own < 0 ? [] : ['tour-' + own])])
    }
    const refresh = ['visit', 'scene', 'tour', 'subject', 'chosen', 'cardTour', 'words'].some(key => changes.has(key))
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
  private get sceneName() {
    return presets[presetIndex(JSON.parse(this.scene).preset)]?.name ?? 'This scene'
  }
  /** The tour of a card as it is now. It can have been saved again, or be gone. */
  private latest(card: Tour) {
    const same = [...this.saved, ...tours].find(tour => sameTour(tour, card)) ?? this.saved.find(({ name }) => name === card.name)
    return same ?? (this.tour && sameStops(this.tour, card) ? this.chosen : undefined)
  }
  private get card() {
    const tour = this.cardTour ?? this.chosen
    return this.words === undefined ? tour : withIntro(tour, this.words ?? undefined)
  }
  private get name() {
    return this.subject === 'card' ? 'A card for you' : this.subject === 'tour' ? this.chosen.name : this.subject === 'pack' ? 'waterfall pack' : this.sceneName
  }
  private async makeURL() {
    if (this.subject === 'scene') return shareURL(this.scene, shareBase())
    if (this.subject === 'tour') return tourURL(this.chosen, shareBase())
    if (this.subject === 'card') return cardURL(this.card, shareBase())
    return ''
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
      if (this.subject === 'scene') return sceneText(this.scene)
      if (this.subject === 'tour') return tourText(this.chosen, format)
      return packText({
        ...(this.picked.has('scene') ? { scene: this.scene } : {}),
        tours: this.saved.filter((_, i) => this.picked.has('tour-' + i)),
        favorites: this.picked.has('favorites') ? this.favorites : [],
      })
    } catch (error) {
      this.notice = problemText(error, 'This selection could not be saved.')
      return undefined
    }
  }

  /** True once the clipboard holds the text. Otherwise show it, selected. */
  private async copy(text: string) {
    const latest = beginCopy()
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
  private async withLink(use: (url: string) => Promise<void>) {
    const revision = this.revision
    let url: string
    try {
      url = await this.url!
    } catch {
      if (revision === this.revision) this.notice = `This is too much for a link. ${this.subject === 'card' ? 'Choose a shorter tour.' : 'Use Share to Gist or Save file.'}`
      return
    }
    if (revision === this.revision) await use(url)
  }
  private copyLink = () => this.withLink(async url => {
    if (await this.copy(url)) this.notice = 'Link copied.'
  })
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
    const groups = [['Playing', this.playing], ['Saved', this.saved], ['Built in', tours]] as const
    const all = groups.flatMap(([, list]) => list)
    const card = this.subject === 'card', chosen = card ? this.cardTour ?? this.chosen : this.chosen
    return html`<select aria-label="Tour to share" @change=${(event: Event) => {
      this[card ? 'cardTour' : 'chosen'] = all[Number((event.currentTarget as HTMLSelectElement).value)]!
    }}>
      ${groups.map(([label, list]) => list.length ? html`<optgroup label=${label}>
        ${list.map(tour => html`<option value=${all.indexOf(tour)} .selected=${tour === chosen}>${tour.name}</option>`)}
      </optgroup>` : nothing)}
    </select>`
  }
  private message() {
    return html`<tour-intro label="Message" .tour=${this.card}
      @intro-change=${({ detail }: CustomEvent<Intro | null>) => {
        this.words = detail
      }}
      @show-intro=${() => emit(this, 'try-card', this.card)}></tour-intro>`
  }
  protected override render() {
    const pack = this.subject === 'pack', card = this.subject === 'card'
    const empty = card ? !this.card.intro : pack && !this.picked.size
    const sheet = !pack && onTouch.matches && 'share' in navigator
    return html`<div class="choices" role="radiogroup" aria-label="What to share">
        ${this.choice('scene', this.sceneName, 'The current scene')}
        ${this.choice('tour', 'A tour', this.tour ? 'The one playing, or any other' : 'One of yours or a built-in one')}
        ${this.subject === 'tour' ? this.tourChoice() : nothing}
        ${this.choice('card', 'A greeting card', 'Your message over a tour, with no buttons around it')}
        ${card ? html`${this.tourChoice()}${this.message()}` : nothing}
        ${this.choice('pack', 'Several together', 'Your saved tours, favorite scenes and the current scene')}
      </div>
      ${pack ? html`<pick-list label="Put in the pack" .items=${this.items()} .picked=${this.picked}
        @pick=${(event: CustomEvent<ReadonlySet<string>>) => {
          this.picked = event.detail
        }}></pick-list>
        ${this.saved.length ? nothing : html`<p>You have no saved tours yet. Save one in the Tour Editor to add it here.</p>`}` : nothing}
      <div class="buttons">
        ${pack ? nothing : html`<button type="button" class="primary" ?disabled=${empty} @click=${this.copyLink}>${icon('link', 16)}Copy link</button>`}
        ${sheet ? html`<button type="button" ?disabled=${empty} @click=${this.send}>${icon('share', 16)}Send…</button>` : nothing}
        ${card ? nothing : html`<button type="button" class=${pack ? 'primary' : nothing} ?disabled=${empty} @click=${this.gist}>${icon('open', 16)}Share to Gist</button>
        <button type="button" ?disabled=${empty} @click=${this.save}>${icon('json', 16)}Save file</button>`}
      </div>
      <div class="result" role="status">${this.notice ? html`<p>${this.notice}</p>` : nothing}</div>
      ${this.manual ? html`<manual-copy .text=${this.manual}></manual-copy>` : nothing}
      ${this.pasting ? html`<p class="next">No new tab? <a href=${gistPage} target="_blank" rel="noopener noreferrer">Open gist.github.com</a></p>
        <gist-short-link></gist-short-link>` : nothing}
      ${pack ? nothing : html`<p class="about"><b>Link</b> · Holds everything itself and uploads nothing.${this.subject === 'scene' ? ' Leaves out thrown objects.' : ''}</p>`}
      ${card ? nothing : html`<p class="about"><b>Gist</b> · A page of text on GitHub. Making one needs a free GitHub account. Opening one needs none. Anyone with the address can open it, even a “secret” gist.</p>`}`
  }
}
customElements.define('share-panel', SharePanel)
