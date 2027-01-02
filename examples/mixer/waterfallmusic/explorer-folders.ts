import {
  collectionStorage,
  type ExplorerCollections,
  folderStorage,
  linkAddress,
  linkKey,
  original,
} from '@waterfallmusic/sdk/explorer-collections'
import { provideValueKeys } from '@waterfallsim/studio/ui/precise-value'
import { findRows, type SongNode, songRow, songTrail } from '@waterfallmusic/sdk/explorer-nodes'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import type { Devices } from '@waterfallsim/studio/controls/devices'
import {
  type ExplorerAction,
  explorerCommands,
  ExplorerKeys,
} from '@waterfallsim/studio/controls/explorer-keys'
import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import {
  type ControlFolder,
  type Folders,
  folderText,
  readFolders,
} from '@waterfallsim/studio/scene/control-folders'
import '@waterfallsim/studio/ui/action-menu'
import '@waterfallsim/studio/ui/search-field'
import { emit } from '@waterfallsim/studio/ui/events'
import {
  type Clip,
  collect,
  folderPath,
  newId,
  owner,
  paste,
  type Scope,
  uniqueName,
  without,
} from '@waterfallsim/studio/ui/folder-library'
import { downloadText, readJSON } from '@waterfallsim/studio/ui/json-files'
import type { TreeNode, TreeView } from '@waterfallsim/studio/ui/tree-view'
import { css, html, nothing, type ReactiveController, type ReactiveControllerHost } from 'lit'
import { createRef, ref } from 'lit/directives/ref.js'

interface Host extends HTMLElement, ReactiveControllerHost {
  readonly tree: TreeView | null | undefined
  readonly folderNodes: readonly SongNode[]
  explorerKeys?: ExplorerKeys | undefined
  devices?: Devices | undefined
}
interface Edit {
  at: string
  value: string
  description: boolean
}
interface Menu {
  at: string
  x: number
  y: number
  picker?: boolean
}
interface Undo {
  /** In ms, on the clock of the song's history. */
  at: number
  scope: Scope
  before: Folders
  after: Folders
  path: string
}

const parentOf = (at: string) => at.slice(0, Math.max(0, at.lastIndexOf('/')))
const last = (at: string) => at.slice(at.lastIndexOf('/') + 1)
const pathTo = (scope: Scope, list: Folders, id: string) => folderPath(scope, list, id).replaceAll(' › ', '/')
const collection = (at: string) =>
  at === '~recent' || at === '~favorites' || at === '~changed' || /^~tags\/[^/]+$/.test(at)
const isInput = (el: Element) => el.matches('input, textarea, select, [contenteditable=true]')
const address = (at: string) => (at.startsWith('~') ? decodeURIComponent(last(at)) : at)
const linkAt = (at: string) => (owner(at) && last(at).includes('%23') ? linkKey(address(at)) : '')
const container = (at: string) => (linkAt(at) ? parentOf(at) : at)
const source = (paths: string[]): Clip => ({
  parent: '',
  folders: [],
  links: [...new Set(paths.map(address))].map(id => ({ key: linkKey(id) })),
})

export const folderStyles = css`
  .folder-bar, .folder-status { display:flex; align-items:center; flex-wrap:wrap; gap:6px; margin-block:6px; }
  .folder-bar button, .folder-status button { padding-inline:9px; min-height:32px; }
  .folder-note, .folder-owner { font-size:var(--ui-detail); color:var(--ui-muted); overflow-wrap:anywhere; }
  .folder-owner { display:block; margin-block-end:10px; }
  .folder-status { position:absolute; inset:auto 8px 5px auto; background:var(--ui-panel, #192327);
    border:var(--ui-stroke); font-size:var(--ui-label); padding:5px 8px; border-radius:6px; max-width:95%; z-index:1; }
  .folder-picker { min-width:0; display:grid; gap:6px; margin-block:8px; }
  .folder-options { display:grid; gap:4px; max-height:190px; overflow:auto; }
  .folder-options button { text-align:start; justify-self:stretch; }
  .folders form { display:flex; min-width:0; gap:6px; }
  .folders input { flex:1; min-width:0; }
  @media (pointer:coarse) {
    .folder-bar button, .folder-options button, .folder-status button { min-height:40px; }
  }
`

