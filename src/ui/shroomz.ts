/** The preview uses the same mushroom geometry and materials as the scene. */
import './placement/map'
import type { LandArea } from './deer-land'
import { patchPanel } from './placement/patches'
import type { Terrain } from '../sim/terrain'
import { html, nothing, type PropertyValues } from 'lit'
import type { VideoFeed } from '../gpu/video-monitor'
import type { Parameter, Settings } from '../sim/settings'
import type { Action } from './action-menu'
import type { FaceChoice } from './face-picker'
import type { Field } from './fields'
import { icon } from './icons'
import { InstrumentPanel } from './instrument-panel'
import { LastLook } from './last-look'
import { matchesRecipe } from './preset-picker'
import type { ProgramBar } from './program-bar'
import type { MushroomKind } from './shroom-shapes'
import { shroomzMark } from './shroomz-mark'
import { blendShrooms, nameLimit, type SavedShrooms, savedShrooms, shroomSnapshot, shuffleShrooms, storeShrooms, varyShrooms } from './shroomz-play'
import {
  pageNames, type ShroomGroup, type ShroomLook, type ShroomPage, shroomGroups, shroomLooks, shroomPageFor, shroomPages,
  shroomsPlanted, shroomzIdle, shroomzKeys,
} from './shroomz-settings'
import './maker-mark'
import './program-bar'
import './shroom-glass'
import './shroom-pad'
import './shroom-row'
import styles from './styles/shroomz.css'

const looks: readonly FaceChoice<string>[] = Object.keys(shroomLooks).map(id => ({ id, label: id }))
const personal = (name: string) => `mine/${name}`
const sameName = (a: string, b: string) => a.toLowerCase() === b.toLowerCase()

export class ShroomzStudio extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  static override properties = {
    live: { attribute: false }, watchVideo: { attribute: false }, scene: { attribute: false }, origin: { attribute: false },
    mapping: { state: true }, zoom: { state: true }, selected: { state: true }, readTerrain: { attribute: false }, dark: { state: true }, inspect: { state: true },
    page: { state: true }, previous: { state: true }, blend: { state: true }, saved: { state: true }, temporary: { state: true },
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
  declare private blend: { from: ShroomLook, to: ShroomLook, at: number, result: ShroomLook } | undefined
  declare private saved: SavedShrooms[]
  declare private temporary: boolean
  private readonly last = new LastLook()
  private removed: SavedShrooms | undefined

  constructor() {
    super()
    this.mapping = this.dark = this.inspect = false
    this.selected = 0
    this.page = 'Grove'
    this.saved = savedShrooms()
  }
  protected override willUpdate(changes: PropertyValues<this>) {
    super.willUpdate(changes)
    if (changes.has('settings') || changes.has('scene')) this.last.follow(this.settings, changes.has('scene'))
    if (changes.has('scene')) {
      this.previous = undefined
      this.zoom = undefined
      this.selected = 0
    }
    // A direct edit or undo becomes the new right end. Never pick up Live modulation.
    if (this.blend && (!this.previous || (changes.has('settings') && !matchesRecipe(this.settings, this.blend.result)))) this.blend = undefined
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
    this.blend = undefined
    this.previous = shroomSnapshot(this.settings)
    if (name) this.last.apply(name, patch, this.settings, this.origin)
    else this.last.follow(this.settings, true)
    this.tune({ ...patch })
  }

  private mix(event: Event) {
    if (!this.previous) return
    const from = this.blend?.from ?? this.previous
    const to = this.blend?.to ?? shroomSnapshot(this.settings)
    const at = (event.currentTarget as HTMLInputElement).valueAsNumber
    const result = blendShrooms(from, to, at)
    this.blend = { from, to, at, result }
    this.previous = matchesRecipe(result, from) ? to : from
    if (!matchesRecipe(this.settings, result)) {
      this.tune({ ...result })
    }
  }

  private recipe(id: string) {
    return this.saved.find(row => personal(row.name) === id)?.look ?? shroomLooks[id]
  }

  private apply(id: string) {
    const look = this.recipe(id)
    if (!look) return
    if (!matchesRecipe(this.settings, look)) return this.change(look, id)
    // A named copy can equal a stock look. Change the picker without
    // tuning the scene or replacing either end of Blend.
    this.last.apply(id, look, this.settings, this.origin)
    this.requestUpdate()
  }

  private remember(rows: SavedShrooms[]) {
    this.saved = rows
    this.temporary = !storeShrooms(rows)
    const removed = this.removed
    if (removed && rows.some(row => sameName(row.name, removed.name))) this.removed = undefined
  }

