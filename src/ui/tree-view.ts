import { focusedKey } from '@waterfallsim/sdk/input/focus'
import { html, LitElement, nothing, type PropertyDeclarations, type PropertyValues } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { emit } from '@waterfallsim/studio/ui/events'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { GrowingList } from '@waterfallsim/studio/ui/growing-list'
import { icon } from '@waterfallsim/studio/ui/icons'
import treeStyles from './styles/tree-view.css'

export interface TreeNode {
  /** Unique in the tree. Also the name of the slot for this node's body. */
  readonly id: string
  readonly label: string
  /** Quiet text after the label, such as a state. */
  readonly note?: string | undefined
  readonly count?: number | undefined
  /** Quieter than the rows around it. An `off` row is also announced as not
   * available, but stays in reach. Say why in `tip`. */
  readonly dim?: 'soft' | 'off' | undefined
  /** A tooltip on the row, read out as its description. */
  readonly tip?: string | undefined
  /** The node has a body, supplied by the owner in the slot named `id`. */
  readonly filled?: boolean | undefined
  readonly children?: readonly TreeNode[] | undefined
  /** Lets a lazy folder draw its arrow before reading its children. */
  readonly hasChildren?: boolean | undefined
}
const fold = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

/** The nodes from the top down to `id`, or nothing if it is not there. */
export function treeTrail<T extends TreeNode>(nodes: readonly T[], id: string): T[] {
  for (const node of nodes) {
    if (node.id === id) return [node]
    const rest = treeTrail((node.children ?? []) as readonly T[], id)
    if (rest.length) return [node, ...rest]
  }
  return []
}
/** The nodes whose bodies are on screen. Supply slots for these and no others. */
export function openBodies<T extends TreeNode>(nodes: readonly T[], expanded: ReadonlySet<string>): T[] {
  return nodes.flatMap((node) => expanded.has(node.id)
    ? [...(node.filled ? [node] : []), ...openBodies((node.children ?? []) as readonly T[], expanded)]
    : [])
}

/** A row and how far below the top of the scrolled area it is. */
export interface TreeAnchor {
  readonly id: string
  readonly top: number
  readonly parents: readonly string[]
}

interface Row {
  readonly node: TreeNode
  /** The row it sits under. */
  readonly parent: string
}

/** A tree with any number of levels. Only rows in open branches exist, and a
 * very long tree is built as it scrolls.
 *
 * The owner keeps the state. Set `expanded` when `toggle-node` arrives.
 *
 * There are two ways to use it. By default a click opens a row, and a node
 * with `filled` has room under it for real content. With `picks`, a click or
 * Enter chooses the row, for an owner that shows its content elsewhere. Only
 * the arrow, a double click or the arrow keys open it. Set `selected` then.
 *
 * @fires toggle-node {id, open}
 * @fires choose-node id
 * @fires activate-node id, when Enter and double click have a separate action
 * @fires focus-node id, when the keyboard moves to a row. A focus event from
 *   one row to the next does not leave this element.
 */
export class TreeView extends LitElement {
  static override properties: PropertyDeclarations = {
    nodes: { attribute: false },
    expanded: { attribute: false },
    label: {},
    picks: { type: Boolean, reflect: true },
    activates: { type: Boolean },
    selected: {},
    symbol: { attribute: false },
    detail: { attribute: false },
    decorate: { attribute: false },
    action: { attribute: false },
    active: { state: true },
  }
  static override styles = [...foundation, treeStyles]
  declare nodes: readonly TreeNode[]
  declare expanded: ReadonlySet<string>
  /** Names the tree for assistive technology. */
  declare label: string
  declare picks: boolean
  /** A picker can give Enter and double click a second action. */
  declare activates: boolean
  declare selected: string
  /** Draws an icon for a row. */
  declare symbol?: (node: TreeNode) => unknown
  /** Draws what belongs at the end of a row. It is read after the name. For
   * a value that changes often, return an element that updates itself. */
  declare detail?: (node: TreeNode, open: boolean) => unknown
  /** Draws a button for the end of a row. It shows on the selected row only,
   * so keep it out of the Tab order. The owner supplies its shortcut. */
  declare action?: (node: TreeNode) => unknown
  /** A branch of fields reserves room for both columns even when deeply nested. */
  declare decorate?: (node: TreeNode) => { marked: boolean; drag: boolean; fields?: boolean; editor?: unknown; actionKey?: string }
  declare private active: string
  private readonly growing = new GrowingList(this, 90)
  private typed = ''
  private typedAt = 0
  private focused = false

  constructor() {
    super()
    this.nodes = []
    this.expanded = new Set()
    this.label = this.selected = this.active = ''
    this.picks = false
  }

