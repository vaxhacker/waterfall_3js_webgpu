// Reuse the Studio editors and vocabulary. Music bookmarks store full
// addresses, since two tracks can have dials with identical setting keys.
import { type ExplorerCollections, original } from '@waterfallmusic/sdk/explorer-collections'
import type { SongNode } from '@waterfallmusic/sdk/explorer-nodes'
import type { SongMatches } from '@waterfallmusic/sdk/explorer-search'
import { icon } from '@waterfallsim/studio/ui/icons'
import { cleanTag, tagLength } from '@waterfallsim/studio/ui/setting-tags'
import '@waterfallsim/studio/ui/tag-chips'
import '@waterfallsim/studio/ui/tag-editor'
import '@waterfallsim/studio/ui/tag-shelf'
import { css, html, type LitElement, nothing } from 'lit'
import { createRef, ref } from 'lit/directives/ref.js'
import { keyed } from 'lit/directives/keyed.js'

export const tagStyles = css`
  .mark-summary {
    display: block; margin-block: 0 8px; color: var(--ui-muted);
    font-size: var(--ui-detail); font-variant-numeric: tabular-nums;
  }
  tag-shelf { display: block; min-width: 0; margin-block-end: 8px; }
  tag-editor, tag-chips { flex: 1 0 100%; min-width: 0; max-width: 100%; }
  .title tag-chips, .title tag-editor { order: 1; }
`

const tagId = (name: string) => '~tags/' + encodeURIComponent(name)
const tagKey = (name: string) => 'tag/' + name
const alphabetical = (a: string, b: string) => a.localeCompare(b, undefined, { numeric: true })
const counted = (n: number) => n + (n === 1 ? ' setting' : ' settings')

export class MusicTags {
  picked: ReadonlySet<string> = new Set()
  private tagging = ''
  private opener?: HTMLElement
  private readonly editor = createRef<HTMLElement>()

  constructor(
    private readonly host: LitElement & { readonly tree: HTMLElement | null | undefined },
    private readonly library: ExplorerCollections,
    private readonly resetResults: () => void,
    private readonly go: (id: string) => void,
    private readonly moved?: (was: string, now: string) => void,
  ) {}

  close() {
    this.tagging = ''
  }

  clear() {
    this.close()
    this.picked = new Set()
  }

  private get names() {
    return this.library.names('tag').sort(alphabetical)
  }

  private spelling(text: string) {
    const name = cleanTag(text)
    return this.names.find(known => known.toLowerCase() === name.toLowerCase()) ?? name
  }

  private focusTree() {
    this.host.tree?.focus({ preventScroll: true })
  }

  private edit(row: SongNode, event: CustomEvent<string>) {
    event.stopPropagation()
    const name = this.spelling(event.detail)
    const id = original(row)
    const remove = event.type === 'remove-tag'
    if (!name || this.library.has(id, tagKey(name)) !== remove) return
    const leaves = remove && row.id.startsWith(tagId(name) + '/')
    if (leaves) this.focusTree()
    this.library.toggle(id, tagKey(name))
    if (leaves) this.close()
    if (remove && this.picked.has(name.toLowerCase()) && !this.library.ids(tagKey(name)).length)
      this.pick(name.toLowerCase())
    this.host.requestUpdate()
  }

