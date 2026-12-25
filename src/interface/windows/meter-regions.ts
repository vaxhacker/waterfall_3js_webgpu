type Read = (ratio: number) => void
type Target = { listeners: Set<Read>; ratio?: number }

// Each exposed region can watch the whole console. In particular, moving
// a window across a bank of strips should only create one observer per
// new rectangle, even when an instrument owns several meter controllers.
function region(rootMargin: string) {
  const targets = new Map<Element, Target>()
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const target = targets.get(entry.target)
      if (!target) continue
      target.ratio = entry.isIntersecting ? entry.intersectionRatio : 0
      for (const read of target.listeners) read(target.ratio)
    }
  }, { rootMargin, threshold: rootMargin === '0px' ? [0, .00001] : [0, .00001, .18, .48] })
  return { observer, targets }
}

const regions = new Map<string, ReturnType<typeof region>>()

function watchRegion(host: HTMLElement, margin: string, read: Read) {
  let view = regions.get(margin)
  if (!view) {
    view = region(margin)
    regions.set(margin, view)
  }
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
    if (!targets.size) regions.delete(margin)
  }
}

export function watchRegions(host: HTMLElement, clips: string | undefined, change: (visible: boolean, fraction: number) => void) {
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
