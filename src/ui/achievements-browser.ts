import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, LitElement, nothing } from 'lit'
import { achievementById, achievements, playtests, categoryHue, type Achievement } from '@waterfallsim/studio/achievements/catalog'
import { ProgressController } from '@waterfallsim/studio/achievements/progress'
import { find, orders, row, sorted, tallies, type Order } from '@waterfallsim/studio/achievements/search'
import '@waterfallsim/studio/ui/achievement-card'
import { StarredGoals } from '@waterfallsim/studio/achievements/starred-goals'
import { icon } from '@waterfallsim/studio/ui/icons'
import { appGlyph } from '@waterfallsim/studio/ui/app-directory'
import '@waterfallsim/studio/ui/divider-notebook'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import type { ListRecord, RecordList } from '@waterfallsim/studio/ui/record-list'
import '@waterfallsim/studio/ui/record-list'
import type { SearchField } from '@waterfallsim/studio/ui/search-field'
import '@waterfallsim/studio/ui/search-field'
import '@waterfallsim/studio/ui/falls-banner'
import '@waterfallsim/studio/ui/pixel-icon'
import '@waterfallsim/studio/ui/playtest-report'
import type { PlaytestReport } from '@waterfallsim/studio/ui/playtest-report'
import { PointerLight } from '@waterfallsim/studio/ui/pointer-light'
import '@waterfallsim/studio/ui/warp-title'
import warp from './styles/warp.css'
import styles from './styles/achievements-browser.css'

const noun = ['achievement', 'achievements'] as const
const groups = {
  all: 'All playtests', sidechain: 'Sidechain & Sens0R', scenes: 'Scenes & apps',
  ...(playtests.some(item => item.tags.includes('controller')) && { controller: 'Controllers' }),
  ...(playtests.some(item => item.tags.includes('pathfinder')) && { pathfinder: 'PATHFINDER' }),
  field: 'Field tests', todo: 'To do', done: 'Completed',
} as const
type Group = keyof typeof groups
const count = (amount: number) => amount.toLocaleString('en')
/** Every achievement: search, open a tab, read one. It arranges other
 * elements. What was done is in AchievementProgress. */