  bookmark(row: SongNode, dismiss: () => void) {
    const id = original(row)
    const pinned = this.library.has(id)
    const label = (pinned ? 'Unpin ' : 'Pin ') + row.label
    const known = this.names
    const tags = known.filter(name => this.library.has(id, tagKey(name)))
    const editing = this.tagging === id
    const edit = (event: CustomEvent<string>) => this.edit(row, event)
    return html`<button class="tool" type="button" aria-pressed=${pinned} title=${label} aria-label=${label}
      @click=${() => {
        if (pinned && row.id.startsWith('~favorites/')) this.focusTree()
        this.library.toggle(id)
        this.host.requestUpdate()
      }}>${icon('pin', 15)}</button>
      <button class="tool" type="button" aria-label=${'Tags for ' + row.label}
        title=${tags.join(', ') || 'Tags'} aria-expanded=${editing} aria-pressed=${!!tags.length}
        @click=${(event: MouseEvent) => {
          dismiss()
          this.tagging = editing ? '' : id
          this.opener = event.currentTarget as HTMLElement
          this.host.requestUpdate()
          if (!editing) void this.host.updateComplete.then(() => this.editor.value?.focus())
        }}>${icon('tag', 15)}</button>
      ${
        editing
          ? keyed(
              id,
              html`<tag-editor ${ref(this.editor)} .subject=${row.label} .tags=${tags} .known=${known} .limit=${tagLength}
        @add-tag=${edit} @remove-tag=${edit} @close-editor=${() => {
          this.close()
          if (this.opener?.isConnected) this.opener.focus({ preventScroll: true })
          else this.focusTree()
          this.host.requestUpdate()
        }}></tag-editor>`,
            )
          : tags.length
            ? html`<tag-chips .tags=${tags} label=${'Tags on ' + row.label} verb="Show settings tagged"
          @pick-tag=${(event: CustomEvent<string>) => {
            event.stopPropagation()
            this.go(tagId(event.detail))
          }}></tag-chips>`
            : nothing
      }`
  }

  private pick(tag?: string) {
    const next = new Set(this.picked)
    if (!tag) next.clear()
    else if (!next.delete(tag)) next.add(tag)
    this.close()
    this.picked = next
    if (next.size) this.resetResults()
    else this.go('~tags')
  }

  /** Include addresses from other songs when renaming or merging. Only the
   * count on the shelf is limited to the settings available in this song. */
  private rename(from: string, text: string) {
    const clean = cleanTag(text)
    const name = clean.toLowerCase() === from.toLowerCase() ? clean : this.spelling(clean)
    if (!name || name === from) return
    const old = this.library.ids(tagKey(from))
    if (!old.length) return
    this.library.replace(tagKey(name), [...this.library.ids(tagKey(name)), ...old])
    this.library.replace(tagKey(from), [])
    this.picked = new Set(
      [...this.picked].map(tag => (tag === from.toLowerCase() ? name.toLowerCase() : tag)),
    )
    this.moved?.(tagId(from), tagId(name))
    this.host.requestUpdate()
  }

  private remove(name: string) {
    this.library.replace(tagKey(name), [])
    this.moved?.(tagId(name), '~tags')
    if (this.picked.has(name.toLowerCase())) this.pick(name.toLowerCase())
    if (!this.names.length) this.focusTree()
    this.host.requestUpdate()
  }

  private shelf(nodes: readonly SongNode[]) {
    const available = nodes.find(node => node.id === '~tags')?.children ?? []
    const counts = new Map(available.map(row => [row.label, row.count]))
    const tags = this.names.map(name => ({ name, count: counts.get(name) ?? 0 }))
    return html`<tag-shelf .tags=${tags} .picked=${this.picked} .noun=${['setting', 'settings']} .limit=${tagLength}
      hint="Use the tag button beside a setting to give it a tag."
      @pick-tag=${(event: CustomEvent<string>) => {
        event.stopPropagation()
        this.pick(event.detail.toLowerCase())
      }}
      @clear-tags=${() => this.pick()}
      @rename-tag=${({ detail }: CustomEvent<{ from: string; to: string }>) => this.rename(detail.from, detail.to)}
      @delete-tag=${(event: CustomEvent<string>) => this.remove(event.detail)}></tag-shelf>`
  }

  header(chosen: SongNode | undefined, all: readonly SongNode[], matches?: SongMatches) {
    const status = (text: string) => html`<small class="mark-summary" role="status">${text}</small>`
    if (this.picked.size)
      return html`${this.shelf(all)}${status(counted(matches?.count ?? 0) + ' with the chosen tags')}`
    if (matches) {
      const previews = matches.previews ? ' · ' + matches.previews + ' not in use' : ''
      return status(matches.found.length ? counted(matches.count) + previews : 'No matching controls.')
    }
    if (chosen?.id === '~tags') return this.shelf(all)
    if (chosen?.id === '~favorites') {
      return status(chosen.count ? 'Pinned settings' : 'Pin a setting to keep it here.')
    }
    if (chosen?.id.startsWith('~tags/') && !chosen.field) return status(counted(chosen.count ?? 0))
    return nothing
  }
}
