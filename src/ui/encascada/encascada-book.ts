import { html, LitElement, nothing, type PropertyValues } from 'lit'
import { subjects } from '../../encyclopedia/entry'
import { entries, entryOf, titleOf } from '../../encyclopedia/index'
import { sceneIndex } from '../../sim/tours'
import type { Preview } from '../browser'
import { emit } from '../events'
import { period } from '../reference/period'
import { hintOf } from '../reference/status-line'
import { Trail } from '../reference/trail'
import styles from '../styles/encascada-book.css'
import { homeOf } from './benches'
import type { BookPage } from './book-page'
import { sizes, type OptionsPanel, type Preferences } from './options-panel'
import { screens, type Screen, type Stop } from './stops'
import type { Diagram } from '../../encyclopedia/entry'
import type { ArticleView } from './article-view'
import './article-view'
import './atlas-page'
import './catalog-page'
import './diagrams-page'
import './home-page'
import './scale-page'
import './timeline-page'
import './title-strip'
import '../reference/dither-stage'
import '../reference/history-buttons'
import '../reference/status-line'
import '../reference/tool-key'

/** What to load on the set, and settings to change once it is there. */
export interface SceneVisit {
  index: number
  tune?: Record<string, number>
}

// A closed window leaves nothing running, but the reader's place stays here
// until the simulator itself is closed.
const trail = new Trail<Stop>({ screen: 'home' })
let preferences: Preferences = { size: 'normal', moving: true }

const groups: readonly (readonly Screen[])[] = [['home', 'find', 'contents'], ['atlas', 'scale', 'timeline', 'diagrams']]
const nameOf = ({ screen, id }: Stop) => screen === 'article' ? titleOf(id ?? '') : screens[screen].title

/** Encascada: the header, the top bar, one page on its backdrop, and the
 * status bar. It keeps the history and passes requests to the simulator. */
export class EncascadaBook extends LitElement {
  static override styles = styles
  static override properties = { renderer: { attribute: false }, preview: { type: Boolean, reflect: true }, stop: { state: true }, hint: { state: true }, options: { state: true }, preferences: { state: true } }
  declare renderer?: Preview | undefined
  /** A still picture of the first page, for the Apps menu. */
  declare preview: boolean
  declare private stop: Stop
  declare private hint: string
  declare private options: boolean
  declare private preferences: Preferences
  /** The page is new, so its scroll position has to be put back. */
  private arrived = true

