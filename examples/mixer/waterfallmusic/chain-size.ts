import type { ColumnSplitter } from '@waterfallsim/studio/ui/column-splitter'
import { html, type ReactiveController, type ReactiveControllerHost } from 'lit'
import { createRef, ref } from 'lit/directives/ref.js'
import '@waterfallsim/studio/ui/column-splitter'
import { twoColumns } from '@waterfallmusic/sdk/track-chain'

const storageKey = 'waterfallmusic.chain-size.v1'
const narrowest = 320
const lowest = 150
// The least of the chain that a drag leaves. The same number is in the CSS.
const lowestChain = 200
// The least width of a second column beside the mixer.
const leastSide = 480
// A chain as wide as the mixer, however wide that gets.
const full = 9999

interface Size {
  /** The chain, in pixels. Without a width it takes half of a wide mixer, and
   * all of a narrow one. */
  readonly width?: number
  /** The channel strips above it. Without a height the chain keeps room for a
   * device and the strips take the rest. */
  readonly strips?: number
}
const usable = (value: unknown, least: number): value is number =>
  Number.isFinite(value) && Number(value) >= least

function saved(): Size {
  try {
    const { width, strips } = JSON.parse(localStorage.getItem(storageKey) ?? '{}') ?? {}
    return { ...(usable(width, narrowest) && { width }), ...(usable(strips, lowest) && { strips }) }
  } catch {
    return {}
  }
}

/** The two lines around the device chain of a mixer. One sets its width, the
 * other divides the height between it and the strips. CSS does the layout from
 * `--chain-width`, `--strips-height` and `data-split`, so a drag draws nothing
 * again. The size stays in this browser. */
export class ChainSize implements ReactiveController {
  /** The parts it measures. The owner puts them in its view. */
  readonly strips = createRef<HTMLElement>()
  readonly bay = createRef<HTMLElement>()
  private readonly lines = { strips: createRef<ColumnSplitter>(), chain: createRef<ColumnSplitter>() }
  private size = saved()
  /** The chain leaves room for a second column beside the mixer. */
  roomy = false
  /** How far the window had scrolled when a drag split it. */
  private lost = 0
  private readonly observer = new ResizeObserver(() => this.measure())
  private readonly observed = new Set<HTMLElement>()

  constructor(private readonly host: ReactiveControllerHost & HTMLElement) {
    host.addController(this)
  }
  hostConnected() {
    this.apply()
    // A window that comes back measures again.
    this.host.requestUpdate()
  }
  hostUpdated() {
    if (!this.host.isConnected) return
    const parts = [this.strips.value, this.bay.value]
    for (const part of this.observed) {
      if (parts.includes(part)) continue
      this.observer.unobserve(part)
      this.observed.delete(part)
    }
    for (const part of parts) {
      if (!part || this.observed.has(part)) continue
      this.observer.observe(part)
      this.observed.add(part)
    }
  }
  hostDisconnected() {
    this.observer.disconnect()
    this.observed.clear()
  }
  private measure() {
    const { value: strips } = this.lines.strips
    const { value: chain } = this.lines.chain
    const { value: main } = this.strips
    const { value: bay } = this.bay
    if (!strips || !chain || !main || !bay) return
    strips.value = main.offsetHeight
    // A drag counts from where it began, so its limit waits for the end.
    if (!strips.hasAttribute('dragging'))
      strips.max = main.offsetHeight + Math.max(0, bay.offsetHeight - lowestChain)
    const wide = this.host.clientWidth
    // Nothing is measured while the window is hidden.
    if (!wide) return
    const { paddingInlineStart } = getComputedStyle(this.lines.strips.value!.parentElement!)
    const pane = (bay.firstElementChild as HTMLElement).offsetWidth
    chain.max = Math.max(narrowest, wide - 2 * parseFloat(paddingInlineStart) - chain.offsetWidth)
    chain.value = pane
    const roomy = wide >= twoColumns && chain.max - pane >= leastSide
    if (roomy === this.roomy) return
    this.roomy = roomy
    this.host.requestUpdate()
  }
  private apply() {
    const { width, strips } = this.size
    const { style } = this.host
    const put = (name: string, value?: number) =>
      value === undefined ? style.removeProperty(name) : style.setProperty(name, value + 'px')
    put('--chain-width', width)
    put('--strips-height', strips)
    this.host.toggleAttribute('data-split', strips !== undefined)
  }
  private readonly setWidth = (event: CustomEvent<number>) => {
    const { width: _, ...rest } = this.size
    const { max } = event.currentTarget as ColumnSplitter
    this.size = { ...rest, width: event.detail < max ? event.detail : full }
    this.apply()
  }
  private readonly setStrips = (event: CustomEvent<number>) => {
    const line = event.currentTarget as ColumnSplitter
    const main = this.strips.value!
    const put = (strips: number) => {
      this.size = { ...this.size, strips: Math.max(lowest, strips) }
      this.apply()
    }
    if (this.size.strips === undefined) {
      // The window stops scrolling now, and CSS can make the strips lower. Keep
      // the line under the pointer and the strips where they were.
      const top = (part: HTMLElement) => part.getBoundingClientRect().top
      const height = main.offsetHeight
      const before = [top(line), top(main)] as const
      put(height)
      this.lost = height - main.offsetHeight + top(line) - before[0]
      main.scrollTop += Math.max(0, top(main) - before[1])
    }
    put(event.detail - this.lost)
    // CSS keeps room for the chain. Remember what it allowed.
    put(main.offsetHeight)
  }
  private reset(side: keyof Size) {
    const { [side]: _, ...rest } = this.size
    this.size = rest
    this.apply()
    this.save()
  }
  private readonly save = () => {
    this.lost = 0
    this.measure()
    try {
      localStorage.setItem(storageKey, JSON.stringify(this.size))
    } catch {
      // Private windows and full disks refuse. The size lasts until the page closes.
    }
  }

  /** The line between the strips and the chain. */
  stripsLine() {
    return html`<column-splitter rows id="strips-line" ${ref(this.lines.strips)} label="Height of the channel strips" .min=${lowest}
      title="Drag to divide the height. Double-click for the usual size."
      @resize-column=${this.setStrips} @resize-end=${this.save} @resize-reset=${() => this.reset('strips')}></column-splitter>`
  }
  /** The line at the side of the chain. */
  chainLine() {
    return html`<column-splitter id="chain-line" ${ref(this.lines.chain)} label="Width of the device chain" .min=${narrowest}
      title="Drag to set the width. Double-click for the usual width."
      @resize-column=${this.setWidth} @resize-end=${this.save} @resize-reset=${() => this.reset('width')}></column-splitter>`
  }
}
