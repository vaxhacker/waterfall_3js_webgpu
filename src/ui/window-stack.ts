import { movingRegions, watchRegions } from './meter-regions'
import { type Bounds, regionMargins, windowRegions } from './window-regions'

const desks = new WeakMap<ShadowRoot, ReturnType<typeof desk>>()

type Clip = { margin: string; moving?: ReturnType<typeof movingRegions>; frame?: number }
const clips = new WeakMap<Element, Clip>()
type Layer = { box: DOMRect; el: HTMLElement }
type Frost = (boxes: readonly DOMRect[], blur: number, radius: number) => readonly DOMRect[] | undefined

function clearClip(el: Element) {
  const frame = clips.get(el)?.frame
  if (frame !== undefined) cancelAnimationFrame(frame)
  clips.delete(el)
}

function followMotion(el: Element, clip: Clip, areas: readonly Bounds[]) {
  const watch = movingRegions(areas)
  // A style change can queue a stack update for the following frame.
  // Give it two quiet frames before restoring the scrolling observers.
  let quiet = 2
  const settle = () => {
    if (quiet-- > 0) {
      clip.frame = requestAnimationFrame(settle)
      return
    }
    clips.set(el, { margin: clip.margin })
    el.dispatchEvent(new Event('coveragechange'))
  }
  // Windows with no meters need neither an observer nor a timer.
  clip.moving = (host, change) => {
    clip.frame ??= requestAnimationFrame(settle)
    return watch(host, change)
  }
}

function coverage(el: Element, covered: boolean, margin?: string, areas?: readonly Bounds[]) {
  const previous = clips.get(el)
  if (el.hasAttribute('covered') === covered && previous?.margin === margin) return
  if (previous) clearClip(el)
  if (margin) {
    const clip: Clip = { margin }
    clips.set(el, clip)
    if (previous && areas && margin.includes(',')) followMotion(el, clip, areas)
  }
  el.toggleAttribute('covered', covered)
  el.dispatchEvent(new Event('coveragechange'))
}

// A partially exposed panel keeps its full tint, face and live controls.
// When a higher panel spans one axis we can narrow the area to sample.
// A corner overlap or a gap through the middle needs the original region.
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

// CSS puts the front window above the others. Preserve DOM order for ties.
const level = (el: HTMLElement) => el.hasAttribute('front') ? 1 : 0

function desk(root: ShadowRoot) {
  const windows = new Set<HTMLElement>()
  let frame = 0
  let frost: Frost | undefined
  function update() {
    frame = 0
    const covered = new Set<HTMLElement>()
    const partial = new Map<HTMLElement, { inset: string; margin: string; areas: Bounds[] }>()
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
        const layers = Array.from(root.children)
          .filter((el): el is HTMLElement => el instanceof HTMLElement && windows.has(el) && !el.hidden)
          .map(el => ({ el, box: el.getBoundingClientRect(), level: level(el) }))
          .filter(({ box }) => box.width > 0 && box.height > 0)
          .sort((a, b) => a.level - b.level)
        const radius = Math.ceil(Number.parseFloat(style.getPropertyValue('--radius')) || 0)
        const width = innerWidth, height = innerHeight
        if (share) {
          const open = layers.filter(({ el }) => !el.hasAttribute('folded'))
          if (open.length) {
            softness = blur
            corner = radius
            for (const { box } of open) boxes.push(box)
          }
        }
        if (mask) for (const [i, { el, box }] of layers.entries()) {
          const behind = layers.some(({ box: top }, j) => j > i &&
            top.left <= box.left && top.right >= box.right && top.top <= box.top && top.bottom >= box.bottom)
          if (behind) {
            covered.add(el)
            continue
          }
          const above = layers.slice(i + 1)
          if (!above.length) continue
          // Backdrop blur needs an apron. A meter needs only its
          // visible glass, even if the uncovered edges are disjoint.
          const { top, right, bottom, left } = exposed(box, above, Math.ceil(3 * blur) + radius + 2)
          const area = (right - left) * (bottom - top)
          const inset = opacity >= 1 || area <= 0 || area > 0.75 * box.width * box.height ? ''
            : [top - box.top, box.right - right, box.bottom - bottom, left - box.left]
              .map(d => Math.floor(d) + 'px').join(' ')
          const areas = windowRegions(box, above.map(layer => layer.box), radius)
          if (areas[0] === box) continue
          const margin = regionMargins(areas, width, height)
          if (!margin) {
            covered.add(el)
            continue
          }
          partial.set(el, { inset, margin, areas })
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
      const margin = openings[0] === viewport ? undefined : regionMargins(openings, innerWidth, innerHeight)
      coverage(glass, !openings.length, margin, openings)
    }
    for (const el of windows) {
      const edge = partial.get(el)
      const backdrop = el.shadowRoot?.querySelector<HTMLElement>('.edge')
      if (backdrop) {
        if (backdrop.hidden !== !edge?.inset) backdrop.hidden = !edge?.inset
        if (backdrop.style.inset !== (edge?.inset ?? '')) backdrop.style.inset = edge?.inset ?? ''
      }
      coverage(el, covered.has(el), edge?.margin, edge?.areas)
    }
  }
  let watching = false
  const queue = () => {
    if (watching) frame ||= requestAnimationFrame(update)
  }
  const resize = new ResizeObserver(queue)
  const change = new MutationObserver(queue)
  function observe(glassChanged = false) {
    if (!windows.size || (windows.size < 2 && !frost)) {
      watching = false
      change.disconnect()
      window.removeEventListener('resize', queue)
      cancelAnimationFrame(frame)
      update()
      if (!windows.size && !frost) desks.delete(root)
      return
    }
    if (!watching || glassChanged) {
      watching = true
      window.addEventListener('resize', queue)
      change.disconnect()
      const glass = root.querySelector('studio-glass')
      if (glass) change.observe(glass, { attributes: true, attributeFilter: ['active'] })
      change.observe(root.host, { attributes: true, attributeFilter: ['style'] })
    }
    queue()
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
    const attributes = new MutationObserver(queue)
    attributes.observe(el, { attributes: true, attributeFilter: ['front', 'hidden', 'folded', 'style'] })
    resize.observe(el)
    windows.add(el)
    observe()
    return () => {
      attributes.disconnect()
      resize.unobserve(el)
      windows.delete(el)
      clearClip(el)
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
    const panel = el.closest('studio-window')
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
      retire = clip?.moving ? clip.moving(host, report) : watchRegions(host, clip?.margin, report)
    }
  }
  panel?.addEventListener('coveragechange', sync)
  sync()
  return () => {
    panel?.removeEventListener('coveragechange', sync)
    retire?.()
  }
}
