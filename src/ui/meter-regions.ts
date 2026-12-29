import type { Bounds, Region } from '@waterfallsim/studio/ui/window-regions'

type Read = (ratio: number) => void
type Target = { listeners: Set<Read>; ratio: number | undefined; outside: boolean }
type Change = (visible: boolean, fraction: number) => void

// The browser has already clipped this rectangle to the viewport and
// every scroll container, including those inside a shadow root.
function exposed(entry: IntersectionObserverEntry, areas: readonly Bounds[]) {
  const { width, height } = entry.boundingClientRect
  if (!width || !height) return 0
  const { left, right, top, bottom } = entry.intersectionRect
  let pixels = 0
  for (const area of areas) {
    const x = Math.max(left, area.left), y = Math.max(top, area.top)
    const w = Math.min(right, area.right) - x
    const h = Math.min(bottom, area.bottom) - y
    if (w > 0 && h > 0) pixels += w * h
  }
  return Math.min(1, pixels / (width * height))
}

// Each stationary edge can watch the whole console. While the outline
// moves, one viewport observer follows the bank across all its edges.
function region(rootMargin: string, areas?: readonly Bounds[]) {
  const targets = new Map<Element, Target>()
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const target = targets.get(entry.target)
      if (!target) continue
      target.outside = !entry.isIntersecting
      target.ratio = target.outside ? 0 : areas ? exposed(entry, areas) : entry.intersectionRatio
      for (const read of target.listeners) read(target.ratio)
    }
  }, { rootMargin, threshold: rootMargin === '0px' ? [0, .00001] : [0, .00001, .18, .48] })
  function move(next: readonly Bounds[]) {
    areas = next
    // Discard queued samples from the old outline. A pending entry may
    // be the first sign that a scrolled-out strip has returned.
    for (const { target } of observer.takeRecords()) {
      const meter = targets.get(target)
      if (meter) meter.outside = false
    }
    for (const [host, meter] of targets) {
      // A viewport observer won't report a change in the overlying pane.
      // Request fresh scroll-clipped geometry only for on-screen targets.
      // Keep the observer and the bank of listeners for the entire drag.
      if (meter.outside) continue
      meter.ratio = undefined
      observer.unobserve(host)
      observer.observe(host)
    }
  }
  return { observer, targets, move }
}

const regions = new Map<string, ReturnType<typeof region>>()

function listen(view: ReturnType<typeof region>, host: HTMLElement, read: Read, margin?: string) {
  const { observer, targets } = view
  let target = targets.get(host)
  if (!target) {
    target = { listeners: new Set(), ratio: undefined, outside: false }
    targets.set(host, target)
    observer.observe(host)
  }
  const { listeners, ratio } = target
  listeners.add(read)
  if (ratio !== undefined) read(ratio)
  return () => {
    if (!listeners.delete(read) || listeners.size) return
    observer.unobserve(host)
    targets.delete(host)
    if (margin && !targets.size) regions.delete(margin)
  }
}

function watchRegion(host: HTMLElement, margin: string, read: Read) {
  let view = regions.get(margin)
  if (!view) {
    view = region(margin)
    regions.set(margin, view)
  }
  return listen(view, host, read, margin)
}

function watchEdges(host: HTMLElement, areas: readonly Region[], change: Change) {
  const ratios = new Array<number>(areas.length)
  let pending = areas.length
  const releases = areas.map(({ margin }, i) => watchRegion(host, margin, ratio => {
    if (ratios[i] === undefined) pending--
    ratios[i] = ratio
    // Wait for the whole new outline. An empty first rectangle must not
    // stop a visible meter or tear down a video feed on each drag step.
    if (pending) return
    const fraction = Math.min(1, ratios.reduce((sum, value) => sum + value, 0))
    change(fraction > 0, fraction)
  }))
  return () => {
    for (const release of releases) release()
  }
}

/** One outline shared by all displays in a panel. While the edges move,
 * one viewport observer measures each display. Once they stop, individual
 * edges follow internal scrolling independently of window motion. */
export class MeterRegions {
  private view: ReturnType<typeof region> | undefined
  private frame: number | undefined
  private readonly pending = new Set<() => void>()
  private quiet = 0
  private moving: boolean

  constructor(private areas?: readonly Region[], changing = false) {
    this.moving = changing && !!areas?.length
  }

  matches(areas: readonly Region[]) {
    // A viewport resize can preserve every margin but move the actual
    // right and bottom edges used for the moving intersection.
    return this.areas?.length === areas.length && this.areas.every((area, i) => {
      const next = areas[i]
      return next && area.margin === next.margin && area.right === next.right && area.bottom === next.bottom
    })
  }

  /** While moving, keep the same subscriptions even when the number of
   * exposed edges changes. Resting edge observers have fixed margins. */
  move(areas: readonly Region[]) {
    if (!this.moving) return false
    this.areas = areas
    this.quiet = 0
    this.view?.move(areas)
    return true
  }

  watch(host: HTMLElement, change: Change) {
    const { areas } = this
    if (!areas) return watchRegion(host, '0px', ratio => change(ratio > 0, 1))
    if (!this.moving) return watchEdges(host, areas, change)
    this.view ??= region('0px', areas)
    let release = listen(this.view, host, ratio => change(ratio > 0, ratio))
    const follow = () => {
      release()
      release = watchEdges(host, this.areas ?? areas, change)
    }
    this.pending.add(follow)
    this.frame ??= requestAnimationFrame(this.settle)
    return () => {
      release()
      if (this.pending.delete(follow) && !this.pending.size) this.stopMoving()
    }
  }

  private stopMoving() {
    if (this.frame !== undefined) cancelAnimationFrame(this.frame)
    this.frame = undefined
    this.view = undefined
    this.moving = false
  }

  private readonly settle = () => {
    // A style change can queue another stack update for the next frame.
    // Wait through two quiet frames before building the edge observers.
    if (this.quiet++ < 2) {
      this.frame = requestAnimationFrame(this.settle)
      return
    }
    this.stopMoving()
    for (const follow of this.pending) follow()
    this.pending.clear()
  }
}
