import { html, LitElement, nothing, type PropertyValues } from 'lit'
import { ifDefined } from 'lit/directives/if-defined.js'
import { anySolo, type MeterId } from '../sim/mixer'
import type { Settings } from '../sim/settings'
import { toggleTag } from '../sim/library-search'
import { appBus, appIcon, sceneActivity, sourceStatus } from './app-activity'
import { type AppFolder, appDirectory, appFolders, type AppId, type AppPart, appPlace, findApps, folderApps, savedApps } from './app-directory'
import { appNotes } from './app-notes'
import type { ScopeReader } from '../gpu/color-scope'
import { emit } from './events'
import { foundation } from './foundation'
import { icon } from './icons'
import './kolors-mark'
import { favoriteButton, loadStars, toggleStar } from './library-controls'
import { type MenuAudio, menuMeter, MenuMeters } from './menu-meters'
import meterStyles from './styles/menu-meters.css'
import styles from './styles/app-finder.css'
import looks from './styles/app-menu-looks.css'
import './suno-mark'

/** What the menu shows beside its folders: one app, or everything in a folder. */
export type AppLook = { readonly app: AppId } | { readonly folder: AppFolder; readonly part?: AppPart | undefined }

type Row = { key: string; level: number; folder: AppFolder; part?: AppPart | undefined; app?: AppId }

const storageKey = 'waterfallsim.app-stars.v1'
/** Shown until the first star. */
const starters: readonly AppId[] = ['designer', 'boulder', 'forecast', 'orbit', 'color', 'agate', 'mixer', 'timeline']
/** The rows there are with the fullest folder open. */
const most = appFolders.length + Math.max(...appFolders.map(({ parts }) =>
  (parts[0]!.label ? parts.length : 0) + Math.max(...parts.map(({ ids }) => ids.length))))
const folderKey = (folder: AppFolder, part?: AppPart) =>
  ['folder', appFolders.indexOf(folder), part ? folder.parts.indexOf(part) : ''].join('-')
const lookKey = (look?: AppLook) => !look ? '' : 'app' in look ? 'app-' + look.app : folderKey(look.folder, look.part)

/** Favorites, folders that unfold in place, and a search over both. It keeps
 * the pointer and the arrow keys on one row and reports it as `app-look`. */
export class AppFinder extends LitElement {
  static override properties = {
    settings: { attribute: false },
    audio: { attribute: false },
    scope: { attribute: false },
    opened: { attribute: false },
    look: { attribute: false },
    at: { state: true },
    folder: { state: true },
    inner: { state: true },
    query: { state: true },
    stars: { state: true },
    every: { state: true },
  }
  static override styles = [...foundation, meterStyles, styles, looks]
  declare settings?: Settings
  declare audio?: MenuAudio
  declare scope?: ScopeReader
  /** The apps with an open window. */
  declare opened?: ReadonlySet<AppId>
  /** What the preview shows now. */
  declare look?: AppLook
  declare private at: string
  declare private folder: AppFolder | undefined
  /** The one open part of that folder. */
  declare private inner: AppPart | undefined
  declare private query: string
  declare private stars: ReadonlySet<AppId>
  /** More favorites than fit in two rows are shown when asked for. */
  declare private every: boolean
  private delay = 0
  /** Room for favorites, kept until the menu closes, so taking the first star does not move the folders. */
  private room = 0
  private pointer = ''
  private readonly low = matchMedia('(max-height: 800px)')
  private readonly size = new ResizeObserver(() => this.fit())

