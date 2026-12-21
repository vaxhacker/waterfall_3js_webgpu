// All studio windows on one desk share a radius. Equal rectangles count as
// coverage, including their rounded corners. A single exposed edge, even when
// most of the panel lies behind another one, keeps the whole effect live.
const desks = new WeakMap<ShadowRoot, ReturnType<typeof desk>>()

function desk(root: ShadowRoot) {
  const windows = new Set<HTMLElement>()
  let frame = 0
  function update() {
    frame = 0
    const covered = new Set<HTMLElement>()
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
        for (const [i, { el, box }] of layers.entries()) {
          const behind = layers.some(({ box: top }, j) => j > i &&
            top.left <= box.left && top.right >= box.right && top.top <= box.top && top.bottom >= box.bottom)
          if (behind) covered.add(el)
        }
      }
    }
    for (const el of windows) {
      if (el.hasAttribute('covered') === covered.has(el)) continue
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
