import { html, nothing, type ReactiveController, type ReactiveControllerHost } from 'lit'
import { ref } from 'lit/directives/ref.js'
import type { Devices } from '../controls/devices'
import { explorerChord, explorerCommands, ExplorerKeys, type ExplorerAction } from '../controls/explorer-keys'
import { folderText, readFolders, type ControlFolder, type Folders } from '../sim/control-folders'
import type { Settings } from '../sim/settings'
import { pathFor } from './paths'
import { settingLabel, searchSettings } from './catalog'
import { controlField, emit } from './events'
import { branches, fieldsIn, type ExplorerNode } from './explorer-nodes'
import { collect, folderId, folderPath, folderTree, newId, owner, paste, personalFolders, pickedFields, shortcut, storage, uniqueName, without, type Clip, type Scope } from './folder-library'
import { readJSON, saveJSON } from './json-files'
import { known } from './setting-finder'
import type { TreeView } from './tree-view'

interface Host extends HTMLElement, ReactiveControllerHost {
  base: Settings
  origin: Settings
  scene?: string
}
interface Edit { at: string; value: string; draft?: ControlFolder; note?: boolean }
interface Menu { at: string; x: number; y: number; picker?: boolean }
interface Undo { scope: Scope; before: Folders; after: Folders; path: string }
const collection = (id: string) => id === branches.recent || id === branches.favorites || id.startsWith(branches.tags + ' › ')
const treeElement = (el: Element) => el.matches('[role=treeitem]')
const fieldPath = (field: string) => 'source#' + field
const isInput = (el: Element) => el.matches('input,textarea,select,[contenteditable=true]')
const parentOf = (at: string) => shortcut(at) ? at.split('#')[0]! : at.split(' › ').slice(0, -1).join(' › ')
const markedField = (el: HTMLElement) => {
  const field = controlField(el)
  return field && known(field) ? fieldPath(field) : ''
}

/** A single controller owns the tree selection, private clipboard and
 * inline edit. Only the shared side ever emits a scene edit. */
