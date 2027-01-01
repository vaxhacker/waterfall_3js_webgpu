// The desktop owns window navigation. This view owns only its search,
// selection and folds. All parameter edits go to the playing project.
import { css, html, LitElement, nothing, type PropertyValues } from 'lit'
import { keyed } from 'lit/directives/keyed.js'
import { repeat } from 'lit/directives/repeat.js'
import type { DesktopApp } from '@waterfallsim/studio/ui/desktop'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { icon } from '@waterfallsim/studio/ui/icons'
import '@waterfallsim/studio/ui/tree-view'
import '@waterfallsim/studio/ui/search-field'
import type { ChainPlace } from '@waterfallmusic/sdk/chain-place'
import { findRows, songNodes, songRow, type SongNode } from '@waterfallmusic/sdk/explorer-nodes'
import type { MusicProject } from '@waterfallmusic/sdk/project'

type Visit = (place: ChainPlace, uid?: string) => void

function symbol(node: SongNode) {
  if (node.field) return icon('sliders', 14)
  if (node.device) return icon('power', 14)
  return icon(node.dim ? 'mute' : typeof node.place === 'number' ? 'layers' : 'sound', 16)
}

/** Browse the song in signal order and edit the selected row in place. */
export class MusicExplorer extends LitElement {
  static override properties = {
    project: { attribute: false },
    visit: { attribute: false },
    query: { state: true },
    selected: { state: true },
    expanded: { state: true },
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
    search-field { grid-column: 1/-1; }
    tree-view, article { overflow: auto; overscroll-behavior: contain; scrollbar-width: thin; min-width: 0; }
    article { border-inline-start: var(--ui-stroke); padding: 0 10px 8px 14px; }
    h3 { font-size: var(--ui-label); margin: 3px 0 10px; overflow-wrap: anywhere; }
    .controls { display: grid; gap: 10px; grid-template-columns: minmax(0, 1fr); }
    label { display: grid; min-width: 0; font-size: var(--ui-label); }
    label > span { display: flex; justify-content: space-between; gap: 6px; }
    output { color: var(--aqua); font-variant-numeric: tabular-nums; }
    input, music-dropdown { min-width: 0; width: 100%; min-height: 28px; accent-color: var(--aqua); }
    button { justify-self: start; min-height: 32px; padding-inline: 12px; }
    button[aria-pressed=true] { color: var(--aqua); background: var(--ui-hover); }
    @container (width < 520px) {
      section { grid-template-columns: minmax(0, 1fr); grid-template-rows: auto 1fr 1fr; }
      article { padding: 8px 4px; border-inline: 0; border-top: var(--ui-stroke); }
    }
  `,
  ]
  declare project: MusicProject
  declare visit: Visit
  declare private query: string
  declare private selected: string
  declare private expanded: Set<string>
  private listening?: AbortController
  private rows: SongNode[] = []
  private dirty = true
  private searchFolds = new Map<string, boolean>()

  constructor() {
    super()
    this.query = this.selected = ''
    this.expanded = new Set()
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
  }
  private listen() {
    this.listening?.abort()
    this.listening = new AbortController()
    const { signal } = this.listening
    const refresh = () => {
      this.dirty = true
      this.requestUpdate()
    }
    for (const event of ['change', 'tracks', 'audio-name'])
      this.project.addEventListener(event, refresh, { signal })
    for (const event of ['channel-name', 'generator-patch', 'pattern-edit', 'pattern-select'])
      this.project.sequence.addEventListener(event, refresh, { signal })
    refresh()
  }
  private readonly toggle = (event: CustomEvent<{ id: string; open: boolean }>) => {
    const { id, open } = event.detail
    if (this.query.trim()) {
      this.searchFolds.set(id, open)
      this.requestUpdate()
    } else {
      const next = new Set(this.expanded)
      if (open) next.add(id)
      else next.delete(id)
      this.expanded = next
    }
    if (!open) this.selected = id
  }
  protected override render() {
    const matches = this.query.trim() ? findRows(this.rows, this.query) : undefined
    const nodes = matches?.found ?? this.rows
    const expanded = matches ? new Set([...this.expanded, ...matches.expanded]) : this.expanded
    if (matches)
      for (const [id, open] of this.searchFolds) {
        if (open) expanded.add(id)
        else expanded.delete(id)
      }
    const chosen = songRow(nodes, this.selected) ?? matches?.first ?? nodes[0]
    const select = (event: CustomEvent<string>) => (this.selected = event.detail)
    const open = (event: CustomEvent<string>) => {
      const row = songRow(nodes, event.detail)
      if (!row) return
      this.selected = row.id
      this.visit(row.place, row.device?.uid)
    }
    return html`<section>
      <search-field label="Search song" .value=${this.query} @search-change=${(e: CustomEvent<string>) => {
        this.query = e.detail
        this.searchFolds.clear()
        this.selected = ''
      }}></search-field>
      <tree-view label="Song" picks activates .nodes=${nodes} .selected=${chosen?.id ?? ''}
        .expanded=${expanded} .symbol=${symbol} @toggle-node=${this.toggle}
        @choose-node=${select} @focus-node=${select} @activate-node=${open}></tree-view>
      ${
        chosen
          ? keyed(
              chosen.id,
              html`<article aria-label=${chosen.label}>
        <h3>${chosen.field && chosen.device ? chosen.device.entry.title + ' · ' : ''}${chosen.label}</h3>
        <div class="controls">${repeat(
          chosen.controls,
          c => c.key,
          c => c.view(),
        )}</div>
      </article>`,
            )
          : nothing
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
