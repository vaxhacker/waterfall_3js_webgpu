import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html } from 'lit'
import { live } from 'lit/directives/live.js'
import { contents, places, topics, type Order, type Scope } from '@waterfallsim/studio/encyclopedia/contents'
import { diagrams, regions, subjects } from '@waterfallsim/studio/encyclopedia/entry'
import { entryOf } from '@waterfallsim/studio/encyclopedia'
import type { Preview } from '@waterfallsim/studio/ui/browser'
import { emit } from '@waterfallsim/studio/ui/events'
import { hotWords } from '@waterfallsim/studio/ui/reference/linked-text'
import { rememberPlace } from '@waterfallsim/studio/ui/reference/page-frame'
import focus from '../styles/focus.css'
import scroll from '../styles/period-scroll.css'
import styles from '../styles/catalog-page.css'
import { BookPage } from '@waterfallsim/studio/ui/encascada/book-page'
import type { ArticleIndex } from '@waterfallsim/studio/ui/encascada/article-index'
import type { Stop } from '@waterfallsim/studio/ui/encascada/stops'
import { diagramPictures } from '@waterfallsim/studio/ui/encascada/pictures/keys'
import '@waterfallsim/studio/ui/reference/picture-key'
import '@waterfallsim/studio/ui/encascada/article-index'
import '@waterfallsim/studio/ui/encascada/book-masthead'
import '@waterfallsim/studio/ui/encascada/featured-fall'
import '@waterfallsim/studio/ui/reference/outline-list'
import '@waterfallsim/studio/ui/search-field'

const sections = [
  { id: '', title: 'All articles', level: 0 },
  ...topics.map((id) => ({ id, title: subjects[id].title, level: 0 })),
  ...places.map((id) => ({ id, title: regions[id], level: 1 })),
]

const starts = [
  ['kinds', 'What counts as a waterfall'],
  ['falling', 'How fast the water lands'],
  ['thinning-sheet', 'Why a thinner sheet looks wider'],
  ['measuring', 'Why one fall has two heights'],
  ['behind-the-fall', 'What is behind the water'],
  ['sound', 'What makes the roar'],
  ['freezing', 'How a fall freezes'],
] as const

const fieldExamples = [
  ['multnomah', 'Multnomah · A bridge for scale'],
  ['victoria', 'Victoria · The gaps at low water'],
  ['gullfoss', 'Gullfoss · Power in two steps'],
  ['iguazu', 'Iguazú · Width and depth'],
  ['burney', 'Burney · Springs in the cliff'],
  ['takakkaw', 'Takakkaw · A jet turned sideways'],
] as const

/** Search and browsing share one reading position and one set of filters. */
export class CatalogPage extends BookPage {
  static override styles = [focus, scroll, styles]
  static override properties = { ...super.properties, renderer: { attribute: false }, preview: { type: Boolean }, moving: { type: Boolean } }
  declare renderer?: Preview | undefined
  declare preview: boolean
  /** Whether the water in the mark may run. */
  declare moving: boolean

