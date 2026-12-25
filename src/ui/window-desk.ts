import { layout, onLayout } from './layout'
import { freeBox, placeWindows, type Box, type Place } from './window-places'

/** What holds a window at the edge of a touch screen. */
export interface Docked {
  readonly host: HTMLElement
  readonly place: Place | undefined
  /** Stand there, or float without a place. A window that comes back gets
   * told how far it was scrolled. */
  stand(place: Place | undefined, scrolled?: number): void
  readonly scrolled: number
  /** Its size follows a finger. */
  readonly moving: boolean
  undoable: boolean
}

export interface DeskOwner {
  /** Close these windows. Another one took their place. */
  leave(ids: readonly string[]): void
  /** What the docked windows leave of the screen, in pixels. */
  free(area: Box | undefined): void
}

const desks = new WeakMap<Node, WindowDesk>()
/** The desk that the windows of this app stand on. */
export function windowDesk(root: ShadowRoot) {
  let desk = desks.get(root)
  if (!desk) {
    desk = new WindowDesk(root)
    desks.set(root, desk)
  }
  return desk
}

const sideKey = 'cascade.dock-side.v1'
type Side = 'left' | 'right'
export const savedSide = (): Side => {
  try {
    return localStorage.getItem(sideKey) === 'left' ? 'left' : 'right'
  } catch {
    return 'right'
  }
}
/** The side of a tablet that apps open at. */
export function saveSide(side: Side) {
  try {
    localStorage.setItem(sideKey, side)
  } catch {
    // Private windows refuse. The next app opens at the usual side.
  }
}

/** Gives every open window its place on a touch screen, tells the app which
 * ones have to close for it, and what the falls keep. With a mouse it does
 * nothing at all. */
export class WindowDesk {
  private readonly windows: Docked[] = []
  private readonly used = new Map<Docked, number>()
  private readonly scrolls = new Map<string, number>()
  private owner: DeskOwner | undefined
  private listening: AbortController | undefined
  private uses = 0
  private queued = false
  private frame = 0
  /** What the falls kept with the windows that are docked now. A window that
   * grows takes more. One that shrinks gives nothing back, so the picture
   * does not move with every list that opens. */
  private kept: { key: string, area: Box | undefined } | undefined
  private told = ''
  private undo = false
  private readonly sizes = new ResizeObserver(() => this.measure())
  private readonly changes = new MutationObserver(() => this.arrange())
  /** The A/B strip takes the place of the tools. */
  private readonly bars = new MutationObserver(() => this.measure())

  constructor(private readonly root: ShadowRoot) {}

  attach(owner: DeskOwner) {
    this.owner = owner
    this.arrange()
  }
  /** Whether Undo has anything to do. Sheets show it in their title bar. */
  set undoable(possible: boolean) {
    if (possible === this.undo) return
    this.undo = possible
    for (const window of this.windows) window.undoable = possible
  }

  add(window: Docked) {
    this.windows.push(window)
    this.use(window)
    window.undoable = this.undo
    this.sizes.observe(window.host)
    this.changes.observe(window.host, { attributes: true, attributeFilter: ['hidden', 'folded', 'tall', 'dock', 'floating'] })
    if (!this.listening) {
      this.listening = new AbortController()
      const { signal } = this.listening
      onLayout(this.arrange, signal)
      addEventListener('resize', this.arrange, { signal })
      visualViewport?.addEventListener('resize', this.keyboard, { signal })
      visualViewport?.addEventListener('scroll', this.keyboard, { signal })
      // A sheet can open over a keyboard that was already on screen.
      this.keyboard()
      this.bars.observe(this.root, { childList: true })
    }
    this.arrange()
    return () => {
      this.windows.splice(this.windows.indexOf(window), 1)
      this.used.delete(window)
      this.sizes.unobserve(window.host)
      if (!this.windows.length) {
        this.listening?.abort()
        this.listening = undefined
        this.put('--keyboard', 0)
        this.bars.disconnect()
        this.changes.disconnect()
      }
      this.arrange()
    }
  }
  /** Someone turned to this window. */
  use(window: Docked) {
    this.used.set(window, ++this.uses)
  }
  /** Docks a tablet's window at this edge, in place of what stands there. */
  dockAt(window: Docked, side = savedSide()) {
    this.use(window)
    this.replace(this.windows.filter((other) => other !== window && other.place === side))
    window.stand(side)
    this.arrange()
  }

  /** The other side is the usual one now. What is open goes along. */
  swap() {
    for (const window of this.windows)
      if (window.place === 'left' || window.place === 'right') window.stand(window.place === 'left' ? 'right' : 'left')
    this.arrange()
  }

