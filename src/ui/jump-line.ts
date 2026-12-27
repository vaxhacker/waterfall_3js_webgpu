/** A window can close and reopen while its old editor is still loading.
 * Only the visit that put the window aside can lift that guard. */
type Visit = { place: string }
type Pending = { visit: Visit; done?: Promise<void> }
const passed = new Map<string, Visit>()

const around = (el: Element): Element | null => {
  if (el.assignedSlot ?? el.parentElement) return el.assignedSlot ?? el.parentElement
  const root = el.getRootNode()
  return root instanceof ShadowRoot ? root.host : null
}

/** Whether a later jump went elsewhere while this one waited in its window.
 * It must not take the keyboard or the ring back. */
export function overtaken(panel: Element) {
  if (!passed.size) return false
  for (let el: Element | null = panel; el; el = around(el)) if (passed.has(el.id || el.localName)) return true
  return false
}

/** Keeps jumps in order. A window can take seconds to load, and people do not
 * wait for it. Jumps to one window follow each other. A jump to another
 * window goes ahead at once, and the older one ends quietly. */
export class JumpLine {
  private latest: Visit | undefined
  private readonly busy = new Map<string, Pending>()

  constructor(private readonly onIdle?: () => void) {}

  private finish() {
    this.latest = undefined
    this.onIdle?.()
  }

  /** Drop both the loading window and any jumps queued for it. A new
   * visit can open it again immediately, even if the old editor never loads. */
  leave(place: string) {
    const pending = this.busy.get(place)
    if (pending) passed.set(place, pending.visit)
    this.busy.delete(place)
    if (this.latest?.place === place) this.finish()
  }

  /** Run a jump to the window with this id, or this element name. `current`
   * says if it is still the last one asked for. */
  async run(place: string, go: (current: () => boolean) => Promise<void>) {
    const visit = { place }
    this.latest = visit
    const current = () => visit === this.latest
    for (const [other, pending] of this.busy) if (other !== place) passed.set(other, pending.visit)
    const before = this.busy.get(place)?.done
    const mine: Pending = { visit }
    this.busy.set(place, mine)
    try {
      mine.done = (async () => {
        if (before) await before.catch(() => undefined)
        if (!current()) return
        passed.delete(place)
        await go(current)
      })()
      await mine.done
    } finally {
      if (current()) this.finish()
      if (this.busy.get(place) === mine) this.busy.delete(place)
      if (passed.get(place) === visit) passed.delete(place)
    }
  }
}