/** Keep references, aliases and descriptions outside the song until the
 * user explicitly adds them to Song folders. The two roots share Studio's
 * clipboard, validation rules and keyboard layout, but never their data. */
export class MusicFolders implements ReactiveController {
  private project!: MusicProject
  private rows: readonly SongNode[] = []
  private scene: object | undefined
  private readonly factory = new ExplorerKeys()
  private recent: Undo[] = []
  private clip: Clip | undefined
  private dragging: Clip | undefined
  private over: HTMLElement | undefined
  private edit: Edit | undefined
  private menu: Menu | undefined
  private marked: string[] = []
  private anchor = ''
  private adding = ''
  private query = ''
  private limit = 40
  private message = ''
  private timer: ReturnType<typeof setTimeout> | undefined
  private readonly file = createRef<HTMLInputElement>()

  constructor(
    private host: Host,
    private library: ExplorerCollections,
    private visit: (path: string) => void | Promise<void>,
  ) {
    host.addController(this)
    provideValueKeys(host, () => this.actionFor)
    host.addEventListener('keydown', inputDispatcher.focused(this.keyboard), true)
    host.addEventListener('click', this.pick, true)
    host.addEventListener('contextmenu', this.context)
    host.addEventListener('dragstart', this.startDrag)
    host.addEventListener('dragover', this.dragOver)
    host.addEventListener('dragend', this.endDrag)
    host.addEventListener('drop', this.drop)
  }
  private get keys() {
    return this.host.explorerKeys ?? this.factory
  }
  readonly actionFor = (e: KeyboardEvent) =>
    this.host.devices?.testing || this.host.devices?.learn ? undefined : this.keys.actionFor(e)
  private get tree() {
    return this.host.tree
  }
  private get nodes() {
    return this.host.folderNodes
  }
  private get current() {
    return this.tree?.selected ?? ''
  }
  private list(scope: Scope) {
    return scope === 'mine' ? this.library.mine : this.project.settings.explorerFolders
  }
  private folder(at: string) {
    const scope = owner(at)
    return scope && this.list(scope).find(f => f.id === last(container(at)))
  }
  hostConnected() {
    window.addEventListener('storage', this.load)
    window.addEventListener('music-folders-change', this.load)
    window.addEventListener('music-collections-change', this.load)
    window.addEventListener('bindings-change', this.refresh)
  }
  hostDisconnected() {
    window.removeEventListener('storage', this.load)
    window.removeEventListener('music-folders-change', this.load)
    window.removeEventListener('music-collections-change', this.load)
    window.removeEventListener('bindings-change', this.refresh)
    this.clear()
  }
  private readonly refresh = () => {
    this.tree?.requestUpdate()
    this.host.requestUpdate()
  }
  private readonly load = (e: Event) => {
    if (e instanceof StorageEvent && e.key && e.key !== collectionStorage && e.key !== folderStorage) return
    if (e instanceof CustomEvent && e.detail === this.library) return
    const before = this.library.mine
    this.library.reload()
    if (this.edit?.at.startsWith('~mine') && JSON.stringify(before) !== JSON.stringify(this.library.mine)) {
      this.edit = this.library.draft = undefined
      this.announce('Folders changed in another tab. Try again.')
    }
    this.refresh()
  }
  private clear() {
    clearTimeout(this.timer)
    this.edit = this.menu = this.library.draft = undefined
    this.marked = []
    this.message = this.adding = this.anchor = ''
    this.endDrag()
  }
  update(project: MusicProject, rows: readonly SongNode[]) {
    this.project = project
    this.rows = rows
    if (this.scene === project.scene) return
    this.scene = project.scene
    this.clear()
    this.recent = this.recent.filter(item => item.scope === 'mine')
    if (this.clip?.from === 'shared') this.clip = { ...this.clip, cut: false }
    const list = this.list('shared')
    const first = list.find(f => f.start)
    return first ? pathTo('shared', list, first.id) : undefined
  }
  private announce(text: string) {
    clearTimeout(this.timer)
    this.message = text
    this.timer = setTimeout(() => {
      this.message = ''
      this.host.requestUpdate()
    }, 4500)
    this.host.requestUpdate()
  }
  private run(task: () => void) {
    const before = this.library.mine
    try {
      task()
    } catch (error) {
      // A conflicting save loaded another tab's library. Blur must not retry the old name.
      if (before !== this.library.mine && this.edit?.at.startsWith('~mine/'))
        this.edit = this.library.draft = undefined
      this.announce(error instanceof Error ? error.message : 'Cannot save folder')
    }
    this.refresh()
  }
  private go(at: string) {
    this.marked = []
    const visit = this.visit(at)
    this.refresh()
    // The host opens ancestors and moves focus while revealing a path.
    // Let that finish before focusing an inline editor or blur commits it.
    void Promise.resolve(visit).then(async () => {
      await this.host.updateComplete
      const tree = this.tree
      if (!tree) return
      await tree.updateComplete
      if (tree.selected !== at) return
      if (this.edit?.at === at) {
        const row = await tree.showNode(at)
        const input = row?.querySelector<HTMLInputElement>('[data-folder-edit]')
        input?.focus()
        input?.select()
      } else if (this.adding === at) this.focusPicker()
      else await tree.focusNode(at)
    })
  }
  private save(scope: Scope, list: Folders, path: string, keep = false, undo = false) {
    // An old inline editor can blur after Open but before the next render.
    if (scope === 'shared' && this.scene !== this.project.scene) return
    const before = this.list(scope)
    const after = readFolders(list)
    if (JSON.stringify(before) !== JSON.stringify(after)) {
      if (scope === 'mine') this.library.savePersonal(after)
      else this.project.tune({ explorerFolders: after }, { keepClock: true })
      if (!undo) {
        this.recent.push({
          at: Date.now(),
          scope,
          before,
          after,
          path: this.library.draft ? parentOf(path) : this.current,
        })
        if (this.recent.length > 30) this.recent.shift()
      }
    }
    this.edit = this.library.draft = undefined
    if (!keep) {
      this.adding = ''
      this.go(path)
    }
    if (scope === 'mine' && this.library.temporary)
      this.announce('Saved for this session only. Export your folders before closing Explorer.')
    else if (undo) this.announce('Folder edit undone')
    else this.message = ''
  }
  /** On a row the newest edit goes first, of the song or of a folder. The buttons
   * above a folder speak of that folder alone. `song` is when the song's last edit
   * was made. Without this a click on a row kept Undo away from the song. */
  takesUndo(e: KeyboardEvent, song: number) {
    const action = this.actionFor(e)
    // The key can have another folder command.
    if (action !== 'undo') return !!action
    // Song folders are in the song, and its Undo may have taken this edit back before.
    const gone = (step: Undo) =>
      step.scope === 'shared' && JSON.stringify(this.list('shared')) !== JSON.stringify(step.after)
    let step = this.recent.at(-1)
    while (step && gone(step)) {
      this.recent.pop()
      step = this.recent.at(-1)
    }
    const el = e.composedPath()[0]
    return !!step && (step.at > song || (el instanceof Element && el.matches('.folder-bar button')))
  }
  private undo() {
    const step = this.recent.at(-1)
    if (!step) return
    if (JSON.stringify(this.list(step.scope)) !== JSON.stringify(step.after)) {
      this.recent.pop()
      return this.announce('Folders changed since that edit.')
    }
    this.save(step.scope, step.before, step.path, false, true)
    this.recent.pop()
  }
  private begin(at: string, create = false, description = false) {
    const scope = owner(at) ?? 'mine'
    const list = this.list(scope)
    const folder = this.folder(at)
    if (create) {
      const parent = folder?.id ?? ''
      const name = uniqueName(list, parent, 'New folder')
      const draft = { id: newId(), parent, name, note: '', links: [] }
      readFolders([...list, draft])
      this.library.draft = { scope, folder: draft }
      this.edit = { at: pathTo(scope, [...list, draft], draft.id), value: name, description }
    } else if (folder) {
      const link = folder.links.find(l => l.key === linkAt(at))
      const value = description
        ? folder.note
        : link
          ? link.alias || songRow(this.nodes, at)?.label || ''
          : folder.name
      this.edit = { at, value, description }
    } else return
    this.adding = ''
    this.go(this.edit.at)
  }
  private finish = () =>
    this.run(() => {
      if (!this.edit) return
      const { at, value, description } = this.edit
      const scope = owner(at)!
      const list = this.list(scope)
      const draft = this.library.draft?.folder
      const text = folderText(value, description ? 300 : 64)
      if (draft) {
        this.save(
          scope,
          [...list, { ...draft, name: uniqueName(list, draft.parent, text || 'New folder') }],
          at,
        )
        return
      }
      const folder = this.folder(at)
      if (!folder) throw Error('The folder has moved.')
      const key = linkAt(at)
      this.save(
        scope,
        list.map(f => {
          if (f !== folder) return f
          if (description) return { ...f, note: text }
          if (key)
            return {
              ...f,
              links: f.links.map(l => (l.key === key ? { key, ...(text && { alias: text }) } : l)),
            }
          return {
            ...f,
            name: uniqueName(
              list.filter(row => row !== f),
              f.parent,
              text || f.name,
            ),
          }
        }),
        at,
      )
    })
  private cancel() {
    if (this.menu) {
      const at = this.menu.at
      this.menu = undefined
      void this.tree?.focusNode(at)
      return
    }
    const at = this.edit?.at ?? this.adding
    const path = this.library.draft ? parentOf(at) : at
    this.edit = this.library.draft = this.menu = undefined
    this.adding = ''
    this.marked = []
    if (path) this.go(path)
  }
  markedRow(id: string) {
    return this.marked.includes(id)
  }
  readonly decorate = (node: TreeNode) => {
    const edit = this.edit
    const editor =
      edit?.at === node.id
        ? html`<input data-folder-edit aria-label=${edit.description ? 'Folder description' : 'Name'}
      maxlength=${edit.description ? 300 : 64} .value=${edit.value}
      @input=${(e: Event) => {
        edit.value = (e.target as HTMLInputElement).value
      }}
      @blur=${() => {
        if (this.edit === edit) this.finish()
      }}
      @click=${(e: Event) => e.stopPropagation()} @dblclick=${(e: Event) => e.stopPropagation()}>`
        : undefined
    return {
      marked: this.marked.includes(node.id),
      drag: !!(node as SongNode).field || !!this.folder(node.id),
      fields: !!owner(node.id),
      actionKey: this.keys.layout.jump.replace('Ctrl+', 'Control+'),
      editor,
    }
  }
  private target(e: Event) {
    for (const el of e.composedPath()) {
      if (el === this.host) break
      if (el instanceof HTMLElement && el.matches('[role=treeitem], .control[data-id]'))
        return el.dataset.id ?? ''
    }
    return ''
  }
  private group(at: string) {
    const trail = songTrail(this.nodes, at)
    const node = trail.at(-1)
    if (!node || (!node.field && !this.folder(at))) return []
    return (trail.at(-2)?.children ?? []).filter(row => !!row.field === !!node.field).map(row => row.id)
  }
  private readonly pick = (e: MouseEvent) => {
    const at = this.target(e)
    if (
      !at ||
      this.edit ||
      e
        .composedPath()
        .some(el => el instanceof Element && el.matches('button:not(.address),input,select,.twist'))
    )
      return
    if (e.ctrlKey || e.metaKey || e.shiftKey) {
      const siblings = this.group(at)
      const end = siblings.indexOf(at)
      if (end < 0) return
      e.preventDefault()
      e.stopPropagation()
      const first = siblings.indexOf(this.anchor)
      const picked = this.marked.length
        ? this.marked.filter(id => siblings.includes(id))
        : first >= 0
          ? [this.anchor]
          : []
      this.marked =
        e.shiftKey && first >= 0
          ? siblings.slice(Math.min(first, end), Math.max(first, end) + 1)
          : picked.includes(at)
            ? picked.filter(id => id !== at)
            : [...picked, at]
      if (!e.shiftKey) this.anchor = at
    } else {
      this.anchor = at
      if (!this.marked.length) return
      this.marked = []
    }
    this.refresh()
  }
  private selection(at: string) {
    if (!this.marked.includes(at)) return [at]
    // A filter or a track edit can hide marked siblings. Never remove
    // hidden shortcuts, even if the command follows the filter immediately.
    const visible = new Set(this.group(at))
    return this.marked.filter(id => visible.has(id))
  }
  private take(at: string, cut = false) {
    const paths = this.selection(at)
    const scope = owner(at)
    if (scope) {
      const list = this.list(scope)
      const selected = paths.map(path => {
        const key = linkAt(path)
        return container(path).replaceAll('/', ' › ') + (key ? '#' + key : '')
      })
      return collect(scope, list, selected, cut)
    }
    return source(paths.filter(id => songRow(this.nodes, id)?.field))
  }
  private pasteAt(at: string, clip: Clip, reorder = false) {
    const scope = owner(at)
    if (!scope) return
    const list = this.list(scope)
    const folder = this.folder(at)
    const sibling =
      reorder &&
      clip.cut &&
      clip.from === scope &&
      folder &&
      clip.folders.some(f => f.parent === folder.parent)
    const parent = sibling ? folder.parent : (folder?.id ?? '')
    const result = paste(scope, list, parent, clip, sibling ? folder.id : linkAt(at))
    if (result !== list) this.save(scope, result, pathTo(scope, result, parent))
  }
  private shift(at: string, direction: number) {
    const scope = owner(at)!
    const folder = this.folder(at)!
    const list = this.list(scope)
    const siblings = this.group(at)
    const next = siblings.indexOf(at) + direction
    if (next < 0 || next >= siblings.length) return
    const before = siblings[next + (direction > 0 ? 1 : 0)]
    const key = linkAt(at)
    this.marked = []
    const result = paste(
      scope,
      list,
      key ? folder.id : folder.parent,
      this.take(at, true),
      before ? (key ? linkAt(before) : last(before)) : '',
    )
    this.save(scope, result, at)
  }
  private openPanel(at: string, keep: boolean) {
    const path = container(at)
    const row = songRow(this.nodes, path)
    if (!row) return
    const folder = this.folder(at)
    const links = folder
      ? folder.links.map(l => ({ ...l, key: linkAddress(l.key) })).filter(l => l.key)
      : (row.children?.filter(child => child.field).map(child => ({ key: original(child) })) ?? [])
    emit(this.host, 'open-folder-panel', { path, name: row.label, links, keep })
  }
  private command(action: ExplorerAction, at: string) {
    const scope = owner(at)
    this.menu = undefined
    this.run(() => {
      if (action === 'create') return this.begin(at, true)
      if (action === 'rename') return this.begin(at)
      if (action === 'panel' || action === 'window') return this.openPanel(at, action === 'window')
      if (action === 'select') {
        this.marked = this.group(at)
        return
      }
      if (action === 'undo') return this.undo()
      if (action === 'paste') {
        if (!scope || !this.clip) return
        this.pasteAt(at, this.clip)
        if (this.clip.cut) this.clip = undefined
        return
      }
      const row = songRow(this.nodes, at)
      if (!row?.field && !this.folder(at)) return
      if (action === 'remove' && parentOf(at) === '~recent') {
        const remove = new Set(this.selection(at).map(address))
        this.library.update('~recent', ids => ids.filter(id => !remove.has(id)))
        return this.go('~recent')
      }
      if (action === 'remove' && scope)
        return this.save(scope, without(this.list(scope), this.take(at)), parentOf(at))
      if (action === 'copy' || (action === 'cut' && scope)) {
        this.clip = this.take(at, action === 'cut')
        this.announce(action === 'cut' ? 'Cut · choose a destination' : 'Copied · choose a destination')
      }
    })
  }
  private readonly keyboard = (e: KeyboardEvent) => {
    if (e.isComposing || e.keyCode === 229) return
    const el = e.composedPath()[0]
    const action = this.actionFor(e)
    if (!(el instanceof HTMLElement) || action === 'jump') return
    if (this.edit && el.hasAttribute('data-folder-edit')) {
      e.stopPropagation()
      if (action !== 'accept' && action !== 'cancel') return
      e.preventDefault()
      if (!e.repeat) action === 'accept' ? this.finish() : this.cancel()
      return
    }
    if (!action || action === 'accept') return
    const picker = e.composedPath().some(node => node instanceof Element && node.matches('.folder-picker'))
    if (action === 'cancel' && (this.menu || this.marked.length || (picker && !this.query))) {
      e.preventDefault()
      e.stopPropagation()
      this.cancel()
      this.refresh()
      return
    }
    if (action === 'cancel' || isInput(el) || el.isContentEditable) return
    if (
      !el.matches('[role=treeitem], .control[data-id], .control > button.address') &&
      !this.menu &&
      !el.closest('.folder-bar') &&
      action !== 'create'
    )
      return
    if (action === 'undo' && !this.recent.length) return
    const at = this.menu?.at || this.target(e) || this.current
    if ((action === 'window' || action === 'panel') && !this.folder(at) && !collection(at)) return
    e.stopPropagation()
    e.preventDefault()
    if (e.repeat) return
    if (action === 'menu') {
      const box = el.getBoundingClientRect()
      this.open(at, box.left + 12, box.bottom)
    } else this.command(action, at)
  }
  private readonly startDrag = (event: DragEvent) => {
    const target = event.composedPath()[0]
    if (target instanceof Element && isInput(target)) return
    const at = this.target(event)
    if (!at || !event.dataTransfer) return
    // A fader's own drag or mapping gesture still belongs to its editor.
    if (target instanceof Element && !target.closest('.row[draggable=true], .address[draggable=true]')) return
    this.dragging = this.take(at, !!owner(at) && !event.ctrlKey && !event.metaKey)
    event.dataTransfer.effectAllowed = 'copyMove'
    event.dataTransfer.setData(
      'text/plain',
      this.dragging.links.map(link => linkAddress(link.key)).join(', '),
    )
  }
  private readonly endDrag = () => {
    this.dragging = undefined
    this.over?.removeAttribute('data-drop')
    this.over = undefined
  }
  private readonly dragOver = (event: DragEvent) => {
    const scope = owner(this.target(event))
    this.over?.removeAttribute('data-drop')
    if (!scope || !this.dragging) return
    event.preventDefault()
    if (event.dataTransfer)
      event.dataTransfer.dropEffect = this.dragging.cut && this.dragging.from === scope ? 'move' : 'copy'
    this.over = event
      .composedPath()
      .find((el): el is HTMLElement => el instanceof HTMLElement && el.matches('.row, .control[data-id]'))
    this.over?.setAttribute('data-drop', '')
  }
  private readonly drop = (event: DragEvent) => {
    const at = this.target(event)
    const clip = this.dragging
    const rect = event
      .composedPath()
      .find((el): el is HTMLElement => el instanceof HTMLElement && el.matches('.row, .control[data-id]'))
      ?.getBoundingClientRect()
    this.endDrag()
    if (!clip || !owner(at)) return
    event.preventDefault()
    event.stopPropagation()
    this.run(() => this.pasteAt(at, clip, !!rect && event.clientY < rect.top + rect.height * 0.3))
  }
  private readonly context = (event: MouseEvent) => {
    const el = event.composedPath()[0]
    if (this.edit || !(el instanceof Element) || isInput(el)) return
    const at = this.target(event) || this.current
    if (!owner(at) && !collection(at) && !songRow(this.nodes, at)?.field) return
    event.preventDefault()
    event.stopPropagation()
    this.open(at, event.clientX, event.clientY)
  }
  private open(at: string, x: number, y: number) {
    if (!this.marked.includes(at)) this.marked = []
    this.menu = { at, x, y }
    this.refresh()
  }
  private async importFolders(input: HTMLInputElement) {
    const file = input.files?.[0]
    input.value = ''
    if (!file) return
    try {
      const list = readFolders(JSON.parse(await readJSON(file)).folders)
      if (!list.length || list.some(row => row.links.some(link => !linkAddress(link.key)))) {
        throw Error('No WaterfallMusic folders found.')
      }
      const roots = list.filter(row => !row.parent).map(row => folderPath('mine', list, row.id))
      this.run(() => this.pasteAt('~mine', collect('mine', list, roots, false)))
    } catch {
      this.announce('Could not import folders. Check the WaterfallMusic file and folder limits.')
    }
  }
  private destinations() {
    return (['mine', 'shared'] as const).flatMap(scope => {
      const list = this.list(scope)
      const root = scope === 'mine' ? 'My folders' : 'Song folders'
      return list.map(folder => {
        const path = pathTo(scope, list, folder.id)
        const names = path
          .split('/')
          .slice(1)
          .map(id => list.find(f => f.id === id)?.name)
        return { scope, folder, path, title: [root, ...names].join(' › ') }
      })
    })
  }
  private popup(menu: Menu) {
    const { at } = menu
    const scope = owner(at)
    const folder = this.folder(at)
    const row = songRow(this.nodes, at)
    const field = row?.field
    const actions: { id: string; label: string; detail: string; run: () => void }[] = []
    const item = (label: string, run: () => void, detail = '') =>
      actions.push({ id: String(actions.length), label, detail, run })
    const command = (action: ExplorerAction, label: string = explorerCommands[action][0]) =>
      item(label, () => this.command(action, at), this.keys.layout[action])
    if (menu.picker) {
      for (const to of this.destinations()) item(to.title, () => this.pasteAt(to.path, this.take(at)))
    } else {
      if (scope && !field) command('create')
      if (at === '~mine') {
        item('Export folders', () =>
          downloadText(
            JSON.stringify({ folders: this.library.mine }, null, 2),
            'WaterfallMusic folders.json',
            'json',
          ),
        )
        item('Import folders', () => this.file.value?.click())
      }
      if (!field && (folder || (collection(at) && row?.count))) {
        command('window')
        command('panel')
      }
      if (folder) {
        command('rename')
        if (!field) {
          item('Edit description', () => this.begin(at, false, true))
          if (scope === 'shared')
            item(folder.start ? 'Clear starting folder' : 'Open first in this song', () => {
              this.save(
                'shared',
                this.list('shared').map(({ start, ...f }) =>
                  !folder.start && f.id === folder.id ? { ...f, start: true } : f,
                ),
                at,
              )
            })
          item(scope === 'mine' ? 'Copy to song' : 'Keep in My folders', () =>
            this.pasteAt(scope === 'mine' ? '~shared' : '~mine', this.take(at)),
          )
          item('Duplicate', () => this.pasteAt(parentOf(at), this.take(at)))
        }
        const group = this.group(at)
        if (group.indexOf(at) > 0) item('Move up', () => this.shift(at, -1))
        if (group.indexOf(at) < group.length - 1) item('Move down', () => this.shift(at, 1))
      }
      if (field && (this.library.mine.length || this.list('shared').length))
        item('Add to folder…', () => {
          this.menu = { ...menu, picker: true }
        })
      if (folder || field) command('copy')
      if (folder) command('cut')
      if (scope && this.clip) command('paste')
      if (folder) command('remove')
      else if (field && parentOf(at) === '~recent') command('remove', 'Remove from Recent')
      if (this.recent.length) command('undo')
    }
    item('Close', () => {
      void this.tree?.focusNode(at)
    })
    return html`<action-menu class="folder-menu" .point=${menu} .actions=${actions}
      label=${menu.picker ? 'Add to folder' : 'Folder actions'}
      @act=${(e: CustomEvent<string>) => {
        this.menu = undefined
        this.run(actions[Number(e.detail)]!.run)
      }}
      @menu-closed=${() => {
        if (this.menu === menu) this.menu = undefined
        this.host.requestUpdate()
      }}></action-menu>`
  }
  picker(id: string) {
    const key = linkKey(id)
    const mine = this.library.mine
    return html`<div class="folders" role="group" aria-label="My folders">
      <div class="links">${this.destinations().map(({ scope, folder, path, title }) => {
        const selected = folder.links.some(link => link.key === key)
        return html`<button aria-pressed=${selected} @click=${() =>
          this.run(() => {
            const list = this.list(scope)
            const links = selected
              ? folder.links.filter(link => link.key !== key)
              : [...folder.links, { key }]
            this.save(
              scope,
              list.map(f => (f === folder ? { ...f, links } : f)),
              path,
              true,
            )
          })}>${title}</button>`
      })}</div>
      <form @submit=${(event: SubmitEvent) => {
        event.preventDefault()
        const input = (event.currentTarget as HTMLFormElement).querySelector('input')!
        const name = folderText(input.value)
        if (!name) return
        this.run(() => {
          const same = mine.find(f => !f.parent && f.name.toLowerCase() === name.toLowerCase())
          const row = same ?? { id: newId(), name, note: '', links: [], parent: '' }
          const list = same ? mine : [...mine, row]
          this.save('mine', paste('mine', list, row.id, source([id])), '~mine/' + row.id, true)
          input.value = ''
        })
      }}>
        <input aria-label="Folder name" placeholder="New personal folder" maxlength="64" autocomplete="off">
        <button type="submit">Add</button>
      </form>
    </div>`
  }
  private readonly search = createRef<HTMLElement>()
  private focusPicker() {
    void this.host.updateComplete.then(() => this.search.value?.focus())
  }
  private chooser(at: string, folder: ControlFolder) {
    const linked = new Set(folder.links.map(l => linkAddress(l.key)))
    const options: { id: string; title: string }[] = []
    const visit = (row: SongNode, path: string) => {
      if (options.length > this.limit) return
      const title = path ? path + ' · ' + row.label : row.label
      if (row.field) {
        if (!linked.has(row.id)) options.push({ id: row.id, title })
      } else for (const child of row.children ?? []) visit(child, title)
    }
    const found = this.query ? findRows(this.rows, this.query).found : this.rows
    for (const row of found) visit(row, '')
    return html`<div class="folder-picker">
      <search-field ${ref(this.search)} label="Find settings to add" .value=${this.query} @search-change=${(
        event: CustomEvent<string>,
      ) => {
        event.stopPropagation()
        this.query = event.detail
        this.limit = 40
        this.host.requestUpdate()
      }}></search-field>
      <div class="folder-options">${options.slice(0, this.limit).map(
        ({ id, title }) =>
          html`<button data-id=${id} @click=${() =>
            this.run(() => {
              const scope = owner(at)!
              this.save(scope, paste(scope, this.list(scope), folder.id, source([id])), at, true)
              this.focusPicker()
            })}>${title}</button>`,
      )}
        ${!options.length ? html`<small>No matching settings to add.</small>` : nothing}
        ${
          options.length > this.limit
            ? html`<button @click=${() => {
                this.limit += 40
                this.host.requestUpdate()
              }}>Show more</button>`
            : nothing
        }
      </div>
    </div>`
  }
  header(row: SongNode) {
    const at = row.id
    const scope = owner(at)
    const folder = this.folder(at)
    if (!scope && !(collection(at) && row.count) && parentOf(at) !== '~recent') return nothing
    const adding = this.adding === at
    return html`<div class="folder-bar">
      ${scope && !row.field ? html`<button @click=${() => this.command('create', at)}>New folder</button>` : nothing}
      ${
        folder && !row.field
          ? html`<button @click=${() => {
              this.adding = adding ? '' : at
              this.query = ''
              this.limit = 40
              this.host.requestUpdate()
              if (!adding) this.focusPicker()
              else if (!this.tree?.picks)
                void this.host.updateComplete.then(() => this.tree?.showNode(at, 'start'))
            }}>${adding ? 'Done' : 'Add settings'}</button>`
          : nothing
      }
      ${
        !row.field && (folder || collection(at))
          ? html`<button aria-label="Open as compact panel"
        @click=${() => this.command('panel', at)}>Panel</button>`
          : nothing
      }
      <button aria-label="Folder actions" aria-haspopup="menu" @click=${(e: MouseEvent) => {
        const box = (e.currentTarget as HTMLElement).getBoundingClientRect()
        this.open(at, box.left, box.bottom)
      }}>•••</button>
      ${scope && this.clip ? html`<button @click=${() => this.command('paste', at)}>Paste</button>` : nothing}
    </div>
    ${
      scope
        ? html`<small class="folder-owner">${
            scope === 'mine'
              ? this.library.temporary
                ? 'This session only'
                : 'Saved on this device'
              : 'Saved with this song'
          }</small>`
        : nothing
    }
    ${!row.field && folder?.note ? html`<p class="folder-note">${folder.note}</p>` : nothing}
    ${folder && adding ? this.chooser(at, folder) : nothing}`
  }
  overlays() {
    return html`<input type="file" accept=".json" hidden ${ref(this.file)}
      @change=${(e: Event) => this.importFolders(e.currentTarget as HTMLInputElement)}>
      ${this.menu ? this.popup(this.menu) : nothing}
      ${
        this.message || this.marked.length
          ? html`<div class="folder-status" role="status">
        <span>${this.message || this.marked.length + ' selected'}</span>
        ${this.marked.length ? html`<button @click=${() => this.command('copy', this.marked[0]!)}>Copy</button>` : nothing}
        ${this.recent.length ? html`<button @click=${() => this.command('undo', this.current)}>Undo</button>` : nothing}
        <button aria-label="Dismiss" @click=${() => {
          this.message = ''
          this.marked = []
          this.refresh()
        }}>×</button>
      </div>`
          : nothing
      }`
  }
}