  constructor() {
    super()
    this.preview = this.options = false
    this.hint = ''
    this.stop = trail.current
    this.preferences = preferences
  }
  override disconnectedCallback() {
    super.disconnectedCallback()
    this.leave()
  }
  private get page() { return this.renderRoot.querySelector<BookPage | ArticleView>('.stage > :not(options-panel)') }
  private leave() {
    if (this.preview) return
    trail.mark(this.page?.place ?? 0)
  }
  private arrive(focus: boolean) {
    this.stop = trail.current
    this.arrived = true
    this.options = false
    this.hint = ''
    if (focus) void this.updateComplete.then(() => this.page?.focus())
  }
  private go(stop: Stop, focus = true) {
    this.leave()
    trail.go(stop)
    this.arrive(focus)
  }
  private readonly travel = (event: CustomEvent<number>) => this.turn(event.detail, false)
  private turn(by: number, focus: boolean) {
    this.leave()
    if (by < 0) trail.back()
    else trail.forward()
    this.arrive(focus)
  }
  private readonly amend = (event: CustomEvent<Partial<Stop>>) => {
    trail.amend(event.detail)
    this.stop = trail.current
  }
  /** Open an article, or pass a scene, an app or a control to the simulator. */
  private readonly visit = (event: CustomEvent<string>) => {
    const [, kind, name = ''] = /^(?:(scene|app|control|diagram):)?(.*)$/.exec(event.detail)!
    if (kind === 'scene') {
      const [title, tune] = name.split('?')
      const index = sceneIndex(title!)
      if (index >= 0) emit(this, 'visit-scene', { index, ...(tune && { tune: Object.fromEntries([...new URLSearchParams(tune)].map(([key, value]) => [key, Number(value)])) }) } satisfies SceneVisit)
    } else if (kind === 'app') emit(this, 'open-instrument', name)
    else if (kind === 'control') emit(this, 'open-section', name)
    else {
      const id = kind === 'diagram' ? homeOf(name as Diagram)?.id : name
      if (id && entryOf(id)) this.go({ screen: 'article', id })
    }
  }
  private readonly read = (event: Event) => {
    const hint = hintOf(event)
    if (hint !== this.hint) this.hint = hint
  }
  private readonly prefer = (event: CustomEvent<Preferences>) => {
    preferences = this.preferences = event.detail
  }
  private toggleOptions(open: boolean) {
    this.options = open
    void this.updateComplete.then(() => (open
      ? this.renderRoot.querySelector<OptionsPanel>('options-panel')
      : this.renderRoot.querySelector<HTMLElement>('.options'))?.focus())
  }
  /** The simulator listens for plain keys everywhere: arrows change the scene
   * and Copy takes a photograph. Someone reading means neither, so only an
   * Escape nobody here wanted goes on to close the window. */
  private readonly key = (event: KeyboardEvent) => {
    const way = event.altKey && !event.ctrlKey && !event.metaKey ? { ArrowLeft: -1, ArrowRight: 1 }[event.key] : undefined
    if (way) this.turn(way, true)
    else if (event.key === 'Escape' && this.options) this.toggleOptions(false)
    else {
      if (event.key !== 'Escape') event.stopPropagation()
      return
    }
    event.preventDefault()
    event.stopPropagation()
  }
  protected override updated(changed: PropertyValues) {
    if (!this.arrived || !changed.has('stop')) return
    this.arrived = false
    const place = this.preview ? 0 : trail.scroll
    void this.updateComplete.then(async () => {
      const page = this.page
      await page?.updateComplete
      await new Promise((resolve) => requestAnimationFrame(resolve))
      if (page?.isConnected && page === this.page) page.place = place
    })
  }
  private screen() {
    const { stop, renderer } = this
    const { moving } = this.preferences
    if (this.preview) return html`<home-page preview .stop=${{ screen: 'home' }}></home-page>`
    switch (stop.screen) {
      case 'home': return html`<home-page .stop=${stop} .renderer=${renderer}></home-page>`
      case 'find': case 'contents': return html`<catalog-page .stop=${stop}></catalog-page>`
      case 'atlas': return html`<atlas-page .stop=${stop}></atlas-page>`
      case 'scale': return html`<scale-page .stop=${stop} .moving=${moving}></scale-page>`
      case 'timeline': return html`<timeline-page .stop=${stop}></timeline-page>`
      case 'diagrams': return html`<diagrams-page .stop=${stop}></diagrams-page>`
      case 'article': return html`<article-view .stop=${stop} .renderer=${renderer} .moving=${moving}></article-view>`
    }
  }
  private get panes() {
    const entry = this.stop.screen === 'article' ? entryOf(this.stop.id ?? '') : undefined
    return entry ? [subjects[entry.subject].title, `Article ${entries.indexOf(entry) + 1} of ${entries.length}`] : [`${entries.length} articles`]
  }
  protected override render() {
    const { stop, preferences: { size } } = this
    const [back, forward] = this.preview ? [] : [trail.behind, trail.ahead]
    return html`<div
      class="book" style=${`${period};--reading:${sizes[size].scale}`} @pointerover=${this.read} @focusin=${this.read} @pointerleave=${() => (this.hint = '')}
      @visit=${this.visit} @go=${(e: CustomEvent<Stop>) => this.go(e.detail)} @amend=${this.amend} @travel=${this.travel} @keydown=${this.key}
    >
      <title-strip></title-strip>
      <nav class="bar" aria-label="Encyclopedia">
        <history-buttons .back=${back ? nameOf(back) : ''} .forward=${forward ? nameOf(forward) : ''}></history-buttons>
        ${groups.map((group) => html`<div>${group.map((id) => html`<tool-key
          .icon=${screens[id].icon} label=${screens[id].title} hint=${screens[id].hint} .current=${stop.screen === id}
          @click=${() => stop.screen !== id && this.go({ screen: id }, id === 'find')}
        ></tool-key>`)}</div>`)}
        <tool-key class="options" toggle icon="options" label="Options" hint="Sets the text size and whether diagrams move" .pressed=${this.options} @click=${() => this.toggleOptions(!this.options)}></tool-key>
      </nav>
      <dither-stage>
        <div class="stage">${this.screen()}${this.options ? html`<options-panel .preferences=${this.preferences} @prefer=${this.prefer} @done=${() => this.toggleOptions(false)}></options-panel>` : nothing}</div>
      </dither-stage>
      <status-line .hint=${this.hint} .panes=${this.panes}></status-line>
    </div>`
  }
}
customElements.define('encascada-book', EncascadaBook)
