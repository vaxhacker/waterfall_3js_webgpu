import { LitElement, html, nothing, type PropertyValues } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { repeat } from 'lit/directives/repeat.js'
import { presets } from '@waterfallsim/studio/scene/settings'
import { sceneIndex } from '@waterfallsim/studio/scene/tours'
import { tagKey } from '@waterfallsim/studio/scene/scene-search'
import { icon } from '@waterfallsim/studio/ui/icons'
import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { publicScene, readPublicScene } from '@waterfallsim/studio/scene/community-scene'
import { SharingError, type SharedScene } from '@waterfallsim/studio/scene/shared-document'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { emit } from '@waterfallsim/studio/ui/events'
import { saveJSON } from '@waterfallsim/studio/ui/json-files'
import { counted } from '@waterfallsim/studio/ui/sharing-text'
import { average, list, getScene, publish, unpublish, canRemove, count, failure, offlineMessage, totals,
  checksPublishing, PublicationError, type Card, type Detail, type Rated } from '@waterfallsim/studio/ui/community-client'
import '@waterfallsim/studio/ui/community-stars'
import '@waterfallsim/studio/ui/thumbnail'
import cards from './styles/cards.css'
import '@waterfallsim/studio/ui/manual-copy'
import form from './styles/sharing-form.css'
import styles from './styles/community-panel.css'

type Review = { scene: SharedScene; body: string; card?: Detail }

let date: Intl.DateTimeFormat | undefined
const baseIndex = (card: Card) => card.base ? sceneIndex(card.base) : -1
const suggested = (index: number) => (presets[index]?.tags ?? []).map(tagKey)
  .map(tag => tag.slice(1)).filter(tag => tag.length > 0 && tag.length <= 24).slice(0, 3)
