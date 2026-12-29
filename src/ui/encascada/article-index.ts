import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, LitElement, nothing } from 'lit'
import type { Chapter } from '@waterfallsim/studio/encyclopedia/contents'
import { isFall, type Entry } from '@waterfallsim/studio/encyclopedia/entry'
import { letterOf } from '@waterfallsim/studio/encyclopedia/search'
import { emit } from '@waterfallsim/studio/ui/events'
import { icon } from '@waterfallsim/studio/ui/icons'
import { rollKey } from '@waterfallsim/studio/ui/reference/roll-list'
import focus from '../styles/focus.css'
import styles from '../styles/article-index.css'

/** A table of contents with a single tab stop. Each title opens on the
 * first click. The same reading order works for arrows and typed initials. */
export class ArticleIndex extends LitElement {
  static override styles = [focus, styles]
  static override properties = { chapters: { attribute: false }, chosen: {} }
  declare chapters: readonly Chapter[]
  declare chosen: string

  constructor() {
    super()
    this.chapters = []
    this.chosen = ''
  }
  private get articles() { return this.chapters.flatMap((chapter) => chapter.articles) }
  private get links() { return this.renderRoot.querySelectorAll<HTMLElement>('[role=link]') }
  override focus(options?: FocusOptions) {
    const item = this.renderRoot.querySelector<HTMLElement>('[tabindex="0"]')
    item?.focus(options)
  }
  private readonly key = (event: KeyboardEvent) => {
    if (event.isComposing || event.altKey || event.metaKey || event.ctrlKey) return
    const current = (event.target as HTMLElement).dataset.id
    if (!current) return
    const articles = this.articles
    if (/^[a-z]$/i.test(event.key)) {
      const at = articles.findIndex(({ id }) => id === current)
      const next = [...articles.slice(at + 1), ...articles.slice(0, at + 1)]
        .find((entry) => letterOf(entry) === event.key.toUpperCase())
      if (next) this.select(next.id)
      event.preventDefault()
      return
    }
    rollKey(this, event, articles.map(({ id }) => id), current)
  }
  select(id: string) {
    const index = this.articles.findIndex((entry) => entry.id === id)
    this.links[index]?.focus()
  }
  private row(entry: Entry, current: string) {
    return html`<li>
      <a role="link" tabindex=${entry.id === current ? 0 : -1} data-id=${entry.id} aria-label=${entry.title}
        aria-describedby=${`detail-${entry.id}`} @click=${() => emit(this, 'open', entry.id)}
        @focus=${() => { if (this.chosen !== entry.id) emit(this, 'mark', entry.id) }}>
        <span class="title">${entry.title}</span>
        <span class="media" aria-hidden="true">
          ${entry.diagram ? html`<span data-tip="Interactive diagram">${icon('sliders', 15)}</span>` : nothing}
          ${entry.scenes?.length ? html`<span data-tip="Scene in the simulator">${icon('camera', 15)}</span>` : nothing}
        </span>
        <span class="detail" id=${`detail-${entry.id}`}>
          ${isFall(entry) ? entry.place : entry.summary}
          <span class="sr">${entry.diagram ? 'Interactive diagram. ' : ''}${entry.scenes?.length ? 'Simulator scene.' : ''}</span>
        </span>
      </a>
    </li>`
  }
  protected override render() {
    const current = this.chosen || this.chapters[0]?.articles[0]?.id || ''
    return html`<div @keydown=${inputDispatcher.focused(this.key)}>
      ${this.chapters.map(({ title, articles }) => html`<section>
        <h3>${title} ${this.chapters.length > 1 ? html`<span>${articles.length}</span>` : nothing}</h3>
        <ul>${articles.map((entry) => this.row(entry, current))}</ul>
      </section>`)}
    </div>`
  }
}
customElements.define('article-index', ArticleIndex)
