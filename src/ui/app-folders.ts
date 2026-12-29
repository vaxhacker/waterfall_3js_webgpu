import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, LitElement, nothing, type TemplateResult } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { appIcon } from '@waterfallsim/studio/ui/app-activity'
import { appDirectory, families, familyOf, type AppId } from '@waterfallsim/studio/ui/app-directory'
import { acceptLink, appButton, dropLink, leaveLink, presetButton, previewLink } from '@waterfallsim/studio/ui/app-links'
import { collectionKey, collections, readCollections, target, type Collection } from '@waterfallsim/studio/ui/app-collections'
import '@waterfallsim/studio/ui/app-folder-editor'
import type { AppPreset, MenuPresets } from '@waterfallsim/studio/ui/app-presets'
import { emit } from '@waterfallsim/studio/ui/events'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { icon } from '@waterfallsim/studio/ui/icons'
import nameStyles from './styles/app-name.css'
import styles from './styles/app-folders.css'

export interface Folder {
  name: string
  ids: AppId[]
  key?: string
  pins?: AppPreset[]
}
export type Peek =
  | { folder: Folder; id?: never; preset?: never }
  | { id: AppId; preset?: AppPreset; folder?: never }

// Split long folders while keeping new apps visible without another registration.
const sections: Partial<Record<AppId, string>> = {
  designer: 'Falls & rivers', headworks: 'Falls & rivers', flood: 'Falls & rivers',
  river: 'Falls & rivers', whitewater: 'Falls & rivers', farbank: 'Falls & rivers', stacks: 'Falls & rivers',
  foam: 'Pool & currents', ripplez: 'Pool & currents', fathomz: 'Pool & currents', hydro: 'Pool & currents',
  chroma: 'Pool & currents', resort: 'Pool & currents',
  spheres: 'Drops & ice', icicle: 'Drops & ice', tension: 'Drops & ice', droplets: 'Drops & ice',
  liquid: 'Other liquids', gallium: 'Other liquids', caldera: 'Other liquids', walker: 'Other liquids',
  mudd: 'Other liquids', toxic: 'Other liquids',
  boulder: 'Rock & structures', cliffz: 'Rock & structures', entrances: 'Rock & structures', openwide: 'Rock & structures',
  altar: 'Rock & structures', wrlds: 'Rock & structures', hall: 'Rock & structures',
  growroom: 'Plants & trees', opium: 'Plants & trees', frondz: 'Plants & trees', shroomz: 'Plants & trees',
  oldgrowth: 'Plants & trees', pelt: 'Plants & trees', tinsel: 'Plants & trees',
  hush: 'Wildlife & fire', felis: 'Wildlife & fire', heydude: 'Wildlife & fire', campfire: 'Wildlife & fire',
  lightwriter: 'Sky & light', dryft: 'Sky & light', beamz: 'Sky & light', orrery: 'Sky & light', suno: 'Sky & light',
  moonbeamz: 'Sky & light', forecast: 'Sky & light', skybox: 'Sky & light',
}

function split(group: Folder): Folder[] {
  if (group.name !== 'Water' && group.name !== 'Scene') return [group]
  const buckets = new Map<string, AppId[]>()
  for (const id of group.ids) {
    const section = sections[id] ?? 'More ' + group.name.toLowerCase()
    const ids = buckets.get(section) ?? []
    ids.push(id)
    buckets.set(section, ids)
  }
  return [...buckets].map(([name, ids]) => ({ name, ids }))
}

/** Use the directory's existing taxonomy and order, including newly registered apps. */
export class AppFolders extends LitElement {
  static override properties = {
    personal: { state: true }, draft: { state: true }, message: { state: true },
    groups: { attribute: false }, selected: { attribute: false }, banks: { attribute: false },
  }
  static override styles = [...foundation, nameStyles, styles]
  declare groups: Folder[]
  declare selected?: string
  declare banks?: MenuPresets
  declare private personal: Collection[]
  declare private draft: Collection | undefined
  declare private message: string | undefined
  private original: Collection | undefined
  private raw: string | null = null

  constructor() {
    super()
    try {
      this.raw = readCollections(localStorage)
      this.personal = collections(this.raw)
    } catch {
      this.personal = []
      this.message = 'Could not read your folders.'
    }
  }

  private readonly expanded = new Set<string>()

  private peek(event: PointerEvent | FocusEvent, peek: Peek) {
    if (event instanceof PointerEvent && event.pointerType === 'touch') return
    emit(this, 'peek-app', peek)
  }

