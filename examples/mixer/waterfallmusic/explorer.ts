// The desktop owns window navigation. This view owns only its search,
// selection and folds. All parameter edits go to the playing project.

import { type Devices } from '@waterfallsim/studio/controls/devices'
import { envelopeName } from '@waterfallsim/studio/scene/envelope-lanes'
import type { Parameter } from '@waterfallsim/studio/scene/settings'
import type { SettingRow } from '@waterfallsim/studio/ui/setting-row'
import { ref, type Ref } from 'lit/directives/ref.js'
import { GrowingList } from '@waterfallsim/studio/ui/growing-list'
import { observeSize } from '@waterfallsim/studio/ui/observe-size'
import '@waterfallsim/studio/ui/column-splitter'
import { MusicFolders, folderStyles } from '@waterfallmusic/sdk/explorer-folders'
import { MusicTags, tagStyles } from '@waterfallmusic/sdk/explorer-tags'
import { searchSong, type SongMatches } from '@waterfallmusic/sdk/explorer-search'
import { readPlace, resolvePath, writePlace } from '@waterfallmusic/sdk/explorer-place'
import type { SongComparison } from '@waterfallmusic/sdk/explorer-changes'
import { controlText, editorStyles } from '@waterfallmusic/sdk/explorer-controls'
import type { DesktopApp } from '@waterfallsim/studio/ui/desktop'
import type { Field } from '@waterfallsim/studio/ui/fields'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { icon } from '@waterfallsim/studio/ui/icons'
import type { TreeView } from '@waterfallsim/studio/ui/tree-view'
import { css, html, LitElement, nothing, type PropertyValues } from 'lit'
import { keyed } from 'lit/directives/keyed.js'
import { repeat } from 'lit/directives/repeat.js'
import '@waterfallsim/studio/ui/tree-view'
import '@waterfallsim/studio/ui/tag-editor'
import '@waterfallsim/studio/ui/search-field'
import type { ChainPlace } from '@waterfallmusic/sdk/chain-place'
import { rowMenu } from '@waterfallmusic/sdk/choice'
import '@waterfallmusic/sdk/dropdown'
import { onFourRoutes } from '@waterfallmusic/sdk/four-routing'
import { ExplorerCollections, original, recentDepths } from '@waterfallmusic/sdk/explorer-collections'
import { explorerDetails, detailsStyles } from '@waterfallmusic/sdk/explorer-details'
import { envelopeAt } from '@waterfallmusic/sdk/explorer-envelopes'
import { editorKey, type SongNode, songNodes, songRow, songTrail } from '@waterfallmusic/sdk/explorer-nodes'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import type { StudioModulator } from '@waterfallmusic/sdk/studio-routes'
import { modulatorTitle } from '@waterfallmusic/sdk/track-devices'

type Visit = (
  place: ChainPlace | undefined,
  uid?: string,
  field?: Field,
  app?: StudioModulator,
  key?: string,
  address?: string,
  preview?: string,
) => void

const shelf = (id: string) => /^~(?:mine|shared|recent)(?:\/|$)/.test(id)
function foldersOnly(node: SongNode): SongNode {
  if (!shelf(node.id)) return node
  const children = (node.children ?? []).filter(row => !row.field).map(foldersOnly)
  return { ...node, children, hasChildren: children.length > 0 }
}

function symbol(node: SongNode) {
  if (node.field) return icon('sliders', 14)
  if (node.device) return icon('power', 14)
  if (node.id === '~song') return icon('sound', 15)
  if (node.id === '~changed') return icon('reset', 15)
  if (node.id === '~favorites') return icon('pin', 15)
  if (node.id === '~recent') return icon('clock', 15)
  if (node.id.startsWith('~tags')) return icon('tag', 15)
  if (node.id === 'modulation') return icon('math', 16)
  if (node.place === undefined || node.id.endsWith('/controls')) return icon('folder', 15)
  return icon(node.dim ? 'mute' : typeof node.place === 'number' ? 'layers' : 'sound', 16)
}

