import { html, LitElement, nothing } from 'lit'
import { keyed } from 'lit/directives/keyed.js'
import { achievementById, achievements, capacity, categories, sizes, type Achievement } from '../achievements/catalog'
import { ProgressController } from '../achievements/progress'
import { builtInTags, filterKey, find, orders, row, sorted, states, tallies, type Order } from '../achievements/search'
import type { AchievementCard } from './achievement-card'
import './achievement-card'
import './achievement-medal'
import { appGlyph } from './app-directory'
import './divider-notebook'
import './progress'
import './etched-group'
import { foundation } from './foundation'
import type { ListRecord, RecordList } from './record-list'
import './record-list'
import type { SearchField } from './search-field'
import './search-field'
import { achievementTags, TagController, tagLength } from './setting-tags'
import type { TagEditor } from './tag-editor'
import './tag-editor'
import './filter-list'
import { PointerLight } from './pointer-light'
import './warp-title'
import warp from './styles/warp.css'
import styles from './styles/achievements-browser.css'

const noun = ['achievement', 'achievements'] as const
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
    selected: { state: true },
    tagging: { state: true },
    leaving: { state: true },
  }
  static override styles = [...foundation, warp, styles]
  /** A still picture for the Apps menu. */
  declare preview: boolean
  declare private query: string
  /** Filter keys, as in filterKey. */
  declare private picked: ReadonlySet<string>
  declare private order: Order
  /** The id of the achievement being read. */
  declare private selected: string
  declare private tagging: Achievement | undefined
  /** Start over waits for its second press. */
  declare private leaving: boolean
  private readonly watched = new ProgressController(this)
  private readonly tagged = new TagController(this, achievementTags())

  constructor() {
    super()
    new PointerLight(this)
    this.preview = this.leaving = false
    this.selected = achievements[0]?.id ?? ''
    this.query = ''
    this.picked = new Set()
    this.order = 'catalog'
  }
  private get card() {
    return this.renderRoot.querySelector<AchievementCard>('achievement-card')
  }
  /** Show one achievement, whatever the filters were. */
  async reveal(id: string) {
    this.query = ''
    this.picked = new Set()
    this.selected = id
    await this.updateComplete
    await this.card?.updateComplete
    this.card?.scrollIntoView({ block: 'nearest' })
    this.card?.focus({ preventScroll: true })
    return achievementById.has(id)
  }
  override focus(options?: FocusOptions) {
    this.renderRoot.querySelector<SearchField>('search-field')?.focus(options)
  }

  private get chapter() {
    return categories.find((name) => this.picked.has(filterKey('category', name))) ?? ''
  }
  /** One category at a time, like a page in a notebook. */
  private open(name: string) {
    const picked = new Set([...this.picked].filter((key) => !key.startsWith('category:')))
    if (name) picked.add(filterKey('category', name))
    this.picked = picked
  }
  private get dividers() {
    const chapters = tallies(this.watched.progress)
    const sum = (key: 'done' | 'total') => chapters.reduce((all, chapter) => all + chapter[key], 0)
    return [{ name: '', done: sum('done'), total: sum('total') }, ...chapters].map(({ name, done, total }, i) => ({
      id: name, name: name || 'All', note: `${done}/${total}`, spoken: `${done} of ${total}`,
      ...(i && { hue: (170 + i * 30) % 360 }),
    }))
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
    this.renderRoot.querySelector<RecordList>('record-list')?.focus()
  }
  private async edit(id: string) {
    this.tagging = achievementById.get(id)
    await this.updateComplete
    this.renderRoot.querySelector<TagEditor>('tag-editor')?.focus()
  }
  private async closeTags() {
    this.tagging = undefined
    await this.updateComplete
    if (this.card) this.card.focusTags()
    else this.focus()
  }

  private summary() {
    const { progress } = this.watched
    const unlocked = achievements.filter((item) => progress.unlockedAt(item))
    const collected = unlocked.reduce((sum, { size }) => sum + sizes[size], 0)
    return html`<header><warp-title text="Waterfall Co. Achievements"></warp-title>
      <div><strong>${unlocked.length} of ${achievements.length} unlocked</strong>
        <flow-progress label="Achievements unlocked" .max=${achievements.length} .value=${unlocked.length}></flow-progress>
        <small>${litres(collected)} of ${litres(capacity)} L collected</small></div></header>`
  }
  private record(item: Achievement): ListRecord {
    const { progress } = this.watched
    const unlocked = !!progress.unlockedAt(item)
    const { done, goal } = progress.steps(item)
    const hidden = !!item.secret && !unlocked
    return {
      id: item.id, name: hidden ? 'Secret' : item.title, dim: !unlocked,
      mark: html`<achievement-medal style="width:26px" .art=${appGlyph(item.art)} .size=${item.size} ?locked=${!unlocked} .secret=${hidden}></achievement-medal>`,
      state: unlocked ? 'unlocked' : 'locked',
      facts: [unlocked || hidden || goal === 1 ? '' : `${litres(done)}/${litres(goal)}`, `${sizes[item.size]} L`],
    }
  }
  private details(id: string) {
    const item = achievementById.get(id)
    if (!item) return nothing
    const { progress } = this.watched
    const { done, goal } = progress.steps(item)
    return html`<achievement-card data-id=${id} .item=${item} .unlocked=${progress.unlockedAt(item)}
      .done=${done} .goal=${goal} .tags=${this.tagged.tags.of(id)}></achievement-card>`
  }
  private get filters() {
    const own = this.tagged.tags.all().map(({ name }) => ({ name, key: filterKey('own', name) }))
    // A tag can lose its last achievement while it is a filter. Leave a way
    // to turn that filter off.
    const lost = [...this.picked].filter((key) => key.startsWith('own:') && !own.some((tag) => tag.key === key))
    const yours = [...own, ...lost.map((key) => ({ key, name: key.slice(4) }))]
    return yours.length ? [{ title: 'Your tags', options: yours }, ...fixed] : fixed
  }
  // Every control here stays in place, whatever is chosen.
  private tools() {
    return html`<div class="tools">
      <search-field label="Search achievements" .value=${this.query}
        hint="Search names, tasks, tags and the lore you have unlocked. Escape clears."
        @search-change=${(e: CustomEvent<string>) => (this.query = e.detail)}></search-field>
      <select aria-label="Sort achievements" @change=${(e: Event) => (this.order = (e.currentTarget as HTMLSelectElement).value as Order)}>
        ${Object.entries(orders).map(([id, name]) => html`<option value=${id} ?selected=${id === this.order}>${name}</option>`)}
      </select>
      <button type="button" ?disabled=${![...this.picked].some((key) => !key.startsWith('category:'))} @click=${() => (this.picked = new Set([...this.picked].filter((key) => key.startsWith('category:'))))}>Clear filters</button>
    </div>`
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
      <small role="status" class=${this.leaving ? 'leaving' : ''}>${this.leaving ? 'This locks every achievement again. Your tags stay.' : 'Kept in this browser only.'}</small>
      <button type="button" @blur=${() => (this.leaving = false)} @click=${() => {
        if (this.leaving) progress.startOver()
        this.leaving = !this.leaving
      }}>${this.leaving ? 'Lock everything' : 'Start over'}</button>
    </footer>`
  }
  protected override render() {
    const { progress } = this.watched
    const rows = achievements.map((item) => row(item, progress, this.tagged.tags.of(item.id)))
    const { found, counts } = find(rows, this.query, this.picked)
    const items = sorted(found, this.order, progress)
    // Keep reading the same one while it is in the list.
    const selected = items.some(({ id }) => id === this.selected) ? this.selected : items[0]?.id ?? ''
    const narrowed = !!this.query.trim() || this.picked.size > 0
    return html`${this.summary()}${this.tools()}
      <divider-notebook label="Categories" .dividers=${this.dividers} .selected=${this.chapter}
        @change-divider=${(e: CustomEvent<string>) => this.open(e.detail)}
        @pick-tag=${(e: CustomEvent<string>) => this.pick(e.detail)} @edit-tags=${(e: CustomEvent<string>) => void this.edit(e.detail)}>
        <div class="spread">
          <div class="index"><h3>${narrowed ? `${found.length} ${noun[found.length === 1 ? 0 : 1]}` : 'Every achievement'}</h3>
            ${items.length ? html`<record-list label="Achievements" .records=${items.map((item) => this.record(item))} .selected=${selected}
              @select-record=${(e: CustomEvent<string>) => (this.selected = e.detail)}></record-list>`
              : html`<p class="empty" role="status">No achievements found. Try fewer filters or another word.</p>`}
          </div>
          <div class="reader">
            <etched-group class="details" heading="Details">${this.tagEditor()}${this.details(selected)}</etched-group>
            <etched-group class="filters" heading="Filters">
              <filter-list .sections=${this.filters} .selected=${this.picked} .counts=${counts}
                @toggle-tag=${(e: CustomEvent<string>) => this.toggle(e.detail)}></filter-list>
            </etched-group>
          </div>
        </div>
      </divider-notebook>
      ${this.options()}`
  }
}
customElements.define('achievements-browser', AchievementsBrowser)