export class ExplorerFolders implements ReactiveController {
  private mine = personalFolders()
  private memory = false
  private recent: Undo[] = []
  private clip: Clip | undefined
  private dragging: Clip | undefined
  private over: HTMLElement | undefined
  private menu: Menu | undefined
  private edit: Edit | undefined
  private marked: string[] = []
  private message = ''
  private timer: ReturnType<typeof setTimeout> | undefined
  private keys = new ExplorerKeys()
  private devices?: Devices
  private previous?: Folders
  private roots: ExplorerNode[] = []
  private previousMine?: Folders
  private previousDraft: ControlFolder | undefined
  private previousOrigin?: Settings
  private last = ''
  private adding = ''
  private filter = ''
  constructor(private host: Host, private current: () => string, private visit: (path: string, expand: boolean) => void,
    private lookup: (id: string) => ExplorerNode | undefined) {
    host.addController(this)
    host.addEventListener('keydown', this.keyboard, true)
    host.addEventListener('click', this.pick, true)
    host.addEventListener('contextmenu', this.context)
    host.addEventListener('dragstart', this.startDrag)
    host.addEventListener('dragover', this.dragOver)
    host.addEventListener('dragend', this.endDrag)
    host.addEventListener('drop', this.drop)
  }
  private get tree() { return this.host.shadowRoot?.querySelector<TreeView>('tree-view') }
  hostConnected() {
    emit(this.host, 'get-bindings', (device: Devices) => { this.devices = device; this.keys = device.explorer })
    window.addEventListener('storage', this.load)
    window.addEventListener('pointerdown', this.outside, true)
    if (!this.memory) this.mine = personalFolders()
  }
  hostDisconnected() {
    clearTimeout(this.timer)
    window.removeEventListener('storage', this.load)
    window.removeEventListener('pointerdown', this.outside, true)
    this.edit = this.menu = undefined
    this.message = ''
    this.endDrag()
  }
  private readonly load = (e: StorageEvent) => {
    if ((e.key === storage || !e.key) && !this.memory) {
      this.mine = personalFolders()
      this.edit = undefined
      this.host.requestUpdate()
    }
  }
  private readonly outside = (e: Event) => {
    if (this.menu && !e.composedPath().some(el => el instanceof HTMLElement && el.matches('.folder-menu'))) {
      this.menu = undefined
      this.host.requestUpdate()
    }
  }
  private list(scope: Scope) { return scope === 'mine' ? this.mine : this.host.base.explorerFolders }
  private folder(at: string) {
    const scope = owner(at)
    return scope && this.list(scope).find(row => row.id === folderId(at))
  }
  /** Reuse nodes across slider drags. Never maintain a parallel value. */
  start() {
    const shared = this.host.base.explorerFolders
    const folder = this.previousOrigin !== this.host.origin && shared.find(f => f.start)
    return folder ? folderPath('shared', shared, folder.id) : undefined
  }
  aliases(at: string) { return this.folder(at)?.links }
  nodes() {
    const shared = this.host.base.explorerFolders
    if (this.previousOrigin && this.previousOrigin !== this.host.origin) {
      this.recent = this.recent.filter(item => item.scope === 'mine')
      this.edit = this.menu = undefined
      this.marked = []
      this.last = ''
      this.adding = ''
    }
    this.previousOrigin = this.host.origin
    const draft = this.edit?.draft
    if (this.previous !== shared || this.previousMine !== this.mine || this.previousDraft !== draft) {
      this.previous = shared
      this.previousMine = this.mine
      this.previousDraft = draft
      this.roots = [folderTree('mine', this.mine, this.edit?.at.startsWith('~mine') ? draft : undefined),
        folderTree('shared', shared, this.edit?.at.startsWith('~shared') ? draft : undefined)]
    }
    return this.roots
  }
  private announce(text: string) {
    this.message = text
    clearTimeout(this.timer)
    this.timer = setTimeout(() => { this.message = ''; this.host.requestUpdate() }, 4500)
    this.host.requestUpdate()
  }
  private go(path: string, expand = false) {
    this.marked = []
    this.visit(path, expand)
    void this.host.updateComplete.then(() => {
      if (this.edit) {
        void this.tree?.showNode(path)
        const input = this.tree?.shadowRoot?.querySelector<HTMLInputElement>('.row input')
        input?.focus()
        input?.select()
      } else void this.tree?.focusNode(path)
    })
  }
  private save(scope: Scope, folders: Folders, path: string, undo = false) {
    const before = this.list(scope)
    const after = readFolders(folders)
    if (scope === 'mine') {
      try {
        const raw = localStorage.getItem(storage)
        if (!this.memory && raw && JSON.stringify(readFolders(JSON.parse(raw))) !== JSON.stringify(before)) {
          this.mine = personalFolders()
          this.host.requestUpdate()
          throw Error('Folders changed in another tab. Try again.')
        }
        localStorage.setItem(storage, JSON.stringify(after))
        this.memory = false
      } catch (error) {
        if (error instanceof Error && error.message.startsWith('Folders changed')) throw error
        this.memory = true
      }
      this.mine = after
      emit(this.host, 'personal-folders', after)
    } else emit(this.host, 'tune', { explorerFolders: after })
    if (!undo) {
      this.recent.push({ scope, before, after, path: this.current() })
      if (this.recent.length > 30) this.recent.shift()
    }
    this.edit = undefined
    this.adding = ''
    this.go(path, true)
    this.announce(this.memory && scope === 'mine' ? 'Storage unavailable · kept for this session' :
      undo ? 'Folder edit undone' : scope === 'mine' ? 'Saved on this device' : 'Included with this scene')
  }
  private run(task: () => void) {
    try { task() } catch (error) { this.announce(error instanceof Error ? error.message : 'Cannot save folder') }
  }
  private finish = () => this.run(() => {
    const edit = this.edit
    if (!edit) return
    const { at, draft, note } = edit
    const scope = owner(at)!
    const list = this.list(scope)
    const key = shortcut(at)
    const title = folderText(edit.value, note ? 300 : 64)
    if (draft) {
      const name = uniqueName(list, draft.parent, title || 'New folder')
      this.save(scope, [...list, { ...draft, name }], at)
    } else {
      const changed = list.map(f => {
        if (f.id !== folderId(at)) return f
        if (note) return { ...f, note: title }
        if (key) return { ...f, links: f.links.map(l => l.key === key ? { key, ...(title && { alias: title }) } : l) }
        return { ...f, name: uniqueName(list.filter(r => r !== f), f.parent, title || f.name) }
      })
      this.save(scope, changed, at)
    }
  })
  private begin(at: string, create = false, note = false) {
    const scope = owner(at) ?? 'mine'
    const list = this.list(scope)
    const folder = this.folder(at)
    const parent = folder?.id ?? ''
    if (create) {
      const draft = { id: newId(), parent, name: uniqueName(list, parent, 'New folder'), note: '', links: [] }
      this.edit = { draft, at: folderPath(scope, [...list, draft], draft.id), value: draft.name }
    } else if (folder) {
      const key = shortcut(at)
      const link = folder.links.find(l => l.key === key)
      const value = note ? folder.note : key && known(key) ? link?.alias || settingLabel(key) : folder.name
      this.edit = { at, value, note }
    } else return
    this.go(this.edit.at)
  }
  private cancel() {
    const { at, draft } = this.edit ?? {}
    this.menu = this.edit = undefined
    this.adding = ''
    if (at) this.go(draft ? parentOf(at) : at)
    this.host.requestUpdate()
  }
  private readonly selectInput = (node?: Element) => {
    if (node instanceof HTMLInputElement) { node.focus(); node.select() }
  }
  decorate = (node: ExplorerNode) => {
    const edit = this.edit
    const editor = edit?.at === node.id ? html`<input ${ref(this.selectInput)} aria-label=${edit.note ? 'Folder description' : 'Name'}
      maxlength=${edit.note ? 300 : 64} .value=${edit.value}
      @input=${(e: Event) => { edit.value = (e.target as HTMLInputElement).value }}
      @blur=${() => { if (this.edit === edit) this.finish() }}
      @click=${(e: Event) => e.stopPropagation()}>` : undefined
    return { marked: this.marked.includes(node.id), drag: !!node.field || (!!owner(node.id) && !!folderId(node.id)), editor }
  }
  private target(event: Event) {
    for (const el of event.composedPath()) {
      if (el === this.host) break
      if (!(el instanceof HTMLElement)) continue
      if (treeElement(el)) return el.dataset.id ?? ''
      const field = markedField(el)
      if (field) return field
    }
    return ''
  }
  private group(at: string) {
    if (owner(at)) {
      const folder = this.folder(at)
      if (shortcut(at)) return folder?.links.map(l => parentOf(at) + '#' + l.key) ?? []
      return this.list(owner(at)!).filter(f => f.parent === folder?.parent).map(f => parentOf(at) + ' › ' + f.id)
    }
    const tree = this.tree?.shadowRoot
    if (at.startsWith('source#')) return [...(this.host.shadowRoot?.querySelector('setting-list')?.shadowRoot?.querySelectorAll<HTMLElement>('setting-row') ?? [])].map(markedField)
    return [...(tree?.querySelectorAll<HTMLElement>('[role=treeitem]') ?? [])]
      .map(el => el.dataset.id ?? '').filter(id => parentOf(id) === parentOf(at) && !!shortcut(id))
  }
  private readonly pick = (e: MouseEvent) => {
    const at = this.target(e)
    if (!at || this.edit || e.composedPath().some(el => el instanceof HTMLElement && el.matches('button,input,select,.twist'))) return
    if (e.ctrlKey || e.metaKey || e.shiftKey) {
      if (!shortcut(at) && !(owner(at) && folderId(at))) return
      e.preventDefault()
      e.stopPropagation()
      const group = this.group(at)
      const first = group.indexOf(this.last)
      const end = group.indexOf(at)
      const prior = this.marked.length ? this.marked.filter(id => group.includes(id)) : first >= 0 ? [this.last] : []
      this.tree?.requestUpdate()
      this.marked = e.shiftKey && first >= 0 && end >= 0 ? group.slice(Math.min(first, end), Math.max(first, end) + 1)
        : prior.includes(at) ? prior.filter(id => id !== at) : [...prior, at]
      if (!e.shiftKey) this.last = at
      this.host.requestUpdate()
      return
    }
    this.last = at
    if (this.marked.length) { this.tree?.requestUpdate(); this.marked = []; this.host.requestUpdate() }
  }
  private async importFolders(input: HTMLInputElement) {
    const file = input.files?.[0]
    input.value = ''
    if (!file) return
    try {
      const list = readFolders(JSON.parse(await readJSON(file)).folders)
      if (!list.length) throw Error('No personal folders in this file.')
      const paths = list.filter(row => !row.parent).map(row => folderPath('mine', list, row.id))
      this.pasteAt('~mine', collect('mine', list, paths, false))
    } catch { this.announce('Could not import folders. Check the file and folder limits.') }
  }
  private take(at: string, cut = false): Clip {
    const paths = this.marked.includes(at) ? this.marked : [at]
    const scope = owner(at)
    if (scope) return collect(scope, this.list(scope), paths, cut)
    return pickedFields(paths.map(shortcut).filter(known))
  }
  private pasteAt(at: string, clip: Clip, reorder = false) {
    const scope = owner(at)
    if (!scope) return
    const list = this.list(scope)
    const before = shortcut(at)
    const folder = this.folder(at)
    const sibling = reorder && clip.folders.length && clip.cut && clip.from === scope && folder && clip.folders.some(f => f.parent === folder.parent)
    const parent = sibling ? folder.parent : folder?.id ?? ''
    const next = paste(scope, list, parent, clip, sibling ? folder.id : before)
    this.save(scope, next, folderPath(scope, next, parent))
  }
  openPanel(at: string, keep = false) {
    const scope = owner(at)
    const folder = this.folder(at)
    if (scope && folder) {
      emit(this.host, 'open-folder-panel', {
        path: folderPath(scope, this.list(scope), folder.id), name: folder.name, links: folder.links, keep,
      })
    } else {
      const path = at.split('#')[0]!
      const node = collection(path) && this.lookup(path)
      if (!node) return
      const links = fieldsIn(node).map(key => ({ key }))
      if (links.length) emit(this.host, 'open-folder-panel', { path, name: node.label, links, keep })
    }
  }
  private command(action: ExplorerAction, at: string) {
    const scope = owner(at)
    this.menu = undefined
    this.run(() => {
      if (action === 'cancel') return this.cancel()
      if (action === 'accept') return this.finish()
      if (action === 'create') return this.begin(at, true)
      if (action === 'rename') return this.begin(at)
      if (action === 'panel' || action === 'window') return this.openPanel(at, action === 'window')
      if (action === 'menu') return this.open(at)
      if (action === 'select') {
        this.tree?.requestUpdate()
        this.marked = this.group(at)
        return
      }
      if (action === 'undo') {
        const step = this.recent.at(-1)
        if (!step) return
        if (JSON.stringify(this.list(step.scope)) !== JSON.stringify(step.after)) {
          this.recent.pop()
          return this.announce('Folders changed since that edit.')
        }
        this.save(step.scope, step.before, step.path, true)
        this.recent.pop()
        return
      }
      if (action === 'paste') {
        if (!scope || !this.clip) return
        this.pasteAt(at, this.clip)
        if (this.clip.cut) this.clip = undefined
        return
      }
      if (!shortcut(at) && !(scope && folderId(at))) return
      if (action === 'remove' && scope) {
        this.save(scope, without(this.list(scope), this.take(at)), parentOf(at))
        return
      }
      if (action === 'cut' || action === 'copy') {
        this.clip = this.take(at, action === 'cut')
        this.announce(action === 'cut' ? 'Cut · choose a destination' : 'Copied · choose a destination')
      }
    })
    // Let the scene owner publish new folders before the tree replaces the
    // inline draft. Otherwise a refresh falls back to the parent folder.
    this.host.requestUpdate()
  }
  private readonly keyboard = (e: KeyboardEvent) => {
    if (this.devices?.testing || this.devices?.learn || e.isComposing) return
    const el = e.composedPath()[0]
    if (!(el instanceof HTMLElement)) return
    const action = this.keys.lookup(explorerChord(e))
    if (this.edit && el === this.tree?.shadowRoot?.querySelector('.row input')) {
      if (action !== 'accept' && action !== 'cancel') {
        e.stopPropagation()
        return
      }
    } else if (!(this.adding && action === 'cancel' && el.closest('.folder-picker'))) {
      if (isInput(el) || el.isContentEditable || !action || action === 'accept') return
      if (action === 'cancel' && !this.menu && !this.adding) return
      if (!treeElement(el) && !this.menu && !el.closest('.folder-bar') && action !== 'create') return
      if (action === 'undo' && !this.recent.length) return
    }
    e.stopPropagation()
    e.preventDefault()
    if (!e.repeat) this.command(action, this.menu?.at || this.target(e) || this.current())
  }
  private readonly startDrag = (event: DragEvent) => {
    const at = this.target(event)
    if (!at || !event.dataTransfer) return
    this.dragging = this.take(at, !!owner(at) && !event.ctrlKey && !event.metaKey)
    event.dataTransfer.effectAllowed = 'copyMove'
    event.dataTransfer.setData('text/plain', this.dragging.links.map(link => link.key).join(', '))
  }
  private readonly endDrag = () => {
    this.dragging = undefined
    this.over?.removeAttribute('data-drop')
    this.over = undefined
  }
  private readonly dragOver = (event: DragEvent) => {
    const scope = owner(this.target(event))
    this.over?.removeAttribute('data-drop')
    if (!this.dragging || !scope) return
    event.preventDefault()
    if (event.dataTransfer) event.dataTransfer.dropEffect = this.dragging.cut && scope === this.dragging.from ? 'move' : 'copy'
    this.over = event.composedPath().find((el): el is HTMLElement => el instanceof HTMLElement && el.matches('.row'))
    this.over?.setAttribute('data-drop', '')
  }
  private readonly drop = (event: DragEvent) => {
    const clip = this.dragging
    const at = this.target(event)
    this.endDrag()
    if (!clip || !owner(at)) return
    event.preventDefault()
    event.stopPropagation()
    const rect = event.composedPath().find((el): el is HTMLElement => el instanceof HTMLElement && el.matches('.row'))?.getBoundingClientRect()
    this.run(() => this.pasteAt(at, clip, !!rect && event.clientY < rect.top + rect.height * .3))
  }
  private readonly context = (event: MouseEvent) => {
    if (this.edit) return
    const el = event.composedPath()[0]
    if (!(el instanceof Element) || isInput(el)) return
    const at = this.target(event) || (owner(this.current()) ? this.current() : '')
    if (!owner(at) && !shortcut(at) && !collection(at)) return
    event.preventDefault()
    event.stopPropagation()
    this.open(at, event.clientX, event.clientY)
  }
  private open(at: string, x?: number, y?: number) {
    const b = this.host.getBoundingClientRect()
    if (!this.marked.includes(at)) { this.marked = []; this.tree?.requestUpdate() }
    this.menu = { at, x: x ?? b.left + 12, y: y ?? b.top + 42 }
    this.host.requestUpdate()
  }
  private readonly position = (element?: Element) => {
    const menu = this.menu
    if (!menu || !(element instanceof HTMLElement)) return
    void this.host.updateComplete.then(() => {
      if (!element.isConnected || !this.menu) return
      element.showPopover()
      element.style.left = Math.max(6, Math.min(menu.x, innerWidth - element.offsetWidth - 8)) + 'px'
      element.style.top = Math.max(6, Math.min(menu.y, innerHeight - element.offsetHeight - 8)) + 'px'
      element.querySelector('button')?.focus({ preventScroll: true })
    })
  }
  private popup(menu: Menu) {
    const { at } = menu
    const scope = owner(at)
    const folder = this.folder(at)
    const field = shortcut(at)
    const button = (action: ExplorerAction) => html`<button @click=${() => this.command(action, at)}>
      ${explorerCommands[action][0]} <small>${this.keys.layout[action]}</small></button>`
    const other = scope === 'mine' ? 'shared' : 'mine'
    const destinations = (to: Scope) => this.list(to).map(f => {
      const path = folderPath(to, this.list(to), f.id)
      return html`<button @click=${() => this.run(() => {
        this.menu = undefined
        this.pasteAt(path, this.take(at))
      })}>${to === 'mine' ? 'My folders' : 'Scene'} › ${f.name}</button>`
    })
    return html`<div class="folder-menu" popover="manual" ${ref(this.position)}>
      ${menu.picker ? html`<small>Add to folder</small>${destinations('mine')}${destinations('shared')}` : html`
        ${scope ? button('create') : nothing}
        ${at === '~mine' ? html`<button @click=${() => {
          saveJSON(JSON.stringify({ folders: this.mine }, null, 2), 'Explorer folders')
          this.cancel()
        }}>Export folders</button>
          <button @click=${(e: Event) => ((e.currentTarget as HTMLElement).nextElementSibling as HTMLInputElement)?.click()}>Import folders</button>
          <input type="file" accept=".json" hidden @change=${(e: Event) => { void this.importFolders(e.target as HTMLInputElement); this.cancel() }}>` : nothing}
        ${!field && (folder || (collection(at) && this.lookup(at)?.count)) ? html`${button('window')}${button('panel')}` : nothing}
        ${folder ? button('rename') : nothing}
        ${folder && !field ? html`<button @click=${() => { this.menu = undefined; this.begin(at, false, true) }}>Edit description</button>
          ${scope === 'shared' ? html`<button @click=${() => this.run(() => {
            this.menu = undefined
            this.save('shared', this.list('shared').map(({ start, ...row }) =>
              !folder.start && row.id === folder.id ? { ...row, start: true } : row), at)
          })}>${folder.start ? 'Clear starting folder' : 'Open first in this scene'}</button>` : nothing}
          <button @click=${() => this.run(() => {
            this.menu = undefined
            this.pasteAt('~' + other, this.take(at))
          })}>${scope === 'mine' ? 'Copy to scene' : 'Keep in My folders'}</button>
          <button @click=${() => this.run(() => {
            this.menu = undefined
            this.pasteAt(parentOf(at), this.take(at))
          })}>Duplicate</button>` : nothing}
        ${field && (this.mine.length || this.host.base.explorerFolders.length) ? html`<button @click=${() => { menu.picker = true; this.host.requestUpdate() }}>Add to folder…</button>` : nothing}
        ${folder || field ? button('copy') : nothing}
        ${folder ? button('cut') : nothing}
        ${scope && this.clip ? button('paste') : nothing}
        ${folder ? button('remove') : nothing}
        ${this.recent.length ? button('undo') : nothing}
      `}
      <button @click=${() => this.cancel()}>Close</button>
    </div>`
  }
  private chooser(at: string) {
    const folder = this.folder(at)
    if (!folder) return nothing
    const query = this.filter.trim()
    const found = query ? searchSettings(query, this.host.base).filter(key => !folder.links.some(l => l.key === key)).slice(0, 15) : []
    return html`<section class="folder-picker">
      <input type="search" aria-label="Find settings to add" placeholder="Find settings to add" .value=${this.filter}
        @input=${(e: Event) => { this.filter = (e.target as HTMLInputElement).value; this.host.requestUpdate() }}>
      <button @click=${() => this.cancel()}>Done</button>
      ${found.map(key => html`<button @click=${() => this.run(() => {
        this.pasteAt(at, pickedFields([key]))
        this.adding = at
      })}>+ ${settingLabel(key)} <small>${pathFor(key)}</small></button>`)}
      ${query && !found.length ? html`<small>No more matching controls</small>` : nothing}
    </section>`
  }
  header(at: string) {
    const scope = owner(at)
    const f = this.folder(at)
    if (!scope) return nothing
    return html`<div class="folder-bar">
      <button @click=${() => this.command('create', at)}>New folder</button>
      ${f ? html`<button @click=${() => {
        this.adding = at
        this.filter = ''
        this.host.requestUpdate()
        void this.host.updateComplete.then(() => this.host.shadowRoot?.querySelector<HTMLInputElement>('.folder-picker input')?.focus())
      }}>Add settings</button>` : nothing}
      ${f ? html`<button aria-label="Open as compact panel" @click=${() => this.command('panel', at)}>Panel</button>` : nothing}
      <button aria-label="Folder actions" @click=${(e: MouseEvent) => this.open(at, e.clientX, e.clientY)}>•••</button>
      ${this.clip ? html`<button @click=${() => this.command('paste', at)}>Paste</button>` : nothing}
    </div>
    <small class="ownership">${scope === 'mine' ? (this.memory ? 'This session only' : 'Saved on this device') : 'Shared with ' + (this.host.scene || 'this scene')}</small>
    ${f?.note ? html`<p class="instructions">${f.note}</p>` : nothing}
    ${this.adding === at ? this.chooser(at) : nothing}`
  }
  overlays() {
    return html`${this.menu ? this.popup(this.menu) : nothing}
      ${this.message || this.marked.length ? html`<div class="folder-bar" role="status">
        <small>${this.message || this.marked.length + ' selected'}</small>
        ${this.marked.length ? html`<button @click=${() => this.command('copy', this.marked[0]!)}>Copy</button>` : nothing}
        ${this.recent.length ? html`<button @click=${() => this.command('undo', this.current())}>Undo</button>` : nothing}</div>` : nothing}`
  }
}
