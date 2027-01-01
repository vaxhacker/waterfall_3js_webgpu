import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { LitElement, html, nothing } from 'lit'
import { appCatalog, appDirectory, type AppId } from '@waterfallsim/studio/ui/app-directory'
import { nameLimit, type Collection, type AppLink } from '@waterfallsim/studio/ui/app-collections'
import type { AppPreset, MenuPresets } from '@waterfallsim/studio/ui/app-presets'
import { appIcon } from '@waterfallsim/studio/ui/app-activity'
import { emit } from '@waterfallsim/studio/ui/events'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { icon } from '@waterfallsim/studio/ui/icons'
import styles from './styles/app-folder-editor.css'

const choices = [...appCatalog].sort((a, b) => a.name.localeCompare(b.name))

export class AppFolderEditor extends LitElement {
  static override properties = {
    draft: { attribute: false }, banks: { attribute: false }, editing: { type: Boolean },
    query: { state: true }, showing: { state: true }, deleting: { state: true }, message: {},
  }
  static override styles = [...foundation, styles]
  declare draft: Collection
  declare editing: boolean
  declare banks?: MenuPresets
  declare message?: string
  declare private query?: string
  declare private showing: AppId | undefined
  declare private deleting?: boolean

  protected override firstUpdated() { this.renderRoot.querySelector('input')?.focus() }

  private choice(app: AppId, preset?: AppPreset) {
    const { links } = this.draft
    const selected = links.find(link => link.app === app && link.preset === preset?.name && !!link.saved === !!preset?.saved)
    const link: AppLink = preset ? { app, preset: preset.name, saved: !!preset.saved } : { app }
    return html`<button class="choice" aria-pressed=${!!selected} @click=${() => {
      this.draft = { ...this.draft, links: selected ? links.filter(l => l !== selected) : [...links, link] }
    }}>${preset ? icon('layers', 14) : appIcon(app, 16)}<span>${preset?.name ?? appDirectory[app].title}</span>
    ${icon(selected ? 'minus' : 'plus', 14)}</button>`
  }

  protected override render() {
    const query = this.query?.trim().toLowerCase() ?? ''
    const done = (data: Collection | null) => emit(this, 'save-folder', data)
    const cancel = () => emit(this, 'cancel-folder', null)
    return html`<section @keydown=${inputDispatcher.focused((e: KeyboardEvent) => {
      e.stopPropagation()
      if (e.key === 'Escape') { e.preventDefault(); cancel() }
    })}>
      <strong>${this.editing ? 'Edit folder' : 'New folder'}</strong>
      <input aria-label="Folder name" maxlength=${nameLimit} placeholder="Folder name" .value=${this.draft.name}
        @input=${(e: InputEvent) => { this.draft = { ...this.draft, name: (e.target as HTMLInputElement).value } }}>
      <div class="actions"><button @click=${cancel}>Cancel</button>
        <button class="primary" ?disabled=${!this.draft.name.trim()} @click=${() => done(this.draft)}>Save · ${this.draft.links.length}</button>
      </div>
      ${this.message ? html`<small role="alert">${this.message}</small>` : nothing}
      ${this.editing ? html`<button class="delete" @click=${() => { if (this.deleting) done(null); else this.deleting = true }}>
        ${this.deleting ? 'Confirm delete folder' : 'Delete folder'}</button>` : nothing}
      <input type="search" aria-label="Find apps and presets" placeholder="Find apps and presets"
        @input=${(e: InputEvent) => { this.query = (e.target as HTMLInputElement).value }}>
      <div class="choices">
      ${choices.map(({ id, name }) => {
        const bank = this.banks?.get(id) ?? []
        const match = name.toLowerCase().includes(query)
        const items = match ? bank : bank.filter(item => item.name.toLowerCase().includes(query))
        if (!match && !items.length) return nothing
        const open = this.showing === id || !match
        return html`<div>${this.choice(id)}
          ${items.length && match ? html`<button aria-label=${name + ' presets'} aria-expanded=${open}
            @click=${() => { this.showing = open ? undefined : id }}>${icon('layers', 15)}${icon(open ? 'down' : 'right', 13)}</button>` : nothing}
        </div>${open ? html`<div class="presets">${items.map(item => this.choice(id, item))}</div>` : nothing}`
      })}
      </div>
    </section>`
  }
}
customElements.define('app-folder-editor', AppFolderEditor)
