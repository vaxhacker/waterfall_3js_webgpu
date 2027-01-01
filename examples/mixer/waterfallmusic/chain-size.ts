import type { ColumnSplitter } from '@waterfallsim/studio/ui/column-splitter'
import { html, type ReactiveController, type ReactiveControllerHost } from 'lit'
import { createRef, ref } from 'lit/directives/ref.js'
import '@waterfallsim/studio/ui/column-splitter'

const storageKey = 'waterfallmusic.chain-size.v1'
const lowest = 150
// The least of the chain that a drag leaves. The same number is in the CSS.
const lowestChain = 200

function savedHeight(): number | undefined {
  try {
    const strips = JSON.parse(localStorage.getItem(storageKey) ?? '{}')?.strips
    return Number.isFinite(strips) && strips >= lowest ? strips : undefined
  } catch {
    return undefined
  }
}

/** Divide the height between the strips and the full-width chain.
 * CSS applies the split without redrawing the devices. */
export class ChainSize implements ReactiveController {
  /** The parts it measures. The owner puts them in its view. */
  readonly strips = createRef<HTMLElement>()
  readonly bay = createRef<HTMLElement>()
  private readonly line = createRef<ColumnSplitter>()
  private height = savedHeight()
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
    const { value: strips } = this.line
    const { value: main } = this.strips
    const { value: bay } = this.bay
    if (!strips || !main || !bay) return
    strips.value = main.offsetHeight
    // A drag counts from where it began, so its limit waits for the end.
    if (!strips.hasAttribute('dragging'))
      strips.max = main.offsetHeight + Math.max(0, bay.offsetHeight - lowestChain)
  }
  private apply() {
    const { style } = this.host
    if (this.height === undefined) style.removeProperty('--strips-height')
    else style.setProperty('--strips-height', `${this.height}px`)
    this.host.toggleAttribute('data-split', this.height !== undefined)
  }
  private readonly setStrips = (event: CustomEvent<number>) => {
    const line = event.currentTarget as ColumnSplitter
    const main = this.strips.value!
    const put = (strips: number) => {
      this.height = Math.max(lowest, strips)
      this.apply()
    }
    if (this.height === undefined) {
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
  private readonly reset = () => {
    this.height = undefined
    this.apply()
    this.save()
  }
  private readonly save = () => {
    this.lost = 0
    this.measure()
    try {
      localStorage.setItem(storageKey, JSON.stringify({ strips: this.height }))
    } catch {
      // Private windows and full disks refuse. The size lasts until the page closes.
    }
  }

  /** The line between the strips and the chain. */
  stripsLine() {
    return html`<column-splitter rows id="strips-line" ${ref(this.line)} label="Height of the channel strips" .min=${lowest}
      title="Drag to divide the height. Double-click for the usual size."
      @resize-column=${this.setStrips} @resize-end=${this.save} @resize-reset=${this.reset}></column-splitter>`
  }

  /** @deprecated Older SDK templates can still call this. The chain fills the mixer. */
  chainLine() {
    return html``
  }
}