  constructor() {
    super()
    new MenuMeters(this, () => this.audio)
    this.at = ''
    this.query = ''
    this.every = false
    this.stars = loadStars(storageKey, savedApps)
  }
  override connectedCallback() {
    super.connectedCallback()
    this.low.addEventListener('change', this.resized)
    // Open where the last visit ended.
    this.locate()
  }
  override disconnectedCallback() {
    clearTimeout(this.delay)
    this.low.removeEventListener('change', this.resized)
    this.size.disconnect()
    super.disconnectedCallback()
  }
  protected override shouldUpdate(changes: PropertyValues) {
    if (changes.size !== 1 || !changes.has('settings')) return true
    const before = changes.get('settings') as Settings | undefined
    if (!before || !this.settings) return true
    // A changing level belongs to the small meter. Keep the search cursor
    // untouched when the set of enabled apps is stable.
    const solo = [anySolo(before), anySolo(this.settings)] as const
    return appFolders.some((folder) => folderApps(folder).some((id) => {
      const bus = appBus(id)
      return bus ? sourceStatus(before, bus, solo[0], id) !== sourceStatus(this.settings, bus, solo[1], id)
        : sceneActivity(id, before) !== sceneActivity(id, this.settings)
    }))
  }
  protected override firstUpdated() {
    this.reveal()
  }
  protected override updated(changes: PropertyValues) {
    if (!changes.has('query')) return
    this.size.disconnect()
    for (const el of this.renderRoot.querySelectorAll('.tree, .pins')) this.size.observe(el)
  }
  /** Two rows of favorites, or one in a low window. */
  private get places() {
    return this.low.matches ? 4 : 8
  }
  private resized = () => {
    this.room = 0
    this.requestUpdate()
  }
  /** Rows just low enough that the fullest folder opens without scrolling.
   * They stay the same for every folder, so nothing moves under the pointer. */
  private fit() {
    const tree = this.renderRoot.querySelector<HTMLElement>('.tree')
    if (!tree || this.query.trim() || this.every) return
    const across = (el: Element, ...sides: ('paddingTop' | 'paddingBottom' | 'marginTop' | 'marginBottom')[]) => {
      const style = getComputedStyle(el)
      return sides.reduce((sum, side) => sum + parseFloat(style[side]), 0)
    }
    let room = tree.clientHeight - across(tree, 'paddingTop', 'paddingBottom')
    for (const el of tree.children as HTMLCollectionOf<HTMLElement>)
      room -= el.id === 'choices' ? across(el, 'paddingTop', 'paddingBottom') : el.offsetHeight + across(el, 'marginTop', 'marginBottom')
    this.style.setProperty('--fit', `${Math.max(18, Math.floor(room / most))}px`)
  }
  private get input() {
    return this.renderRoot.querySelector('input')!
  }
  override focus(options?: FocusOptions) {
    this.input.focus(options)
  }
  /** Unfold the way to what the preview shows, and mark it. */
  private locate() {
    const { look } = this
    if (!look) return
    const { folder, part } = 'app' in look ? appPlace(look.app) : look
    this.folder = folder
    this.inner = part ?? folder.parts[0]
    this.at = lookKey(look)
  }
  /** Every row on show, from top to bottom. */
  private rows(): Row[] {
    const row = (app: AppId, level: number): Row => ({ key: 'app-' + app, level, app, ...appPlace(app) })
    if (this.query.trim()) return findApps(this.query).ids.map((id) => row(id, 1))
    return appFolders.flatMap((folder): Row[] => [
      { key: folderKey(folder), level: 1, folder },
      ...(folder !== this.folder ? [] : folder.parts.flatMap((part): Row[] => [
        ...(part.label ? [{ key: folderKey(folder, part), level: 2, folder, part }] : []),
        ...(part.label && part !== this.inner ? [] : part.ids.map((id) => row(id, part.label ? 3 : 2))),
      ])),
    ])
  }
  private unfolded({ folder, part }: Row) {
    return folder === this.folder && (!part || part === this.inner)
  }
  private point(row: Row | undefined, wait = 0) {
    clearTimeout(this.delay)
    this.at = row?.key ?? ''
    // Nothing matches: an empty frame says so better than the last app.
    const look: AppLook | undefined = !row ? undefined : row.app ? { app: row.app } : { folder: row.folder, part: row.part }
    this.delay = window.setTimeout(() => emit(this, 'app-look', look), wait)
  }
  /** The pointer left the rows for the preview. Rows it crossed on the way do not count. */
  settle() {
    const shown = this.rows().find(({ key }) => key === lookKey(this.look))
    // A new search may still be on its way to its first preview.
    if (!shown && this.query.trim()) return
    clearTimeout(this.delay)
    // A favorite can be on show while its folder is closed.
    this.at = lookKey(this.look)
  }
  /** Undo one step. False when there is nothing left to undo. */
  back() {
    if (!this.query) return false
    this.search('')
    return true
  }
  toggleKeyword(label: string) {
    this.search(toggleTag(this.query, label))
  }
  private search(query: string) {
    this.query = query
    emit(this, 'app-query', query)
    const [first] = this.rows()
    if (query.trim() && first) this.point(first, 135)
    else if (query.trim()) this.point(undefined)
    else {
      // Leave the app that was found in sight, in the folder where it lives.
      clearTimeout(this.delay)
      if (this.look) this.locate()
      else this.point(this.rows()[0])
    }
    void this.updateComplete.then(() => query ? this.renderRoot.querySelector('.tree')?.scrollTo(0, 0) : this.reveal())
  }
  private reveal() {
    this.renderRoot.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' })
  }
  private unfold(row: Row, open = !this.unfolded(row)) {
    if (row.part) this.inner = open ? row.part : undefined
    else {
      this.folder = open ? row.folder : undefined
      this.inner = open ? row.folder.parts[0] : undefined
    }
    this.point(row)
    void this.updateComplete.then(() => {
      // Show what came out of the folder, but never at the cost of the folder.
      const all = [...this.renderRoot.querySelectorAll<HTMLElement>('.row')]
      const rows = this.rows()
      const start = rows.findIndex(({ key }) => key === row.key)
      let end = start
      while (rows[end + 1] && rows[end + 1]!.level > row.level) end++
      all[end]?.scrollIntoView({ block: 'nearest' })
      all[start]?.scrollIntoView({ block: 'nearest' })
    })
  }
  private open(id: AppId) {
    clearTimeout(this.delay)
    emit(this, 'open-app', id)
  }
  private act(row: Row) {
    if (row.app) this.open(row.app)
    else this.unfold(row)
  }
  private star(id: AppId) {
    this.stars = toggleStar(storageKey, this.stars, id, savedApps)
  }
  private key(e: KeyboardEvent) {
    if (e.isComposing) return
    const rows = this.rows()
    const position = rows.findIndex(({ key }) => key === this.at)
    const row = rows[position]
    const take = () => e.preventDefault()
    if (e.altKey && e.key.toLowerCase() === 's') {
      take()
      if (!e.repeat && row?.app) this.star(row.app)
      return
    }
    if (e.altKey || e.ctrlKey || e.metaKey) return
    if (e.key === 'Enter') {
      take()
      if (row && !e.repeat) this.act(row)
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      take()
      const up = e.key === 'ArrowUp'
      const next = position < 0 ? (up ? rows.length - 1 : 0) : (position + (up ? -1 : 1) + rows.length) % rows.length
      this.point(rows[next], 135)
      void this.updateComplete.then(() => this.reveal())
    } else if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && !this.query && row) {
      // With words in the field these two keep moving its text cursor.
      take()
      const right = e.key === 'ArrowRight'
      if (!row.app && this.unfolded(row) !== right) this.unfold(row, right)
      else if (right) {
        if (!row.app) this.point(rows[position + 1], 135)
      } else this.point(rows.slice(0, position).findLast(({ level }) => level < row.level) ?? row, 135)
      void this.updateComplete.then(() => this.reveal())
    }
  }
  private hover(e: PointerEvent, row: Row) {
    // A row that slides under a resting pointer must not take the cursor.
    const place = `${e.screenX} ${e.screenY}`
    if (e.pointerType === 'touch' || place === this.pointer) return
    this.pointer = place
    if (this.at !== row.key) this.point(row, 135)
  }
  private activity(id: AppId): { bus: MeterId | undefined; on: boolean; detail: string } {
    const bus = appBus(id)
    const reason = bus ? sourceStatus(this.settings, bus, undefined, id) : ''
    const effect = sceneActivity(id, this.settings)
    // The mixer has no source of its own. It is on while sound plays.
    const on = id === 'mixer' ? !!this.audio : bus ? !!this.settings && !reason : !!effect
    const detail = bus ? reason || (this.audio ? 'Dry stereo levels.' : id === 'mixer' ? 'Sound is off.' : 'Source enabled. Playback off.')
      : effect ? effect + ' active.' : ''
    return { bus, on, detail }
  }
  private name(id: AppId) {
    return id === 'suno' ? html`<suno-mark></suno-mark>`
      : id === 'color' ? html`<kolors-mark .scope=${this.scope}></kolors-mark>`
      : html`<span class="name">${appDirectory[id].title}</span>`
  }
  private appRow(row: Row, id: AppId) {
    const { title } = appDirectory[id]
    const { bus, on, detail } = this.activity(id)
    const shown = !!this.opened?.has(id)
    const active = this.at === row.key
    const saved = this.stars.has(id)
    const flat = !!this.query.trim()
    return html`<div class="entry" role="none" @pointermove=${(e: PointerEvent) => this.hover(e, row)}>
      <div class="row app" role=${flat ? 'option' : 'treeitem'} id=${row.key} data-app=${id}
        aria-level=${ifDefined(flat ? undefined : row.level)} aria-selected=${active} ?data-on=${on} ?data-shown=${shown}
        aria-label=${title}
        aria-description=${[shown ? `Bring ${title} forward.` : `Open ${title}.`, detail, appNotes[id].use, saved ? 'Saved in favorites.' : ''].filter(Boolean).join(' ')}
        style=${'--hue:' + row.folder.tint} @click=${() => this.act(row)}>
        ${appIcon(id)}${this.name(id)}
        <small aria-hidden="true">${flat ? [row.folder.label, row.part?.label].filter(Boolean).join(' › ') : appNotes[id].hint}</small>
        ${bus && on ? menuMeter(bus) : nothing}
        ${shown ? html`<i title="Open" aria-label="Open"></i>` : nothing}
      </div>
      ${favoriteButton(title, saved, () => this.star(id), active ? 0 : -1)}
    </div>`
  }
  private folderRow(row: Row) {
    const { folder, part } = row
    const ids = part?.ids ?? folderApps(folder)
    // Most scenes have something on in every folder. Only sound earns the light.
    const sounding = !!this.audio && ids.some((id) => id !== 'mixer' && appBus(id) && this.activity(id).on)
    return html`<div class=${part ? 'row part' : 'row folder'} role="treeitem" id=${row.key}
      aria-level=${row.level} aria-expanded=${this.unfolded(row)} aria-selected=${this.at === row.key}
      aria-label=${(part ?? folder).label} aria-description=${`${ids.length} apps.${sounding ? ' Some make sound now.' : ''}`}
      style=${'--hue:' + folder.tint} @pointermove=${(e: PointerEvent) => this.hover(e, row)} @click=${() => this.act(row)}>
      ${part ? nothing : appIcon(folder.mark)}
      <span class="name">${(part ?? folder).label}</span>
      ${sounding ? html`<b class="lit"></b>` : nothing}
      <small aria-hidden="true">${ids.length}</small>
    </div>`
  }
  private pins() {
    const { places } = this
    const all = this.stars.size ? [...this.stars] : starters.slice(0, places)
    const long = all.length > places
    const ids = long && !this.every ? all.slice(0, places - 1) : all
    const used = Math.min(places, ids.length + (long ? 1 : 0))
    this.room = Math.max(this.room, Math.ceil(used / 4) * 4)
    return html`<h3 class="bar">${this.stars.size ? 'Favorites' : 'Start here'}</h3>
      <div class="pins" role="group" aria-label=${this.stars.size ? 'Favorites' : 'Start here'}>
        ${ids.map((id) => html`<button type="button" class="pin" data-pin=${id} style=${'--hue:' + appPlace(id).folder.tint}
          aria-label=${'Open ' + appDirectory[id].title} aria-description=${appNotes[id].hint}
          @pointermove=${(e: PointerEvent) => this.hover(e, { key: 'app-' + id, level: 1, app: id, ...appPlace(id) })}
          @click=${() => this.open(id)}>${appIcon(id, 22)}<span>${appDirectory[id].title}</span></button>`)}
        ${long ? html`<button type="button" class="pin" data-more aria-expanded=${this.every} aria-label=${this.every ? 'Fewer favorites' : 'All favorites'}
          @click=${() => { this.every = !this.every }}><b>${this.every ? '−' : '+' + (all.length - ids.length)}</b><span>${this.every ? 'Fewer' : 'More'}</span></button>` : nothing}
        ${Array.from({ length: this.room - used }, () => html`<div class="pin room" aria-hidden="true"></div>`)}
      </div>`
  }
  protected override render() {
    const rows = this.rows()
    const active = rows.some(({ key }) => key === this.at) ? this.at : undefined
    const flat = !!this.query.trim()
    return html`<label class="find" data-no-tips>
        ${icon('search', 18)}
        <input type="search" role="combobox" aria-label="Find an app" placeholder="Search apps"
          autocomplete="off" spellcheck="false" .value=${this.query}
          aria-autocomplete="list" aria-expanded="true" aria-haspopup=${flat ? 'listbox' : 'tree'} aria-controls="choices"
          aria-description="Search by name or keyword. Up and down preview, right and left open and close a folder, Enter opens and Alt+S stars an app."
          aria-keyshortcuts="Alt+S" aria-activedescendant=${ifDefined(active)}
          @keydown=${this.key} @input=${() => this.search(this.input.value)}>
        ${flat ? html`<small aria-live="polite">${rows.length} ${rows.length === 1 ? 'app' : 'apps'}</small>` : nothing}
      </label>
      <div class="tree" data-no-tips @mousedown=${(e: MouseEvent) => e.preventDefault()}>
        ${flat ? nothing : this.pins()}
        <h3 class="bar">${flat ? 'Found' : 'All apps'}</h3>
        <div id="choices" role=${flat ? 'listbox' : 'tree'} aria-label=${flat ? 'Matching apps' : 'App folders'}>
          ${rows.map((row) => row.app ? this.appRow(row, row.app) : this.folderRow(row))}
        </div>
        ${rows.length ? nothing : html`<p role="status">No matching apps</p>`}
      </div>`
  }
}
customElements.define('app-finder', AppFinder)
