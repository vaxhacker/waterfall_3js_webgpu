import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
/** The preview uses the same mushroom geometry and materials as the scene. */
import '@waterfallsim/studio/ui/placement/map'
import { appLibrary } from '@waterfallsim/studio/ui/app-presets'
import type { LandArea } from '@waterfallsim/studio/ui/deer-land'
import { patchPanel } from '@waterfallsim/studio/ui/placement/patches'
import { appTitles } from '@waterfallsim/studio/app/app-titles'
import type { Terrain } from '@waterfallsim/studio/scene/terrain'
import { html, nothing, type PropertyValues } from 'lit'
import type { VideoFeed } from '@waterfallsim/studio/graphics/video-monitor'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'
import type { Action } from '@waterfallsim/studio/ui/action-menu'
import type { FaceChoice } from '@waterfallsim/studio/ui/face-picker'
import type { Field } from '@waterfallsim/studio/ui/fields'
import { icon } from '@waterfallsim/studio/ui/icons'
import { InstrumentPanel } from '@waterfallsim/studio/ui/instrument-panel'
import { LastLook } from '@waterfallsim/studio/ui/last-look'
import { matchesRecipe } from '@waterfallsim/studio/ui/preset-picker'
import type { ProgramBar } from '@waterfallsim/studio/ui/program-bar'
import type { MushroomKind } from '@waterfallsim/studio/ui/shroom-shapes'
import { shroomzMark } from '@waterfallsim/studio/ui/shroomz-mark'
import { nameLimit, type SavedShrooms, shroomSnapshot, shuffleShrooms, varyShrooms } from '@waterfallsim/studio/ui/shroomz-play'
import {
  pageNames, type ShroomGroup, type ShroomLook, type ShroomPage, shroomGroups, shroomLooks, shroomPageFor, shroomPages,
  shroomsPlanted, shroomzIdle, shroomzKeys,
} from '@waterfallsim/studio/ui/shroomz-settings'
import '@waterfallsim/studio/ui/maker-mark'
import '@waterfallsim/studio/ui/program-bar'
import '@waterfallsim/studio/ui/shroom-glass'
import '@waterfallsim/studio/ui/shroom-pad'
import '@waterfallsim/studio/ui/shroom-row'
import styles from './shroomz.css'

const library = appLibrary('shroomz')
const looks: readonly FaceChoice<string>[] = Object.keys(shroomLooks).map(id => ({ id, label: id }))
const personal = (name: string) => `mine/${name}`
const sameName = (a: string, b: string) => a.toLowerCase() === b.toLowerCase()

