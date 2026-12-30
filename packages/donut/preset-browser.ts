import { html, nothing } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { selectField, toggleButton } from '@waterfallsim/sdk/controls'
import { watchPresets } from '@waterfallsim/sdk/presets'
import { searchEntry, searchQuery } from '@waterfallsim/sdk/search'
import { savedChoices } from '@waterfallsim/studio/scene/library-choices'
import { favoriteButton, favoritesOnly, loadStars, toggleStar } from '@waterfallsim/studio/ui/library-controls'
import { presetActions, presetEditor, type PresetEdit } from '@waterfallsim/studio/ui/preset-editor'
import {
  browsePresets, presetSections, presetKey, presetNameLimit, surfaceLibrary, type PresetKind, type SavedSurface,
} from '@waterfallsim/donut/gallery'
import { PRESETS, SCENES, SHAPES, type Preset } from '@waterfallsim/donut/math'
import { capture } from '@waterfallsim/donut/morph'
import { preview } from '@waterfallsim/donut/preview'
import { presetScene, type Scene } from '@waterfallsim/donut/scene'

const starKey = 'waterfallsim.donut.favorites.v1'
const known = new Set(PRESETS.map(p => p.id))
const decodeStars = (text:string|null) => savedChoices(text,known)
const scopes = [
  ['all','All '+PRESETS.length], ['scenes','Scenes '+SCENES.length], ['lists','Lists '+(PRESETS.length-SCENES.length)],
] as const
type Scope = PresetKind | 'all' | 'saved'
// Every read numbers the waves afresh.
const version = (row: SavedSurface) => JSON.stringify(row.data, (key, value) => key === 'id' ? undefined : value)

/** An embeddable, document-neutral browser. Only an explicit recall or A/B assignment calls the host. */
export class PresetGallery {
  private scope: Scope = 'all'
  private group = ''
  private query = ''
  private looking = ''
  private last = ''
  private stars = loadStars(starKey,decodeStars)
  private favorites = false
  private editing: (PresetEdit & { version: string }) | undefined
  private message = ''
  private storageError = ''
  private rows: readonly SavedSurface[] = []
  private unwatch: (() => void) | undefined

  constructor(private update: () => void, private apply: (s: Scene) => void,
    private assign: (side:'a'|'b', item:Preset | SavedSurface) => void,
    readonly library = surfaceLibrary()) {
    this.reload()
  }
  get saved() { return this.rows }
  private reload() {
    try {
      this.rows = this.library.list()
      this.storageError = ''
      this.checkEdit()
    } catch {
      this.storageError = 'Cannot read saved presets in this browser. The built-in presets are still available.'
    }
  }
  /** Another tab may have saved a different preset under the same name. */
  private checkEdit() {
    const edit = this.editing
    if (!edit) return true
    const current = this.rows.find(row => row.name === edit.name)
    if (current && version(current) === edit.version) return true
    this.editing = undefined
    this.message = 'This preset changed. Review it and try again.'
    return false
  }
  connect() {
    this.unwatch?.()
    this.reload()
    this.unwatch = watchPresets(presetKey, () => { this.reload(); this.update() })
  }
  disconnect() { this.unwatch?.(); this.unwatch = undefined }

  open(query = '', scope: Scope = 'all') {
    this.scope = scope
    this.group = ''
    this.query = query
    this.looking = ''
    this.favorites = false
    this.editing = undefined
    this.message = ''
    this.update()
  }

