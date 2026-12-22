import { html, LitElement, nothing } from 'lit'
import { keyed } from 'lit/directives/keyed.js'
import { repeat } from 'lit/directives/repeat.js'
import { achievementById, achievements, capacity, categories, sizes, type Achievement } from '../achievements/catalog'
import { ProgressController } from '../achievements/progress'
import { builtInTags, filterKey, find, orders, row, sorted, states, tallies, type Order } from '../achievements/search'
import type { AchievementCard } from './achievement-card'
import './achievement-card'
import './category-shelf'
import { foundation } from './foundation'
import './progress'
import type { SearchField } from './search-field'
import './search-field'
import { achievementTags, TagController, tagLength } from './setting-tags'
import type { TagEditor } from './tag-editor'
import './tag-editor'
import './tag-filters'
import styles from './styles/achievements-browser.css'

const noun = ['achievement', 'achievements'] as const
const inPreview = 6
const litres = (amount: number) => amount.toLocaleString('en')
const facet = (group: 'state' | 'tag' | 'size', names: readonly string[]) =>
  names.map((name) => ({ name, key: filterKey(group, name) }))
const fixed = [
  { title: 'Tags', options: facet('tag', builtInTags) },
  { title: 'Progress', options: facet('state', states) },
  { title: 'Difficulty', options: facet('size', Object.keys(sizes)) },
]

/** Every achievement, with search, filters and your own tags. It arranges
 * other elements. What was done is in AchievementProgress. */
export class AchievementsBrowser extends LitElement {
  static override properties = {
    preview: { type: Boolean },
    query: { state: true },
    picked: { state: true },
    order: { state: true },
    tagging: { state: true },
    leaving: { state: true },
  }
  static override styles = [...foundation, styles]
  /** A still picture for the Apps menu. */
  declare preview: boolean
  declare private query: string
  /** Filter keys, as in filterKey. */
  declare private picked: ReadonlySet<string>
  declare private order: Order
  declare private tagging: Achievement | undefined
  /** Start over waits for its second press. */
  declare private leaving: boolean
  private readonly watched = new ProgressController(this)
  private readonly tagged = new TagController(this, achievementTags())

  constructor() {
    super()
    this.preview = this.leaving = false
    this.query = ''
    this.picked = new Set()
    this.order = 'catalog'
  }
  private card(id: string) {
    return this.renderRoot.querySelector<AchievementCard>(`achievement-card[data-id="${id}"]`)
  }
  /** Show one achievement, whatever the filters were. */
  async reveal(id: string) {
    this.query = ''
    this.picked = new Set()
    await this.updateComplete
    const card = this.card(id)
    await card?.updateComplete
    card?.scrollIntoView({ block: 'center' })
    card?.focus({ preventScroll: true })
    return !!card
  }
  override focus(options?: FocusOptions) {
    this.renderRoot.querySelector<SearchField>('search-field')?.focus(options)
  }

  private toggle(key: string) {
    const picked = new Set(this.picked)
    if (!picked.delete(key)) picked.add(key)
    this.picked = picked
  }
  /** A chip on a card can be one of ours or one of theirs. */
  private pick(tag: string) {
    const key = filterKey(builtInTags.includes(tag) ? 'tag' : 'own', tag)
    if (!this.picked.has(key)) this.toggle(key)
    // The card with the chip can move or go.
    this.focus()
  }
  private async edit(id: string) {
    this.tagging = achievementById.get(id)
    await this.updateComplete
    this.renderRoot.querySelector<TagEditor>('tag-editor')?.focus()
  }
  private async closeTags() {
    const id = this.tagging?.id
    this.tagging = undefined
    await this.updateComplete
    const card = id ? this.card(id) : undefined
    if (card) card.focusTags()
    else this.focus()
  }

