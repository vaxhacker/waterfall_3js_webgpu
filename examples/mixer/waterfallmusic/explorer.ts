// The desktop owns window navigation. This view owns only its search,
// selection and folds. All parameter edits go to the playing project.

import type { SongControl } from '@waterfallmusic/sdk/explorer-controls'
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
import { ExplorerCollections, original } from '@waterfallmusic/sdk/explorer-collections'
import { explorerDetails } from '@waterfallmusic/sdk/explorer-details'
import { findRows, type SongNode, songNodes, songRow, songTrail } from '@waterfallmusic/sdk/explorer-nodes'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import type { StudioModulator } from '@waterfallmusic/sdk/studio-routes'

type Visit = (place: ChainPlace | undefined, uid?: string, field?: Field, app?: StudioModulator) => void

function symbol(node: SongNode) {
  if (node.field) return icon('sliders', 14)
  if (node.device) return icon('power', 14)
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
    selected: { state: true },
  }
  static override styles = [
    ...foundation,
    css`
    :host { display: block; min-width: 0; container-type: inline-size; }
    section {
      display: grid; min-width: 0; grid-template-columns: minmax(190px, 38%) minmax(0, 1fr);
      grid-template-rows: auto minmax(0, 1fr); gap: 10px;
      height: max(300px, min(560px, var(--own-height, var(--window-height, 75dvh)) - 68px));
    }
    header { grid-column: 1/-1; display: flex; gap: 6px; align-items: center; }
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
    tree-view, article { overflow: auto; overscroll-behavior: contain; scrollbar-width: thin; min-width: 0; }
    article { border-inline-start: var(--ui-stroke); padding: 0 10px 8px 14px; }
    h3 { font-size: var(--ui-label); overflow-wrap: anywhere; }
    .controls { display: grid; gap: 10px; grid-template-columns: minmax(0, 1fr); }
    label { display: grid; min-width: 0; font-size: var(--ui-label); }
    label > span { display: flex; justify-content: space-between; gap: 6px; }
    output { color: var(--aqua); font-variant-numeric: tabular-nums; }
    input, music-dropdown { min-width: 0; width: 100%; min-height: 28px; accent-color: var(--aqua); }
    button { justify-self: start; min-height: 32px; padding-inline: 12px; }
    button[aria-pressed=true] { color: var(--aqua); background: var(--ui-hover); }
    @container (width < 520px) {
      section { grid-template-columns: minmax(0, 1fr); grid-template-rows: auto 1fr 1fr; }
      tree-view { --step: 12px; --row: 34px; }
      article { padding: 8px 4px; border-inline: 0; border-top: var(--ui-stroke); }
    }
  `,
  ]
  declare project: MusicProject
  declare visit: Visit
  declare private query: string
  declare private selected: string
  private expanded = new Set<string>()
  private listening?: AbortController
  private rows: SongNode[] = []
  private dirty = true
  private readonly edits = new Map<string, () => void>()
  private readonly library = new ExplorerCollections()
  private tagging = ''
  private filing = ''
  // The first search hit is a real selection even before a tree click.
  private result = ''
  private searchFolds = new Map<string, boolean>()

  constructor() {
    super()
    this.query = this.selected = ''
  }
  override connectedCallback() {
    super.connectedCallback()
    if (this.project) this.listen()
  }
  override disconnectedCallback() {
    this.listening?.abort()
    super.disconnectedCallback()
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('project')) this.listen()
    if (this.dirty) {
      const known = new Set(this.rows.map(node => node.id))
      this.rows = songNodes(this.project)
      // Initially show the devices. Keep the user's folds on later edits.
      for (const row of this.rows) if (!known.has(row.id)) this.expanded.add(row.id)
      this.dirty = false
    }
    for (const record of this.edits.values()) record()
    this.edits.clear()
  }
  private listen() {
    this.listening?.abort()
    this.listening = new AbortController()
    const { signal } = this.listening
    const refresh = () => {
      this.dirty = true
      this.requestUpdate()
    }
    this.library.refresh()
    window.addEventListener(
      'storage',
      event => {
        if (this.library.refresh(event.key)) this.requestUpdate()
      },
      { signal },
    )
    for (const event of ['change', 'tracks', 'audio-name'])
      this.project.addEventListener(event, refresh, { signal })
    for (const event of ['channel-name', 'generator-patch', 'pattern-edit', 'pattern-select'])
      this.project.sequence.addEventListener(event, refresh, { signal })
    refresh()
  }
  private readonly toggle = (event: CustomEvent<{ id: string; open: boolean }>) => {
    const { id, open } = event.detail
    this.unfold(id, open)
    this.requestUpdate()
    if (!open) this.selected = id
  }
  private unfold(id: string, open: boolean) {
    if (this.query.trim()) this.searchFolds.set(id, open)
    else if (open) this.expanded.add(id)
    else this.expanded.delete(id)
  }

  private async reveal(nodes: readonly SongNode[], id: string) {
    for (const row of songTrail(nodes, id)) if (!row.field) this.unfold(row.id, true)
    this.selected = id
    this.requestUpdate()
    await this.updateComplete
    const tree = this.renderRoot.querySelector<TreeView>('tree-view')
    await tree?.updateComplete
    await tree?.showNode(id)
  }

  private bookmark(row: SongNode) {
    const id = original(row)
    const pinned = this.library.has(id)
    const known = this.library.names('tag')
    const tags = known.filter(name => this.library.has(id, 'tag/' + name))
    const tag = (event: CustomEvent<string>) => {
      const name = event.detail.trim()
      const match = 'tag/' + (known.find(item => item.toLowerCase() === name.toLowerCase()) ?? name)
      if (name && this.library.has(id, match) === (event.type === 'remove-tag')) {
        this.library.toggle(id, match)
        this.requestUpdate()
      }
    }
    const label = (pinned ? 'Unpin ' : 'Pin ') + row.label
    return html`<button class="tool" aria-pressed=${pinned} title=${label} aria-label=${label}
      @click=${() => {
        this.library.toggle(id)
        this.requestUpdate()
      }}>${icon('pin', 15)}</button>
      <button class="tool" aria-label=${'Tags for ' + row.label} title=${tags.join(', ') || 'Tags'}
        aria-expanded=${this.tagging === id} @click=${() => {
          this.filing = ''
          this.tagging = this.tagging === id ? '' : id
          this.requestUpdate()
          if (this.tagging)
            void this.updateComplete.then(() =>
              this.renderRoot.querySelector<HTMLElement>('tag-editor')?.focus(),
            )
        }}>${icon('tag', 15)}</button>
      <button class="tool" aria-label="Add to folder" title="My folders" aria-expanded=${this.filing === id}
        @click=${() => {
          this.tagging = ''
          this.filing = this.filing === id ? '' : id
          this.requestUpdate()
          if (this.filing)
            void this.updateComplete.then(() =>
              this.renderRoot.querySelector<HTMLInputElement>('.folders input')?.focus(),
            )
        }}>${icon('folder', 15)}</button>
      ${this.filing === id ? this.folderPicker(id) : nothing}
      ${
        this.tagging === id
          ? html`<tag-editor .subject=${row.label} .tags=${tags} .known=${known}
        @add-tag=${tag} @remove-tag=${tag}
        @close-editor=${() => {
          this.tagging = ''
          this.requestUpdate()
        }}></tag-editor>`
          : nothing
      }`
  }

  private folderPicker(id: string) {
    const folders = this.library.names('folder')
    const toggle = (name: string) => {
      this.library.toggle(id, 'folder/' + name)
      this.requestUpdate()
    }
    return html`<div class="folders" role="group" aria-label="My folders">
      <div class="links">${folders.map(
        name => html`<button aria-pressed=${this.library.has(id, 'folder/' + name)}
        @click=${() => toggle(name)}>${name}</button>`,
      )}</div>
      <form @submit=${(event: SubmitEvent) => {
        event.preventDefault()
        const input = (event.currentTarget as HTMLFormElement).querySelector('input')
        if (!input) return
        const name = input.value.trim()
        if (!name) return
        const saved = folders.find(item => item.toLowerCase() === name.toLowerCase()) ?? name
        if (!this.library.has(id, 'folder/' + saved)) toggle(saved)
        input.value = ''
      }}>
        <input aria-label="Folder name" placeholder="Folder name" maxlength="48" autocomplete="off">
        <button type="submit">Add</button>
      </form>
    </div>`
  }

  private readonly jump = (row: SongNode) => {
    if (!row.field) return undefined
    const owner = row.app
      ? { lfo: 'LFO Studio', sensor: 'Sens0R', octopus: 'Octopus' }[row.app]
      : (row.device?.entry.title ?? (typeof row.place === 'number' ? 'MIDI Mixer' : 'Audio Mixer'))
    const target = row.field.reveal ? 'LFO ' + row.field.reveal.slice(-1) : row.label
    const label = 'Open ' + target + ' in ' + owner
    return html`<button type="button" tabindex="-1" aria-label=${label} title=${label}
      style="display:grid;place-items:center;width:28px;height:28px;padding:0"
      @click=${() => this.visit(row.place, row.device?.uid, row.field?.reveal ?? row.field?.studioKey, row.app)}>${icon('open', 15)}</button>`
  }

  private inspector(nodes: readonly SongNode[], chosen: SongNode) {
    const trail = songTrail(nodes, chosen.id).slice(0, -1)
    const field = chosen.field?.studioKey
    const links =
      chosen.field || chosen.place !== undefined
        ? []
        : (chosen.children ?? []).filter(child => !child.field || chosen.id.startsWith('~'))
    // Compare the rendered value with the next one. A click that just opens
    // a menu, or a rejected input, must not count as a song edit.
    const { scene, settings } = this.project
    const edit = (control: SongControl) => {
      const id = chosen.field
        ? original(chosen)
        : (chosen.id.endsWith('/controls') ? chosen.place : chosen.id) + '#' + control.key
      this.edits.set(id, () => {
        if (scene !== this.project.scene) return
        const next = songRow(this.rows, id)?.field
        if (next) this.library.edited(scene, id, control, settings, this.project.settings, next)
      })
      this.requestUpdate()
    }
    const title =
      chosen.field && chosen.device && !chosen.id.startsWith('~') ? chosen.device.entry.title + ' · ' : ''
    return keyed(
      chosen.id,
      html`<article aria-label=${chosen.label}>
      ${
        trail.length
          ? html`<nav aria-label="Path">${trail.map(
              (row, index) => html`<span>${index ? icon('right', 12) : nothing}<button
                @click=${() => this.reveal(nodes, row.id)}>${row.label}</button></span>`,
            )}</nav>`
          : nothing
      }
      <div class="title"><h3>${title}${chosen.label}</h3>${chosen.field ? this.bookmark(chosen) : nothing}</div>
      ${
        links.length
          ? html`<div class="links">${links.map(
              row => html`<button
        @click=${() => this.reveal(nodes, row.id)}>${symbol(row)}${row.label}</button>`,
            )}</div>`
          : nothing
      }
      ${!links.length && !chosen.controls.length ? html`<p class="empty">No controls here.</p>` : nothing}
      <div class="controls">${repeat(
        chosen.controls,
        c => c.key,
        c => {
          const changed = () => edit(c)
          return html`<div class="control" @input=${changed} @tune=${changed} @click=${changed} @drop-choose=${changed}
          @channel-name-change=${(event: Event) => {
            event.stopPropagation()
            changed()
          }} @route-amount=${changed} @map-lfo=${changed}>${c.view()}</div>`
        },
      )}</div>
      ${field ? explorerDetails(this.project, field) : nothing}
    </article>`,
    )
  }

  protected override render() {
    const collections = this.library.folders(this.rows, this.project.scene, this.project.settings)
    const all = [...this.rows, ...collections]
    const matches = this.query.trim() ? findRows(all, this.query) : undefined
    const nodes = matches?.found ?? all
    const expanded = new Set([...this.expanded, ...(matches?.expanded ?? [])])
    if (matches)
      for (const [id, open] of this.searchFolds) {
        if (open) expanded.add(id)
        else expanded.delete(id)
      }
    if (!this.result && matches?.first) this.result = matches.first.id
    const chosen = songTrail(nodes, this.selected || this.result).at(-1) ?? (matches ? undefined : nodes[0])
    const select = (event: CustomEvent<string>) => {
      this.tagging = this.filing = ''
      this.selected = event.detail
    }
    const open = (event: CustomEvent<string>) => {
      const row = songRow(nodes, event.detail)
      if (!row) return
      select(event)
      if (!row.field && (row.place === undefined || row.id.endsWith('/controls'))) {
        this.unfold(row.id, !expanded.has(row.id))
        this.requestUpdate()
      } else this.visit(row.place, row.device?.uid, row.field?.reveal ?? row.field?.studioKey, row.app)
    }
    const fold = (open: boolean) => {
      const visit = (row: SongNode) => {
        if (row.field) return
        this.unfold(row.id, open)
        if (open || expanded.has(row.id)) row.children?.forEach(visit)
      }
      nodes.forEach(visit)
      if (!open && chosen) this.selected = songTrail(nodes, chosen.id)[0]?.id ?? ''
      this.requestUpdate()
    }
    return html`<section>
      <header>
        <search-field label="Search song" .value=${this.query} @search-change=${(e: CustomEvent<string>) => {
          this.query = e.detail
          this.searchFolds.clear()
          this.selected = this.result = this.tagging = this.filing = ''
        }}></search-field>
        <button class="tool" title="Expand all" aria-label="Expand all" @click=${() => fold(true)}>${icon('expand', 16)}</button>
        <button class="tool" title="Collapse all" aria-label="Collapse all" @click=${() => fold(false)}>${icon('collapse', 16)}</button>
      </header>
      <tree-view label="Song" picks activates .nodes=${nodes} .selected=${chosen?.id ?? ''}
        .expanded=${expanded} .symbol=${symbol} .action=${this.jump} @toggle-node=${this.toggle}
        @choose-node=${select} @focus-node=${select} @activate-node=${open}></tree-view>
      ${
        chosen
          ? this.inspector(nodes, chosen)
          : html`<p class="empty" role="status">${nodes.length ? 'Select a result.' : 'No matching controls.'}</p>`
      }
    </section>`
  }
}
customElements.define('music-explorer', MusicExplorer)

export function explorerApp(project: MusicProject, visit: Visit): DesktopApp {
  return {
    id: 'explorer',
    title: 'Explorer',
    icon: 'folder',
    width: 840,
    view: () => html`<music-explorer .project=${project} .visit=${visit}></music-explorer>`,
  }
}