  private opens(node: TreeNode) {
    return (node.hasChildren ?? !!node.children?.length) || (!this.picks && !!node.filled)
  }
  /** Rows in open branches from top to bottom. */
  private rows(nodes = this.nodes, parent = '', found: Row[] = []) {
    for (const node of nodes) {
      found.push({ node, parent })
      if (this.expanded.has(node.id) && node.children) this.rows(node.children, node.id, found)
    }
    return found
  }
  private item(id: string) {
    return this.renderRoot.querySelector<HTMLElement>(`[role=treeitem][data-id="${CSS.escape(id)}"]`)
  }

  /** Scroll to a row in an open branch. It becomes the way in with Tab. */
  async showNode(id: string, block: ScrollLogicalPosition = 'nearest') {
    const at = this.rows().findIndex(({ node }) => node.id === id)
    if (at < 0) return
    this.active = id
    this.growing.reach(at)
    await this.updateComplete
    const item = this.item(id)
    item?.querySelector('.row')?.scrollIntoView({ block })
    return item ?? undefined
  }
  /** Move keyboard focus to a row in an open branch. */
  async focusNode(id: string, block?: ScrollLogicalPosition) {
    const item = await this.showNode(id, block)
    item?.focus({ preventScroll: true })
    if (item) emit(this, 'focus-node', id)
    return !!item
  }
  override focus(options?: FocusOptions) {
    this.renderRoot.querySelector<HTMLElement>('[role=treeitem][tabindex="0"]')?.focus(options)
  }

  /** The first row at least half in sight, to come back to after the rows have changed. */
  anchor(area: Element): TreeAnchor | undefined {
    const { top } = area.getBoundingClientRect()
    for (const row of this.renderRoot.querySelectorAll('.row')) {
      const box = row.getBoundingClientRect()
      const id = row.closest<HTMLElement>('[role=treeitem]')?.dataset.id
      if (id !== undefined && box.top + box.height / 2 > top) {
        const parents = treeTrail(this.nodes, id).slice(0, -1).reverse().map(node => node.id)
        return { id, top: box.top - top, parents }
      }
    }
    return
  }
  /** Scroll a row back to where it was. */
  async restore(area: Element, { id, top, parents }: TreeAnchor) {
    // An inline control can move to a separate pane as a phone turns.
    // Keep its closest visible folder at the same height in the tree.
    const rows = this.rows()
    let at = rows.findIndex(({ node }) => node.id === id)
    for (const parent of parents) {
      if (at >= 0) break
      at = rows.findIndex(({ node }) => node.id === parent)
    }
    if (at < 0) return
    id = rows[at]!.node.id
    this.growing.reach(at)
    await this.updateComplete
    // Bodies above the row draw themselves after it.
    await new Promise(requestAnimationFrame)
    const row = this.item(id)?.querySelector('.row')
    if (row) area.scrollTop += row.getBoundingClientRect().top - area.getBoundingClientRect().top - top
  }

  private toggle(node: TreeNode) {
    this.active = node.id
    if (this.opens(node)) emit(this, 'toggle-node', { id: node.id, open: !this.expanded.has(node.id) })
  }
  private activate(node: TreeNode) {
    this.active = node.id
    if (this.picks || !this.opens(node)) emit(this, 'choose-node', node.id)
    else this.toggle(node)
  }
  private press(event: Event, node: TreeNode) {
    if ((event.target as Element).closest('.action')) return
    if ((event.target as Element).closest('.twist') && this.opens(node)) this.toggle(node)
    else this.activate(node)
  }

  private keys(e: KeyboardEvent) {
    // Controls inside a body keep every key. So do the app's own shortcuts
    // unless a row has focus.
    const item = e.target as HTMLElement
    if (item.getAttribute('role') !== 'treeitem' || e.altKey || e.ctrlKey || e.metaKey) return
    const rows = this.rows()
    const at = rows.findIndex(({ node }) => node.id === item.dataset.id)
    const row = rows[at]
    if (!row) return
    const { node, parent } = row
    const open = this.opens(node) && this.expanded.has(node.id)
    const go = (next: TreeNode | undefined) => void (next && this.focusNode(next.id))
    if (e.key === 'ArrowDown') go(rows[at + 1]?.node)
    else if (e.key === 'ArrowUp') go(rows[at - 1]?.node)
    else if (e.key === 'Home') go(rows[0]?.node)
    else if (e.key === 'End') go(rows.at(-1)?.node)
    else if (e.key === 'ArrowRight') {
      if (open) go(node.children?.[0])
      else this.toggle(node)
    } else if (e.key === 'ArrowLeft') {
      if (open) this.toggle(node)
      else if (parent) void this.focusNode(parent)
    } else if (e.key === '*') {
      for (const other of rows)
        if (other.parent === parent && this.opens(other.node) && !this.expanded.has(other.node.id))
          emit(this, 'toggle-node', { id: other.node.id, open: true })
    } else if (e.key === 'Enter' && !e.shiftKey && this.picks && this.activates) emit(this, 'activate-node', node.id)
    else if ((e.key === 'Enter' && !e.shiftKey) || (e.key === ' ' && !this.typing(e))) this.activate(node)
    else if (e.key.length === 1 && (/[\p{L}\p{N}]/u.test(e.key) || e.key === ' ')) go(this.typeahead(e, rows.map((r) => r.node), at))
    else return
    e.preventDefault()
    e.stopPropagation()
  }
  private typing(e: KeyboardEvent) {
    return !!this.typed && e.timeStamp - this.typedAt < 700
  }
  private typeahead(e: KeyboardEvent, nodes: readonly TreeNode[], at: number) {
    const letter = fold(e.key)
    this.typed = this.typing(e) ? this.typed + letter : letter
    this.typedAt = e.timeStamp
    // The same letter again steps through the rows that begin with it.
    const again = [...this.typed].every((c) => c === letter)
    const text = again ? letter : this.typed
    const from = again ? at + 1 : at
    return [...nodes.slice(from), ...nodes.slice(0, from)].find(({ label }) => fold(label).startsWith(text))
  }