/** Browse the song in signal order and edit the selected row in place. */
export class MusicExplorer extends LitElement {
  static override properties = {
    project: { attribute: false },
    visit: { attribute: false },
    query: { state: true },
    devices: { attribute: false },
    comparison: { attribute: false },
    width: { state: true },
    selected: { state: true },
  }
  static override styles = [
    ...foundation,
    folderStyles,
    tagStyles,
    detailsStyles,
    editorStyles,
    css`
    :host { position:relative; display: block; min-width: 0; container-type: inline-size; }
    section.workspace {
      display: grid; min-width: 0; grid-template-columns: minmax(190px, 38%) minmax(0, 1fr);
      grid-template-rows: auto minmax(0, 1fr); row-gap: 8px;
      box-sizing:border-box; padding:10px 14px 6px;
      height: max(300px, min(660px, var(--own-height, var(--window-height, 75dvh)) - 68px));
    }
    header { min-width:0; grid-column: 1/-1; display: flex; gap: 6px; align-items: center; }
    search-field { flex: 1; min-width: 0; }
    .tool { display: inline-grid; place-items: center; padding: 0; min-width: 32px; flex: none; }
    nav, .title, .links { display: flex; align-items: center; flex-wrap: wrap; gap: 5px; }
    nav { color: var(--ui-muted); margin-block-end: 8px; }
    nav span { display: inline-flex; align-items: center; min-width: 0; gap: 4px; }
    nav button { color: inherit; min-height: 26px; padding: 2px 6px; font-size: var(--ui-detail); }
    .title { margin-block-end: 10px; }
    .title h3 { flex: 1; min-width: 80px; margin: 0; }
    .links { margin-block-end: 10px; }
    .links button { display: flex; gap: 6px; align-items: center; text-align: start; }
    button { max-width: 100%; overflow-wrap: anywhere; }
    tag-editor, .folders { flex-basis: 100%; min-width: 0; margin-block: 8px; }
    .folders form { display: flex; gap: 6px; }
    .folders form button { flex: none; }
    .empty { color: var(--ui-muted); font-size: var(--ui-label); }
    .song-details { border-top: var(--ui-stroke); padding-block-start: 10px; }
    .control { min-width: 0; }
    .control > * { max-width: 100%; }
    tree-view, article, .about {min-height:0; overflow: auto; overscroll-behavior: contain; scrollbar-width: thin; min-width: 0; }
    article, .about { padding: 0 10px 8px; overflow-wrap:anywhere; }
    h3 { font-size: var(--ui-label); overflow-wrap: anywhere; }
    .controls { display: grid; gap: 9px; grid-template-columns: minmax(0, 1fr); }
    label { display: grid; min-width: 0; font-size: var(--ui-label); }
    label > span { display: flex; justify-content: space-between; gap: 6px; }
    output { color: var(--aqua); font-variant-numeric: tabular-nums; }
    input, music-dropdown { min-width: 0; width: 100%; min-height: 28px; accent-color: var(--aqua); }
    button { justify-self: start; min-height: 32px; padding-inline: 12px; }
    button[aria-pressed=true] { color: var(--aqua); background: var(--ui-hover); }

    aside.about { grid-column:-2/-1; max-height:min(26dvh,200px); border-top:var(--ui-stroke); padding-top:6px; }
    aside .shut { float:right; }
    .spread { display:flex; flex:none; gap:5px; margin-bottom:6px; flex-wrap:wrap; }
    .spread button, .goto, button[aria-controls="setting-details"] {
      border:var(--ui-stroke); color:var(--ui-muted); font-size:var(--ui-detail); font-weight:550;
      min-height:26px; padding-inline:7px; white-space:nowrap;
    }
    .goto { min-height:32px; padding-inline:11px; }
    .spread button:disabled { opacity:.5; }
    .heading { display:flex; flex-wrap:wrap; align-items:center; gap:6px; margin:0 0 9px;
      font-weight:650; line-height:1.25; font-size:17px; }
    .about .song-details { margin-top:0; border:0; padding-top:0; }
    .lookup { display:flex; flex:1; gap:5px; min-width:0; align-items:center; }
    .lookup input { min-width:0; flex:1; padding-inline:8px; }
    .controls .group { font-weight:600; margin-top:8px; }
    .controls .control { padding:2px 5px; border-radius:5px; min-width:0; }
    .controls .control[data-current] { outline:1px solid color-mix(in srgb,var(--aqua) 55%,transparent); }
    .control .address { display:block; font-size:var(--ui-detail); color:var(--ui-muted);
      border:0;background:none; text-align:start; padding:0 4px; }
    .controls .control:focus-visible { outline:2px solid var(--aqua); }
    .controls .control[data-ring] { outline:2px solid var(--aqua); outline-offset:1px; }
    .warning { color:var(--amber, #ffda98); font-size:var(--ui-detail); }
    .bar { display:flex; flex-wrap:wrap; align-items:center; gap:6px; margin-bottom:8px; font-size:var(--ui-detail); }
    .bar :is(select, music-dropdown) { width:auto; min-height:30px; }
    .folder-links button { text-align:start; }
    .caption { color:var(--ui-muted); font-size:var(--ui-detail); }
    .control[data-marked], .control[data-drop] { background:color-mix(in srgb,var(--aqua) 19%,transparent) }
    .control[data-drop] { outline:1px solid var(--aqua) }
    .address[draggable] { cursor:grab; }
    .control:has(> .grip) { position:relative; padding-inline-start:16px; }
    .control > .grip { position:absolute; left:0; top:0; height:100%; width:15px; opacity:0; }
    .grip::after { content:''; position:absolute; left:3px; top:calc(50% - 8px); width:9px; height:16px;
      background:radial-gradient(circle,currentColor 1px,transparent 1.2px) center/4px 5px; }
    .control:is(:hover,:focus-within,[data-current]) > .grip { opacity:.65; }
    nav:empty { display:none; }
    .controls .group { color:var(--aqua); border:0; padding:2px 0 0 16px; min-height:23px; text-align:start; }
    .controls > .group:first-child { margin-top:0; }
    .song-details small[dir] { font-size:11px; }
    .song-details .near button { background:var(--ui-hover); min-height:26px; }
    .song-details h4 { margin-top:6px; }
    .about > .empty { margin-top:4px; line-height:1.5; }
    @media (pointer:coarse) { .spread button, .goto, button[aria-controls="setting-details"] { min-height:40px; } }
    @container (width < 800px) { section.workspace { padding-inline:7px; } }
    .control > .grip:hover { opacity:1; color:var(--aqua); }
    .inline-head { overflow:auto; max-height:50%; min-width:0; }
    .inline-head:empty { display:none; }
    .inline-editor { min-width:0; margin-left:-18px; }
    .inline-editor article { overflow:visible; padding:0 3px; border:0; }
    .inline-editor .title { margin-top:4px; }
    .inline-editor .title h3, .inline-editor article nav { display:none; }
    .inline-editor .title { gap:3px; }
    .inline-editor article .control { outline:none; padding:0; }
    .inline-editor .action { margin-top:5px; }
    .inline-editor .controls { margin-bottom:12px; }
    .inline-editor .control { scroll-margin-block:16px; }
    @container (width < 480px) {
      section.workspace { grid-template-columns:minmax(0,1fr); grid-template-rows:auto minmax(0, 1fr); }
      tree-view { --step: 12px; --row: 36px; }
      article { padding: 8px 4px; border-inline: 0; border-top: var(--ui-stroke); }
      button { min-height:36px; padding-inline:8px; }
      header {gap:3px}
      .tool {min-width:29px}
    }
  `,
  ]
  declare project: MusicProject
  declare visit: Visit
  declare devices: Devices
  declare comparison: SongComparison
  declare private width: number
  declare private query: string
  declare private selected: string
  private readonly place = readPlace()
  private readonly expanded = new Set<string>(this.place?.open)
  private readonly searchFolds = new Map<string, boolean>()
  /** How far the tree is scrolled, in CSS pixels. */
  private top = this.place?.top ?? 0
  private columns = { tree: this.place?.tree ?? 0, about: this.place?.about ?? 0 }
  private lastSearch: { at: string; top: number } | undefined
  private listening?: AbortController
  private ring: { control: HTMLElement; timer: number } | undefined
  private rows: SongNode[] = []
  private all: SongNode[] = []
  private treeInputs: readonly unknown[] = []
  private folders: SongNode[] | undefined
  private search: { query: string; picked: ReadonlySet<string>; matches: SongMatches } | undefined
  private dirty = true
  /** The marks wait for the end of a drag. See willUpdate. */
  private behind = false
  private compared: object | undefined
  private song: object | undefined
  private detector: string | undefined
  private readonly edits = new Map<string, () => void>()
  private readonly library = new ExplorerCollections()
  private filing = ''
  private result = ''
  private active = ''
  private listId = ''
  private showAll = false
  private lookup = false
  private opened = false
  private message = ''
  private confirming = false
  private readonly growing = new GrowingList(this, 48)
  private readonly organizing = new MusicFolders(this, this.library, id => this.go(id))
  private readonly marks = new MusicTags(
    this,
    this.library,
    () => this.filter(''),
    id => this.go(id),
    (was, now) => {
      const move = (id: string) => (id === was || id.startsWith(was + '/') ? now + id.slice(was.length) : id)
      this.selected = move(this.selected)
      for (const id of [...this.expanded])
        if (move(id) !== id) {
          this.expanded.delete(id)
          this.expanded.add(move(id))
        }
      this.remember()
    },
  )