  constructor() {
    super()
    this.preview = this.moving = false
    // On a short landscape display the filters scroll with the whole page.
    this.addEventListener('scroll', rememberPlace)
  }
  private get search() { return this.renderRoot.querySelector<HTMLElement>('search-field') }
  private get index() { return this.renderRoot.querySelector<ArticleIndex>('article-index') }
  private get scroller(): HTMLElement {
    for (const selector of ['.articles', '.results']) {
      const panel = this.renderRoot.querySelector<HTMLElement>(selector)
      if (panel && getComputedStyle(panel).overflowY === 'auto') return panel
    }
    return this
  }
  override get place() { return this.scroller.scrollTop }
  override set place(top: number) { this.scroller.scrollTop = top }
  override focus() {
    if (this.stop.chosen && this.index) this.index.focus({ preventScroll: true })
    else if (!matchMedia('(pointer: coarse)').matches) this.search?.focus({ preventScroll: true })
  }
  private narrow(change: Pick<Stop, 'query' | 'scope' | 'media' | 'order'>) {
    const region = this.scroller
    if (region !== this) region.scrollTop = 0
    this.amend({ ...change, chosen: '' })
  }
  private readonly read = (id: string) => {
    this.amend({ chosen: id })
    emit(this, 'visit', id)
  }
  private readonly key = (event: KeyboardEvent) => {
    if (event.isComposing || event.defaultPrevented || event.altKey || event.metaKey || event.ctrlKey) return
    if (!(event.composedPath()[0] instanceof HTMLInputElement)) return
    const list = this.index
    if (!list) return
    const first = list.chapters[0]?.articles[0]
    const last = list.chapters.at(-1)?.articles.at(-1)
    if (!first || !last) return
    if (event.key === 'ArrowDown') list.focus()
    else if (event.key === 'ArrowUp') list.select(last.id)
    else if (event.key === 'Enter') this.read(this.stop.chosen || first.id)
    else return
    event.preventDefault()
    event.stopPropagation()
  }
  private filters(total: number) {
    const { query = '', scope = '', media = '', order = 'grouped' } = this.stop
    return html`<div class="filters" role="search" aria-label="Encyclopedia">
      <search-field label="Search articles" .value=${query}
        hint="Searches titles, local names and article text"
        @search-change=${(e: CustomEvent<string>) => this.narrow({ query: e.detail })} @keydown=${inputDispatcher.focused(this.key)}></search-field>
      <select aria-label="Topic or place" .value=${live(scope)} @change=${(e: Event) => this.narrow({ scope: (e.currentTarget as HTMLSelectElement).value as Scope })}>
        <option value="" ?selected=${!scope}>Topics &amp; places</option>
        <optgroup label="Topics">
          ${topics.map((id) => html`<option value=${id} ?selected=${id === scope}>${subjects[id].title}</option>`)}
        </optgroup>
        <optgroup label="Places">
          ${places.map((id) => html`<option value=${id} ?selected=${id === scope}>${regions[id]}</option>`)}
        </optgroup>
      </select>
      <select aria-label="Illustrations" .value=${live(media)} @change=${(e: Event) => this.narrow({ media: (e.currentTarget as HTMLSelectElement).value as Required<Stop>['media'] })}>
        <option value="" ?selected=${!media}>All media</option>
        <option value="diagram" ?selected=${media === 'diagram'}>Diagrams</option>
        <option value="scene" ?selected=${media === 'scene'}>Scenes</option>
      </select>
      <select aria-label="Order" .value=${live(order)} @change=${(e: Event) => this.narrow({ order: (e.currentTarget as HTMLSelectElement).value as Order })}>
        <option value="grouped" ?selected=${order === 'grouped'}>${query.trim() ? 'Ranked' : 'Grouped'}</option>
        <option value="alphabetical" ?selected=${order === 'alphabetical'}>A–Z</option>
      </select>
      <span role="status">${total} ${total === 1 ? 'article' : 'articles'}</span>
    </div>`
  }
  protected override render() {
    const { query, scope, media, order, chosen, feature } = this.stop
    const modeling = scope === 'modeling'
    const chapters = contents(query, scope, media, order)
    const total = chapters.reduce((count, chapter) => count + chapter.articles.length, 0)
    // The inert Apps picture only shows the top of the first chapter.
    // Keep a second chapter for the grouped headings and the full total above.
    const index = this.preview ? chapters.slice(0, 2) : chapters
    return html`<book-masthead .flowing=${this.moving}></book-masthead>
      ${this.filters(total)}
      <div class="body">
        <outline-list label="Browse" .items=${sections} .current=${scope ?? ''}
          @jump=${(e: CustomEvent<Scope>) => this.narrow({ scope: e.detail })}></outline-list>
        <div class="results" @scroll=${rememberPlace} ?data-filtered=${!!(query || scope || media)}>
          <div class="articles" @scroll=${rememberPlace}>
            ${total ? html`<article-index .chapters=${index} .chosen=${chosen ?? ''}
              @choose=${(e: CustomEvent<string>) => this.index?.select(e.detail)}
              @mark=${(e: CustomEvent<string>) => this.amend({ chosen: e.detail })}
              @open=${(e: CustomEvent<string>) => this.read(e.detail)}></article-index>`
              : html`<p>No article matches.</p>
                <button type="button" @click=${() => {
                  this.narrow({ query: '', scope: '', media: '' })
                  this.search?.focus()
                }}>Clear search and filters</button>`}
          </div>
          <aside aria-label="Featured reading">
            ${modeling ? html`<picture-key tall .label=${diagrams.miniature} .paint=${diagramPictures.miniature}
              note="Will the jet clear the shelf? Compare a 10 m fall with a working miniature."
              hint="Open the scale model" @click=${() => emit(this, 'visit', 'diagram:miniature')}></picture-key>`
              : html`<featured-fall .index=${feature ?? 0} .renderer=${this.renderer} .preview=${this.preview}></featured-fall>`}
            <section>
              <h3>${modeling ? 'Field examples' : 'Further reading'}</h3>
              <ul>${(modeling ? fieldExamples : starts).map(([id, words]) => html`<li>${hotWords(words, id, (target) => emit(this, 'visit', target), entryOf(id)?.title)}</li>`)}</ul>
            </section>
          </aside>
        </div>
      </div>`
  }
}
customElements.define('catalog-page', CatalogPage)