export class AchievementsBrowser extends LitElement {
  static override properties = {
    preview: { type: Boolean },
    favorites: { state: true },
    undo: { state: true },
    query: { state: true },
    chapter: { state: true },
    group: { state: true },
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
  declare private group: Group
  declare private order: Order
  /** The id of the achievement being read. */
  declare private selected: string
  /** Start over waits for its second press. */
  declare private leaving: boolean
  private readonly watched = new ProgressController(this)
  private readonly stars = new StarredGoals(this)
  declare private favorites: boolean
  declare private undo: readonly string[] | undefined

  private toggle(id: string) {
    this.undo = undefined
    this.stars.toggle(id)
    if (!this.stars.ids.length) this.favorites = false
  }

  constructor() {
    super()
    new PointerLight(this, 'header')
    this.preview = this.leaving = this.favorites = false
    this.selected = achievements[0]?.id ?? ''
    this.query = ''
    this.chapter = ''
    this.group = 'all'
    this.order = 'catalog'
  }
  /** A toast can point outside the current search or category. */
  async reveal(id: string) {
    if (!achievementById.has(id)) return
    this.favorites = false
    this.query = this.chapter = ''
    this.selected = id
    await this.updateComplete
    const list = this.renderRoot.querySelector<RecordList>('record-list')
    await list?.updateComplete
    list?.focus({ preventScroll: true })
    const reader = this.renderRoot.querySelector('.reader')
    if (reader) reader.scrollTop = 0
    await new Promise<void>(done => requestAnimationFrame(() => done()))
    await this.turnTo()
  }
  override focus(options?: FocusOptions) {
    this.renderRoot.querySelector<SearchField>('search-field')?.focus(options)
  }

  private dividers(unlocked: number) {
    const { progress } = this.watched
    const chapters = tallies(progress)
    const checklist = { name: 'Playtest', done: playtests.filter(item => progress.unlockedAt(item)).length, total: playtests.length }
    // Only the All tab lists every secret, just like the headline.
    return [{ name: '', done: unlocked, total: achievements.length }, checklist, ...chapters].map(({ name, done, total }, i) => ({
      id: name, name: name || 'All', note: `${done}/${total}`, spoken: `${done} of ${total}`,
      ...(i && { hue: name === 'Playtest' ? 45 : categoryHue(name) }),
    }))
  }
  private summary(unlocked: number) {
    return html`<header><falls-banner><warp-title text="Waterfall Co. Achievements"></warp-title></falls-banner>
      <strong>${unlocked} of ${achievements.length} unlocked</strong></header>`
  }
  private record(item: Achievement, index: number, selected: string): ListRecord {
    const { progress } = this.watched
    const unlocked = !!progress.unlockedAt(item)
    const { done, goal } = progress.steps(item)
    const hidden = !!item.secret && !unlocked
    const testing = !hidden && item.tags.includes('playtest')
    const starred = this.stars.ids.includes(item.id)
    return {
      ...(!this.preview && !hidden && { action: html`<button class="star" type="button" tabindex=${item.id === selected ? 0 : -1}
        aria-label=${(starred ? 'Unstar ' : 'Star ') + item.title}
        aria-pressed=${starred}
        title=${starred ? 'Unstar achievement' : 'Star achievement'}
        @click=${(event: MouseEvent) => { event.stopPropagation(); this.toggle(item.id) }}>${icon('star', 18)}</button>` }),
      id: item.id, name: hidden ? 'Secret' : item.title, dim: !unlocked,
      mark: html`<pixel-icon .art=${appGlyph(item.art)} .hue=${categoryHue(item.category)} .locked=${!unlocked} .secret=${hidden}></pixel-icon>`,
      ...(testing && { badge: html`<playtest-star ?complete=${unlocked} title=${unlocked ? 'Playtest complete' : 'Playtest'} aria-hidden="true" style=${`--star-delay: -${index * 3.5 % 9}s`}></playtest-star>` }),
      state: `${unlocked ? 'unlocked' : 'locked'}${testing ? ', Playtest' : ''}`,
      facts: [unlocked || hidden || goal === 1 ? '' : `${count(done)}/${count(goal)}`, item.level],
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
        @keydown=${inputDispatcher.focused((e: KeyboardEvent) => {
          if (e.key !== 'ArrowDown') return
          e.preventDefault()
          this.renderRoot.querySelector<RecordList>('record-list')?.focus()
        })}
        @search-change=${(e: CustomEvent<string>) => (this.query = e.detail)}></search-field>
      <button type="button" @click=${() => this.report()}>Playtest summary</button>
      <select aria-label="Sort achievements" @change=${(e: Event) => (this.order = (e.currentTarget as HTMLSelectElement).value as Order)}>
        ${Object.entries(orders).map(([id, name]) => html`<option value=${id} ?selected=${id === this.order}>${name}</option>`)}
      </select>
    </div>`
  }
  private report(item?: Achievement) {
    this.renderRoot.querySelector<PlaytestReport>('playtest-report')?.open(this.watched.progress, item)
  }
  private checklist() {
    const { progress } = this.watched
    switch (this.group) {
      case 'all': return playtests
      case 'scenes': return playtests.filter(item =>
        !item.tags.some(tag => tag === 'sidechain' || tag === 'controller' || tag === 'pathfinder'))
      case 'todo': return playtests.filter(item => !progress.unlockedAt(item))
      case 'done': return playtests.filter(item => progress.unlockedAt(item))
      default: return playtests.filter(item => item.tags.includes(this.group))
    }
  }
  private filter(total: number) {
    return html`<div class="filter">
      <h3 role="status">${total} ${total === 1 ? 'test' : 'tests'}</h3>
      <select aria-label="Filter playtests" @change=${(e: Event) => (this.group = (e.currentTarget as HTMLSelectElement).value as Group)}>
        ${Object.entries(groups).map(([id, name]) => html`<option value=${id} ?selected=${id === this.group}>${name}</option>`)}
      </select>
    </div>`
  }
  private options(selected: string) {
    const { progress } = this.watched
    return html`<footer>
      ${this.preview ? nothing : html`<label class="sticky-toggle"><input type="checkbox" .checked=${this.stars.show}
        @change=${(event: Event) => { this.stars.show = (event.currentTarget as HTMLInputElement).checked }}/>Show Sticky Notes</label>
        ${this.undo ? html`<button type="button" @click=${() => {
          this.stars.restore(this.undo ?? [])
          this.undo = undefined
        }}>Undo Unstar All</button>` : html`<button type="button" ?disabled=${!this.stars.ids.length}
          @click=${() => { this.undo = this.stars.clear(); this.favorites = false }}>Unstar All</button>`}`}

      <label><input type="checkbox" .checked=${progress.toasts}
        @change=${(event: Event) => { progress.toasts = (event.currentTarget as HTMLInputElement).checked }}>Show toasts</label>
      <small role="status" class=${this.leaving ? 'leaving' : ''}>${this.leaving ? 'This locks every achievement again.' : 'Kept in this browser only.'}</small>
      <button type="button" ?disabled=${!selected} @click=${() => this.report(achievementById.get(selected))}>Report a problem</button>
      <button type="button" @blur=${() => (this.leaving = false)} @click=${() => {
        if (this.leaving) progress.startOver()
        this.leaving = !this.leaving
      }}>${this.leaving ? 'Lock everything' : 'Start over'}</button>
    </footer>`
  }
  /** In one column the page is below the list, out of sight. A tap goes to it.
   * The arrow keys stay in the list. */
  private readonly turnTo = async () => {
    await this.updateComplete
    const spread = this.renderRoot.querySelector('.spread'), index = spread?.querySelector('.index'), reader = spread?.querySelector('.reader')
    if (!spread || !index || !reader) return
    const top = reader.getBoundingClientRect().top
    if (top >= index.getBoundingClientRect().bottom - 1) spread.scrollTop += top - spread.getBoundingClientRect().top
  }
  protected override render() {
    const { progress } = this.watched
    const testing = this.chapter === 'Playtest'
    const found = find((testing ? this.checklist() : achievements).map(item => row(item, progress)), this.query, testing ? '' : this.chapter)
    const items = sorted(this.favorites ? found.filter(item => this.stars.ids.includes(item.id)) : found, this.order, progress)
    // Keep reading the same one while it is in the list.
    const selected = items.some(({ id }) => id === this.selected) ? this.selected : items[0]?.id ?? ''
    const unlocked = achievements.filter((item) => progress.unlockedAt(item)).length
    return html`${this.summary(unlocked)}${this.tools()}
      <divider-notebook label="Categories" .dividers=${this.dividers(unlocked)} .selected=${this.chapter}
        @change-divider=${(e: CustomEvent<string>) => (this.chapter = e.detail)}>
        <div class="spread">
          <div class="index">
            <div class="list-head">
              ${testing ? this.filter(items.length) : html`<h3 role="status">${items.length} ${noun[items.length === 1 ? 0 : 1]}</h3>`}
              ${this.preview ? nothing : html`<button type="button" class="star-filter" aria-label="Starred achievements only"
                aria-pressed=${this.favorites} title="Show starred achievements only"
                @click=${() => { this.favorites = !this.favorites }}>
                ${icon('star', 14)} Starred (${this.stars.ids.length})
              </button>`}
            </div>
            ${items.length ? html`<record-list label="Achievements" .records=${items.map((item, i) => this.record(item, i, selected))} .selected=${selected}
              @select-record=${(e: CustomEvent<string>) => (this.selected = e.detail)} @click=${this.turnTo}></record-list>`
              : html`<p class="empty">${this.favorites ? 'No starred achievements here. Turn off Starred to see all matches.' : testing ? 'No matching tests. Try All playtests or clear the search.' : 'No achievements found. Try another word, or the All tab.'}</p>`}
          </div>
          <div class="reader">${this.details(selected)}</div>
        </div>
      </divider-notebook>
      ${this.options(selected)}
      <playtest-report></playtest-report>`
  }
}
customElements.define('achievements-browser', AchievementsBrowser)