  private async toggle(event: MouseEvent, key: string, folder?: Folder) {
    const target = event.currentTarget as HTMLButtonElement
    const open = !this.expanded.has(key)
    if (open) this.expanded.add(key)
    else this.expanded.delete(key)
    if (folder) {
      const parent = target.closest('ul')?.parentElement?.querySelector<HTMLButtonElement>(':scope > .folder')
      if (open) emit(this, 'pick-folder', folder)
      else if (this.selected === key || target.closest('li')?.querySelector('.folder[aria-pressed=true]')) {
        const back = parent && this.groups.filter(g => g.ids[0] && familyOf(g.ids[0]) === parent.dataset.folder).flatMap(g => g.ids)
        emit(this, 'pick-folder', back ? { name: parent.dataset.folder, ids: back } : undefined)
      }
    }
    this.requestUpdate()
    await this.updateComplete
    if (!open) return
    // Reveal children below a low branch while keeping its title in sight.
    const branch = target.closest('li')
    if (!branch) return
    const box = this.getBoundingClientRect()
    const item = branch.getBoundingClientRect()
    this.scrollTop += Math.max(0, Math.min(item.bottom - box.bottom + 4, item.top - box.top - 4))
  }

  private navigate(event: KeyboardEvent) {
    const target = event.target as HTMLButtonElement
    const buttons = [...this.renderRoot.querySelectorAll<HTMLButtonElement>('nav button:not([disabled])')]
    const at = buttons.indexOf(target)
    const row = target.closest('li')
    const toggle = row?.querySelector<HTMLButtonElement>(':scope > button[aria-expanded]')
    if (at < 0) return
    switch (event.key) {
      case 'Home': buttons[0]?.focus(); break
      case 'End': buttons.at(-1)?.focus(); break
      case 'ArrowUp': buttons[at - 1]?.focus(); break
      case 'ArrowDown': buttons[at + 1]?.focus(); break
      case 'ArrowRight':
        if (toggle?.ariaExpanded === 'false') toggle.click()
        else row?.querySelector<HTMLButtonElement>('ul button')?.focus()
        break
      case 'ArrowLeft':
        if (toggle?.ariaExpanded === 'true') toggle.click()
        else row?.parentElement?.closest('li')?.querySelector('button')?.focus()
        break
      default: return
    }
    event.preventDefault()
  }

  async reveal(id: AppId) {
    if (this.draft) return
    if (this.selected === familyOf(id)) {
      const group = this.groups.flatMap(split).find(g => g.ids.includes(id))
      if (group) this.expanded.add(group.name)
      this.requestUpdate()
      await this.updateComplete
    }
    const button = this.renderRoot.querySelector<HTMLButtonElement>(`.folder[aria-pressed=true] ~ ul [data-bank="${id}"]`)
    if (!button) return
    if (button.ariaExpanded !== 'true') button.click()
    button.focus()
    button.scrollIntoView({ block: 'nearest' })
  }

  private app(id: AppId, branch: string) {
    const title = appDirectory[id].title
    const items = this.banks?.get(id)
    const key = 'bank:' + branch + '/' + id
    const open = this.expanded.has(key)
    return html`<li>
      ${appButton(id)}
      ${items && !items.length ? html`<button class="bank" aria-label=${`Manage presets for ${title}`}
        @click=${() => emit(this, 'manage-presets', id)}>Presets</button>` : items ? html`<button class="bank" data-bank=${id} aria-expanded=${open}
        aria-label=${title + ' presets'} title=${title + ' presets'}
        @pointerenter=${(e: PointerEvent) => previewLink(e, id)} @focus=${(e: FocusEvent) => previewLink(e, id)}
        @click=${(e: MouseEvent) => this.toggle(e, key)}>Presets ${items.length}${icon('right', 13)}</button>
        ${open ? html`<ul aria-label=${title + ' presets'}>
          ${items.map(preset => html`<li>${presetButton(preset)}</li>`)}
          <li><button class="manage" @click=${() => emit(this, 'manage-presets', id)}>
            ${icon('layers', 14)} Manage presets</button></li></ul>` : nothing}` : nothing}
    </li>`
  }

  private edit(folder?: Collection) {
    this.original = folder
    this.draft = folder ?? { name: '', links: [] }
    this.message = undefined
    this.scrollTop = 0
  }

