import { html, nothing } from 'lit'
import { createRef, ref } from 'lit/directives/ref.js'
import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { isPlace, type DockBar, type Edge, type Place } from '@waterfallsim/studio/ui/dock-bar'
import { icon } from '@waterfallsim/studio/ui/icons'

const corners = ['top-left', 'top-right', 'bottom-left', 'bottom-right'] as const
export type Corner = typeof corners[number]
export interface ToolbarLayout {
  orb?: Corner | undefined
  bars: Record<string, Place | undefined>
}
export function isLayout(value: unknown): value is ToolbarLayout {
  if (!value || typeof value !== 'object') return false
  const { orb, bars } = value as ToolbarLayout
  return (orb === undefined || corners.includes(orb)) && !!bars && typeof bars === 'object' &&
    !Array.isArray(bars) && Object.values(bars).every(isPlace)
}
const labels = ['Top left', 'Top right', 'Bottom left', 'Bottom right']
const key = 'waterfallsim.orb'
function readCorner() {
  try {
    const saved = localStorage.getItem(key)
    return corners.find(corner => corner === saved)
  } catch { return undefined }
}

/** The actual Apps button stays mounted in Utilities, even in a corner.
 * This keeps the same launcher, focus target, previews and unlock animation. */
export class ControlLayout {
  private corner = readCorner()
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
    this.corner = corner
    if (this.orb) {
      if (corner) this.orb.dataset.orb = corner
      else delete this.orb.dataset.orb
    }
    try {
      if (corner) localStorage.setItem(key, corner)
      else localStorage.removeItem(key)
    } catch { /* Keep the position for this visit. */ }
    for (const bar of this.bars) if (bar.edge) bar.fit()
  }

  reset() { this.place() }

  capture(): ToolbarLayout {
    return { orb: this.corner, bars: Object.fromEntries(this.bars.map(bar => [bar.name, bar.position])) }
  }

  apply(layout: ToolbarLayout) {
    // Remove the previous obstacles before fitting the new rails. Do not
    // change visibility, icon order, shortcuts, themes or the current scene.
    for (const bar of this.bars) bar.reset()
    this.place(layout.orb)
    for (const bar of this.bars) {
      const position = layout.bars[bar.name]
      if (position) bar.position = position
    }
    // A later toolbar may have vacated another's preferred edge. For
    // example, Low bar moves the tools out of Utilities' way at the bottom.
    for (const bar of this.bars) if (bar.edge) bar.fit()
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
        targets.dataset.target = next ?? 'utilities'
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
      this.reset()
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
        <button class="return-control" @click=${() => this.choose(() => current ? current.reset() : this.reset())}>
          ${icon('reset', 15)}${current ? 'Reset position' : 'Return to Utilities'}
        </button>
        <button class="reset-layout" @click=${() => this.choose(this.resetAll)}>Reset all toolbars</button>
      </div>`
  }
}
