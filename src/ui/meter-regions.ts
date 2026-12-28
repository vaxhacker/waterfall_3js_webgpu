import type { Bounds } from './window-regions'

type Read = (ratio: number) => void
type Target = { listeners: Set<Read>; ratio?: number }
type Change = (visible: boolean, fraction: number) => void

// The browser has already clipped this rectangle to the viewport and
// every scroll container, including those inside a shadow root. Match
// regionMargins' outward rounding at fractional window edges.
function exposed(entry: IntersectionObserverEntry, areas: readonly Bounds[]) {
  const { width, height } = entry.boundingClientRect
  if (!width || !height) return 0
  const { left, right, top, bottom } = entry.intersectionRect
  let pixels = 0
  for (const area of areas) {
    const x = Math.max(left, Math.floor(area.left)), y = Math.max(top, Math.floor(area.top))
    const w = Math.min(right, Math.ceil(area.right)) - x
    const h = Math.min(bottom, Math.ceil(area.bottom)) - y
    if (w > 0 && h > 0) pixels += w * h
  }
  return Math.min(1, pixels / (width * height))
}

// Each exposed region can watch the whole console. In particular, moving
// a window across a bank of strips should only create one observer per
// new rectangle, even when an instrument owns several meter controllers.
function region(rootMargin: string, areas?: readonly Bounds[]) {
  const targets = new Map<Element, Target>()
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const target = targets.get(entry.target)
      if (!target) continue
      target.ratio = !entry.isIntersecting ? 0 : areas ? exposed(entry, areas) : entry.intersectionRatio
      for (const read of target.listeners) read(target.ratio)
    }
  }, { rootMargin, threshold: rootMargin === '0px' ? [0, .00001] : [0, .00001, .18, .48] })
  return { observer, targets }
}

const regions = new Map<string, ReturnType<typeof region>>()

function listen(view: ReturnType<typeof region>, host: HTMLElement, read: Read, margin?: string) {
  const { observer, targets } = view
  let target = targets.get(host)
  if (!target) {
    target = { listeners: new Set() }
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

// While the outline moves, sample each meter once for the whole window,
// even if it has eight exposed strips. Once the outline settles we need
// persistent observers on individual edges to follow internal scrolling.
export function movingRegions(areas: readonly Bounds[]) {
  let view: ReturnType<typeof region> | undefined
  return (host: HTMLElement, change: Change) => {
    view ??= region('0px', areas)
    return listen(view, host, ratio => change(ratio > 0, ratio))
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

export function watchRegions(host: HTMLElement, clips: string | undefined, change: Change) {
  const margins = clips ? clips.split(',') : ['0px']
  const ratios = new Array<number>(margins.length)
  let pending = margins.length
  const releases = margins.map((margin, i) => watchRegion(host, margin, ratio => {
    if (ratios[i] === undefined) pending--
    ratios[i] = ratio
    // Wait for the whole new outline. An empty first rectangle must not
    // stop a visible meter or tear down a video feed on each drag step.
    if (pending) return
    const fraction = Math.min(1, ratios.reduce((sum, value) => sum + value, 0))
    change(fraction > 0, clips ? fraction : 1)
  }))
  return () => {
    for (const release of releases) release()
  }
}