  private save(original: Collection | undefined, draft: Collection | null) {
    const name = draft?.name.trim() ?? ''
    if (draft && (!name || this.personal.some(row => row !== original && row.name.toLowerCase() === name.toLowerCase()))) {
      this.message = 'Choose a unique folder name.'
      return
    }
    const next = this.personal.slice()
    if (draft) next[original ? next.indexOf(original) : next.length] = { name, links: draft.links }
    else if (original) next.splice(next.indexOf(original), 1)
    try {
      if (readCollections(localStorage) !== this.raw) {
        this.message = 'Folders changed. Reopen Apps to refresh.'
        return
      }
      collections(this.raw)
      const raw = JSON.stringify(next)
      localStorage.setItem(collectionKey, raw)
      this.raw = raw
    } catch {
      this.message = 'Could not save folders in this browser.'
      return
    }
    this.personal = next
    this.draft = undefined
    this.message = undefined
    if (original) this.expanded.delete('personal:' + original.name)
    if (draft) {
      this.expanded.add('personal:' + name)
      emit(this, 'pick-folder', this.personalFolder(next.find(row => row.name === name)!))
    } else emit(this, 'pick-folder', undefined)
  }

  private personalFolder(row: Collection): Folder {
    const allowed = new Set(this.groups.flatMap(group => group.ids))
    const links = row.links.filter(link => allowed.has(link.app))
    const ids = links.filter(link => !link.preset).map(link => link.app)
    const pins = links.flatMap(link => {
      const preset = link.preset && target(link, this.banks?.get(link.app))
      return preset ? [preset] : []
    })
    return { name: row.name, key: 'personal:' + row.name, ids, pins }
  }

  private drop(e: DragEvent, row: Collection) {
    const link = dropLink(e, true)
    if (!link || (link.preset !== undefined && !target(link, this.banks?.get(link.app)))) return
    if (row.links.some(l => l.app === link.app && l.preset === link.preset && !!l.saved === !!link.saved)) return
    this.save(row, { name: row.name, links: [...row.links, link] })
  }

  private folder(folder: Folder, children?: Folder[], personal?: Collection): TemplateResult | typeof nothing {
    const { name, key = name, ids, pins = [] } = folder
    const id = ids[0] ?? pins[0]?.app
    if (!id && !personal) return nothing
    const open = this.expanded.has(key)
    return html`<li class=${personal ? 'personal' : nothing} style=${personal || !id ? nothing : `--family:${families[familyOf(id)]}`}>
      <button class="folder" data-folder=${name} aria-expanded=${open} aria-pressed=${this.selected === key}
        @dragover=${personal ? (e: DragEvent) => acceptLink(e, true) : nothing}
        @dragleave=${personal ? leaveLink : nothing}
        @drop=${personal ? (e: DragEvent) => this.drop(e, personal) : nothing}
        @pointerenter=${(e: PointerEvent) => this.peek(e, { folder })}
        @focus=${(e: FocusEvent) => this.peek(e, { folder })}
        @click=${(e: MouseEvent) => this.toggle(e, key, folder)}>
        ${icon('right', 14)}${children && id ? appIcon(id, 17) : icon('folder', 17)}
        <span>${name}</span><small>${ids.length + pins.length}</small>
      </button>
      ${personal ? html`<button class="edit" aria-label=${'Edit ' + name} title="Edit folder"
        @click=${() => this.edit(personal)}>${icon('more', 16)}</button>` : nothing}
      ${open ? html`<ul>
        ${children ? children.map(child => this.folder(child)) : ids.map(app => this.app(app, key))}
        ${pins.map(item => html`<li>${presetButton(item, true)}</li>`)}
        ${!id ? html`<li><button @click=${() => this.edit(personal)}>Add apps or presets</button></li>` : nothing}
      </ul>` : nothing}
    </li>`
  }

  protected override render() {
    // The editor owns unsaved changes. Pass the starting folder only when it changes.
    const draft = this.draft
    if (draft) return html`<app-folder-editor .draft=${guard([draft], () => draft)} .editing=${!!this.original}
      .message=${this.message} .banks=${this.banks} @cancel-folder=${() => { this.draft = undefined; this.message = undefined }}
      @save-folder=${(e: CustomEvent<Collection | null>) => this.save(this.original, e.detail)}></app-folder-editor>`
    return html`<nav data-no-tips aria-label="App folders" @keydown=${inputDispatcher.focused(this.navigate)}>
      <button class="all" aria-pressed=${!this.selected} @click=${() => emit(this, 'all-apps', undefined)}>
        ${icon('gallery', 16)} All apps</button>
      <ul>${this.personal.map(row => this.folder(this.personalFolder(row), undefined, row))}</ul>
      <button class="new" @click=${() => this.edit()}>${icon('plus', 15)} New folder</button>
      ${this.message ? html`<small role="alert">${this.message}</small>` : nothing}
      <ul>${Object.keys(families).map(name => {
        const groups = this.groups.filter(group => group.ids[0] && familyOf(group.ids[0]) === name)
        const ids = groups.flatMap(group => group.ids)
        return this.folder({ name, ids }, groups.flatMap(split))
      })}</ul>
    </nav>`
  }
}
customElements.define('app-folders', AppFolders)
