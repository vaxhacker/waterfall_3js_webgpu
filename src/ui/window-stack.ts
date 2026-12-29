import { MeterRegions } from '@waterfallsim/studio/ui/meter-regions'
import { type Region, type WindowCoverage, viewportRegions, windowCoverage, windowRegions } from '@waterfallsim/studio/ui/window-regions'

const desks = new WeakMap<ShadowRoot, ReturnType<typeof desk>>()

const clips = new WeakMap<Element, MeterRegions>()
const viewportMeters = new MeterRegions()
interface Panel {
  box: DOMRect | undefined
  clip: WindowCoverage | undefined
  inset?: string
}
type Frost = (boxes: readonly DOMRect[], blur: number, radius: number) => readonly DOMRect[] | undefined

function coverage(el: Element, covered: boolean, areas?: readonly Region[]) {
  const previous = clips.get(el)
  if (el.hasAttribute('covered') === covered) {
    if (!areas && !previous) return
    if (areas && previous && (previous.matches(areas) || previous.move(areas))) return
  }
  if (areas) clips.set(el, new MeterRegions(areas, !!previous))
  else clips.delete(el)
  el.toggleAttribute('covered', covered)
  el.dispatchEvent(new Event('coveragechange'))
}

// CSS puts the front window above the others. Preserve DOM order for ties.
const level = (el: HTMLElement) => el.hasAttribute('front') ? 1 : 0

function desk(root: ShadowRoot) {
  const windows = new Map<HTMLElement, Panel>()
  let frame = 0
  let frost: Frost | undefined
  function update() {
    frame = 0
    for (const panel of windows.values()) panel.clip = undefined
    const boxes: DOMRect[] = []
    let softness = 0, corner = 0
    if (windows.size > 0 && (windows.size > 1 || frost)) {
      const style = getComputedStyle(root.host)
      const opacity = Number.parseFloat(style.getPropertyValue('--opacity'))
      const blur = Number.parseFloat(style.getPropertyValue('--blur'))
      // Clear and lightly frosted themes deliberately reveal the layers
      // behind them. Keep their separate filters and meters.
      const mask = opacity >= 1 || (opacity >= 0.75 && blur >= 16)
      const share = !!frost && opacity >= .68 && opacity < 1 && blur >= 8
      if (mask || share) {
        // Read every bound before writing a single attribute. Within each
        // stacking level the last sibling wins, regardless of opening order.
        const layers = []
        for (const el of root.children) {
          if (!(el instanceof HTMLElement) || el.hidden) continue
          const panel = windows.get(el)
          if (!panel) continue
          panel.box ??= el.getBoundingClientRect()
          const { box } = panel
          if (box.width > 0 && box.height > 0) layers.push({ panel, box, el, level: level(el) })
        }
        layers.sort((a, b) => a.level - b.level)
        const radius = Math.ceil(Number.parseFloat(style.getPropertyValue('--radius')) || 0)
        if (share) {
          for (const { el, box } of layers) if (!el.hasAttribute('folded')) boxes.push(box)
          if (boxes.length) {
            softness = blur
            corner = radius
          }
        }
        if (mask && layers.length > 1) {
          const desktop = { width: innerWidth, height: innerHeight, opacity, blur, radius }
          const stack = layers.map(layer => layer.box)
          for (const [i, { panel }] of layers.entries()) panel.clip = windowCoverage(stack, i, desktop)
        }
      }
    }
    const bounds = frost?.(boxes, softness, corner)
    // The opaque shared scene sample sits above the toolbar. Keep its
    // meters live on any exposed edge, or when CSS supplies the blur.
    const glass = root.querySelector('studio-glass')
    if (glass) {
      const viewport = { left: 0, top: 0, right: innerWidth, bottom: innerHeight }
      const openings = bounds && glass.hasAttribute('active') ? windowRegions(viewport, bounds, corner) : [viewport]
      const areas = openings[0] === viewport ? undefined : viewportRegions(openings, innerWidth, innerHeight)
      coverage(glass, !openings.length, areas)
    }
    for (const [el, panel] of windows) {
      const inset = panel.clip?.inset ?? ''
      if (panel.inset !== inset) {
        const backdrop = el.shadowRoot?.querySelector<HTMLElement>('.edge')
        if (backdrop) {
          backdrop.hidden = !inset
          backdrop.style.inset = inset
          panel.inset = inset
        }
      }
      coverage(el, panel.clip?.covered ?? false, panel.clip?.areas)
    }
  }
  let watching = false
  const queue = () => {
    if (watching) frame ||= requestAnimationFrame(update)
  }
  // Fixed windows don't move their siblings. A desktop style or viewport
  // change, however, can move every dock without changing a single size.
  const invalidate = () => {
    for (const panel of windows.values()) panel.box = undefined
    queue()
  }
  const resize = new ResizeObserver(entries => {
    for (const { target } of entries) {
      const panel = windows.get(target as HTMLElement)
      if (panel) panel.box = undefined
    }
    queue()
  })
  const change = new MutationObserver(invalidate)
  function observe(glassChanged = false) {
    if (!windows.size || (windows.size < 2 && !frost)) {
      watching = false
      change.disconnect()
      window.removeEventListener('resize', invalidate)
      cancelAnimationFrame(frame)
      update()
      if (!windows.size && !frost) desks.delete(root)
      return
    }
    if (!watching || glassChanged) {
      watching = true
      window.addEventListener('resize', invalidate)
      change.disconnect()
      const glass = root.querySelector('studio-glass')
      if (glass) change.observe(glass, { attributes: true, attributeFilter: ['active'] })
      change.observe(root.host, { attributes: true, attributeFilter: ['style', 'class'] })
    }
    invalidate()
  }
  function glass(listener: Frost) {
    frost = listener
    observe(true)
    return () => {
      if (frost === listener) frost = undefined
      observe(true)
    }
  }
  function panel(el: HTMLElement) {
    // MutationObserver can only disconnect all its targets. Give each
    // panel its own subscription so siblings keep theirs on open/close.
    const panel: Panel = { box: undefined, clip: undefined }
    const attributes = new MutationObserver(() => {
      panel.box = undefined
      queue()
    })
    attributes.observe(el, {
      attributes: true,
      attributeFilter: [
        'front', 'hidden', 'folded', 'style', 'class', 'id', 'floating', 'beside', 'across', 'sized', 'tool', 'data-layout',
      ],
    })
    resize.observe(el, { box: 'border-box' })
    windows.set(el, panel)
    observe()
    return () => {
      attributes.disconnect()
      resize.unobserve(el)
      windows.delete(el)
      clips.delete(el)
      el.removeAttribute('covered')
      observe()
    }
  }
  return { glass, panel }
}

