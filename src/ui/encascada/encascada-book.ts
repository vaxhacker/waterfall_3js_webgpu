import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, LitElement, nothing, type PropertyValues } from 'lit'
import { cache } from 'lit/directives/cache.js'
import { entryOf, titleOf } from '@waterfallsim/studio/encyclopedia'
import type { Preview } from '@waterfallsim/studio/ui/browser'
import { emit } from '@waterfallsim/studio/ui/events'
import { Trail } from '@waterfallsim/studio/ui/reference/trail'
import styles from '../styles/encascada-book.css'
import { homeOf } from '@waterfallsim/studio/ui/encascada/benches'
import { visitScene } from '@waterfallsim/studio/ui/encascada/scene-visit'
import type { BookPage } from '@waterfallsim/studio/ui/encascada/book-page'
import { sizes, type OptionsPanel, type Preferences } from '@waterfallsim/studio/ui/encascada/options-panel'
import { screens, type Screen, type Stop } from '@waterfallsim/studio/ui/encascada/stops'
import type { Diagram } from '@waterfallsim/studio/encyclopedia/entry'
import type { PageFrame } from '@waterfallsim/studio/ui/reference/page-frame'
import type { ToolKey } from '@waterfallsim/studio/ui/reference/tool-key'
import type { ArticleView } from '@waterfallsim/studio/ui/encascada/article-view'
import '@waterfallsim/studio/ui/encascada/article-view'
import '@waterfallsim/studio/ui/encascada/atlas-page'
import '@waterfallsim/studio/ui/encascada/catalog-page'
import '@waterfallsim/studio/ui/encascada/diagrams-page'
import '@waterfallsim/studio/ui/encascada/encascada-mark'
import '@waterfallsim/studio/ui/encascada/scale-page'
import '@waterfallsim/studio/ui/encascada/timeline-page'
import '@waterfallsim/studio/ui/reference/history-buttons'
import '@waterfallsim/studio/ui/reference/tool-key'
import '@waterfallsim/studio/ui/reference/page-frame'
import '@waterfallsim/studio/ui/waterfall-calculator'

// A closed window leaves nothing running, but the reader's place stays here
// until the simulator itself is closed.
const trail = new Trail<Stop>({ screen: 'contents' })
let preferences: Preferences = { size: 'normal', moving: true }

const sections = (Object.keys(screens) as Screen[]).filter(id => id !== 'calculator')
const nameOf = ({ screen, id }: Stop) => screen === 'article' ? titleOf(id ?? '') : screens[screen].title

/** History and simulator handoff are shared by the reading views and the worksheet. */
export class EncascadaBook extends LitElement {
  static override styles = styles
  static override properties = { renderer: { attribute: false }, preview: { type: Boolean, reflect: true }, stop: { state: true }, options: { state: true }, preferences: { state: true } }
  declare renderer?: Preview | undefined
  /** A still picture of the first page, for the Apps menu. */
  declare preview: boolean
  declare private stop: Stop
  declare private options: boolean
  declare private preferences: Preferences
  /** The page is new. Its scroll position has to be put back, and the focus
   * moved to it unless the reader is still on a key of the top bar. */
  private arrived: { focus: boolean } | undefined = { focus: false }

