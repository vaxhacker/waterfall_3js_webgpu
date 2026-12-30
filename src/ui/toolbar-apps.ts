import { barIds, type BarId, type ToolbarConfig } from '@waterfallsim/studio/ui/toolbar-config'
import { html, nothing, type LitElement } from 'lit'
import { createRef, ref } from 'lit/directives/ref.js'
import { guard } from 'lit/directives/guard.js'
import { repeat } from 'lit/directives/repeat.js'
import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { appIcon } from '@waterfallsim/studio/ui/app-activity'
import { appDirectory, families, familyOf, type AppId } from '@waterfallsim/studio/ui/app-directory'
import { acceptsApp, dropLink } from '@waterfallsim/studio/ui/app-links'
import type { AppShortcuts } from '@waterfallsim/studio/ui/app-shortcuts'
import type { DockBar } from '@waterfallsim/studio/ui/dock-bar'
import type { IconDrag, IconOrder } from '@waterfallsim/studio/ui/icon-order'
import { icon } from '@waterfallsim/studio/ui/icons'

const title = (id: AppId) => appDirectory[id].title
const catalog = (Object.keys(appDirectory) as AppId[]).sort((a,b) => title(a).localeCompare(title(b)))
const color = (id: AppId) => '--family:' + families[familyOf(id)]

/** Additional launcher buttons belong to the bar, independently of the
 * eight Start here slots. A drag out of Start here always makes a copy. */
export class ToolbarApps {
  private readonly pins = new Map<DockBar, AppId[]>()
  private readonly orders = new Map<DockBar, IconOrder>()
  private readonly panel = createRef<HTMLDivElement>()
  private editing: DockBar | undefined
  private query = ''
  private revision = 0
  private slot = 0
  private message = ''
  private target: DockBar | undefined
  private readonly bars: DockBar[]

  constructor(private readonly host: LitElement, private readonly groups: Record<BarId, DockBar>,
    icons: Record<string, IconOrder>, private readonly dock: DockBar, private readonly config: ToolbarConfig,
    private readonly launch: (id: AppId) => void) {
    this.bars = Object.values(groups)
    for (const id of barIds) {
      const bar = groups[id]
      if (icons[id]) this.orders.set(bar, icons[id])
      this.pins.set(bar, config.pins(id).filter((app): app is AppId => Object.hasOwn(appDirectory, app)))
    }
    host.addEventListener('dragover', this.over)
    host.addEventListener('drop', this.drop)
    host.addEventListener('dragend', () => this.mark())
    host.addEventListener('dragleave', e => {
      if (!(e.relatedTarget instanceof Node) || !this.destination(e)?.element?.contains(e.relatedTarget)) this.mark()
    })
  }

  private get shortcuts() {
    return this.dock.element?.querySelector<AppShortcuts>('app-shortcuts')
  }
  private list(bar: DockBar) { return this.pins.get(bar) ?? [] }

  private mark(bar?: DockBar) {
    if (this.target === bar) return
    this.target?.element?.removeAttribute('data-receiving')
    bar?.element?.setAttribute('data-receiving', '')
    this.target = bar
  }

  private destination(e: DragEvent) {
    const path = e.composedPath()
    if (path.some(node => node instanceof HTMLElement && node.matches('[popover]'))) return
    return this.bars.find(bar => bar !== this.dock && bar.element && path.includes(bar.element))
  }
  private readonly over = (e: DragEvent) => {
    if (!acceptsApp(e)) return
    const dest = this.destination(e)
    this.mark(dest)
    if (!dest) return
    e.preventDefault()
    e.dataTransfer!.dropEffect = 'copy'
  }
  private readonly drop = (e: DragEvent) => {
    this.mark()
    if (e.defaultPrevented) return
    const dest = this.destination(e)
    if (!dest) return
    const link = dropLink(e)
    if (link) this.add(dest, link.app)
  }

  private refresh() {
    this.revision++
    this.host.requestUpdate()
  }

