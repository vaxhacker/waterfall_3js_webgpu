import { html, nothing } from 'lit'
import { createRef, ref } from 'lit/directives/ref.js'
import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { DockBar } from '@waterfallsim/studio/ui/dock-bar'
import { ToolbarConfig, corners, barNames, type BarId, type Corner, type Edge } from '@waterfallsim/studio/ui/toolbar-config'
import '@waterfallsim/studio/ui/toolbar-layouts'
import { icon } from '@waterfallsim/studio/ui/icons'

const labels = ['Top left', 'Top right', 'Bottom left', 'Bottom right']

/** The actual Apps button stays mounted in Utilities, even in a corner.
 * This keeps the same launcher, focus target, previews and unlock animation. */
export class ControlLayout {
  readonly config = new ToolbarConfig()
  private get corner() { return this.config.current.orb }
  bar(id: BarId) { return new DockBar(barNames[id], undefined, { config: this.config, id }) }
  private orb: HTMLElement | undefined
  private selected: DockBar | undefined
  private bars: DockBar[] = []
  private readonly menu = createRef<HTMLDivElement>()
  constructor(private readonly update: () => void, private readonly resetAll: () => void) {}

  readonly bind = ref(element => {
    this.orb = element instanceof HTMLElement ? element : undefined
    if (this.orb && this.corner) this.orb.dataset.orb = this.corner
  })

  private place(corner?: Corner) {
    this.config.move({ ...this.config.current, orb: corner })
    this.fit()
  }
  reset() {
    this.config.reset()
    this.fit()
  }

  private readonly fit = () => {
    if (this.orb) {
      if (this.corner) this.orb.dataset.orb = this.corner
      else delete this.orb.dataset.orb
    }
    // Return automatic and floating controls first so a vacated edge
    // cannot displace another bar. Refit without saving intermediate states.
    for (const bar of this.bars) if (!bar.edge) bar.fit()
    // A second pass lets rails use space vacated by another rail.
    const rails = this.bars.filter(bar => bar.edge && bar.element)
    for (const bar of rails) bar.fit()
    if (rails.length > 1) for (const bar of rails) bar.fit()
    this.update()
  }

  /** A drag within the toolbar is still a swap. Further away, show exactly
   * where release will put the orb. Escape never changes the saved corner. */
  readonly lift = (item: HTMLElement) => {
    if (item !== this.orb) return
    const utilities = item.parentElement!
    const home = utilities.getBoundingClientRect()
    const targets = utilities.parentElement!.querySelector<HTMLElement>('.orb-targets')!
    let next: Corner | undefined
    targets.hidden = false
    return {
      hover: (event: PointerEvent, overIcon: boolean) => {
        const { clientX: x, clientY: y } = event
        const inBar = x >= home.left && x <= home.right && y >= home.top && y <= home.bottom
        const rim = Math.min(x, innerWidth - x) < 20 && Math.min(y, innerHeight - y) < 20
        next = (inBar || overIcon) && !rim ? undefined :
          corners[(x < innerWidth / 2 ? 0 : 1) + (y < innerHeight / 2 ? 0 : 2)]
        const target = next ?? 'utilities'
        if (targets.dataset.target !== target) targets.dataset.target = target
        utilities.toggleAttribute('data-return', !next && !!this.corner)
        return !!next || !!this.corner
      },
      finish: (drop: boolean) => {
        targets.hidden = true
        utilities.removeAttribute('data-return')
        if (drop && this.corner !== next) this.place(next)
      },
    }
  }

  readonly open = () => {
    const popup = this.menu.value!
    this.selected = undefined
    this.update()
    const list = popup.querySelector('select')!
    this.bars.forEach((bar, i) => { list.options[i + 1]!.hidden = !bar.visible })
    list.selectedIndex = 0
    popup.showPopover()
    popup.scrollTop = 0
    list.focus({ preventScroll: true })
  }
  readonly context = (event: MouseEvent) => {
    if (event.composedPath().some(node => node instanceof HTMLElement && node.matches('[popover]'))) return
    event.preventDefault()
    this.open()
  }
  readonly key = (event: KeyboardEvent) => {
    if (event.composedPath().some(node => node instanceof HTMLElement && node.matches('[popover]'))) return
    if (event.key === 'Home' && this.corner) {
      event.preventDefault()
      event.stopPropagation()
      this.place()
    } else if (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10')) {
      event.preventDefault()
      event.stopPropagation()
      this.open()
    }
  }
  private choose(run?: () => void) {
    this.menu.value!.hidePopover()
    run?.()
    this.orb?.focus({ preventScroll: true })
  }
  private move(corner: Corner) {
    if (this.selected) this.selected.dock(corner.startsWith('top') ? 'top' : 'bottom', corner.endsWith('left') ? 0 : 1)
    else this.place(corner)
  }

  panel(bars: DockBar[], edit: (bar: DockBar) => void) {
    this.bars = bars
    const current = this.selected
    const side = (edge: Edge) => html`<button aria-label=${'Dock ' + edge} title=${'Dock ' + edge}
      @click=${() => this.choose(() => current!.dock(edge))}>
      ${icon(edge === 'top' ? 'up' : edge === 'bottom' ? 'down' : edge, 16)}</button>`
    return html`
      <div class="orb-targets" aria-hidden="true" hidden>
        ${corners.map((c, i) => html`<span class=${c}>${labels[i]}</span>`)}
      </div>
      <div ${ref(this.menu)} class="glass arrange-panel" popover="auto" role="dialog" aria-label="Arrange controls"
        @keydown=${inputDispatcher.focused((event: KeyboardEvent) => event.stopPropagation())}>
        <div class="arrange-head"><strong>Arrange controls</strong>
          <button aria-label="Close arrangement" @click=${() => this.choose()}>${icon('close', 16)}</button>
        </div>
        <toolbar-layouts .config=${this.config} .current=${this.config.current} @layout-change=${this.fit}></toolbar-layouts>
        <strong>Move one control</strong>
        <select aria-label="Control to move" @change=${(event: Event) => {
          this.selected = bars[(event.currentTarget as HTMLSelectElement).selectedIndex - 1]
          this.update()
        }}>
          <option ?selected=${!current}>Apps orb</option>
          ${bars.map(bar => html`<option ?selected=${bar === current}>${bar.name}</option>`)}
        </select>
        <div class="corner-options">
          ${corners.map((corner, index) => html`<button class=${corner}
            aria-pressed=${!current && this.corner === corner}
            @click=${() => this.choose(() => this.move(corner))}>
            ${icon('open', 18)}${labels[index]}</button>`)}
        </div>
        ${current ? html`<div class="edge-options">${side('left')}${side('top')}${side('bottom')}${side('right')}</div>` : nothing}
        ${current ? html`<button class="return-control" @click=${() => {
          this.choose()
          edit(current)
        }}>${icon('plus', 15)} Customize bar</button>` : nothing}
        <button class="return-control" @click=${() => this.choose(() => current ? current.reset() : this.place())}>
          ${icon('reset', 15)}${current ? 'Reset position' : 'Return to Utilities'}
        </button>
        <button class="reset-layout" @click=${() => this.choose(this.resetAll)}>Reset all toolbars</button>
      </div>`
  }
}