  private summary() {
    const { progress } = this.watched
    const unlocked = achievements.filter((item) => progress.unlockedAt(item))
    const collected = unlocked.reduce((sum, { size }) => sum + sizes[size], 0)
    return html`<header>
      <div><strong>${unlocked.length} <span>of ${achievements.length} unlocked</span></strong>
        <small>${litres(collected)} of ${litres(capacity)} L collected</small></div>
      <flow-progress label="Litres collected" .max=${capacity} .value=${collected}
        .description=${`${litres(collected)} of ${litres(capacity)} litres`}></flow-progress>
    </header>`
  }
  private cards(items: readonly Achievement[]) {
    const { progress } = this.watched
    return html`<ul>${repeat(items, ({ id }) => id, (item) => {
      const { done, goal } = progress.steps(item)
      return html`<li><achievement-card data-id=${item.id} .item=${item} .unlocked=${progress.unlockedAt(item)}
        .done=${done} .goal=${goal} .tags=${this.tagged.tags.of(item.id)}></achievement-card></li>`
    })}</ul>`
  }
  private tools(counts: ReadonlyMap<string, number>) {
    const own = this.tagged.tags.all().map(({ name }) => ({ name, key: filterKey('own', name) }))
    const picked = [...this.picked].filter((key) => key.startsWith('own:') && !own.some((tag) => tag.key === key))
    // A tag can lose its last achievement while it is a filter. Leave a way
    // to turn that filter off.
    const yours = [...own, ...picked.map((key) => ({ key, name: key.slice(4) }))]
    return html`<div class="tools">
        <search-field label="Search achievements" .value=${this.query}
          hint="Search names, tasks, tags and the lore you have unlocked. Escape clears."
          @search-change=${(e: CustomEvent<string>) => (this.query = e.detail)}></search-field>
        <select aria-label="Sort achievements" @change=${(e: Event) => (this.order = (e.currentTarget as HTMLSelectElement).value as Order)}>
          ${Object.entries(orders).map(([id, name]) => html`<option value=${id} ?selected=${id === this.order}>${name}</option>`)}
        </select>
      </div>
      <category-shelf label="Filter by category" .tallies=${tallies(this.watched.progress)}
        .selected=${new Set(categories.filter((name) => this.picked.has(filterKey('category', name))))}
        @toggle-category=${(e: CustomEvent<string>) => this.toggle(filterKey('category', e.detail))}></category-shelf>
      <tag-filters .noun=${noun} .sections=${yours.length ? [...fixed, { title: 'Your tags', options: yours }] : fixed}
        .selected=${this.picked} .counts=${counts}
        @toggle-tag=${(e: CustomEvent<string>) => this.toggle(e.detail)}
        @clear-tags=${() => (this.picked = new Set())}></tag-filters>`
  }
  private tagEditor() {
    const { tagging } = this
    const { tags } = this.tagged
    if (!tagging) return nothing
    return keyed(tagging.id, html`<tag-editor .subject=${tagging.title} .tags=${tags.of(tagging.id)} .limit=${tagLength}
      .known=${tags.all().map(({ name }) => name)}
      @add-tag=${(e: CustomEvent<string>) => tags.add(tagging.id, e.detail)}
      @remove-tag=${(e: CustomEvent<string>) => tags.remove(tagging.id, e.detail)}
      @close-editor=${this.closeTags}></tag-editor>`)
  }
  private options() {
    const { progress } = this.watched
    return html`<footer>
      <label><input type="checkbox" .checked=${!progress.quiet}
        @change=${(e: Event) => (progress.quiet = !(e.currentTarget as HTMLInputElement).checked)}> Show a notice for each unlock</label>
      <small role="status">${this.leaving ? 'This locks every achievement again. Your tags stay.' : 'Kept in this browser only.'}</small>
      <button type="button" @blur=${() => (this.leaving = false)} @click=${() => {
        if (this.leaving) progress.startOver()
        this.leaving = !this.leaving
      }}>${this.leaving ? 'Lock everything' : 'Start over'}</button>
    </footer>`
  }
  protected override render() {
    const { progress } = this.watched
    if (this.preview) return html`${this.summary()}${this.cards(sorted(achievements, 'newest', progress).slice(0, inPreview))}`
    const rows = achievements.map((item) => row(item, progress, this.tagged.tags.of(item.id)))
    const { found, counts } = find(rows, this.query, this.picked)
    const narrowed = !!this.query.trim() || this.picked.size > 0
    return html`${this.summary()}${this.tools(counts)}
      <small class="found" role="status">${!found.length ? 'No achievements found. Try fewer filters or another word.'
        : narrowed ? `${found.length} ${noun[found.length === 1 ? 0 : 1]}` : ''}</small>
      ${this.tagEditor()}
      <div class="shelf" @pick-tag=${(e: CustomEvent<string>) => this.pick(e.detail)}
        @edit-tags=${(e: CustomEvent<string>) => void this.edit(e.detail)}>${this.cards(sorted(found, this.order, progress))}</div>
      ${this.options()}`
  }
}
customElements.define('achievements-browser', AchievementsBrowser)
