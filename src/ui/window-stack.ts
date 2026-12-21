const desks = new WeakMap<ShadowRoot, ReturnType<typeof desk>>()

// A partially exposed panel keeps its full tint, face and live controls.
// When a higher panel spans one axis we can narrow the area to sample.
// A corner overlap or a gap through the middle needs the original region.
const margins = new WeakMap<Element, string>()
type Layer = { box: DOMRect; el: HTMLElement }

function exposed(box: DOMRect, above: Layer[], pad: number) {
  let { top, right, bottom, left } = box
  for (const { box: pane } of above) {
    if (pane.left <= box.left && pane.right >= box.right) {
      if (pane.top <= box.top) top = Math.max(top, pane.bottom - pad)
      if (pane.bottom >= box.bottom) bottom = Math.min(bottom, pane.top + pad)
    }
    if (pane.top <= box.top && pane.bottom >= box.bottom) {
      if (pane.left <= box.left) left = Math.max(left, pane.right - pad)
      if (pane.right >= box.right) right = Math.min(right, pane.left + pad)
    }
  }
  return { top, right, bottom, left }
}

function desk(root: ShadowRoot) {
  const windows = new Set<HTMLElement>()
  let frame = 0
  function update() {
    frame = 0
    const covered = new Set<HTMLElement>()
    const partial = new Map<HTMLElement, { inset: string; margin: string }>()
    if (windows.size > 1) {
      const style = getComputedStyle(root.host)
      const opacity = Number.parseFloat(style.getPropertyValue('--opacity'))
      const blur = Number.parseFloat(style.getPropertyValue('--blur'))
      // Clear and lightly frosted themes deliberately reveal the layers
      // behind them. Keep their separate filters and meters.
      if (opacity >= 1 || (opacity >= 0.75 && blur >= 16)) {
        // Read every bound before writing a single attribute. Within each
        // stacking level the last sibling wins, regardless of opening order.
        const layers = Array.from(root.children)
          .filter((el): el is HTMLElement => el instanceof HTMLElement && windows.has(el) && !el.hidden)
          .map(el => ({ el, box: el.getBoundingClientRect(), front: Number(el.hasAttribute('front')) }))
          .filter(({ box }) => box.width > 0 && box.height > 0)
          .sort((a, b) => a.front - b.front)
        const radius = Math.ceil(Number.parseFloat(style.getPropertyValue('--radius')) || 0)
        const width = innerWidth, height = innerHeight
        for (const [i, { el, box }] of layers.entries()) {
          const behind = layers.some(({ box: top }, j) => j > i &&
            top.left <= box.left && top.right >= box.right && top.top <= box.top && top.bottom >= box.bottom)
          if (behind) {
            covered.add(el)
            continue
          }
          const above = layers.slice(i + 1)
          if (!above.length) continue
          // Keep an apron for the whole blur kernel and the rounded corners.
          const { top, right, bottom, left } = exposed(box, above, Math.ceil(3 * blur) + radius + 2)
          const area = (right - left) * (bottom - top)
          if (area <= 0 || area > 0.75 * box.width * box.height) continue
          const inset = opacity >= 1 ? '' : [top - box.top, box.right - right,
            box.bottom - bottom, left - box.left].map(d => Math.floor(d) + 'px').join(' ')
          // Let the browser intersect live meter bounds with the exposed
          // slice, including scrollable racks and nested shadow roots.
          const view = exposed(box, above, radius + 1)
          if (view.right <= view.left || view.bottom <= view.top) continue
          const margin = [-view.top, view.right - width, view.bottom - height, -view.left]
            .map(d => Math.ceil(Math.min(d, 0)) + 'px').join(' ')
          partial.set(el, { inset, margin })
        }
      }
    }
    for (const el of windows) {
      const edge = partial.get(el)
      const backdrop = el.shadowRoot?.querySelector<HTMLElement>('.edge')
      if (backdrop) {
        if (backdrop.hidden !== !edge?.inset) backdrop.hidden = !edge?.inset
        if (backdrop.style.inset !== (edge?.inset ?? '')) backdrop.style.inset = edge?.inset ?? ''
      }
      if (el.hasAttribute('covered') === covered.has(el) && margins.get(el) === edge?.margin) continue
      if (edge) margins.set(el, edge.margin)
      else margins.delete(el)
      el.toggleAttribute('covered', covered.has(el))
      el.dispatchEvent(new Event('coveragechange'))
    }
  }
  const queue = () => { frame ||= requestAnimationFrame(update) }
  const resize = new ResizeObserver(queue)
  const change = new MutationObserver(queue)
  function observe() {
    resize.disconnect()
    change.disconnect()
    window.removeEventListener('resize', queue)
    if (windows.size < 2) {
      cancelAnimationFrame(frame)
      update()
      if (!windows.size) desks.delete(root)
      return
    }
    window.addEventListener('resize', queue)
    change.observe(root.host, { attributes: true, attributeFilter: ['style'] })
    for (const el of windows) {
      resize.observe(el)
      change.observe(el, { attributes: true, attributeFilter: ['front', 'hidden', 'folded', 'style'] })
    }
    queue()
  }
  return (el: HTMLElement) => {
    windows.add(el)
    observe()
    return () => {
      windows.delete(el)
      margins.delete(el)
      el.removeAttribute('covered')
      observe()
    }
  }
}

export function watchStack(el: HTMLElement) {
  const root = el.parentNode
  if (!(root instanceof ShadowRoot)) return
  let register = desks.get(root)
  if (!register) {
    register = desk(root)
    desks.set(root, register)
  }
  return register(el)
}

// Meter elements often live several shadow roots below their actual panel.
export function containingWindow(el: Element): Element | null {
  for (;;) {
    const panel = el.closest('studio-window')
    if (panel) return panel
    const root = el.getRootNode()
    if (!(root instanceof ShadowRoot)) return null
    el = root.host
  }
}

// The observer follows scrolling without a layout read on every meter
// tick. Reconfigure only when the visible slice of this window changes.
export function watchMeter(host: HTMLElement, change: (visible: boolean) => void) {
  const panel = containingWindow(host)
  let observer: IntersectionObserver | undefined
  const sync = () => {
    observer?.disconnect()
    if (panel?.hasAttribute('covered')) {
      observer = undefined
      change(false)
      return
    }
    const rootMargin = panel && margins.get(panel)
    observer = new IntersectionObserver((entries, current) => {
      if (observer === current) change(!!entries.at(-1)?.isIntersecting)
    }, rootMargin ? { rootMargin } : undefined)
    observer.observe(host)
  }
  panel?.addEventListener('coveragechange', sync)
  sync()
  return () => {
    panel?.removeEventListener('coveragechange', sync)
    observer?.disconnect()
    observer = undefined
  }
}
