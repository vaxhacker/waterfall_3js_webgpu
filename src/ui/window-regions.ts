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
    if (over.left >= box.right || over.right <= box.left ||
        over.top >= box.bottom || over.bottom <= box.top) continue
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
