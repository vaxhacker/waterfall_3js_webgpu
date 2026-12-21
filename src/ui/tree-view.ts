import { html, LitElement, nothing, type PropertyDeclarations, type PropertyValues } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { emit, focusWindow } from './events'
import { foundation } from './foundation'
import { icon } from './icons'
import treeStyles from './styles/tree-view.css'

export interface TreeNode {
  /** Unique in the tree. Also the name of the slot for this node's body. */
  readonly id: string
  readonly label: string
  /** Quiet text at the end of the row, such as a state. */
  readonly note?: string
  readonly count?: number
  /** The node has a body, supplied by the owner in the slot named `id`. */
  readonly filled?: boolean
  readonly children?: readonly TreeNode[]
}
const opens = (node: TreeNode) => !!node.filled || !!node.children?.length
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

/** A tree of folders with room for real content inside each open one.
 *
 * The owner keeps the state. Set `expanded` when `toggle-node` arrives. Set
 * `paged` on a small screen to show one level at a time. Then `current` names
 * the open folder, '' is the top, and the tree asks to move with `enter-node`.
 * Rows without a body or children report `choose-node`.
 *
 * @fires toggle-node {id, open}
 * @fires enter-node id
 * @fires choose-node id
 */
export class TreeView extends LitElement {
  static override properties: PropertyDeclarations = {
    nodes: { attribute: false },
    expanded: { attribute: false },
    label: {},
    paged: { type: Boolean, reflect: true },
    current: {},
    symbol: { attribute: false },
    active: { state: true },
  }
  static override styles = [...foundation, treeStyles]
  declare nodes: readonly TreeNode[]
  declare expanded: ReadonlySet<string>
  /** Names the tree for assistive technology, and the top level when paged. */
  declare label: string
  declare paged: boolean
  declare current: string
  /** Draws an icon for a row. */
  declare symbol?: (node: TreeNode) => unknown
  declare private active: string
  /** The level this element asked to move away from. */
  private left: string | undefined
  private typed = ''
  private typedAt = 0

  constructor() {
    super()
    this.nodes = []
    this.expanded = new Set()
    this.label = ''
    this.paged = false
    this.current = ''
    this.active = ''
  }

  private get trail() {
    return this.paged && this.current ? treeTrail(this.nodes, this.current) : []
  }
  private get top() {
    return this.trail.at(-1)?.children ?? (this.trail.length ? [] : this.nodes)
  }
  /** Rows on screen from top to bottom, each with the row it sits under. */
  private rows(nodes = this.top, parent = ''): { node: TreeNode; parent: string }[] {
    return nodes.flatMap((node) => [
      { node, parent },
      ...(!this.paged && node.children && this.expanded.has(node.id) ? this.rows(node.children, node.id) : []),
    ])
  }
  private item(id: string) {
    return this.renderRoot.querySelector<HTMLElement>(`[role=treeitem][data-id="${CSS.escape(id)}"]`)
  }

  /** Move keyboard focus to a row that is on screen. */
  async focusNode(id: string) {
    this.active = id
    await this.updateComplete
    const item = this.item(id)
    item?.focus({ preventScroll: true })
    item?.querySelector('.row')?.scrollIntoView({ block: 'nearest' })
    return !!item
  }
  override focus(options?: FocusOptions) {
    this.renderRoot.querySelector<HTMLElement>('[role=treeitem][tabindex="0"], .back')?.focus(options)
  }