  private async save() {
    const bar = this.renderRoot.querySelector<ProgramBar>('program-bar')
    if (!bar) return
    const scene = this.scene, look = shroomSnapshot(this.settings)
    const taken = (name: string) => this.saved.some(row => sameName(row.name, name))
    const name = await bar.ask({
      label: 'Look name', placeholder: 'Name this look', limit: nameLimit,
      check: draft => ({ action: taken(draft) ? 'Replace' : 'Save' }),
    })
    if (!name || this.scene !== scene || !this.isConnected) return
    this.remember([{ name, look }, ...this.saved.filter(row => !sameName(row.name, name))])
    this.last.apply(personal(name), look, this.settings, this.origin)
  }

  /** Managing a saved look never writes to the live scene. */
  private async manage(event: CustomEvent<string>, selected: SavedShrooms | undefined) {
    event.stopPropagation()
    if (event.detail === 'restore' && this.removed) {
      this.remember([this.removed, ...this.saved])
      return
    }
    if (!selected) return
    if (event.detail === 'remove') {
      if (this.last.name === personal(selected.name)) this.last.follow(this.settings, true)
      this.removed = selected
      this.remember(this.saved.filter(row => row !== selected))
    } else if (event.detail === 'rename') {
      const scene = this.scene
      const name = await this.renderRoot.querySelector<ProgramBar>('program-bar')?.ask({
        label: 'Look name', value: selected.name, placeholder: selected.name, limit: nameLimit,
        check: draft => ({
          action: 'Rename',
          problem: this.saved.some(row => row !== selected && sameName(row.name, draft))
            ? 'Another look has this name.' : undefined,
        }),
      })
      if (!name || this.scene !== scene || !this.isConnected || !this.saved.includes(selected)) return
      this.remember(this.saved.map(row => row === selected ? { name, look: row.look } : row))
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
      .actions=${actions} @act=${(event: CustomEvent<string>) => this.manage(event, selected)}
      .note=${matching || !last ? undefined : 'edited'} @choose=${(event: CustomEvent<string>) => this.apply(event.detail)}></program-bar>`
  }

  private preview() {
    const s = this.settings
    const hint = this.dark && !(this.live ?? s).bioGlow && shroomsPlanted(s) ? 'Raise Glow in Grove' : this.inspect ? 'Drag to rotate' : ''
    return html`<div class="picture">
        <shroom-glass ?inspect=${this.inspect} ?dark=${this.dark} .watchVideo=${this.watchVideo}
          @keydown=${this.leaveInspect} label=${`Live model of ${this.specimen}`}></shroom-glass>
        <header>
          <h2 aria-label="SHROOMZ">${shroomzMark}</h2>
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

  private blendTrack() {
    if (!this.previous) return nothing
    const from = this.blend?.from ?? this.previous, to = this.blend?.to ?? this.settings
    const at = this.blend?.at ?? 100
    const a = from.fungi ? from.mushroom : 'Empty', b = to.fungi ? to.mushroom : 'Empty'
    const ends = a === b ? ['Previous', 'New'] : [a, b]
    return html`<label class="blend" data-tip="Blend two looks. The mushroom kind switches halfway. Save look keeps the mix.">
      <strong>Blend</strong><span>${ends[0]}</span>
      <input type="range" min="0" max="100" step="1" .value=${String(at)}
        aria-label="Blend looks" aria-valuetext=${`${100 - at}% ${ends[0]}, ${at}% ${ends[1]}`} @input=${this.mix}>
      <span>${ends[1]}</span><output>${at}%</output>
    </label>`
  }

  private tools() {
    const planted = shroomsPlanted(this.settings)
    return html`<div class="tools">
      <nav aria-label="SHROOMZ controls">
        ${pageNames.map(page => html`<button type="button" aria-pressed=${this.page === page}
          @click=${() => { this.page = page }}>${page}</button>`)}
        <button type="button" data-setting="mushroomPatches" @click=${() => { this.mapping = true }}>Place</button>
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
      ${this.blendTrack()}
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
        <shroom-pad .settings=${this.settings} .live=${this.live} .page=${page} ?inert=${!planted}></shroom-pad>
        ${planted ? nothing : html`<span>Plant or shuffle to play</span>`}
      </section>`
  }

  protected override render() {
    const terrain = this.mapping && this.readTerrain?.()
    if (terrain) return html`<article aria-label="SHROOMZ" class="mapping">${patchPanel(this.settings, terrain,
      this.selected, i => { this.selected = i }, patch => this.tune(patch), () => { this.mapping = false; this.zoom = undefined }, this.scene, this.zoom, area => { this.zoom = area })}</article>`
    return html`<article aria-label="SHROOMZ" data-page=${this.page}>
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
