/** Axis-aligned regions in CSS pixels. Subtracting a high window can
 * expose *both* edges or a corner of the one behind it. Keeping just the
 * bounding box of those edges keeps a completely hidden scope running. */
export type Bounds = Pick<DOMRect, 'left' | 'top' | 'right' | 'bottom'>

function subtract(box: Bounds, over: Bounds, out: Bounds[]) {
  const { top, left, bottom, right } = box
  const x = Math.max(left, over.left), y = Math.max(top, over.top)
  const r = Math.min(right, over.right), b = Math.min(bottom, over.bottom)
  if (r <= x || b <= y) {
    out.push(box)
    return
  }
  if (top < y) out.push({ top, left, right, bottom: y })
  if (bottom > b) out.push({ top: b, left, right, bottom })
  if (left < x) out.push({ top: y, left, right: x, bottom: b })
  if (right > r) out.push({ top: y, left: r, right, bottom: b })
}

export function windowRegions(box: Bounds, above: readonly Bounds[], radius: number) {
  let visible = [box]
  for (const over of above) {
    if (!overlaps(box, over)) continue
    const r = Math.min(radius, (over.right - over.left) / 2, (over.bottom - over.top) / 2)
    // Leave the little squares at rounded corners conservatively visible.
    const masks = r > 0
      ? [{ top: over.top, bottom: over.bottom, left: over.left + r, right: over.right - r },
        { left: over.left, right: over.right, top: over.top + r, bottom: over.bottom - r }]
      : [over]
    for (const mask of masks) {
      const pieces: Bounds[] = []
      for (const rect of visible) subtract(rect, mask, pieces)
      if (!pieces.length) return []
      // A pathological pile of windows must never allocate an unbounded
      // observer tree. The safe fallback is a live, unclipped instrument.
      if (pieces.length > 10) return [box]
      visible = pieces
    }
  }
  return visible
}

/** Use the same outward-rounded pixels when sampling a moving window
 * and when observing its stationary edges. Compute margins once per panel. */
export type Region = Bounds & { readonly margin: string }

export function viewportRegions(regions: readonly Bounds[], width: number, height: number): Region[] {
  return regions
    .filter(r => r.left < width && r.right > 0 && r.top < height && r.bottom > 0)
    .map(r => {
      const top = Math.max(0, Math.floor(r.top)), left = Math.max(0, Math.floor(r.left))
      const bottom = Math.min(height, Math.ceil(r.bottom)), right = Math.min(width, Math.ceil(r.right))
      const margin = `${-top}px ${right - width}px ${bottom - height}px ${-left}px`
      return { top, left, bottom, right, margin }
    })
}

function overlaps(a: Bounds, b: Bounds) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top
}

function encloses(a: Bounds, b: Bounds) {
  return a.left <= b.left && a.right >= b.right && a.top <= b.top && a.bottom >= b.bottom
}

/** The shared blur needs only the outer shapes. Contained windows still
 * count as layers for the title tint. Keep the last of coincident frames. */
export function glassBounds<T extends Bounds>(boxes: readonly T[], width: number, height: number) {
  const viewport = { left: 0, top: 0, right: width, bottom: height }
  const bounds: T[] = []
  let layered = false
  for (const box of boxes) {
    if (!overlaps(box, viewport)) continue
    let contained = false
    for (let i = bounds.length - 1; i >= 0; i--) {
      const other = bounds[i]
      if (!other || !overlaps(box, other)) continue
      layered = true
      if (encloses(box, other)) bounds.splice(i, 1)
      else if (encloses(other, box)) {
        contained = true
        break
      }
    }
    if (!contained) bounds.push(box)
  }
  return { bounds, layered }
}

interface Desktop {
  width: number
  height: number
  opacity: number
  blur: number
  radius: number
}

// A partial backdrop needs an apron for the filter. Only trim an edge
// when a single pane spans the entire perpendicular axis.
function backdropInset(box: Bounds, above: readonly Bounds[], pad: number) {
  let { top, right, bottom, left } = box
  for (const pane of above) {
    if (pane.left <= box.left && pane.right >= box.right) {
      if (pane.top <= box.top) top = Math.max(top, pane.bottom - pad)
      if (pane.bottom >= box.bottom) bottom = Math.min(bottom, pane.top + pad)
    }
    if (pane.top <= box.top && pane.bottom >= box.bottom) {
      if (pane.left <= box.left) left = Math.max(left, pane.right - pad)
      if (pane.right >= box.right) right = Math.min(right, pane.left + pad)
    }
  }
  const area = (right - left) * (bottom - top)
  if (area <= 0 || area > .75 * (box.right - box.left) * (box.bottom - box.top)) return ''
  return [top - box.top, box.right - right, box.bottom - bottom, left - box.left]
    .map(d => `${Math.floor(d)}px`).join(' ')
}

export interface WindowCoverage {
  readonly covered: boolean
  readonly areas?: readonly Region[]
  readonly inset?: string
}
const covered: WindowCoverage = { covered: true }

/** Boxes are in paint order. A clear window needs neither a clip nor a
 * backdrop override. Avoid making a copy of the stack for every window. */
export function windowCoverage(boxes: readonly Bounds[], index: number, desktop: Desktop): WindowCoverage | undefined {
  const box = boxes[index]
  if (!box) return
  let above: Bounds[] | undefined
  for (let i = index + 1; i < boxes.length; i++) {
    const pane = boxes[i]
    if (!pane || !overlaps(box, pane)) continue
    if (encloses(pane, box)) return covered
    above ??= []
    above.push(pane)
  }
  if (!above) return
  const { width, height, opacity, blur, radius } = desktop
  const visible = windowRegions(box, above, radius)
  if (visible[0] === box) return
  const areas = viewportRegions(visible, width, height)
  if (!areas.length) return covered
  const inset = opacity >= 1 ? '' : backdropInset(box, above, Math.ceil(3 * blur) + radius + 2)
  return { covered: false, inset, areas }
}