export class ShroomzStudio extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  static override properties = {
    live: { attribute: false }, watchVideo: { attribute: false }, scene: { attribute: false }, origin: { attribute: false },
    mapping: { state: true }, zoom: { state: true }, selected: { state: true }, readTerrain: { attribute: false }, dark: { state: true }, inspect: { state: true },
    page: { state: true }, previous: { state: true }, saved: { state: true }, temporary: { state: true },
    notice: { state: true },
  }
  declare live?: Settings
  declare watchVideo?: VideoFeed | undefined
  /** Stands for the scene on screen. Another one is another object. */
  declare scene?: object | undefined
  /** That scene as it was loaded. */
  declare origin?: Settings | undefined
  declare readTerrain?: () => Terrain | undefined
  declare private mapping: boolean
  declare private selected: number
  declare private zoom: LandArea | undefined
  declare private dark: boolean
  declare private inspect: boolean
  declare private page: ShroomPage
  declare private previous: ShroomLook | undefined
  declare private saved: SavedShrooms[]
  declare private temporary: boolean
  declare private notice: string | undefined
  private readonly last = new LastLook()
  private removed: SavedShrooms | undefined

  constructor() {
    super()
    this.mapping = this.dark = this.inspect = false
    this.selected = 0
    this.page = 'Grove'
  }
  private unwatch?: () => void
  private refreshLooks = () => {
    this.saved = library.saved().map(({ name, patch }) => ({ name, look: patch as ShroomLook }))
    this.temporary = false
    this.forgetReusedName()
  }
  override connectedCallback() {
    super.connectedCallback()
    if (!this.temporary) this.refreshLooks()
    this.unwatch = library.watch(this.refreshLooks)
  }
  override disconnectedCallback() {
    this.unwatch?.()
    super.disconnectedCallback()
  }
  protected override willUpdate(changes: PropertyValues<this>) {
    super.willUpdate(changes)
    if (changes.has('settings') || changes.has('scene')) this.last.follow(this.settings, changes.has('scene'))
    if (changes.has('scene')) {
      this.previous = undefined
      this.zoom = undefined
      this.selected = 0
    }
  }
  protected override shouldUpdate(changes: PropertyValues<this>) {
    const previous = changes.get('live'), { live } = this
    if (changes.size !== 1 || !previous || !live) return super.shouldUpdate(changes)
    return shroomzKeys.some((key) => previous[key] !== live[key])
  }

  // The central mushroom of the mixed preview is instance 14, a morel.
  private get specimen() {
    const { mushroom } = this.settings
    return this.inspect && mushroom === 'Mixed grove' ? 'Morel' : mushroom
  }

  private group(name: ShroomGroup) {
    return html`<section aria-label=${name}><h3>${name}</h3>${Object.entries(shroomGroups[name]).map(([key, label]) =>
      this.liveLevel(key as Parameter, {
        name: key === 'gillCount' && this.specimen === 'Morel' ? 'Ridges' : label,
        live: this.live, idle: shroomzIdle(key as Parameter, this.settings), inPlace: true,
      }))}</section>`
  }

  /** Swap always goes back to the values before the most recent choice.
   * Turning a slider afterwards also changes what a second swap brings back. */
  private change(patch: Partial<ShroomLook>, name?: string) {
    if (matchesRecipe(this.settings, patch)) return
    this.previous = shroomSnapshot(this.settings)
    if (name) this.last.apply(name, patch, this.settings, this.origin)
    else this.last.follow(this.settings, true)
    this.tune({ ...patch })
  }

  private recipe(id: string) {
    return this.saved.find(row => personal(row.name) === id)?.look ?? shroomLooks[id]
  }

  private apply(id: string) {
    const look = this.recipe(id)
    if (!look) return
    if (!matchesRecipe(this.settings, look)) return this.change(look, id)
    // A named copy can equal a stock look. Change the picker without
    // tuning the scene or changing the previous look.
    this.last.apply(id, look, this.settings, this.origin)
    this.requestUpdate()
  }

  private forgetReusedName() {
    const removed = this.removed
    if (removed && this.saved.some(row => sameName(row.name, removed.name))) this.removed = undefined
  }

  /** Another tab can save a different look under this name before its storage
   * event arrives here. Show that one instead of changing it. */
  private replaced(name: string, seen: SavedShrooms | undefined) {
    if (this.temporary) return false
    const now = library.saved().find(row => sameName(row.name, name))
    if (!now || (seen && now.name === seen.name && matchesRecipe(now.patch as ShroomLook, seen.look))) return false
    this.refreshLooks()
    this.notice = 'This look changed. Review it and try again.'
    return true
  }

  // Keep the original session-only behavior when browser storage is blocked.
  private remember(write: () => void, fallback: SavedShrooms[]) {
    try { write() }
    catch {
      this.temporary = true
      this.saved = fallback
      this.forgetReusedName()
    }
  }

  private async save() {
    const bar = this.renderRoot.querySelector<ProgramBar>('program-bar')
    if (!bar) return
    this.notice = undefined
    const { scene, saved } = this, look = shroomSnapshot(this.settings)
    const taken = (name: string) => this.saved.some(row => sameName(row.name, name))
    const name = await bar.ask({
      label: 'Look name', placeholder: 'Name this look', limit: nameLimit,
      check: draft => ({
        action: taken(draft) ? 'Replace' : 'Save',
        problem: library.factory.some(row => sameName(row.name, draft)) ? 'A built-in look has this name.' : undefined,
      }),
    })
    if (!name || this.scene !== scene || !this.isConnected) return
    const previous = saved.find(row => sameName(row.name, name))
    if (this.replaced(name, previous)) return
    // Another tab may have renamed or deleted the one that was here. With looks
    // that last for this session only, the list differs from storage by itself.
    const gone = () => !this.temporary && !library.saved().some(row => row.name === previous?.name)
    this.remember(() => library.save(name, { patch: look }, gone() ? undefined : previous?.name),
      [{ name, look }, ...this.saved.filter(row => !sameName(row.name, name))])
    this.last.apply(personal(name), look, this.settings, this.origin)
  }

  /** Managing a saved look never writes to the live scene. */
  private async manage(event: CustomEvent<string>, selected: SavedShrooms | undefined) {
    event.stopPropagation()
    this.notice = undefined
    if (event.detail === 'restore' && this.removed) {
      const { name, look } = this.removed
      if (this.replaced(name, undefined)) return
      this.remember(() => library.save(name, { patch: look }), [this.removed, ...this.saved])
      return
    }
    if (!selected || this.replaced(selected.name, selected)) return
    if (event.detail === 'remove') {
      if (this.last.name === personal(selected.name)) this.last.follow(this.settings, true)
      this.removed = selected
      this.remember(() => library.remove(selected.name), this.saved.filter(row => row !== selected))
    } else if (event.detail === 'rename') {
      const scene = this.scene
      const name = await this.renderRoot.querySelector<ProgramBar>('program-bar')?.ask({
        label: 'Look name', value: selected.name, placeholder: selected.name, limit: nameLimit,
        check: draft => ({
          action: 'Rename',
          problem: [...this.saved, ...library.factory].some(row => row !== selected && sameName(row.name, draft))
            ? 'Another look has this name.' : undefined,
        }),
      })
      if (!name || this.scene !== scene || !this.isConnected || this.replaced(selected.name, selected) || !this.saved.includes(selected)) return
      this.remember(() => library.rename(selected.name, name),
        this.saved.map(row => row === selected ? { name, look: row.look } : row))
      this.last.apply(personal(name), selected.look, this.settings, this.origin)
    }
  }

  openSetting(key: Field) {
    this.mapping = key === 'mushroomPatches'
    if (!this.mapping) this.page = shroomPageFor(key)
  }

  private leaveInspect(event: KeyboardEvent) {
    if (!this.inspect || event.key !== 'Escape') return
    event.preventDefault()
    event.stopPropagation()
    this.inspect = false
    this.renderRoot.querySelector<HTMLButtonElement>('.views .inspect')?.focus({ preventScroll: true })
  }

  private views() {
    return html`<div role="group" aria-label="Mushroom preview" class="views">
      <button type="button" ?disabled=${!this.watchVideo} class="inspect" aria-pressed=${this.inspect}
        title="Isolate one mushroom, then drag to look around it"
        @click=${() => { this.inspect = !this.inspect }}>${icon('search', 15)} Inspect</button>
      <button type="button" ?disabled=${!this.watchVideo} class="lamp" aria-pressed=${this.dark}
        title="Darken this preview to see the glow without changing the scene"
        @click=${() => { this.dark = !this.dark }}>${icon('star', 15)} Black light</button>
    </div>`
  }

  /** The button goes away, so the number of mushrooms takes over its focus. */
  private async plant() {
    this.tune({ fungi: 32 })
    await this.updateComplete
    this.renderRoot.querySelector('.groups flow-slider')?.shadowRoot?.querySelector('input')?.focus({ preventScroll: true })
  }

  private lookPicker() {
    const s = this.settings
    const last = this.last.name
    const chosen = last && this.recipe(last)
    let matching = chosen && matchesRecipe(s, chosen) ? last : undefined
    if (!matching) {
      const mine = this.saved.find(row => matchesRecipe(s, row.look))
      matching = mine ? personal(mine.name) : looks.find(({ id }) => matchesRecipe(s, shroomLooks[id] ?? {}))?.id
    }
    const value = matching ?? last
    const selected = this.saved.find(row => personal(row.name) === value)
    const actions: Action[] = []
    if (selected) actions.push(
      { id: 'rename', label: `Rename “${selected.name}”…` },
      { id: 'remove', label: `Remove “${selected.name}”`, hint: 'Keep the scene. Restore the last removed look from this menu.' },
    )
    if (this.removed) actions.push({ id: 'restore', label: `Restore “${this.removed.name}”` })
    const options = this.saved.length ? [...looks, ...this.saved.map(({ name }) => ({ id: personal(name), label: name, group: 'My looks' }))] : looks
    return html`<program-bar label="Look" placeholder="Choose a look" .options=${options} .value=${value}
      .notice=${this.notice} .actions=${actions} @act=${(event: CustomEvent<string>) => this.manage(event, selected)}
      .note=${matching || !last ? undefined : 'edited'} @choose=${(event: CustomEvent<string>) => { this.notice = undefined; this.apply(event.detail) }}></program-bar>`
  }

  private preview() {
    const s = this.settings
    const hint = this.dark && !(this.live ?? s).bioGlow && shroomsPlanted(s) ? 'Raise Glow in Grove' : this.inspect ? 'Drag to rotate' : ''
    return html`<div class="picture">
        <shroom-glass ?inspect=${this.inspect} ?dark=${this.dark} .watchVideo=${this.watchVideo}
          @keydown=${inputDispatcher.focused(this.leaveInspect)} label=${`Live model of ${this.specimen}`}></shroom-glass>
        <header>
          <h2 aria-label=${appTitles.shroomz}>${shroomzMark}</h2>
          ${this.lookPicker()}
        </header>
        <div class="legend">
          <div class="caption">
            <strong>${this.specimen}</strong>
            ${hint ? html`<span>${hint}</span>` : nothing}
          </div>
          ${shroomsPlanted(s) ? nothing : html`<button type="button" class="plant" aria-label="Plant mushrooms" @click=${this.plant}>Plant<span> mushrooms</span></button>`}
          ${this.views()}
        </div>
      </div>`
  }

  private tools() {
    const planted = shroomsPlanted(this.settings)
    return html`<div class="tools">
      <nav aria-label="SHROOMZ controls">
        ${pageNames.map(page => html`<button type="button" aria-pressed=${this.page === page}
          @click=${() => { this.page = page }}>${page}</button>`)}
        <button type="button" data-setting="mushroomPatches" aria-label="Place"
          aria-description="Move and shape individual mushroom patches on the map." @click=${() => { this.mapping = true }}>Place</button>
      </nav>
      <div class="play" role="group" aria-label="Explore looks">
        <button type="button" class="shuffle" data-tip="Plant a new look with a fresh shape, palette and motion."
          @click=${() => this.change(shuffleShrooms())}>${icon('shuffle', 15)} Shuffle</button>
        <button type="button" ?disabled=${!planted} data-tip=${`Try a small change to the ${this.page} controls, keeping this kind.`}
          @click=${() => this.change(varyShrooms(this.settings, this.page))}>${icon('similar', 15)} Vary</button>
        <button type="button" ?disabled=${!this.previous} data-tip="Switch between the current look and the previous one."
          @click=${() => { if (this.previous) this.change(this.previous) }}>${icon('swap', 15)} Swap</button>
        <button type="button" data-tip="Name this look and keep it in the look picker on this device."
          @click=${this.save}>${icon('star', 15)} Save look</button>
      </div>
      ${this.temporary ? html`<small role="status">Storage unavailable. Your looks will last until this window closes.</small>` : nothing}
    </div>`
  }

  private controls() {
    const { page } = this
    if (page === 'Grove') return shroomPages.Grove.map(group => this.group(group))
    const [a, b] = shroomPages[page], planted = shroomsPlanted(this.settings)
    return html`${this.group(a)}${this.group(b)}
      <section class="pad" aria-label=${`${page} pad`}>
        <h3>${page} pad</h3>
        <shroom-pad .scene=${this.sliderVisit} .settings=${this.settings} .live=${this.live} .page=${page} ?inert=${!planted}></shroom-pad>
        ${planted ? nothing : html`<span>Plant or shuffle to play</span>`}
      </section>`
  }

  protected override render() {
    const terrain = this.mapping && this.readTerrain?.()
    if (terrain) return html`<article aria-label=${appTitles.shroomz} class="mapping">${patchPanel(this.settings, terrain,
      this.selected, i => { this.selected = i }, patch => this.tune(patch), () => { this.mapping = false; this.zoom = undefined }, this.scene, this.zoom, area => { this.zoom = area })}</article>`
    return html`<article aria-label=${appTitles.shroomz} data-page=${this.page}>
      ${this.preview()}
      <div class="kinds">
        <shroom-row data-setting="mushroom" .kind=${this.settings.mushroom}
          @choose=${(event: CustomEvent<MushroomKind>) => this.tune({ mushroom: event.detail })}></shroom-row>
        <div class="mark">${this.pin('mushroom', 'Kind of mushroom')}</div>
      </div>
      ${this.tools()}
      <div class="groups">${this.controls()}</div>
      <maker-mark></maker-mark>
    </article>`
  }
}
customElements.define('shroomz-studio', ShroomzStudio)