  constructor() {
    super()
    this.preview = this.options = false
    this.stop = trail.current
    this.preferences = preferences
    // Maps and charts handle unmodified arrows. Book history gets first
    // refusal on Alt+Left/Right even when a chart has the keyboard.
    this.addEventListener('keydown', inputDispatcher.focused(this.historyKey), { capture: true })
  }
  private readonly remember = (event: CustomEvent<number>) => {
    event.stopPropagation()
    if (!this.preview) trail.mark(event.detail)
  }
  private get page() { return this.renderRoot.querySelector<BookPage | ArticleView | PageFrame>('.stage > :not(options-panel)') }
  /** Set while a page waits for its scroll position. */
  private settling: object | undefined
  private leave() {
    // A page still on its way to its old place has nothing new to remember.
    if (this.preview || this.arrived || this.settling) return
    trail.mark(this.page?.place ?? 0)
  }
  private arrive(focus: boolean) {
    // Keep rapid history keys inside the book while Lit replaces the old
    // focused link. The new page can take focus once its children exist.
    if (focus) this.renderRoot.querySelector<HTMLElement>('.book')?.focus({ preventScroll: true })
    this.stop = trail.current
    this.arrived = { focus }
    this.options = false
  }
  private go(stop: Stop, focus = true) {
    this.leave()
    trail.go(stop)
    this.arrive(focus)
  }
  private readonly travel = (event: CustomEvent<number>) => this.turn(event.detail, false)
  private turn(by: number, focus: boolean) {
    if (!(by < 0 ? trail.behind : trail.ahead)) return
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
    const at = event.detail.indexOf(':')
    const kind = at < 0 ? '' : event.detail.slice(0, at)
    const name = event.detail.slice(at + 1)
    if (kind === 'scene') visitScene(this, name)
    else if (kind === 'app') emit(this, 'open-instrument', name)
    else if (kind === 'control') emit(this, 'open-section', name)
    else {
      const id = kind === 'diagram' ? homeOf(name as Diagram)?.id : name
      if (id && entryOf(id)) this.go({ screen: 'article', id })
    }
  }
  private readonly prefer = (event: CustomEvent<Preferences>) => {
    preferences = this.preferences = event.detail
  }
  private async toggleOptions(open: boolean) {
    this.options = open
    await this.updateComplete
    const next = this.renderRoot.querySelector<OptionsPanel | ToolKey>(open ? 'options-panel' : '.options')
    await next?.updateComplete
    next?.focus()
  }
  private readonly historyKey = (event: KeyboardEvent) => {
    if (!event.altKey || event.ctrlKey || event.metaKey || event.isComposing || event.defaultPrevented) return
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    event.stopPropagation()
    this.turn(event.key === 'ArrowLeft' ? -1 : 1, true)
  }
  /** Keep reading, copying text and working diagrams local. An unhandled
   * Escape can still close the window. */
  private readonly key = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && !event.isComposing && !event.defaultPrevented) {
      if (!this.options) return
      event.preventDefault()
      void this.toggleOptions(false)
    }
    event.stopPropagation()
  }
  protected override updated(changed: PropertyValues) {
    if (!this.arrived || !changed.has('stop')) return
    void this.settle(this.arrived.focus, this.preview ? 0 : trail.scroll)
    this.arrived = undefined
  }
  /** The parts of a page draw themselves one inside the other. All of them
   * are done by the next frame, and only then can they scroll or take focus. */
  private async settle(focus: boolean, place: number) {
    const { page, stop } = this
    const turn = {}
    this.settling = turn
    await new Promise((resolve) => requestAnimationFrame(resolve))
    if (this.settling !== turn) return
    this.settling = undefined
    if (!page?.isConnected || page !== this.page || stop !== this.stop) return
    page.place = place
    if (focus && this.renderRoot.querySelector('.book:focus')) page.focus()
  }
  private screen() {
    const { stop, renderer } = this
    const { moving } = this.preferences
    if (this.preview) return html`<catalog-page preview .stop=${{ screen: 'contents' }}></catalog-page>`
    switch (stop.screen) {
      case 'contents': return html`<catalog-page .stop=${stop} .renderer=${renderer} .moving=${moving}></catalog-page>`
      case 'atlas': return html`<atlas-page .stop=${stop}></atlas-page>`
      case 'scale': return html`<scale-page .stop=${stop} .moving=${moving}></scale-page>`
      case 'timeline': return html`<timeline-page .stop=${stop}></timeline-page>`
      case 'diagrams': return html`<diagrams-page .stop=${stop}></diagrams-page>`
      case 'article': return html`<article-view .stop=${stop} .renderer=${renderer} .moving=${moving}></article-view>`
    }
  }
  private navigate(id: Screen) {
    if (this.stop.screen !== id) this.go({ screen: id }, id === 'contents' || id === 'calculator')
    else this.page?.focus()
  }
  protected override render() {
    const { stop, preferences: { size } } = this
    const calculating = !this.preview && stop.screen === 'calculator'
    const [back, forward] = this.preview ? [] : [trail.behind, trail.ahead]
    return html`<div
      class="book" tabindex="-1" style=${`--reading:${sizes[size].scale}`}
      @reading-position=${this.remember}
      @visit=${this.visit} @go=${(e: CustomEvent<Stop>) => this.go(e.detail)} @amend=${this.amend} @travel=${this.travel} @keydown=${inputDispatcher.focused(this.key)}
    >
      <nav class="bar" aria-label="Encyclopedia">
        <encascada-mark aria-hidden="true" ?data-away=${stop.screen === 'contents'}></encascada-mark>
        <history-buttons .back=${back ? nameOf(back) : ''} .forward=${forward ? nameOf(forward) : ''}></history-buttons>
        <div class="sections">
          ${sections.map((id) => html`<tool-key section
            label=${screens[id].title} hint=${screens[id].hint} .current=${this.preview ? id === 'contents' : stop.screen === id}
            @click=${() => this.navigate(id)}
          ></tool-key>`)}
        </div>
        <tool-key class="calculator" icon="calculator" label=${screens.calculator.title} hint=${screens.calculator.hint}
          .current=${calculating} @click=${() => this.navigate('calculator')}></tool-key>
        <tool-key class="options" toggle icon="options" label="Options" hint="Text size and motion in diagrams" .pressed=${this.options} @click=${() => void this.toggleOptions(!this.options)}></tool-key>
      </nav>
      <div class="stage">
        ${/* Keep the worksheet and the current reading page, including any open article example, while comparing them. */
          cache(calculating ? html`<page-frame paper heading="Waterfall calculator">
            <waterfall-calculator></waterfall-calculator>
          </page-frame>` : html`${this.screen()}`)}
        ${this.options ? html`<options-panel .preferences=${this.preferences} @prefer=${this.prefer} @done=${() => void this.toggleOptions(false)}></options-panel>` : nothing}
      </div>
    </div>`
  }
}
customElements.define('encascada-book', EncascadaBook)