  private save() {
    this.config.pin(Object.fromEntries(barIds.map(id => [id, this.list(this.groups[id]).slice()])))
    if (this.config.message) this.message = this.config.message
    this.refresh()
    void this.host.updateComplete.then(() => {
      for (const order of this.orders.values()) order.refresh()
    })
  }

  private remove(bar: DockBar, id: AppId) {
    this.pins.set(bar, this.list(bar).filter(other => other !== id))
    this.message = title(id) + ' removed'
    this.save()
  }

  private add(bar: DockBar, id: AppId, from?: DockBar, slot = this.slot) {
    if (bar === this.dock) {
      const dock = this.shortcuts
      if (!dock || !Number.isInteger(slot) || slot < 0 || slot >= dock.shortcuts.length) return
      dock.pin(id, slot)
      if (dock.shortcuts[slot] !== id) return
    } else if (!this.list(bar).includes(id)) {
      this.pins.set(bar, [...this.list(bar), id])
    }
    if (from && from !== this.dock && from !== bar) this.pins.set(from, this.list(from).filter(other => other !== id))
    this.message = title(id) + ' on ' + bar.name
    this.save()
  }

  readonly lift = (item: HTMLElement) => {
    if (!item.dataset.pin) return
    const from = this.bars.find(bar => bar.element?.contains(item))
    if (from) return this.transfer(from, item.dataset.pin as AppId)
  }
  readonly fromDock = (id: AppId) => this.transfer(this.dock, id)

  private transfer(from: DockBar, id: AppId): IconDrag {
    let slot = -1
    return {
      hover: ({ clientX: x, clientY: y }) => {
        const inside = (el?: Element) => {
          const box = el?.getBoundingClientRect()
          return box && box.width && x >= box.left && x <= box.right && y >= box.top && y <= box.bottom
        }
        let bar = this.bars.find(other => other !== from && inside(other.element))
        if (bar === this.dock) {
          const buttons = this.shortcuts?.shadowRoot?.querySelectorAll('.shortcut')
          slot = buttons ? [...buttons].findIndex(button => inside(button)) : -1
          if (slot < 0) bar = undefined
        }
        this.mark(bar)
        return !!bar
      },
      finish: drop => {
        const to = this.target
        this.mark()
        if (drop && to) this.add(to, id, from, slot)
      },
    }
  }

  readonly edit = (bar: DockBar) => {
    this.editing = bar
    this.message = this.query = ''
    this.slot = 0
    this.refresh()
    void this.host.updateComplete.then(() => {
      const panel = this.panel.value
      if (!panel) return
      panel.showPopover()
      panel.querySelector('select')?.focus({ preventScroll: true })
    })
  }

  grip(bar: DockBar) {
    const count = this.list(bar).length
    return html`${guard([bar, count], () => bar.grip(() => this.edit(bar), count))}`
  }

  buttons(bar: DockBar, getOpen: () => ReadonlySet<AppId>) {
    const pins = this.list(bar)
    if (!pins.length) return nothing
    const open = getOpen()
    // Pin edits replace the array. Only the open indicators can change
    // while the same buttons stay mounted.
    return html`${guard([bar, pins, ...pins.map(id => open.has(id))], () =>
      repeat(pins, id => id, id => html`<button class="bar-pin" type="button"
      data-pin=${id} title=${title(id)} aria-label=${'Open ' + title(id)} ?data-open=${open.has(id)}
      aria-description="Drag to rearrange or move to another toolbar. F2 to customize, Delete to remove."
      style=${color(id)}
      @contextmenu=${(e: MouseEvent) => { e.preventDefault(); this.edit(bar) }}
      @keydown=${inputDispatcher.focused((e: KeyboardEvent) => {
        if (e.key !== 'Delete' && e.key !== 'F2') return
        e.stopPropagation()
        e.preventDefault()
        if (e.key === 'F2') this.edit(bar)
        else {
          this.remove(bar,id)
          bar.element?.querySelector<HTMLElement>('.dock-grip')?.focus({ preventScroll: true })
        }
      })}
      @click=${() => this.launch(id)}>${appIcon(id,19)}</button>`))}`
  }

