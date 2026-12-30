import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { LitElement, html, nothing } from 'lit'
import { appCatalog, appDirectory, families, familyOf, type AppId } from '@waterfallsim/studio/ui/app-directory'
import { appIcon } from '@waterfallsim/studio/ui/app-activity'
import { appLibrary, libraries, type AppPreset, type AppPresetLibrary, type Snapshot } from '@waterfallsim/studio/ui/app-presets'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { icon } from '@waterfallsim/studio/ui/icons'
import dialogStyles from './styles/dialog.css'
import styles from './styles/app-preset-manager.css'

const apps = appCatalog.filter(({ id }) => libraries.has(id)).sort((a, b) => a.name.localeCompare(b.name))
const version = (item: AppPreset) => JSON.stringify(item.loupe ?? item.patch)

/** All entry points use the same dialog. Only explicit Save reads the app,
 * and only explicit recall sends an edit to the shell. */
export class AppPresetManager extends LitElement {
  static override styles = [...foundation, dialogStyles, styles]
  static override properties = {
    library: { state: true }, query: { state: true }, editing: { state: true },
    message: { state: true }, items: { state: true },
  }
  declare private library: AppPresetLibrary
  declare private items: readonly AppPreset[]
  declare private query: string
  declare private message: string
  declare private editing: { mode: 'Rename' | 'Update' | 'Delete'; name: string; version: string } | undefined
  private unwatch?: () => void
  private capture!: (library: AppPresetLibrary) => Snapshot
  private apply!: (preset: AppPreset) => void

  async show(app: AppId, capture: typeof this.capture, apply: typeof this.apply) {
    this.capture = capture
    this.apply = apply
    this.select(app)
    await this.updateComplete
    if (this.isConnected) inputDispatcher.showModal(this.dialog)
  }
  private get dialog() { return this.renderRoot.querySelector('dialog')! }
  override disconnectedCallback() {
    this.unwatch?.()
    super.disconnectedCallback()
  }
  private select(app: AppId) {
    this.unwatch?.()
    this.library = appLibrary(app)
    this.unwatch = this.library.watch(() => {
      this.items = this.library.list()
      this.checkEdit(this.items)
    })
    this.refresh()
    const name = this.renderRoot.querySelector<HTMLInputElement>('.new')
    if (name) name.value = ''
  }
  private refresh(message = '') {
    this.editing = undefined
    this.query = ''
    this.message = message
    this.items = this.library.list()
    this.renderRoot.querySelector('.scroll')?.scrollTo(0, 0)
  }
  /** A different preset may now be using the same name. */
  private checkEdit(items: readonly AppPreset[]) {
    const edit = this.editing
    if (!edit) return true
    const current = items.find(item => item.saved === edit.name)
    if (current && version(current) === edit.version) return true
    this.editing = undefined
    this.message = 'This preset changed. Review it and try again.'
    return false
  }
  private submit(event: SubmitEvent) {
    event.preventDefault()
    const form = event.currentTarget as HTMLFormElement
    const name = form.querySelector('input')?.value.trim() ?? ''
    const { library, editing } = this
    try {
      // The storage event may still be waiting behind this click.
      if (editing && !this.checkEdit(library.saved())) {
        this.items = library.list()
        return
      }
      if (!editing) {
        library.save(name, this.capture(library))
        form.reset()
        this.refresh('Saved ' + name)
      } else if (editing.mode === 'Delete') {
        library.remove(editing.name)
        this.refresh('Deleted ' + editing.name)
      } else if (editing.mode === 'Rename') {
        library.rename(editing.name, name)
        this.refresh('Renamed to ' + name)
      } else {
        library.save(editing.name, this.capture(library), editing.name)
        this.refresh('Updated ' + editing.name)
      }
    } catch (error) {
      this.message = error instanceof DOMException ? 'Could not write to browser storage.'
        : error instanceof Error ? error.message : 'Could not save the preset.'
    }
  }
  private row(item: AppPreset) {
    return html`<div class="preset-row">
      <button class="load" title=${item.description ?? 'Apply and open ' + appDirectory[item.app].title}
        @click=${() => { this.dialog.close(); this.apply(item) }}>
        ${icon('open', 15)}<span>${item.name}</span>
      </button>
      ${item.saved ? (['Rename', 'Update', 'Delete'] as const).map(mode =>
        html`<button aria-label=${mode + ' ' + item.name} @click=${() => {
          this.message = ''
          this.editing = { mode, name: item.name, version: version(item) }
          void this.updateComplete.then(() => this.renderRoot.querySelector<HTMLElement>('form input, form .back')?.focus())
        }}>${mode}</button>`) : nothing}
    </div>`
  }
  private editor() {
    const edit = this.editing
    if (!edit) return html`<form @submit=${this.submit}>
      <input class="new" aria-label="Preset name" required maxlength=${this.library.nameLimit} placeholder="Name the current setup">
      <button class="primary">${icon('plus', 15)} Save</button></form>`
    return html`<form @submit=${this.submit}>
      ${edit.mode === 'Rename' ? html`<input aria-label="New preset name" maxlength=${this.library.nameLimit} required .value=${edit.name}>`
        : html`<span>${edit.mode === 'Delete' ? 'Delete' : 'Replace'} “${edit.name}”${edit.mode === 'Update' ? ' with the current setup' : ''}?</span>`}
      <button class="back" type="button" @click=${() => { this.editing = undefined; this.message = '' }}>Cancel</button>
      <button class="primary">${edit.mode}</button>
    </form>`
  }
  protected override render() {
    if (!this.library) return nothing
    const { app, kind, keys } = this.library
    const items = this.items.filter(item => item.name.toLowerCase().includes(this.query.trim().toLowerCase()))
    const saved = items.filter(item => item.saved), factory = items.filter(item => !item.saved)
    return html`<dialog class="glass" aria-label="App presets" data-no-tips
      style=${`--family:${families[familyOf(app)]}`} @close=${() => this.remove()}
      @keydown=${inputDispatcher.focused((e: KeyboardEvent) => e.stopPropagation())}>
      <header><strong>${icon('layers', 18)} Presets</strong>
        <button aria-label="Close presets" @click=${() => this.dialog.close()}>${icon('close', 17)}</button></header>
      <div class="find">
        <label>${appIcon(app, 19)}<select aria-label="Preset app" @change=${(e: Event) => this.select((e.target as HTMLSelectElement).value as AppId)}>
          ${apps.map(a => html`<option .selected=${a.id === app} value=${a.id}>${a.name}</option>`)}
        </select></label>
        <input type="search" aria-label="Filter presets" placeholder="Filter presets" .value=${this.query}
          @input=${(e: InputEvent) => { this.query = (e.target as HTMLInputElement).value }}>
      </div>
      <div class="scroll">
        ${saved.length ? html`<h3>Saved here · ${saved.length}</h3>${saved.map(row => this.row(row))}` : nothing}
        ${factory.length ? html`<h3>Built in · ${factory.length}</h3>${factory.map(row => this.row(row))}` : nothing}
        ${!items.length && this.query.trim() ? html`<p>No matching presets</p>` : nothing}
      </div>
      <p>${kind === 'loupe' ? 'Save the loupe controls on this device.'
        : `Save ${keys.size} ${keys.size === 1 ? 'setting' : 'settings'} for ${appDirectory[app].title} in this browser.`}</p>
      ${this.editor()}
      <output role="status">${this.message}</output>
    </dialog>`
  }
}
customElements.define('app-preset-manager', AppPresetManager)