function forDesk(root: ShadowRoot) {
  let register = desks.get(root)
  if (!register) {
    register = desk(root)
    desks.set(root, register)
  }
  return register
}

export function watchStack(el: HTMLElement) {
  const root = el.parentNode
  if (root instanceof ShadowRoot) return forDesk(root).panel(el)
}

export function watchGlass(root: ShadowRoot, listener: Frost) {
  return forDesk(root).glass(listener)
}

// Meter elements often live several shadow roots below their actual panel.
export function containingWindow(el: Element): Element | null {
  for (;;) {
    const panel = el.closest('studio-window') ?? el.closest('desktop-window')
    if (panel) return panel
    const root = el.getRootNode()
    if (!(root instanceof ShadowRoot)) return null
    el = root.host
  }
}

// The observer follows scrolling without a layout read on every meter
// tick. Reconfigure only when the visible slice of this window changes.
export function watchMeter(host: HTMLElement, change: (visible: boolean, fraction: number) => void) {
  const root = host.getRootNode()
  const panel = containingWindow(host) ??
    (host.closest('.utilities') && root instanceof ShadowRoot ? root.querySelector('studio-glass') : null)
  // A toolbar icon also includes its label. Keep the normal cadence even
  // when the bars alone are exposed.
  const toolbar = panel?.localName === 'studio-glass'
  let last: number | undefined
  const report = (visible: boolean, fraction: number) => {
    const next = !visible ? 0 : toolbar ? 1 : fraction
    // A changed outline needn't restart a running scope or repaint a
    // still picture if exactly the same amount remains on screen.
    if (next === last) return
    last = next
    change(visible, next)
  }
  let retire: (() => void) | undefined
  const sync = () => {
    retire?.()
    if (panel?.hasAttribute('covered')) {
      retire = undefined
      report(false, 0)
    } else {
      const clip = panel && clips.get(panel)
      retire = (clip ?? viewportMeters).watch(host, report)
    }
  }
  panel?.addEventListener('coveragechange', sync)
  sync()
  return () => {
    panel?.removeEventListener('coveragechange', sync)
    retire?.()
  }
}
