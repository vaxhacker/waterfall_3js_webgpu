/** Windows a later jump has left behind. */
const passed = new Set<string>()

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
  private latest = 0
  private readonly busy = new Map<string, Promise<void>>()

  /** The window with this id was closed. A jump that still waits in it must not
   * hold up the next one, which opens it again. */
  leave(place: string) {
    this.busy.delete(place)
  }
  /** Run a jump to the window with this id, or this element name. `current`
   * says if it is still the last one asked for. */
  async run(place: string, go: (current: () => boolean) => Promise<void>) {
    const turn = ++this.latest
    const current = () => turn === this.latest
    for (const other of this.busy.keys()) if (other !== place) passed.add(other)
    const before = this.busy.get(place)
    const mine = (async () => {
      if (before) await before.catch(() => undefined)
      if (!current()) return
      passed.delete(place)
      await go(current)
    })()
    this.busy.set(place, mine)
    try {
      await mine
    } finally {
      if ((this.busy.get(place) ?? mine) === mine) {
        this.busy.delete(place)
        passed.delete(place)
      }
    }
  }
}