  get explorerKeys() {
    return this.devices?.explorer
  }
  /** Whether Undo belongs to a folder here, and not to the song. */
  takesUndo(e: KeyboardEvent, song: number) {
    return this.organizing.takesUndo(e, song)
  }
  folderNodes: readonly SongNode[] = []
  get tree() {
    const shortcut = this.listing && this.selected.split('/').at(-1)?.includes('%23')
    return this.shadowRoot?.querySelector<TreeView>(
      shortcut ? 'tree-view[fields]' : 'tree-view:not([fields])',
    )
  }
  private get listing() {
    return this.width >= 480 && !this.searching && shelf(this.selected)
  }
  private get searching() {
    return !!this.query.trim() || !!this.marks.picked.size
  }
  private get one() {
    return this.width > 0 && this.width < 480
  }
  private get three() {
    return this.width >= 760 && !this.listing
  }

  constructor() {
    super()
    this.width = 0
    this.query = ''
    this.selected = this.place?.at ?? ''
    observeSize(this, ([entry]) => {
      if (entry?.contentRect.width) this.width = entry.contentRect.width
    })
    this.addEventListener('go-to', e => this.go((e as CustomEvent<string>).detail))
    this.addEventListener('keydown', e => {
      if (e.isComposing || e.keyCode === 229) return
      if (e.key.startsWith('Arrow') && !e.ctrlKey && !e.altKey && !e.metaKey) e.stopPropagation()
      if (e.defaultPrevented || this.devices?.testing || this.devices?.learn) return
      if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'g') {
        e.preventDefault()
        e.stopPropagation()
        this.addressBar()
        return
      }
      if (this.organizing.actionFor(e) !== 'jump') return
      const target = e.composedPath()[0]
      if (
        target instanceof HTMLElement &&
        target.matches('input:not([type=range]), textarea, select, [contenteditable]')
      )
        return
      const row = songRow(this.folderNodes, this.active || this.tree?.selected || '')
      if (!row?.field && !row?.preview) return
      e.preventDefault()
      e.stopPropagation()
      this.openOwner(row)
    })
  }
  override connectedCallback() {
    super.connectedCallback()
    this.width = this.clientWidth
    if (this.project) this.listen()
  }
  override disconnectedCallback() {
    this.clearRing()
    this.remember()
    this.listening?.abort()
    super.disconnectedCallback()
  }
  protected override firstUpdated() {
    if (!this.place) return
    const tree = this.tree
    if (tree)
      void tree.updateComplete.then(async () => {
        if (this.selected) await tree.showNode(this.selected)
        if (this.place?.top) tree.scrollTop = this.place.top
      })
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    if (this.isConnected && changed.has('project')) this.listen()
    if (this.dirty) {
      const known = new Set(this.rows.map(node => node.id))
      this.rows = songNodes(this.project)
      if (known.size || !this.place)
        for (const row of this.rows) if (!known.has(row.id)) this.expanded.add(row.id)
      // Comparing reads every dial in the song, far too much for each step of
      // a drag. The dials follow the hand, and the marks are right on release.
      // The click that opens Explorer or a song is a press as well, so the
      // first comparison of a song never waits.
      const { scene } = this.project
      this.behind = this.compared === scene && !!this.comparison.history?.holding
      if (!this.behind) {
        this.comparison.compare(this.rows)
        this.compared = scene
      }
      this.dirty = false
    }
    for (const record of this.edits.values()) record()
    this.edits.clear()
  }
  private listen() {
    this.listening?.abort()
    this.listening = new AbortController()
    const { signal } = this.listening
    let scene = this.project.scene
    const refresh = (event?: Event) => {
      // A held pitch wheel or controller reports a change on every message and
      // edits nothing. Live readings poll for themselves. The detector mode is
      // not part of the song, but it names the sidechain lanes.
      const { song } = this.comparison
      const { mode } = this.project.chain
      const same = song === this.song && mode === this.detector && scene === this.project.scene
      this.song = song
      this.detector = mode
      if (same && event?.type === 'change') return
      if (scene !== this.project.scene) {
        scene = this.project.scene
        this.confirming = false
        this.edits.clear()
      }
      this.dirty = true
      this.requestUpdate()
    }
    signal.addEventListener('abort', onFourRoutes(this.project, refresh), { once: true })
    for (const event of ['change', 'tracks', 'audio-name'])
      this.project.addEventListener(event, refresh, { signal })
    for (const event of ['channel-name', 'generator-patch', 'pattern-edit', 'pattern-select'])
      this.project.sequence.addEventListener(event, refresh, { signal })
    this.comparison.history?.addEventListener(
      'release',
      () => {
        if (!this.behind) return
        this.dirty = true
        this.requestUpdate()
      },
      { signal },
    )
    refresh()
  }

  // A closed window has no layout, and its tree reads 0. Note it while it moves.
  private readonly scrolled = (e: Event) => {
    if (this.isConnected && !this.searching) this.top = (e.currentTarget as HTMLElement).scrollTop
  }
  private remember() {
    if (this.searching) return
    writePlace({
      at: this.selected,
      open: [...this.expanded],
      top: this.top,
      ...this.columns,
    })
  }
  private readonly toggle = (event: CustomEvent<{ id: string; open: boolean }>) => {
    const { id, open } = event.detail
    this.unfold(id, open)
    if (this.one) {
      const row = songRow(this.all, id)
      this.select(open || !row?.field ? id : (songTrail(this.all, id).at(-2)?.id ?? ''))
      if (open) void this.updateComplete.then(() => this.tree?.showNode(id, shelf(id) ? 'start' : 'nearest'))
    } else if (!open) this.select(id)
    this.remember()
    this.requestUpdate()
  }
  private unfold(id: string, open: boolean) {
    if (this.searching) this.searchFolds.set(id, open)
    else if (open) this.expanded.add(id)
    else this.expanded.delete(id)
  }
  private select(id: string) {
    this.marks.close()
    this.active = this.filing = this.message = ''
    this.showAll = this.confirming = false
    this.selected = id
    this.requestUpdate()
    this.remember()
  }
  private filter(text: string) {
    const tree = this.tree
    if ((text.trim() || this.marks.picked.size) && !this.lastSearch)
      this.lastSearch = { at: this.selected, top: tree?.scrollTop ?? 0 }
    this.query = text
    const back = !this.searching && this.lastSearch
    // A lone space neither starts a search nor ends one. Stay in place.
    if (!this.searching && !back) return
    this.opened = false
    this.searchFolds.clear()
    this.result = ''
    this.select(back ? back.at : '')
    this.showAll = this.searching
    if (back) {
      this.lastSearch = undefined
      void this.updateComplete.then(async () => {
        await tree?.updateComplete
        if (tree) tree.scrollTop = back.top
        this.remember()
      })
    }
  }
  private readonly clearRing = () => {
    if (!this.ring) return
    window.clearTimeout(this.ring.timer)
    this.ring.control.removeAttribute('data-ring')
    this.ring = undefined
  }
  private async reveal(nodes: readonly SongNode[], id: string, focus = false) {
    for (const row of songTrail(nodes, id)) if (!row.field) this.unfold(row.id, true)
    this.select(id)
    await this.updateComplete
    const tree = this.tree
    await tree?.updateComplete
    await tree?.showNode(id)
    if (!this.isConnected || this.selected !== id) return
    if (!focus) {
      await tree?.focusNode(id)
      return
    }
    {
      const control = this.renderRoot.querySelector<HTMLElement>('.control[data-current]')
      if (!control) return void tree?.focusNode(id)
      const target =
        control.querySelector<SettingRow>('setting-row') ??
        control.querySelector<HTMLElement>('input:not([hidden]), select, button:not(.address)') ??
        control
      target.focus({ preventScroll: true })
      control.scrollIntoView({ block: this.one ? 'center' : 'nearest' })
      this.clearRing()
      control.setAttribute('data-ring', '')
      this.ring = { control, timer: window.setTimeout(this.clearRing, 2000) }
    }
    this.remember()
  }

  /** Reveal a fresh canonical address even from a filtered folder or a panel. */
  async go(id: string) {
    this.lookup = false
    this.marks.clear()
    this.lastSearch = undefined
    this.query = this.result = ''
    this.searchFolds.clear()
    this.select(id)
    await this.updateComplete
    if (!this.isConnected || this.selected !== id) return
    const row = songRow(this.all, id)
    if (row) await this.reveal(this.all, row.id, true)
  }
  private addressBar() {
    this.lookup = !this.lookup
    this.message = ''
    this.requestUpdate()
    void this.updateComplete.then(() => {
      const input = this.renderRoot.querySelector<HTMLInputElement>('.lookup input')
      input?.focus()
      input?.select()
      if (!input) this.tree?.focus({ preventScroll: true })
    })
  }
  private locate(chosen?: SongNode) {
    return html`<form class="lookup" @submit=${(event: SubmitEvent) => {
      event.preventDefault()
      const input = (event.currentTarget as HTMLFormElement).querySelector('input')!
      const row = resolvePath(this.all, input.value)
      if (row) void this.go(row.id)
      else {
        this.message = 'No unique setting at this path.'
        input.select()
        this.requestUpdate()
      }
    }}>
      <input type="text" aria-label="Setting path" spellcheck="false" autocomplete="off" placeholder="Track, folder or setting path"
        .value=${chosen ? original(chosen) : ''} @keydown=${(e: KeyboardEvent) => {
          if (e.key === 'Escape') {
            e.stopPropagation()
            e.preventDefault()
            this.addressBar()
          }
        }}>
      <button>Go to</button>
      <button type="button" @click=${() => this.addressBar()}>Cancel</button>
    </form>`
  }

  private bookmark(row: SongNode) {
    const id = original(row)
    return html`${this.marks.bookmark(row, () => {
      this.filing = ''
    })}
      <button class="tool" aria-label="Add to folder" title="My folders" aria-expanded=${this.filing === id}
        @click=${() => {
          this.marks.close()
          this.filing = this.filing === id ? '' : id
          this.requestUpdate()
          if (this.filing)
            void this.updateComplete.then(() =>
              this.renderRoot.querySelector<HTMLInputElement>('.folders input')?.focus(),
            )
        }}>${icon('folder', 15)}</button>
      ${this.filing === id ? this.organizing.picker(id) : nothing}`
  }
  private openOwner(row: SongNode) {
    this.visit(
      row.place,
      row.device?.uid,
      row.field?.studioKey,
      row.app,
      row.field?.studioKey ? undefined : row.field?.key,
      row.app ? original(row) : undefined,
      row.preview,
    )
  }
  private readonly jump = (row: SongNode) => {
    if (!row.field && !row.preview) return undefined
    const owner = row.app
      ? modulatorTitle(row.app)
      : (row.device?.entry.title ?? (typeof row.place === 'number' ? 'MIDI Mixer' : 'Audio Mixer'))
    // A dial under Destinations opens what moves it, and not its own device.
    const address = original(row)
    const lfo = row.app === 'lfo' && /\/([ABCD])\/destinations#/.exec(address)?.[1]
    const envelope = address.includes('/destinations#') ? envelopeAt(address) : undefined
    const source = lfo ? 'LFO ' + lfo : envelope ? envelopeName(envelope) : row.label
    const label = 'Open ' + source + ' in ' + owner
    return html`<button type="button" tabindex="-1" aria-label=${label} title=${label}
      style="display:grid;place-items:center;width:28px;height:28px;padding:0"
      @click=${() => this.openOwner(row)}>${icon('open', 15)}</button>`
  }

  private readonly brief = (row: SongNode, open: boolean) => {
    const id = original(row)
    const { field } = row
    const count = this.comparison.counts.get(id)
    const mark = (name: string, value: unknown) => html`<span role="img" aria-label=${name} title=${name}
      style="color:var(--aqua);margin-inline:2px">${value}</span>`
    if (!field) return count && !this.searching ? mark(count + ' changed', '• ' + count) : undefined
    if (this.one && open && !this.searching) return nothing
    const mask = field.studioKey && this.project.settings.routes[field.studioKey as Parameter]
    const text = controlText(field)
    return html`${this.comparison.changed.has(id) ? mark('Changed', '●') : nothing}
      ${this.library.has(id) ? mark('Favorite', icon('pin', 11)) : nothing}
      ${mask && mask & 15 ? mark('Moved by LFO ' + [...'ABCD'].filter((_, i) => mask & (1 << i)).join(', '), icon('math', 12)) : nothing}
      ${mask && mask & 16 ? mark('Moved by sidechain', icon('sound', 12)) : nothing}
      <span style="display:inline-block;overflow:hidden;text-overflow:ellipsis;max-width:8ch;vertical-align:middle;white-space:nowrap"
        title=${text}>${text}</span>`
  }

  private record(row: SongNode) {
    const { scene, settings } = this.project
    const id = original(row)
    return () => {
      if (!row.field || this.edits.has(id)) return
      this.edits.set(id, () => {
        if (scene !== this.project.scene) return
        const next = songRow(this.rows, id)?.field
        if (next) this.library.edited(id, row.field!, settings, this.project.settings, next)
      })
      this.requestUpdate()
    }
  }
  private control(row: SongNode, current?: SongNode, compact = false) {
    const changed = this.record(row)
    const capture = { capture: true, handleEvent: changed }
    const choose = () => {
      if (this.active !== row.id) {
        this.active = row.id
        this.requestUpdate()
      }
    }
    return html`<div class="control" tabindex="-1" data-id=${row.id} ?data-marked=${this.organizing.markedRow(row.id)} ?data-current=${row.id === current?.id}
      @focusin=${choose} @pointerdown=${choose} @input=${changed} @tune=${capture} @click=${changed}
      @channel-name-change=${(event: Event) => {
        event.stopPropagation()
        changed()
      }} @drop-choose=${capture} @route-amount=${changed} @map-lfo=${changed} @change=${changed}>
      ${
        compact
          ? nothing
          : (row.id.startsWith('~') && !row.id.startsWith('~song/')) || this.showAll
            ? html`<button class="address" draggable="true"
        @click=${() => this.go(original(row))}>${
          row.id.startsWith('~')
            ? row.label
            : songTrail(this.rows, row.id)
                .map(n => n.label)
                .join(' › ')
        }</button>`
            : this.one
              ? nothing
              : html`<span class="address grip" draggable="true" title=${'Drag ' + row.label + ' to a folder'}></span>`
      }
      ${keyed(
        editorKey(this.project, row),
        row.field?.view(compact || (this.one && !this.searching && !row.id.startsWith('~'))),
      )}</div>`
  }

  private toggleDetails(open: boolean) {
    this.opened = open
    this.requestUpdate()
    void this.updateComplete.then(() => {
      if (open) this.renderRoot.querySelector<HTMLElement>('aside.about')?.focus({ preventScroll: true })
      else this.renderRoot.querySelector<HTMLElement>('[aria-controls="setting-details"]')?.focus()
    })
  }
  private details(row: SongNode) {
    const id = original(row)
    const field = row.field!
    const changed = this.comparison.changed.has(id)
    return keyed(
      row.id,
      html`<div class="heading" title=${id}>${row.label}</div>
      ${explorerDetails(this.project, row, this.rows, {
        devices: this.devices,
        follow: key => void this.go(key),
        edit: this.record(row),
        origin: this.comparison.original(id, field),
        restore: changed ? () => this.comparison.restore(id) : undefined,
        amount: bit => {
          void this.renderRoot
            .querySelector<SettingRow>('.control[data-current] setting-row')
            ?.openAmount(bit)
        },
      })}`,
    )
  }

  private actions(row: SongNode) {
    if (row.id === '~recent')
      return html`<div class="bar">
      <label>Remember
        ${rowMenu(
          html,
          { label: 'Recent edits limit' },
          recentDepths.map(depth => ({ id: String(depth), label: String(depth) })),
          String(this.library.depth),
          id => {
            this.library.setDepth(Number(id))
            this.requestUpdate()
          },
        )}
      </label>
      <button ?disabled=${!this.library.ids('~recent').length} @click=${() => {
        this.library.replace('~recent', [])
        this.requestUpdate()
      }}>Clear</button></div>`
    if (row.id !== '~changed') return nothing
    return html`<div class="bar">
      ${
        this.confirming
          ? html`<span>Restore the whole song, including its tracks and routing?</span>
        <button @click=${() => {
          this.confirming = false
          try {
            if (!this.comparison.restoreAll()) this.message = 'The mixer could not restore this song.'
          } catch {
            this.message = 'The saved song could not be restored.'
          }
          this.requestUpdate()
        }}>Restore song</button>
        <button @click=${() => {
          this.confirming = false
          this.requestUpdate()
        }}>Cancel</button>`
          : html`<span>Since opening this song</span><button ?disabled=${!this.comparison.differs} @click=${() => {
              this.confirming = true
              this.requestUpdate()
            }}>Reset all</button>`
      }
    </div>`
  }

  private groupHeading(nodes: readonly SongNode[], group: SongNode | undefined, root: SongNode) {
    if (!group) return nothing
    const trail = songTrail(nodes, group.id)
    const title = trail
      .slice(trail.findIndex(row => row === root) + 1)
      .filter(row => row.id !== row.place + '/controls')
      .map(row => row.label)
      .join(' › ')
    return html`<button class="group" @click=${() => this.reveal(nodes, group.id)}>${title}</button>`
  }
  private inspector(nodes: readonly SongNode[], chosen: SongNode | undefined, matches?: SongMatches) {
    const status = this.marks.header(chosen, this.all, matches)
    if (!chosen)
      return {
        center: html`<article>${status}
      ${this.message ? html`<p role="status" class="warning">${this.message}</p>` : nothing}${nodes.length ? html`<p class="empty">Select a result.</p>` : nothing}</article>`,
        about: nothing,
      }
    const path = songTrail(nodes, chosen.id)
    const alongside = this.width >= 480 && chosen.field && !this.showAll ? path.at(-2) : undefined
    const trail = this.showAll ? [] : path.slice(0, -1)
    const folder = this.listing && alongside ? alongside : chosen
    const children = chosen.children ?? []
    const links = this.showAll
      ? []
      : children.filter(child => !child.field && child.id !== chosen.id + '/controls')
    const nested = children.find(child => child.id === chosen.id + '/controls')
    const fields: SongNode[] = []
    const groups = new Map<string, SongNode>()
    const gather = (folder: SongNode) => {
      const direct = folder.children?.filter(row => row.field) ?? []
      if (direct.length && folder !== chosen && folder !== nested) groups.set(direct[0]!.id, folder)
      fields.push(...direct)
      for (const child of folder.children ?? []) if (!child.field && child !== nested) gather(child)
    }
    if (this.showAll && matches) {
      // Keep the original best match under the hand when another track
      // gains a matching device. Following an edit must never reorder it.
      fields.push(...matches.results)
      const at = fields.findIndex(row => row.id === this.result)
      if (at > 0) fields.unshift(fields.splice(at, 1)[0]!)
    } else if (alongside) fields.push(...(alongside.children?.filter(row => row.field) ?? []))
    else if (chosen.field) fields.push(chosen)
    else if (chosen.id.startsWith('~')) fields.push(...children.filter(row => row.field))
    else {
      // A track begins with its own controls, then a group for each device in signal order.
      if (nested) gather(nested)
      gather(chosen)
    }
    const list = this.showAll ? 'results' : (alongside?.id ?? chosen.id)
    if (list !== this.listId) {
      this.listId = list
      this.growing.reset()
    }
    const overview = chosen.id === '~song' && !this.searching
    if (overview) {
      let previous = ''
      for (const row of fields) {
        const owner = songTrail(this.rows, original(row)).at(-2)
        if (owner && owner.id !== previous) {
          previous = owner.id
          groups.set(row.id, owner)
        }
      }
    }
    const current =
      fields.find(row => row.id === (this.active || chosen.id)) ?? (overview ? undefined : fields[0])
    if (current) this.growing.reach(fields.indexOf(current))
    const subject = chosen.field && !this.listing ? (current ?? chosen) : folder
    const title =
      subject.field && subject.device && !subject.id.startsWith('~') ? subject.device.entry.title + ' · ' : ''
    const about = current
      ? this.details(current)
      : overview
        ? html`<p class="empty">Choose a setting to see what it does and what moves it.</p>`
        : html`<div class="heading">${chosen.label}</div>
      <div class="caption">${chosen.tip ?? (links.length ? links.length + ' folders' : 'No controls here.')}</div>`
    const center = keyed(
      list,
      html`<article aria-label=${this.showAll ? 'All results' : chosen.label}>
      ${status}
      ${this.one && (chosen.field || chosen.preview) ? html`<span class="action" style="float:right">${this.jump(current ?? chosen)}</span>` : nothing}
      ${this.message ? html`<p role="status" class="warning">${this.message}</p>` : nothing}
      <nav aria-label="Path">
        ${
          matches?.count && !this.showAll
            ? html`<button @click=${() => {
                this.showAll = true
                this.active = ''
                this.requestUpdate()
              }}>All results</button>`
            : nothing
        }
        ${trail.map(
          (row, index) => html`<span>${index ? icon('right', 12) : nothing}
          <button @click=${() => this.reveal(nodes, row.id)}>${row.label}</button></span>`,
        )}
      </nav>
      <div class="title"><h3>${this.showAll && !subject.field ? 'All results' : title + subject.label}</h3>
        ${
          !this.three && !this.listing && current
            ? html`<button aria-controls="setting-details" aria-expanded=${String(this.opened)}
          @click=${() => this.toggleDetails(!this.opened)}>Details</button>`
            : nothing
        }
        ${chosen.field ? this.bookmark(current ?? chosen) : nothing}</div>
      ${overview ? html`<small class="mark-summary">${fields.length ? fields.length + (fields.length === 1 ? ' setting' : ' settings') + ' · Mapped controls show their starting values.' : 'No settings differ from their defaults. Choose a track to browse all its controls.'}</small>` : nothing}
      ${this.showAll ? nothing : html`${this.organizing.header(folder)}${this.actions(folder)}`}
      ${
        links.length
          ? html`<div class="links folder-links">${links.map(
              row => html`<button
        @click=${() => this.reveal(nodes, row.id)}>${symbol(row)}${row.label}</button>`,
            )}</div>`
          : nothing
      }
      ${!fields.length && !links.length && !chosen.id.startsWith('~') ? html`<p class="empty">${chosen.preview ? chosen.tip : 'No controls here.'}</p>` : nothing}
      ${
        this.listing && fields.length
          ? html`<tree-view fields picks .label=${folder.label} .nodes=${fields}
        .selected=${chosen.field ? chosen.id : ''} .detail=${this.shortcutSlot} .decorate=${this.organizing.decorate}
        @choose-node=${this.chooseShortcut} @focus-node=${this.chooseShortcut}>
        ${repeat(
          this.growing.visible(fields),
          row => row.id,
          row => html`<div slot=${row.id} class="controls"
          @click=${(e: Event) => e.stopPropagation()}>${this.control(row, current, true)}</div>`,
        )}
        </tree-view>${this.growing.tail()}`
          : html`<div class="controls">${repeat(
              this.growing.visible(fields),
              row => row.id,
              row =>
                html`${this.groupHeading(nodes, groups.get(row.id), chosen)}${this.control(row, current)}`,
            )}
      ${this.growing.tail()}</div>`
      }
    </article>`,
    )
    return { center, about: current || this.three ? about : nothing }
  }

  private readonly shortcutSlot = (row: SongNode) => html`<slot name=${row.id}></slot>`
  private readonly chooseShortcut = (e: CustomEvent<string>) => this.select(e.detail)

  private inlineShortcuts(nodes: readonly SongNode[], expanded: Set<string>, selected?: string) {
    // One scroll surface. Expand a personal/song folder or Recent to edit its shortcuts in place.
    const links: SongNode[] = []
    const collect = (node: SongNode) => {
      if (node.field) {
        expanded.add(node.id)
        if (node.id !== selected) links.push(node)
      } else if (expanded.has(node.id)) node.children?.forEach(collect)
    }
    for (const node of nodes) if (['~mine', '~shared', '~recent'].includes(node.id)) collect(node)
    return repeat(
      links,
      row => row.id,
      row =>
        html`<div slot=${row.id} class="inline-editor controls">${this.control(row, undefined, true)}</div>`,
    )
  }

  private splitter(column: 'tree' | 'about', value: number, max: number) {
    const set = (next: number) => {
      this.columns[column] = next
      this.requestUpdate()
    }
    return html`<column-splitter ?trailing=${column === 'about'}
      .label=${column === 'tree' ? 'Width of the tree' : 'Width of the details'}
      .value=${value} .min=${column === 'tree' ? 180 : 210} .max=${max}
      @resize-column=${(e: CustomEvent<number>) => set(e.detail)}
      @resize-end=${() => this.remember()}
      @resize-reset=${() => {
        set(0)
        this.remember()
      }}></column-splitter>`
  }
  /** Selection, column drags and growing a long list leave the song and its
   * bookmarks intact. Resolve the shortcuts once across those renders and
   * successive keystrokes. A song edit always replaces the rows. */
  private results() {
    const { library, project, rows, comparison, query } = this
    const { picked } = this.marks
    const hold = this.selected.startsWith('~recent')
    library.holdRecent(hold)
    // Collection writes and reloads replace each affected address list.
    // Missing lists return a fresh empty array, so compare those by absence.
    const list = (name: string) => {
      const ids = library.ids(name)
      return ids.length ? ids : undefined
    }
    const inputs = [
      rows,
      comparison,
      library.mine,
      library.draft,
      project.settings.explorerFolders,
      hold,
      list('~recent'),
      list('~favorites'),
      ...library.names('tag').flatMap(name => [name, list('tag/' + name)]),
    ]
    if (inputs.length !== this.treeInputs.length || inputs.some((v, i) => v !== this.treeInputs[i])) {
      this.all = [...library.folders(rows, project.scene, project.settings, comparison), ...rows]
      this.treeInputs = inputs
      this.folders = undefined
      this.search = undefined
    }
    if (this.search?.query === query && this.search.picked === picked) return this.search.matches
    const matches = searchSong(this.all, query, picked)
    this.search = matches ? { query, picked, matches } : undefined
    return matches
  }
  protected override render() {
    const start = this.organizing.update(this.project, this.rows)
    const matches = this.results()
    if (start && !this.searching) {
      this.selected = start
      for (const row of songTrail(this.all, start)) this.expanded.add(row.id)
    }
    const nodes = matches?.found ?? this.all
    this.folderNodes = nodes
    let navigation = nodes
    if (this.width >= 480 && !matches) {
      this.folders ??= nodes.map(foldersOnly)
      navigation = this.folders
    }
    const expanded = new Set([...this.expanded, ...(matches?.expanded ?? [])])
    if (matches)
      for (const [id, open] of this.searchFolds) {
        if (open) expanded.add(id)
        else expanded.delete(id)
      }
    if (
      matches?.first &&
      (!this.result || (this.result.includes('/unused/') && !songRow(nodes, this.result)))
    )
      this.result = matches.first.id
    const chosen = songTrail(nodes, this.selected || this.result).at(-1) ?? (matches ? undefined : nodes[0])
    if (!matches?.count) this.showAll = false
    const select = (e: CustomEvent<string>) => {
      this.select(e.detail)
      const row = songRow(nodes, e.detail)
      if (row?.field && !this.one)
        void this.updateComplete.then(() =>
          this.renderRoot.querySelector('.control[data-current]')?.scrollIntoView({ block: 'nearest' }),
        )
    }
    const open = (e: CustomEvent<string>) => {
      const row = songRow(nodes, e.detail)
      if (!row) return
      this.select(row.id)
      if (!row.field && !row.preview && !row.device && row.id !== String(row.place)) {
        this.unfold(row.id, !expanded.has(row.id))
        this.remember()
        this.requestUpdate()
      } else this.openOwner(row)
    }
    const fold = (open: boolean, branch?: SongNode) => {
      const visit = (row: SongNode) => {
        if (row.field) return
        this.unfold(row.id, open)
        if (open || expanded.has(row.id)) row.children?.forEach(visit)
      }
      if (!open) {
        if (this.searching) for (const id of expanded) this.unfold(id, false)
        else this.expanded.clear()
      } else if (branch) visit(branch)
      else nodes.forEach(visit)
      if (!open && chosen) this.select(songTrail(nodes, chosen.id)[0]?.id ?? '')
      this.remember()
      this.requestUpdate()
    }
    const branch = chosen?.field ? songTrail(nodes, chosen.id).at(-2) : chosen
    const inline = this.one && !matches
    const body = inline && chosen?.field
    if (body) expanded.add(chosen.id)
    const { center, about } =
      inline && !body ? { center: nothing, about: nothing } : this.inspector(nodes, chosen, matches)
    const wide = this.three
    const split = this.width >= 480
    const free = this.width - (this.width < 800 ? 14 : 28) - (wide ? 18 : 9) - 256
    const tree = Math.round(
      Math.min(free - (wide ? 210 : 0), Math.max(180, this.columns.tree || this.width * (wide ? 0.32 : 0.4))),
    )
    const detail = Math.round(Math.min(free - tree, Math.max(210, this.columns.about || this.width * 0.28)))
    const layout = split
      ? 'grid-template-columns:' + tree + 'px 9px minmax(0,1fr)' + (wide ? ' 9px ' + detail + 'px' : '')
      : nothing
    return html`<section class="workspace" data-shape=${wide ? 'three' : split ? 'two' : 'one'} style=${layout}>
      <header>${
        this.lookup
          ? this.locate(chosen)
          : html`
        <search-field label="Search song" hint="Search by name, place, option or your own tags. Escape clears."
          .value=${this.query} @search-change=${(e: CustomEvent<string>) => {
            this.marks.clear()
            this.filter(e.detail)
          }}></search-field>
        <button class="goto" aria-label="Go to" title="Go to a setting path (Ctrl+G)" @click=${() => this.addressBar()}>Go to</button>
      `
      }</header>
      <div class="navigation" style=${'display:' + (this.one && matches ? 'none' : 'flex') + ';flex-direction:column;min-width:0;min-height:0'}>
        <div class="spread">
          ${branch?.children?.length ? html`<button aria-label=${'Expand all below ' + branch.label} @click=${() => fold(true, branch)}>Expand all below</button>` : nothing}
          <button class="tool" title="Expand all" aria-label="Expand all" @click=${() => fold(true)}>${icon('expand', 14)}</button>
          <button aria-label="Collapse all" ?disabled=${!expanded.size} @click=${() => fold(false)}>Collapse all</button>
        </div>
        ${inline && !body ? html`<div class="inline-head">${this.message ? html`<p role="status" class="warning">${this.message}</p>` : nothing}${this.marks.header(chosen, this.all)}${chosen ? html`${this.organizing.header(chosen)}${this.actions(chosen)}` : nothing}</div>` : nothing}
        <tree-view style="flex:1" label="Song" ?picks=${!inline} activates .nodes=${navigation} .selected=${this.listing && chosen?.field ? songTrail(nodes, chosen.id).at(-2)?.id : (chosen?.id ?? '')}
          .expanded=${expanded} .symbol=${symbol} .action=${this.one ? undefined : this.jump} .detail=${this.brief} .decorate=${this.organizing.decorate}
          @toggle-node=${this.toggle} @choose-node=${select} @focus-node=${select} @activate-node=${open}
          @scroll=${this.scrolled}>
          ${body ? html`<div slot=${chosen.id} class="inline-editor">${center}</div>` : nothing}
          ${inline && !this.searching ? this.inlineShortcuts(nodes, expanded, chosen?.id) : nothing}
        </tree-view>
      </div>
      ${split ? this.splitter('tree', tree, free - (wide ? detail : 0)) : nothing}
      ${inline ? nothing : center}
      ${
        wide
          ? html`${this.splitter('about', detail, free - tree)}
        <div class="about" role="region" aria-label="Details">${about}</div>`
          : !this.listing && about !== nothing
            ? html`<aside class="about" tabindex="-1" id="setting-details" aria-label="Details" ?hidden=${!this.opened}>
            <button class="tool shut" aria-label="Close details" @click=${() => this.toggleDetails(false)}>${icon('close', 14)}</button>
            ${about}</aside>`
            : nothing
      }
    </section>${this.organizing.overlays()}`
  }
}
customElements.define('music-explorer', MusicExplorer)

export function explorerApp(
  project: MusicProject,
  visit: Visit,
  comparison: SongComparison,
  devices: () => Devices,
  view: Ref<MusicExplorer>,
): DesktopApp {
  return {
    id: 'explorer',
    title: 'Explorer',
    icon: 'folder',
    width: 960,
    view: () =>
      html`<music-explorer ${ref(view)} .project=${project} .visit=${visit} .comparison=${comparison} .devices=${devices()}></music-explorer>`,
  }
}