  /** Once for all windows that open or close together, before they are painted. */
  readonly arrange = () => {
    if (this.queued) return
    this.queued = true
    queueMicrotask(() => {
      this.queued = false
      this.settle()
    })
  }
  private settle() {
    const { places, leaving } = placeWindows(layout(), innerWidth, innerHeight, this.windows.map((window) => ({
      id: window.host.id, place: window.place, floating: window.host.hasAttribute('floating'), used: this.used.get(window) ?? 0,
    })), savedSide())
    const gone = this.windows.filter(({ host }) => leaving.includes(host.id))
    for (const window of this.windows) if (!gone.includes(window)) {
      const { id } = window.host
      window.stand(places.get(id), this.scrolls.get(id))
      this.scrolls.delete(id)
    }
    this.replace(gone)
    if (places.size) this.measureBars()
    this.measure()
  }
  private replace(windows: readonly Docked[]) {
    if (!windows.length) return
    for (const { host, scrolled } of windows) this.scrolls.set(host.id, scrolled)
    this.owner?.leave(windows.map(({ host }) => host.id))
  }

  /** The keyboard covers the lower half without changing the page. */
  private readonly keyboard = () => {
    const view = visualViewport
    if (!view) return
    const covered = view.scale > 1.05 ? 0 : Math.round(innerHeight - view.height - view.offsetTop)
    this.put('--keyboard', covered > 100 ? covered : 0)
    // A short panel may not resize when the keyboard goes away.
    if (covered <= 100) this.measure()
  }
  private put(name: string, pixels: number) {
    const { style } = this.root.host as HTMLElement
    if (!pixels) style.removeProperty(name)
    else if (style.getPropertyValue(name) !== pixels + 'px') style.setProperty(name, pixels + 'px')
  }
  private bar(selector: string) {
    const box = this.root.querySelector(selector)?.getBoundingClientRect()
    return box?.height ? box : undefined
  }
  /** Panels of a tablet stand between the toolbar and the tools. On an upright
   * one the right corner has buttons above the tools. */
  private measureBars() {
    const top = Math.max(0, this.bar('.top')?.bottom ?? 0) + 8
    const tools = Math.min(innerHeight, this.bar('scene-crossfader, .dock')?.top ?? innerHeight) - 8
    const along = this.windows.find(({ place, host }) => place === 'bottom' && !host.hidden)
    this.put('--below-toolbar', Math.round(top))
    this.put('--above-tools', Math.round(innerHeight - tools))
    const floor = along ? along.host.getBoundingClientRect().top - 8 : tools
    this.put('--panel-floor', along ? Math.round(innerHeight - floor) : 0)
    this.put('--right-floor', Math.round(innerHeight - Math.min(floor, (this.bar('.corner')?.top ?? innerHeight) - 8)))
    return { top, tools }
  }

  private readonly measure = () => {
    if (!this.told && layout() === 'desktop') return
    this.frame ||= requestAnimationFrame(() => {
      this.frame = 0
      this.report()
    })
  }
  private report() {
    const docked = this.windows.filter(({ place, host }) => place && !host.hidden)
    if (docked.some(({ moving }) => moving)) return
    if (!docked.length && !this.told) return
    const host = this.root.host as HTMLElement
    // The falls stand still while someone types.
    if (docked.length && host.style.getPropertyValue('--keyboard')) return
    const { top, tools } = this.measureBars()
    const boxes = docked.filter(({ host }) => !host.hasAttribute('folded')).map(({ host, place }) => {
      const { left, top, right, bottom } = host.getBoundingClientRect()
      return { left, top, right, bottom, place: place as Place }
    }).filter((box) => box.right > box.left && box.bottom > box.top)
    const free = freeBox(innerWidth, innerHeight, top, tools, boxes)
    const key = [innerWidth, innerHeight, ...docked.map(({ host, place }) => host.id + place + host.hasAttribute('tall') + host.hasAttribute('folded'))].join()
    const before = this.kept?.key === key ? this.kept.area : undefined
    const area = free && before ? {
      left: Math.max(free.left, before.left), top: Math.max(free.top, before.top),
      right: Math.min(free.right, before.right), bottom: Math.min(free.bottom, before.bottom),
    } : free
    this.kept = { key, area }
    // How much of each edge of the screen lies under a window, for the bars beside it.
    const covered = (places: readonly Place[], size: (box: Box) => number) =>
      Math.round(Math.max(0, ...boxes.filter((box) => places.includes(box.place)).map(size)))
    const sides = {
      left: covered(['left'], (box) => box.right),
      right: covered(['right', 'side'], (box) => innerWidth - box.left),
      bottom: covered(['sheet', 'bottom'], (box) => innerHeight - box.top),
    }
    // Nothing is left beside a window that takes the whole screen.
    if (!area) Object.assign(sides, { left: 0, right: 0, bottom: 0 })
    const told = docked.length ? JSON.stringify([sides, area]) : ''
    if (told === this.told) return
    this.told = told
    const edges: string[] = layout() === 'phone' ? ['phone'] : []
    for (const side of ['left', 'right', 'bottom'] as const) {
      this.put('--covered-' + side, sides[side])
      if (sides[side]) edges.push(side)
    }
    if (told) host.setAttribute('covered', edges.join(' '))
    else host.removeAttribute('covered')
    // A window along the bottom has lifted the buttons in the corner.
    if (sides.bottom) this.measureBars()
    // Under a window that takes the whole screen the picture stays where it is.
    if (area || !boxes.length) this.owner?.free(boxes.length ? area : undefined)
  }
}
