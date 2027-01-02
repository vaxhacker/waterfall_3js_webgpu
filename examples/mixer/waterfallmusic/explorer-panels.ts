import { editorStyles } from '@waterfallmusic/sdk/explorer-controls'
import { provideValueKeys } from '@waterfallsim/studio/ui/precise-value'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import type { DesktopWindow } from '@waterfallsim/studio/ui/desktop-window'
import type { Desktop, DesktopApp } from '@waterfallsim/studio/ui/desktop'
import type { ExplorerKeys } from '@waterfallsim/studio/controls/explorer-keys'
import { editorKey, songNodes, songRow, type SongNode } from '@waterfallmusic/sdk/explorer-nodes'
import { onFourRoutes } from '@waterfallmusic/sdk/four-routing'
import { ExplorerCollections, original, placed } from '@waterfallmusic/sdk/explorer-collections'
import { html, css, LitElement, nothing } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { emit } from '@waterfallsim/studio/ui/events'

interface Panel {
  path: string
  name: string
  links: readonly { key: string; alias?: string }[]
  keep: boolean
}

// A folder can move to a new parent or be renamed. Its identity survives both.
function identity(path: string) {
  const root = path.split('/')[0]
  return root === '~mine' || root === '~shared' ? root + '/' + path.split('/').at(-1) : path
}

function placement(key: string) {
  try {
    const { across, x, y } = JSON.parse(localStorage.getItem(key) ?? '{}')
    return {
      across: across === true,
      position: Number.isFinite(x) && Number.isFinite(y) ? { x, y } : undefined,
    }
  } catch {
    return { across: false, position: undefined }
  }
}

class MusicFolderPanel extends LitElement {
  static override properties = {
    project: { attribute: false },
    panel: { attribute: false },
    across: { state: true },
    keys: { attribute: false },
  }
  static override styles = [
    ...foundation,
    editorStyles,
    css`
    :host { display:block; min-width:0; }
    nav { display:flex; gap:6px; flex-wrap:wrap; margin-bottom:10px; }
    button { min-height:32px; padding-inline:9px; }
    .stack { display:grid; gap:10px; padding-inline:10px; grid-template-columns:minmax(0,1fr); }
    .across { grid-auto-flow:column; grid-auto-columns:minmax(180px,1fr); grid-template-columns:none;
      overflow-x:auto; padding-bottom:8px; }
    .field { min-width:0; display:grid; align-content:start; gap:5px; }
    small { color:var(--ui-muted); overflow-wrap:anywhere; }
    label {display:grid; min-width:0; font-size:var(--ui-label)}
    output { float:right; color:var(--aqua); }
    input { margin:0; accent-color:var(--aqua); }
    input,music-dropdown { width:100%; min-width:0; min-height:30px; }
  `,
  ]
  declare project: MusicProject
  declare panel: Panel
  declare keys: ExplorerKeys
  declare across: boolean
  private scope?: AbortController
  private readonly edits = new Map<
    string,
    { row: SongNode; before: MusicProject['settings']; scene: MusicProject['scene'] }
  >()
  private get frame() {
    return this.closest<DesktopWindow>('desktop-window')
  }
  private get layoutKey() {
    return 'waterfallmusic.explorer.panel.v1.' + identity(this.panel.path)
  }
  private remember() {
    const frame = this.frame
    if (!frame) return
    try {
      localStorage.setItem(
        this.layoutKey,
        JSON.stringify({ across: this.across, ...frame.floatingPosition() }),
      )
    } catch {
      // The open panel still works with storage disabled.
    }
  }
  private readonly library = new ExplorerCollections()