  private recall(s: Scene, p: Preset) {
    this.last = p.scene ? p.id : ''
    this.looking = p.id
    this.apply(presetScene(s,p))
  }
  private shuffle(s: Scene) {
    const choices = SCENES.filter(p => p.id !== this.last)
    this.open('', 'scenes')
    this.recall(s,choices[Math.floor(Math.random()*choices.length)]!)
  }
  private search() {
    return html`<input type="search" placeholder="Find a preset" aria-label="Find preset" .value=${this.query}
      @input=${(e: Event) => { this.query = (e.target as HTMLInputElement).value; this.update() }}>`
  }
  private sides(p: Preset | SavedSurface) {
    return (['a','b'] as const).map(side => html`<button class=${'side-'+side}
      aria-label=${'Set '+side.toUpperCase()+' to '+p.name}
      @click=${() => this.assign(side,p)}>${side.toUpperCase()}</button>`)
  }
  private entry(s: Scene, p: Preset) {
    const inspect = () => {
      if (this.looking !== p.id) { this.looking = p.id; this.update() }
    }
    const label = p.scene ? SHAPES[p.scene.shape].name : p.only ? 'Uses '+SHAPES[presetScene(s,p).shapeId].name :
      p.relief ? 'List + relief' : 'Wave list'
    return html`<div class="preset-row">
      <button class="entry" data-preset=${p.id} @pointerenter=${inspect} @focus=${inspect}
        @click=${() => this.recall(s,p)}>
        <b>${p.name}</b><small>${label}${p.says ? ' · '+p.says : ''}</small>
      </button>
      ${favoriteButton(p.name,this.stars.has(p.id), () => {
        this.stars = toggleStar(starKey,this.stars,p.id,decodeStars)
        this.update()
      })}
      ${this.sides(p)}</div>`
  }
  private personal(s: Scene) {
    const { matches } = searchQuery(this.query)
    const items = this.rows.filter(row => matches(searchEntry(row.name,[SHAPES[row.data.shapeId].name])))
    const finish = (message = '') => {
      this.editing = undefined
      this.message = message
      this.query = ''
      this.reload()
      this.update()
    }
    return html`<div class="personal">
      <small>Save this surface, waves, points, paint, relief, orbit and zoom in this browser. A mix saves its current reading.</small>
      ${presetEditor({
        library:this.library, editing:this.editing, nameLimit:presetNameLimit,
        capture:() => capture(s), cancel:() => finish(), done:finish,
        review:() => {
          // The storage event may still be waiting behind this click.
          this.rows = this.library.list()
          if (this.checkEdit()) return true
          this.update()
          return false
        },
        error:message => { this.message = message; this.update() },
      })}
      <small role="status">${this.storageError || this.message}</small>
      ${this.rows.length ? this.search() : nothing}
      ${items.map(item => html`<section>
        <div class="preset-row">
          <button class="entry" data-saved=${item.name}
            @click=${() => { this.last = ''; this.apply({ ...s, ...structuredClone(item.data), mix:null }) }}>
            <b>${item.name}</b><small>${SHAPES[item.data.shapeId].name} · ${item.data.terms.length} waves</small>
          </button>${this.sides(item)}</div>
        <div class="buttons" @click=${(event: Event) => {
          const box = (event.currentTarget as HTMLElement).closest('.personal')
          requestAnimationFrame(() => box?.querySelector<HTMLElement>('form input, form .back')?.focus())
        }}>${presetActions(item.name, edit => {
          this.editing = { ...edit, version:version(item) }
          this.message = ''
          this.update()
        })}</div>
      </section>`)}
      ${this.query && !items.length ? 'No saved presets match.' : nothing}
    </div>`
  }

  view(s: Scene) {
    const kind = this.scope
    const bar = html`<div class="preset-kinds">
      ${scopes.map(([id,text]) => toggleButton({text,pressed:kind===id && !this.favorites}, () => this.open('',id)))}
      ${favoritesOnly(this.favorites,this.stars.size,() => {
        const next = !this.favorites
        this.open()
        this.favorites = next
      })}
    </div>`
    if (kind === 'saved') return html`${bar}${this.personal(s)}`
    const sections = browsePresets({kind,group:this.group,query:this.query})
      .map(g => this.favorites ? {...g,items:g.items.filter(p => this.stars.has(p.id))} : g)
      .filter(g => g.items.length)
    const shown = sections.flatMap(g => g.items)
    const item = shown.find(p => p.id === this.looking) ?? shown[0]
    return html`${bar}
      <div class="preset-search">${this.search()}
        ${selectField({label:'Preset group'},[
          html`<option value="" .selected=${!this.group}>All groups</option>`,
          ...presetSections.filter(g => kind==='all' || g.kind===kind).map(g =>
            html`<option value=${g.name} .selected=${this.group===g.name}>${g.name} · ${g.items.length}</option>`),
        ],v => { this.group=v; this.update() })}</div>
      <div class="preset-mini">
        ${item ? preview(presetScene(s,item),'Preview of '+item.name) : nothing}
        <div><b title=${item?.name ?? ''}>${item?.name ?? 'No matches'}</b>
          <small>${shown.length} shown${item ? item.scene ? ' · Scene' : ' · Wave list' : ''}</small>
          <div class="buttons"><button aria-label="Random scene" @click=${() => this.shuffle(s)}><span>Random<span class="random-scope"> scene</span></span></button>
            <button @click=${() => this.open('', 'saved')}>Save / My presets</button></div>
        </div>
      </div>
      ${sections.length ? repeat(sections,g => g.name,g => html`<section aria-label=${g.name} data-group=${g.name}>
        <h3>${g.name} <small>${g.items.length} ${g.kind==='scenes' ? 'scene' : 'list'}${g.items.length===1 ? '' : 's'}</small></h3>
        ${repeat(g.items,p => p.id,p => this.entry(s,p))}
      </section>`) : html`<p>${this.favorites ? 'Star a preset beside its name to find it here.' : 'No presets match these filters.'}</p>
        <button @click=${() => this.open()}>Show all presets</button>`}`
  }
}
