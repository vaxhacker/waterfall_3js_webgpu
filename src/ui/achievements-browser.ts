import { html, LitElement, nothing } from 'lit'
import { achievementById, achievements, capacity, sizes, type Achievement } from '../achievements/catalog'
import { ProgressController } from '../achievements/progress'
import { find, orders, row, sorted, tallies, type Order } from '../achievements/search'
import type { AchievementCard } from './achievement-card'
import './achievement-card'
import './achievement-medal'
import { appGlyph } from './app-directory'
import './divider-notebook'
import './progress'
import { foundation } from './foundation'
import type { ListRecord, RecordList } from './record-list'
import './record-list'
import type { SearchField } from './search-field'
import './search-field'
import './falls-banner'
import { PointerLight } from './pointer-light'
import './warp-title'
import warp from './styles/warp.css'
import styles from './styles/achievements-browser.css'

const noun = ['achievement', 'achievements'] as const
const litres = (amount: number) => amount.toLocaleString('en')
/** Every achievement: search, open a tab, read one. It arranges other
 * elements. What was done is in AchievementProgress. */
export class AchievementsBrowser extends LitElement {
  static override properties = {
    preview: { type: Boolean },
    query: { state: true },
    chapter: { state: true },
    order: { state: true },
    selected: { state: true },
    leaving: { state: true },
  }
  static override styles = [...foundation, warp, styles]
  /** A still picture for the Apps menu. */
  declare preview: boolean
  declare private query: string
  /** The category whose tab is open. Empty for all of them. */
  declare private chapter: string
  declare private order: Order
  /** The id of the achievement being read. */
  declare private selected: string
  /** Start over waits for its second press. */
  declare private leaving: boolean
  private readonly watched = new ProgressController(this)

  constructor() {
    super()
    new PointerLight(this)
    this.preview = this.leaving = false
    this.selected = achievements[0]?.id ?? ''
    this.query = ''
    this.chapter = ''
    this.order = 'catalog'
  }
  private get card() {
    return this.renderRoot.querySelector<AchievementCard>('achievement-card')
  }
  /** Show one achievement, whatever was open. */
  async reveal(id: string) {
    this.query = ''
    this.chapter = ''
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

  private get dividers() {
    const chapters = tallies(this.watched.progress)
    const sum = (key: 'done' | 'total') => chapters.reduce((all, chapter) => all + chapter[key], 0)
    return [{ name: '', done: sum('done'), total: sum('total') }, ...chapters].map(({ name, done, total }, i) => ({
      id: name, name: name || 'All', note: `${done}/${total}`, spoken: `${done} of ${total}`,
      ...(i && { hue: (170 + i * 30) % 360 }),
    }))
  }
  private summary() {
    const { progress } = this.watched
    const unlocked = achievements.filter((item) => progress.unlockedAt(item))
    const collected = unlocked.reduce((sum, { size }) => sum + sizes[size], 0)
    return html`<header><falls-banner><warp-title text="Waterfall Co. Achievements"></warp-title></falls-banner>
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
      .done=${done} .goal=${goal}></achievement-card>`
  }
  private tools() {
    return html`<div class="tools">
      <search-field label="Search achievements" .value=${this.query}
        hint="Search names, tasks and the lore you have unlocked. Down arrow goes to the list. Escape clears."
        @keydown=${(e: KeyboardEvent) => {
          if (e.key !== 'ArrowDown') return
          e.preventDefault()
          this.renderRoot.querySelector<RecordList>('record-list')?.focus()
        }}
        @search-change=${(e: CustomEvent<string>) => (this.query = e.detail)}></search-field>
      <select aria-label="Sort achievements" @change=${(e: Event) => (this.order = (e.currentTarget as HTMLSelectElement).value as Order)}>
        ${Object.entries(orders).map(([id, name]) => html`<option value=${id} ?selected=${id === this.order}>${name}</option>`)}
      </select>
    </div>`
  }
  private options() {
    const { progress } = this.watched
    return html`<footer>
      <label><input type="checkbox" .checked=${!progress.quiet}
        @change=${(e: Event) => (progress.quiet = !(e.currentTarget as HTMLInputElement).checked)}> Show a notice for each unlock</label>
      <small role="status" class=${this.leaving ? 'leaving' : ''}>${this.leaving ? 'This locks every achievement again.' : 'Kept in this browser only.'}</small>
      <button type="button" @blur=${() => (this.leaving = false)} @click=${() => {
        if (this.leaving) progress.startOver()
        this.leaving = !this.leaving
      }}>${this.leaving ? 'Lock everything' : 'Start over'}</button>
    </footer>`
  }
  protected override render() {
    const { progress } = this.watched
    const found = find(achievements.map((item) => row(item, progress)), this.query, this.chapter)
    const items = sorted(found, this.order, progress)
    // Keep reading the same one while it is in the list.
    const selected = items.some(({ id }) => id === this.selected) ? this.selected : items[0]?.id ?? ''
    return html`${this.summary()}${this.tools()}
      <divider-notebook label="Categories" .dividers=${this.dividers} .selected=${this.chapter}
        @change-divider=${(e: CustomEvent<string>) => (this.chapter = e.detail)}>
        <div class="spread">
          <div class="index"><h3 role="status">${found.length} ${noun[found.length === 1 ? 0 : 1]}</h3>
            ${items.length ? html`<record-list label="Achievements" .records=${items.map((item) => this.record(item))} .selected=${selected}
              @select-record=${(e: CustomEvent<string>) => (this.selected = e.detail)}></record-list>`
              : html`<p class="empty">No achievements found. Try another word, or the All tab.</p>`}
          </div>
          <div class="reader">${this.details(selected)}</div>
        </div>
      </divider-notebook>
      ${this.options()}`
  }
}
customElements.define('achievements-browser', AchievementsBrowser)