  constructor() {
    super()
    provideValueKeys(this, () => this.keys.actionFor)
  }
  override connectedCallback() {
    super.connectedCallback()
    this.scope = new AbortController()
    const { signal } = this.scope
    const refresh = () => this.requestUpdate()
    const frame = this.frame
    const { across, position } = placement(this.layoutKey)
    this.across = across
    if (frame) {
      const remember = () => this.remember()
      frame.addEventListener(
        'pointerup',
        e => {
          if (e.composedPath().some(el => el instanceof HTMLElement && el.matches('.handle'))) remember()
        },
        { signal },
      )
      frame.addEventListener(
        'dock-change',
        e => {
          if ((e as CustomEvent<boolean>).detail) remember()
        },
        { signal },
      )
      frame.addEventListener('size-window-end', remember, { signal })
      frame.addEventListener(
        'keyup',
        e => {
          if (
            e.key.startsWith('Arrow') &&
            e.composedPath().some(el => el instanceof HTMLElement && el.matches('.handle'))
          )
            remember()
        },
        { signal },
      )
      if (position && innerWidth > 600)
        requestAnimationFrame(() => {
          if (frame.isConnected && !frame.hasAttribute('floating'))
            frame.restorePosition(position.x, position.y)
        })
    }
    signal.addEventListener('abort', onFourRoutes(this.project, refresh), { once: true })
    for (const event of ['change', 'tracks', 'audio-name'])
      this.project.addEventListener(event, refresh, { signal })
    for (const event of ['channel-name', 'generator-patch', 'pattern-edit', 'pattern-select'])
      this.project.sequence.addEventListener(event, refresh, { signal })
    for (const event of ['storage', 'music-folders-change', 'music-collections-change'])
      window.addEventListener(
        event,
        e => {
          if (e instanceof CustomEvent && e.detail === this.library) return
          this.library.reload()
          refresh()
        },
        { signal },
      )
    const target = frame ?? this
    target.addEventListener(
      'keydown',
      e => {
        if (
          this.keys.actionFor(e) !== 'cancel' ||
          e.defaultPrevented ||
          e
            .composedPath()
            .some(
              target =>
                target instanceof HTMLElement &&
                target.matches('input:not([type=range]), textarea, [role=listbox]'),
            )
        )
          return
        e.preventDefault()
        e.stopPropagation()
        emit(this, 'dismiss', null)
      },
      { signal },
    )
  }
  override disconnectedCallback() {
    this.scope?.abort()
    super.disconnectedCallback()
  }
  protected override render() {
    const { project, panel } = this
    const rows = songNodes(project)
    for (const [id, edit] of this.edits) {
      if (project.scene !== edit.scene) continue
      const next = songRow(rows, id)?.field
      if (next) this.library.edited(id, edit.row.field!, edit.before, project.settings, next)
    }
    this.edits.clear()
    const custom = /^~(mine|shared)\//.test(panel.path)
    const list = this.library.folders(rows, project.scene, project.settings)
    const find = (nodes: readonly SongNode[], id: string): SongNode | undefined => {
      for (const row of nodes) {
        if (row.field) continue
        if (row.id.split('/').at(-1) === id) return row
        const child = find(row.children ?? [], id)
        if (child) return child
      }
      return
    }
    const current = custom
      ? find(
          list.find(row => panel.path.startsWith(row.id + '/'))?.children ?? [],
          panel.path.split('/').at(-1)!,
        )
      : undefined
    if (custom && !current) {
      queueMicrotask(() => {
        if (this.isConnected) emit(this, 'dismiss', null)
      })
      return nothing
    }
    if (current && current.label !== panel.name) emit(this, 'folder-title', current.label)
    const fields = custom
      ? (current?.children?.filter(row => row.field) ?? [])
      : panel.links.flatMap(link => {
          const row = placed(rows, link.key)
          return row ? [{ ...row, label: link.alias ?? row.label }] : []
        })
    return html`<nav>
      <button @click=${() => emit(this, 'back-to-explorer', current?.id ?? panel.path)}>Back to Explorer</button>
      <button @click=${() => {
        this.across = !this.across
        this.remember()
        emit(this, 'panel-orientation', this.across)
      }}>${this.across ? 'Vertical' : 'Horizontal'}</button>
    </nav>
    <div class=${this.across ? 'stack across' : 'stack'}>
      ${repeat(
        fields,
        row => editorKey(project, row),
        row => {
          const scene = project.scene
          const before = project.settings
          const changed = () => {
            const id = original(row)
            if (!this.edits.has(id)) this.edits.set(id, { row, before, scene })
            this.requestUpdate()
          }
          const capture = { capture: true, handleEvent: changed }
          return html`<div class="field" @click=${changed} @input=${changed} @change=${changed}
          @tune=${capture} @drop-choose=${capture} @channel-name-change=${(event: Event) => {
            event.stopPropagation()
            changed()
          }}
          @route-amount=${changed} @map-lfo=${changed}>
          <small>${row.label}</small>${row.field!.view(true)}</div>`
        },
      )}
      ${fields.length ? nothing : html`<small>No controls available in this song.</small>`}
    </div>`
  }
}
customElements.define('music-folder-panel', MusicFolderPanel)

export function explorerPanels(
  shell: LitElement,
  desktop: Desktop,
  project: MusicProject,
  keys: ExplorerKeys,
  signal: AbortSignal,
  go: (id: string) => void,
) {
  let serial = 0
  const active = new Map<string, string>()
  shell.addEventListener(
    'open-folder-panel',
    event => {
      const panel = (event as CustomEvent<Panel>).detail
      const key = identity(panel.path)
      const previous = active.get(key)
      if (previous) {
        if (!panel.keep) desktop.close('explorer')
        void desktop.open(previous)
        return
      }
      const id = 'music-folder-' + ++serial
      const scene = project.scene
      const check = () => {
        if (scene !== project.scene && panel.path.startsWith('~shared/')) desktop.close(id)
      }
      const back = async (e: CustomEvent<string>) => {
        desktop.close(id)
        await desktop.open('explorer')
        if (desktop.active === 'explorer') go(e.detail)
      }
      const app: DesktopApp = {
        id,
        title: panel.name,
        icon: 'folder',
        width: placement('waterfallmusic.explorer.panel.v1.' + key).across ? 736 : 360,
        size: 'music-folder-' + key,
        view: () => html`<music-folder-panel .project=${project} .keys=${keys} .panel=${panel}
        @folder-title=${(e: CustomEvent<string>) => {
          panel.name = app.title = e.detail
          shell.requestUpdate()
        }}
        @panel-orientation=${(e: CustomEvent<boolean>) => {
          app.width = e.detail ? 736 : 360
          shell.requestUpdate()
        }}
        @back-to-explorer=${back}></music-folder-panel>`,
        closed: () => {
          active.delete(key)
          project.removeEventListener('tracks', check)
          project.removeEventListener('change', check)
        },
      }
      desktop.present(app)
      active.set(key, id)
      project.addEventListener('tracks', check)
      project.addEventListener('change', check)
      if (!panel.keep) desktop.close('explorer')
      void desktop.open(id)
    },
    { signal },
  )
  signal.addEventListener(
    'abort',
    () => {
      for (const id of active.values()) desktop.close(id)
    },
    { once: true },
  )
}