  protected override willUpdate(changed: PropertyValues<this>) {
    this.focused = !!this.shadowRoot?.activeElement
    // One row is always the way in with Tab. If it went away, use the folder
    // that closed over it, or the first row.
    const rows = this.rows()
    const shown = (id: string | undefined) => !!id && rows.some(({ node }) => node.id === id)
    if (changed.has('selected') && !this.focused && shown(this.selected)) this.active = this.selected
    if (shown(this.active)) return
    const above = this.active ? treeTrail<TreeNode>(changed.get('nodes') ?? this.nodes, this.active) : []
    this.active = above.reverse().find(({ id }) => shown(id))?.id ?? rows[0]?.node.id ?? ''
  }
  protected override updated() {
    // Its row closed or went away. The keyboard must not fall to the page.
    if (this.focused && !this.shadowRoot?.activeElement) this.focus({ preventScroll: true })
  }
  private branch(nodes: readonly TreeNode[], level: number, path: string, built: ReadonlySet<TreeNode>): unknown {
    return repeat(nodes.filter((node) => built.has(node)), ({ id }) => id, (node, i) => {
      const { id, label, note, count, dim, tip, filled } = node
      const folder = this.opens(node)
      const open = folder && this.expanded.has(id)
      const children = open ? node.children : undefined
      // A place in the tree, so it stays unique if a label is there twice.
      const key = `${path}-${i}`
      const decor = this.decorate?.(node)
      const detail = decor?.editor ? undefined : this.detail?.(node, open)
      const action = this.action?.(node)
      const described = [tip && `${key}-tip`, detail && `${key}-more`].filter(Boolean).join(' ')
      return html`<li role="treeitem" ?data-fields=${decor?.fields} data-id=${id} aria-labelledby=${key} aria-describedby=${described || nothing}
          aria-level=${level} aria-setsize=${nodes.length} aria-posinset=${i + 1} aria-expanded=${folder ? open : nothing}
          aria-selected=${this.picks ? id === this.selected : nothing} aria-keyshortcuts=${action && decor?.actionKey ? decor.actionKey : nothing}
          aria-disabled=${dim === 'off' ? 'true' : nothing} tabindex=${id === this.active ? 0 : -1}>
        <div class="row" ?data-marked=${decor?.marked} data-dim=${dim ?? nothing} title=${tip ?? nothing} draggable=${decor?.drag && !decor.editor ? 'true' : nothing} @click=${(e: Event) => this.press(e, node)}
          @dblclick=${(e: Event) => {
            if (!this.picks || (e.target as Element).closest('.twist, .action')) return
            if (this.activates) emit(this, 'activate-node', node.id)
            else this.toggle(node)
          }}>
          <span class="twist">${folder ? icon('right', 14) : nothing}</span>${this.symbol?.(node) ?? nothing}
          ${decor?.editor ?? html`<span class="label" id=${key} title=${this.picks ? (tip ? `${label} · ${tip}` : label) : nothing}>${label}${note ? html`<span class="gap">, </span><small>${note}</small>` : nothing}</span>`}
          ${action ? html`<span class="action">${action}</span>` : nothing}
          ${detail ? html`<span class="detail" id=${`${key}-more`}>${detail}</span>` : nothing}
          ${tip ? html`<span hidden id=${`${key}-tip`}>${tip}</span>` : nothing}
          ${count !== undefined ? html`<small class="count" aria-hidden="true">${count}</small>` : nothing}
        </div>
        ${open && filled && !this.picks ? html`<div class="body" @focusin=${() => (this.active = id)}><slot name=${id}></slot></div>` : nothing}
        ${open && children?.length ? html`<ul role="group">${this.branch(children, level + 1, key, built)}</ul>` : nothing}
      </li>`
    })
  }
  protected override render() {
    if (!this.nodes.length) return nothing
    const built = new Set(this.growing.visible(this.rows()).map(({ node }) => node))
    return html`<ul role="tree" aria-label=${this.label} @keydown=${focusedKey(this.keys)}>
      ${this.branch(this.nodes, 1, 'n', built)}
    </ul>${this.growing.tail()}`
  }
}
customElements.define('tree-view', TreeView)
