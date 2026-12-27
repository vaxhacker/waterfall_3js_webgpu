/** Windows a later jump has left behind. */
const passed = new Set<string>()

const around = (el: Element): Element | null => {
  if (el.assignedSlot ?? el.parentElement) return el.assignedSlot ?? el.parentElement
  const root = el.getRootNode()
  return root instanceof ShadowRoot ? root.host : null
}

/** The user can take the keyboard back without starting another jump.
 * Let nested controls check the owning visit across slots and shadow roots. */
const visits = new WeakMap<Element, () => boolean>()
let revealing = 0
export async function duringVisit<T>(
  { panel, current }: { panel: Element; current: () => boolean },
  reveal: () => Promise<T> | undefined,
) {
  visits.set(panel, current)
  revealing++
  try {
    return await reveal()
  } finally {
    revealing--
    if (visits.get(panel) === current) visits.delete(panel)
  }
}

export function overtaken(panel: Element) {
  if (!passed.size && !revealing) return false
  for (let el: Element | null = panel; el; el = around(el)) {
    if (passed.has(el.id || el.localName) || visits.get(el)?.() === false) return true
  }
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