  private editor(bar: DockBar) {
    const pinned = this.list(bar)
    const controls = this.orders.get(bar)?.controls() ?? []
    const matches = catalog.filter(id => title(id).toLowerCase().includes(this.query.trim().toLowerCase()))
    return html`<header><strong>Customize bar</strong>
      <button aria-label="Done" @click=${() => this.panel.value?.hidePopover()}>${icon('close', 17)}</button>
    </header>
    <select aria-label="Toolbar to customize" @change=${(e: Event) => {
      const name = (e.currentTarget as HTMLSelectElement).value
      this.edit(this.bars.find(other => other.name === name)!)
    }}>${this.bars.filter(other => other.visible).map(other =>
      html`<option ?selected=${other === bar}>${other.name}</option>`)}</select>
    ${bar === this.dock ? html`<label>Replace a Start here shortcut
      <select aria-label="Shortcut to replace" @change=${(e: Event) => {
        this.slot = (e.currentTarget as HTMLSelectElement).selectedIndex
      }}>${this.shortcuts?.shortcuts.map((id, i) => html`<option ?selected=${i === this.slot}>
        ${i + 1} · ${id ? title(id) : 'Empty'}</option>`)}</select></label>` : nothing}
    ${controls.length ? html`<details><summary>Built-in buttons</summary>
      <div class="builtins">${controls.map(item => html`<button aria-pressed=${item.visible}
        @click=${() => { item.toggle(); this.refresh() }}>
        ${icon(item.visible ? 'check' : 'plus', 14)}<span>${item.name}</span></button>`)}</div>
    </details>` : nothing}
    ${pinned.length ? html`<div class="pinned" aria-label="Pinned apps">
      ${pinned.map(id => html`<div style=${color(id)}>
        <button title=${title(id)} aria-label=${'Open ' + title(id)}
          @click=${() => { this.panel.value?.hidePopover(); this.launch(id) }}>
          ${appIcon(id, 16)}<span>${title(id)}</span></button>
        ${pinned.length > 1 ? html`<button aria-label=${'Show ' + title(id) + ' first'} title="Move to first app slot"
          @click=${() => {
            this.orders.get(bar)?.firstPin(id)
            this.message = title(id) + ' is first'
            this.refresh()
          }}>${icon('up',14)}</button>` : nothing}
        <button aria-label=${'Unpin ' + title(id)} @click=${() => this.remove(bar, id)}>${icon('close', 14)}</button>
      </div>`)}
    </div>` : nothing}
    <input type="search" aria-label="Find an app to pin" placeholder="Find an app to pin" .value=${this.query}
      @input=${(e: Event) => { this.query = (e.currentTarget as HTMLInputElement).value; this.refresh() }}>
    <div class="pin-list">${matches.length ? matches.map(id => html`<button
      aria-label=${(pinned.includes(id) ? 'Unpin ' : 'Pin ') + title(id)} aria-pressed=${pinned.includes(id)}
      style=${color(id)} @click=${() => pinned.includes(id) ? this.remove(bar,id) : this.add(bar,id)}>
      ${appIcon(id,18)}<span>${title(id)}</span>${icon(pinned.includes(id) ? 'check' : 'plus', 16)}</button>`)
      : html`<small>No matching apps</small>`}</div>
    <small role="status">${this.message || 'Drag shortcuts between bars or onto another button to swap.'}</small>`
  }

  render() {
    return html`<div class="glass bar-editor" role="dialog" aria-label="Customize bar" popover="auto" ${ref(this.panel)}
      @toggle=${(e: ToggleEvent) => {
        if (e.newState === 'closed') {
          this.editing = undefined
          this.refresh()
        }
      }}
      @keydown=${inputDispatcher.focused((e: KeyboardEvent) => e.stopPropagation())}>
      ${guard([this.revision], () => this.editing ? this.editor(this.editing) : nothing)}
    </div>`
  }
}
