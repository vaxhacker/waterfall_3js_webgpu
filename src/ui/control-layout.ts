import { html } from 'lit'
import { createRef, ref } from 'lit/directives/ref.js'
import { DockBar } from '@waterfallsim/studio/ui/dock-bar'
import { ToolbarConfig, corners, barNames, type BarId, type Corner } from '@waterfallsim/studio/ui/toolbar-config'
import { cornerLabel, type ToolbarArranger } from '@waterfallsim/studio/ui/toolbar-arranger'

/** The actual Apps button stays mounted in Utilities, even in a corner.
 * This keeps the same launcher, focus target, previews and unlock animation. */
export class ControlLayout {
  private get corner() { return this.config.current.orb }
  bar(id: BarId) { return new DockBar(barNames[id], undefined, { config: this.config, id }) }
  private orb: HTMLElement | undefined
  private readonly targets = createRef<HTMLElement>()
  private bars: readonly DockBar[] = []
  private readonly menu = createRef<ToolbarArranger>()
  constructor(private readonly update: () => void, private readonly resetAll: () => void,
    readonly config = new ToolbarConfig()) {}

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

  readonly fit = () => {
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
    const targets = this.targets.value
    if (!targets) return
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

  readonly open = () => { void this.menu.value?.show(this.bars) }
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

  panel(bars: readonly DockBar[], edit: (bar: DockBar) => void) {
    this.bars = bars
    return html`
      <div class="orb-targets" aria-hidden="true" hidden ${ref(this.targets)}>
        ${corners.map(c => html`<span class=${c}>${cornerLabel(c)}</span>`)}
      </div>
      <toolbar-arranger ${ref(this.menu)} .config=${this.config} .current=${this.config.current}
        @layout-change=${this.fit} @place-orb=${(e: CustomEvent<Corner | undefined>) => this.place(e.detail ?? undefined)}
        @reset-toolbars=${this.resetAll} @customize-bar=${(e: CustomEvent<DockBar>) => edit(e.detail)}
        @arrange-close=${() => this.orb?.focus({ preventScroll: true })}></toolbar-arranger>`
  }
}