  private enter(id: string) {
    this.left = this.current
    emit(this, 'enter-node', id)
  }
  protected override updated(changed: PropertyValues<this>) {
    if (!changed.has('current') || this.left === undefined) return
    const { left } = this
    this.left = undefined
    // Going back lands on the folder just left. Going in, on the way back.
    if (this.rows().some(({ node }) => node.id === left)) return void this.focusNode(left)
    const back = this.renderRoot.querySelector<HTMLElement>('.back')
    if (!back) return
    back.scrollIntoView({ block: 'nearest' })
    // Nobody pointed at it, so its hint must not cover the folder.
    focusWindow(back)
  }
  private activate(node: TreeNode) {
    this.active = node.id
    if (!opens(node)) return emit(this, 'choose-node', node.id)
    if (this.paged) return this.enter(node.id)
    const open = !this.expanded.has(node.id)
    emit(this, 'toggle-node', { id: node.id, open })
    // Bring the start of a new body into view, but never move a row that is
    // already placed well. Bodies render after this element does.
    if (open) void this.updateComplete.then(() => requestAnimationFrame(() => this.item(node.id)?.scrollIntoView({ block: 'nearest' })))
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
    const open = !this.paged && this.expanded.has(node.id)
    const go = (next: TreeNode | undefined) => void (next && this.focusNode(next.id))
    if (e.key === 'ArrowDown') go(rows[at + 1]?.node)
    else if (e.key === 'ArrowUp') go(rows[at - 1]?.node)
    else if (e.key === 'Home') go(rows[0]?.node)
    else if (e.key === 'End') go(rows.at(-1)?.node)
    else if (e.key === 'ArrowRight') {
      if (open) go(node.children?.[0])
      else if (opens(node)) this.activate(node)
    } else if (e.key === 'ArrowLeft') {
      if (open) this.activate(node)
      else if (parent) void this.focusNode(parent)
      else if (this.trail.length) this.enter(this.trail.at(-2)?.id ?? '')
    } else if (e.key === '*') {
      if (this.paged) return
      for (const other of rows)
        if (other.parent === parent && opens(other.node) && !this.expanded.has(other.node.id))
          emit(this, 'toggle-node', { id: other.node.id, open: true })
    } else if (e.key === 'Enter' || (e.key === ' ' && !this.typing(e))) this.activate(node)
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

  protected override willUpdate() {
    // One row is always the way in with Tab. If it went away, use the folder
    // that closed over it, or the first row.
    const rows = this.rows()
    if (rows.some(({ node }) => node.id === this.active)) return
    this.active = treeTrail(this.nodes, this.active).reverse().find(({ id }) => rows.some(({ node }) => node.id === id))?.id ?? rows[0]?.node.id ?? ''
  }
  private branch(nodes: readonly TreeNode[], level: number, path: string): unknown {
    return repeat(nodes, ({ id }) => id, (node, i) => {
      const { id, label, note, count, filled, children } = node
      const folder = opens(node)
      const open = folder && !this.paged && this.expanded.has(id)
      const key = `${path}-${i}`
      return html`<li role="treeitem" data-id=${id} aria-labelledby=${key} aria-level=${level}
          aria-setsize=${nodes.length} aria-posinset=${i + 1} aria-expanded=${folder ? open : nothing}
          tabindex=${id === this.active ? 0 : -1}>
        <div class="row" style=${`--level:${this.paged ? 0 : level - 1}`} @click=${() => this.activate(node)}>
          <span class="twist">${folder ? icon('right', 14) : nothing}</span>${this.symbol?.(node) ?? nothing}
          <span class="label" id=${key}>${label}${note ? html`<span class="gap">, </span><small>${note}</small>` : nothing}</span>
          ${count !== undefined ? html`<small class="count" aria-hidden="true">${count}</small>` : nothing}
        </div>
        ${open && filled ? this.body(node) : nothing}
        ${open && children?.length ? html`<ul role="group">${this.branch(children, level + 1, key)}</ul>` : nothing}
      </li>`
    })
  }
  private body({ id }: TreeNode) {
    // Shift+Tab out of a body returns to the row that owns it.
    return html`<div class="body" @focusin=${() => { if (!this.paged) this.active = id }}><slot name=${id}></slot></div>`
  }
  protected override render() {
    const { trail, top } = this
    const here = trail.at(-1)
    return html`
      ${here ? html`<div class="place">
        <button type="button" class="back" @click=${() => this.enter(trail.at(-2)?.id ?? '')}
          aria-label=${'Back to ' + (trail.at(-2)?.label ?? this.label)}>${icon('left', 16)}<span>${trail.at(-2)?.label ?? this.label}</span></button>
        <strong>${here.label}</strong>
      </div>
      ${here.filled ? this.body(here) : nothing}` : nothing}
      ${top.length ? html`<ul role="tree" aria-label=${here?.label ?? this.label} @keydown=${this.keys}>
        ${this.branch(top, trail.length + 1, 'n')}
      </ul>` : nothing}`
  }
}
customElements.define('tree-view', TreeView)