const parseTags = (text: string) => [...new Set(text.normalize('NFKC').toLowerCase().split(/[\s,#]+/u).filter(Boolean))]

export class CommunityPanel extends LitElement {
  static override styles = [...foundation, form, cards, styles]
  static override properties = { scene: { attribute: false }, linked: {}, publishFirst: { type: Boolean } }
  declare scene: string
  declare linked: string
  declare publishFirst: boolean
  private order: 'new' | 'top' = 'new'
  private items: Card[] = []
  private more = false
  private review: Review | undefined
  private busy = ''
  private problem = ''
  private notice = ''
  private manual = ''
  private removing = false
  private entered = ''
  private tagText = ''
  private editing = false
  private query = ''
  private publicationError = ''
  private check: AbortController | undefined
  private reading: AbortController | undefined
  private sequence = 0
  private again: (() => void) | undefined
  private timer: number | undefined
  private updating = false
  private stale = false

  override connectedCallback() {
    super.connectedCallback()
    if (location.protocol === 'file:') return
    document.addEventListener('visibilitychange', this.updateTotals)
    this.timer = window.setInterval(this.updateTotals, 60_000)
  }

  // A navigation supersedes any active read. Publication and voting have
  // separate lifetimes and must still be able to save their receipts.
  private readSignal() {
    this.reading = new AbortController()
    return this.reading.signal
  }

  // One small request per visible page. Preserve list positions while
  // someone is choosing a scene and never let an old read undo a new vote.
  private updateTotals = async () => {
    if (document.hidden || this.busy || this.updating || this.problem || !this.getClientRects().length) return
    const review = this.review, card = review?.card, sequence = this.sequence
    if (review && (!card || this.editing)) return
    const library = !review && this.renderRoot.querySelector('.library')?.getBoundingClientRect()
    const visible: string[] = []
    if (library) {
      // The grid fills in row order. Stop at the first row below the viewport.
      for (const el of this.renderRoot.querySelectorAll<HTMLElement>('.entry')) {
        const row = el.getBoundingClientRect()
        if (row.top >= library.bottom) break
        if (row.bottom > library.top && el.dataset.id) visible.push(el.dataset.id)
        if (visible.length === 20) break
      }
    }
    if (!card && !visible.length) return
    this.updating = true
    this.requestUpdate()
    try {
      if (card && review) {
        const [updated] = await totals([card.id], this.readSignal())
        if (sequence !== this.sequence || review.card !== card) return
        if (!updated) {
          this.refresh()
          this.notice = 'This item is no longer available.'
          return
        }
        review.card = { ...card, ...updated }
        this.items = this.items.map(item => item.id === card.id ? { ...item, ...updated } : item)
      } else {
        const previous = this.items
        const rows = await totals(visible, this.readSignal())
        if (sequence !== this.sequence || previous !== this.items) return
        const changes = new Map(rows.map(row => [row.id, row]))
        this.items = this.items.filter(row => !visible.includes(row.id) || changes.has(row.id))
          .map(row => changes.has(row.id) ? { ...row, ...changes.get(row.id) } : row)
      }
      this.stale = false
    } catch {
      if (sequence === this.sequence) this.stale = true
    } finally {
      this.updating = false
      this.requestUpdate()
    }
  }

  private refreshButton() {
    return html`<button class="refresh" ?disabled=${this.updating || !!this.busy}
      @click=${this.updateTotals}>${this.updating ? 'Refreshing…' : 'Refresh totals'}</button>`
  }

  protected override updated(changes: PropertyValues<this>) {
    if (changes.has('scene') || changes.has('linked') || changes.has('publishFirst')) {
      if (this.linked) this.inspect(this.linked)
      else if (this.publishFirst) this.prepare()
      else this.refresh()
    }
  }
  override disconnectedCallback() {
    this.reading?.abort()
    this.check?.abort()
    window.clearInterval(this.timer)
    document.removeEventListener('visibilitychange', this.updateTotals)
    super.disconnectedCallback()
    this.sequence++
  }
  private clear() {
    this.check?.abort()
    this.publicationError = ''
    this.notice = this.manual = this.problem = ''
    this.removing = false
    this.again = undefined
  }
  private async task<T>(label: string, work: () => Promise<T>, accept: (value: T) => void) {
    const current = ++this.sequence
    this.reading?.abort()
    this.stale = false
    this.clear()
    this.busy = label
    this.requestUpdate()
    try {
      if (location.protocol === 'file:' || !navigator.onLine) throw Error()
      const value = await work()
      if (current === this.sequence) accept(value)
    } catch (error) {
      if (current !== this.sequence) return
      if (error instanceof PublicationError) {
        this.publicationError = error.message
        return
      }
      this.problem = error instanceof SharingError ? error.message : failure(error)
      this.again = () => void this.task(label, work, accept)
    } finally {
      if (current === this.sequence) {
        this.busy = ''
        this.requestUpdate()
      }
    }
  }
  private refresh(append = false) {
    this.editing = false
    this.review = undefined
    if (!append) {
      this.items = []
      this.more = false
    }
    const cursor = append ? this.items.at(-1) : undefined
    void this.task('Loading scenes…', () => list(this.order, cursor, this.readSignal()), rows => {
      const known = new Set(this.items.map(card => card.id))
      this.items = this.items.concat(rows.filter(row => !known.has(row.id)))
      this.more = rows.length === 20 && this.items.at(-1)?.id !== cursor?.id
    })
  }
  private prepare() {
    this.entered = ''
    this.review = undefined
    this.editing = false
    void this.task('Preparing your scene…', async () => {
      let body: string
      try { body = await publicScene(this.scene) }
      catch { throw new SharingError('This scene cannot fit in a public link. Use Save JSON instead.') }
      return { body, scene: await readPublicScene(body) }
    }, review => {
      this.review = review
      this.tagText = suggested(review.scene.index).join(' ')
    })
  }
  private inspect(id: string) {
    this.editing = false
    this.review = undefined
    void this.task('Opening the preview…', async () => {
      const signal = this.readSignal()
      const { body, ...card } = await getScene(id, signal)
      signal.throwIfAborted()
      return { card, body, scene: await readPublicScene(body) }
    }, review => { this.review = review })
  }
  private submit(review: Review) {
    void this.task(review.card ? 'Saving changes…' : 'Publishing…', () => {
      const title = this.entered.trim() || 'Shared waterfall'
      const tags = parseTags(this.tagText)
      if (tags.length > 5 || tags.some(tag => !/^[\p{L}\p{N}][\p{L}\p{N}\p{M}-]{0,23}$/u.test(tag)))
        throw new PublicationError('Use up to five tags of 24 characters each. Use letters, numbers or hyphens.')
      this.check = new AbortController()
      return publish(title, tags, review.body, this.renderRoot.querySelector<HTMLElement>('.challenge'), this.check.signal, review.card)
    }, card => {
      this.editing = false
      this.review = { ...review, card }
      if (review.card) this.items = this.items.map(item => item.id === card.id ? card : item)
      else if (this.items.length) this.items = [card, ...this.items.filter(item => item.id !== card.id)]
      this.notice = review.card ? 'Changes saved.' : 'Published anonymously.'
    })
  }
  private copy(id: string) {
    const url = new URL(location.pathname, location.origin)
    url.hash = 'community=' + id
    const current = this.sequence
    this.clear()
    void (async () => {
      try {
        await navigator.clipboard.writeText(url.href)
        if (current === this.sequence) this.notice = 'Scene link copied.'
      } catch {
        if (current === this.sequence) this.manual = url.href
      }
      this.requestUpdate()
    })()
  }
  private withdraw(id: string) {
    void this.task('Removing…', () => unpublish(id), () => {
      this.refresh()
      this.notice = 'Removed from Community. Saved copies stay on their devices.'
    })
  }
  private rated = ({ detail }: CustomEvent<Rated>) => {
    this.items = this.items.map(item => item.id === detail.id ? { ...item, ...detail } : item)
    if (this.review?.card?.id === detail.id) this.review.card = { ...this.review.card, ...detail }
    this.notice = ''
    this.requestUpdate()
  }
  private stars(card: Card, compact = false) {
    return html`<community-stars ?compact=${compact} .sceneId=${card.id} .sceneTitle=${card.title}
      @community-rated=${this.rated}></community-stars>`
  }
  private tags(card: Card) {
    const tags = (card.tags || '').split(' ').filter(Boolean)
    return tags.length ? html`<div class="tags">${tags.map(tag => html`
      <button class="tag" aria-pressed=${this.query === '#' + tag} @click=${() => {
        this.query = this.query === '#' + tag ? '' : '#' + tag
        if (this.review && !this.items.length) this.refresh()
        else this.review = undefined
        this.requestUpdate()
      }}>#${tag}</button>`)}</div>` : nothing
  }
  private posted(card: Card) {
    date ??= new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
    const when = new Date(card.created_ms)
    return html`<time datetime=${when.toISOString()} title=${when.toLocaleString()}>Posted ${date.format(when)}</time>`
  }
  private counts(card: Card) {
    return html`<span>${counted(card.uses, 'use')} · ${counted(card.downloads, 'download')}</span>`
  }
  private tile(card: Card, mine: boolean) {
    const index = baseIndex(card)
    return html`<article class="tile" data-id=${card.id} aria-label=${card.title}>
      <button class="entry card" data-id=${card.id} ?disabled=${!!this.busy}
        aria-pressed=${this.review?.card?.id === card.id} @click=${() => this.inspect(card.id)}>
        ${index >= 0 ? html`<scene-thumb class="picture" .index=${index}></scene-thumb>` : icon('gallery', 26)}
        ${mine ? html`<span class="mine">Published here</span>` : nothing}
        <span class="caption"><strong>${card.title}</strong><small>${this.posted(card)}</small></span>
      </button>
      ${this.stars(card, true)}
      <div class="numbers"><b class="score">${average(card)}</b>${this.counts(card)}</div>
      ${this.tags(card)}
    </article>`
  }
  private library() {
    if (!this.items.length && !this.busy && !this.problem) {
      const index = sceneIndex(JSON.parse(this.scene).preset)
      return html`<div class="welcome">
        ${index >= 0 ? html`<scene-thumb priority .index=${index}></scene-thumb>
          <p class="about">Current base · ${presets[index]?.name}</p>` : nothing}
        <h3>No shared scenes yet.</h3>
        <p>Save your scene on this device or share a copy for others to use and rate.</p>
        ${this.saveActions()}
        <button class="reload" @click=${() => this.refresh()}>Check again</button>
      </div>`
    }
    const query = this.query.trim().toLowerCase()
    const words = query.split(/\s+/)
    const visible = !query ? this.items : this.items.filter(card => words.every(word =>
      word.startsWith('#') ? (card.tags || '').split(' ').some(tag => tag.startsWith(word.slice(1)))
        : [card.title, card.base, card.tags].some(text => text?.toLowerCase().includes(word))))
    return html`<div class="catalog">
      <div class="filters">
        ${(['new', 'top'] as const).map(order => html`<button ?disabled=${!!this.busy} aria-pressed=${this.order === order}
          @click=${() => { this.order = order; this.refresh() }}>${order === 'new' ? 'Newest' : 'Top rated'}</button>`)}
        <label class="search">${icon('search', 16)}<input type="search" placeholder="Names or #tags" aria-label="Filter loaded scenes"
          .value=${this.query} @input=${(event: Event) => { this.query = (event.target as HTMLInputElement).value; this.requestUpdate() }}></label>
        ${!this.review && this.items.length ? this.refreshButton() : nothing}
      </div>
      <div class="library">
        ${visible.length ? html`<div class="grid">${repeat(visible, card => card.id, card => {
          // A vote replaces just its own card. Receipts may also change in another tab.
          const mine = canRemove(card.id)
          const tag = this.query.startsWith('#') ? this.query : ''
          return guard([card, mine, !!this.busy, this.review?.card?.id === card.id, tag], () => this.tile(card, mine))
        })}</div>`
          : !this.busy && !this.problem ? html`<p>No matches in the loaded scenes.</p>` : nothing}
        ${this.more ? html`<div class="buttons"><button ?disabled=${!!this.busy} @click=${() => this.refresh(true)}>Load more</button></div>` : nothing}
      </div>
      ${visible.length ? html`<p class="about footer">Pictures show the base scenes. Tap a star to rate anonymously, or tap it again to clear.</p>` : nothing}
    </div>`
  }
  private editor(review: Review) {
    const changed = () => { this.publicationError = ''; this.requestUpdate() }
    return html`<label>Scene title
        <input type="text" maxlength="80" ?disabled=${!!this.busy} placeholder="Shared waterfall"
          .value=${this.entered} @input=${(e: Event) => { this.entered = (e.target as HTMLInputElement).value; changed() }}>
      </label>
      <label>Tags
        <input type="text" maxlength="128" ?disabled=${!!this.busy} placeholder="forest, mist, sunset"
          .value=${this.tagText} @input=${(e: Event) => { this.tagText = (e.target as HTMLInputElement).value; changed() }}>
        <small>Up to five tags, separated by spaces or commas.</small>
      </label>
      ${this.publicationError ? html`<p role="alert">${this.publicationError}</p>` : nothing}
      <p class="about">Anyone in this library can use and save the scene. Leave out personal details.
        This browser keeps the receipt to edit or remove it.</p>
      ${checksPublishing ? html`<p class="about">Publishing sends your IP address and browser details to Cloudflare for a bot check.</p>
        <div class="challenge"></div>` : nothing}
      <div class="buttons">
        ${review.card ? html`<button ?disabled=${!!this.busy} @click=${() => {
          this.editing = false; this.clear(); this.requestUpdate()
        }}>Cancel</button>` : nothing}
        <button class="primary" ?disabled=${!!this.busy} @click=${() => this.submit(review)}>
          ${review.card ? 'Save changes' : 'Publish anonymously'}</button>
      </div>`
  }
  private detail(review: Review) {
    const { scene, card } = review
    return html`<aside>
      <div class="navigation">
        <button @click=${() => { this.query = ''; this.refresh() }}>${icon('left', 15)}All scenes</button>
        <button @click=${() => emit(this, 'keep-mine', null)}>Keep mine</button>
      </div>
      <scene-thumb priority .index=${scene.index}></scene-thumb>
      <p class="about">Base scene · ${presets[scene.index]?.name}${scene.flashes ? html` · <b>Flashes</b>` : nothing}</p>
      ${!card || this.editing ? this.editor(review) : html`
        <div class="heading"><h3>${card.title}</h3>${this.posted(card)}</div>
        <div aria-label="Community totals" class="summary">
          <b class="score">${average(card)}</b>${this.counts(card)}
        </div>
        ${this.stars(card)}
        ${this.tags(card)}
        <div class="buttons">
          <button class="primary" ?disabled=${!!this.busy} @click=${() =>
            emit(this, 'use-community', { id: card.id, scene: scene.json, title: card.title })}>Use scene</button>
          <button @click=${() => {
            saveJSON(scene.json, 'community')
            void count(card.id, 'download').then(next => {
              if (next && this.review === review && review.card) {
                review.card = { ...review.card, ...next }
                this.items = this.items.map(item => item.id === card.id ? { ...item, ...next } : item)
                this.requestUpdate()
              }
            })
            this.notice = 'JSON saved. Open it in Waterfall to use it offline.'
            this.requestUpdate()
          }}>Save JSON</button>
          <button @click=${() => this.copy(card.id)}>Copy scene link</button>
        </div>
        ${this.manual ? html`<manual-copy .text=${this.manual}></manual-copy>` : nothing}
        <div class="navigation"><span>Waterfall ${card.app_version}</span>${this.refreshButton()}</div>
        ${canRemove(card.id) ? html`<div class="buttons">
          ${this.removing ? html`<p>Remove from Community? Downloaded copies stay saved.</p>
            <button @click=${() => { this.removing = false; this.requestUpdate() }}>Cancel</button>
            <button @click=${() => this.withdraw(card.id)}>Confirm removal</button>`
            : html`<button @click=${() => {
              this.entered = card.title
              this.tagText = card.tags || ''
              this.editing = true
              this.clear()
              this.requestUpdate()
            }}>Edit title and tags</button>
            <button ?disabled=${!!this.busy} @click=${() => { this.removing = true; this.requestUpdate() }}>Unpublish</button>`}
        </div>` : nothing}
      `}
    </aside>`
  }
  private saveActions() {
    return html`<div class="save">
      <button @click=${() => {
        saveJSON(this.scene)
        emit(this, 'scene-export', this.scene)
        this.notice = 'JSON saved on this device.'
        this.requestUpdate()
      }}>Save JSON</button>
      ${this.problem ? nothing : html`<button class="primary" ?disabled=${!!this.busy} @click=${this.prepare}>Publish to Community</button>`}
    </div>`
  }
  private toolbar() {
    return html`<div class="bar">
      <h2>${icon('gallery', 21)}Scene library</h2>
        <button @click=${() => emit(this, 'show-builtins', null)}>Built-in</button>
        <button aria-pressed="true" @click=${() => this.refresh()}>Community</button>
      ${!this.review && location.protocol !== 'file:' && (this.items.length || this.problem) ? this.saveActions() : nothing}
      <button class="square" aria-label="Close scene library" @click=${() => emit(this, 'keep-mine', null)}>${icon('close', 18)}</button>
    </div>`
  }
  protected override render() {
    const offline = location.protocol === 'file:'
    const showList = !this.review || this.items.length > 0
    return html`<div class="backdrop" @click=${() => emit(this, 'keep-mine', null)}></div>
      <section class="glass" aria-label="Community scenes"
        @keydown=${inputDispatcher.focused((event: KeyboardEvent) => {
          if (event.key !== 'Escape') event.stopPropagation()
        })}>
        ${this.toolbar()}
        ${offline ? html`<p class="message" role="status">${offlineMessage}</p>` : html`
          ${this.busy || this.problem || this.notice ? html`<p class="message" role="status">${this.busy || this.problem || this.notice}</p>` : nothing}
          ${this.problem ? html`<div class="buttons">
            <button @click=${this.again}>Retry</button>
            ${this.review || this.linked || this.publishFirst ? html`<button @click=${() => this.refresh()}>Browse scenes</button>` : nothing}
            <button @click=${() => emit(this, 'keep-mine', null)}>Back to simulator</button>
          </div>` : nothing}
          ${this.stale ? html`<p class="message" role="status">Couldn’t refresh. Showing the last available community totals.</p>` : nothing}
          <div class="layout" ?data-detail=${!!this.review} ?data-list=${showList}>
            ${showList && (!this.problem || this.items.length) ? this.library() : nothing}
            ${this.review ? this.detail(this.review) : nothing}
          </div>
        `}
      </section>`
  }
}
customElements.define('community-panel', CommunityPanel)
