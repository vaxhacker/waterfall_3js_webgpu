/** The sliders and knobs in here, in reading order, and the picture of an app
 * that marks it with `data-sheet-below`. */
function* sliders(parts: Iterable<Element>): Generator<Element> {
  for (const part of parts) {
    if (part.localName === 'flow-slider' || part.getAttribute('role') === 'slider' || part.hasAttribute('data-sheet-below') || (part instanceof HTMLInputElement && part.type === 'range')) yield part
    else {
      if (part.shadowRoot) yield* sliders(part.shadowRoot.children)
      yield* sliders(part.children)
    }
  }
}

const around = (part: Element) => part.assignedSlot ?? part.parentElement ?? (part.getRootNode() as ShadowRoot).host

/** How far a sheet scrolls so that its first slider or knob stands near the
 * top, below the heading or in the picture it belongs to. Zero if three of them
 * show already. An app whose picture shows the falls again starts below it:
 * they are above the sheet. */
function firstControl(body: HTMLElement, panels: readonly Element[]) {
  const view = body.clientHeight, from = body.getBoundingClientRect().top - body.scrollTop
  let first: Element | undefined, at = 0, seen = 0
  for (const part of sliders(panels)) {
    const { top, bottom, width, height } = part.getBoundingClientRect(), y = top - from
    if (!width || !height || y < 0) continue
    if (part.hasAttribute('data-sheet-below')) return bottom - from
    if (!first || y < at) {
      first = part
      at = y
    }
    if (y < view - 40 && ++seen >= 3) return 0
  }
  if (!first) return 0
  let start = at - 30
  for (let part = around(first); part && part !== body; part = around(part)) {
    const { top, height } = part.getBoundingClientRect()
    if (!height) continue
    // Any further up, and the control would leave the upper half.
    if (top - from < at - .45 * view) break
    start = Math.min(start, top - from)
  }
  return Math.max(0, start)
}

/** Brings a sheet to its first control, or back to where it was, and keeps it
 * there while its contents arrive. Whatever a hand or a jump does comes first. */
export class SheetStart {
  private readonly listening = new AbortController()
  private readonly sizes = new ResizeObserver(() => this.go())
  private at = -1

  constructor(private readonly body: HTMLElement, private readonly panels: readonly Element[], private readonly target: number | undefined) {
    const { signal } = this.listening, stop = () => this.stop()
    for (const type of ['pointerdown', 'wheel', 'keydown', 'focusin']) body.addEventListener(type, stop, { signal, passive: true })
    body.addEventListener('scroll', () => { if (Math.abs(body.scrollTop - this.at) > 1) stop() }, { signal, passive: true })
    for (const panel of panels) this.sizes.observe(panel)
    // What arrives later than this was asked for by hand.
    const timer = setTimeout(stop, 4000)
    signal.addEventListener('abort', () => clearTimeout(timer))
    this.go()
  }
  private go() {
    const { body, panels, target } = this
    if (!body.clientHeight || body.scrollHeight <= body.clientHeight) return
    body.scrollTop = target ?? firstControl(body, panels)
    this.at = body.scrollTop
  }
  stop() {
    this.listening.abort()
    this.sizes.disconnect()
  }
}
