import { tileAt, type ProbePoint, type ProbeRequest } from '../../../simulation/camera/probe/eyedropper'

const clamp = (n: number, max: number) => Math.min(max, Math.max(0, n))
type Size = { width: number; height: number }

/** Keep a gap around the sampled pixel. Once the box has moved above
 * the cursor, leave some slack before crossing back over it. The width
 * and height below are also the CSS size of the floating readout. */
export function placeProbe(p: ProbePoint, view: Size, above = false) {
  const margin = 6, gap = 18
  const w = Math.min(248, view.width - 2 * margin), h = 97
  const x = p.x * view.width, y = p.y * view.height
  const maxY = view.height - h - margin, maxX = view.width - w - margin
  const flip = y + gap + (above ? 22 : 0) > maxY && y >= margin + h + gap
  // On short landscape viewports the controls can leave too little
  // vertical room on either side. Use the free space to the left.
  const useLeft = y + gap > maxY && y < margin + h + gap && x + gap > maxX && x >= margin + w + gap
  const left = Math.round(Math.max(margin, Math.min(maxX, useLeft ? x - gap - w : x + gap)))
  const top = Math.round(Math.max(margin, Math.min(maxY, flip ? y - gap - h : y + gap)))
  return { left, top, w, h, above: flip }
}

/** A pin stays clear of the entire sampled line when a side has room.
 * If a long ramp spans the viewport, protect its endpoint first. */
export function pinOffset(p: ProbeRequest, width: number) {
  const x = p.x * width, gap = 22, panel = 332, margin = 20
  if (p.from) {
    const start = p.from.x * width
    if (Math.min(start, x) >= margin + panel + gap) return margin
    const right = Math.max(start, x) + gap
    if (right + panel + margin <= width) return right
  }
  return x < width / 2 ? x + gap : margin
}

/** Pointer capture and the two-key ramp share a normalized origin. No DOM
 * reads on keyboard nudges. The grid follows the chosen source. */
export class ProbeAim {
  point: ProbeRequest = { x: 0.5, y: 0.5 }
  keyboard = true
  touching = false
  private anchor: ProbePoint | undefined
  private pointerId: number | undefined
  private holdUntil: number | undefined

  reset() {
    this.touching = false
    this.anchor = this.pointerId = this.holdUntil = undefined
    const { x, y } = this.point
    this.point = { x, y }
    return this.point
  }

  pointer(e: PointerEvent) {
    if (!e.isPrimary || (this.pointerId !== undefined && this.pointerId !== e.pointerId)) return
    if (e.type === 'pointerleave') return this.pointerId !== undefined ? undefined : null
    if (e.type === 'pointercancel' || e.type === 'lostpointercapture') {
      if (this.pointerId === e.pointerId) return this.reset()
      return
    }
    const canvas = e.currentTarget as HTMLCanvasElement
    if (e.type === 'pointerdown') {
      if (e.button !== 0) return
      canvas.focus({ preventScroll: true })
      canvas.setPointerCapture(e.pointerId)
      this.pointerId = e.pointerId
      this.touching = e.pointerType === 'touch'
      this.holdUntil = this.touching ? e.timeStamp + 300 : undefined
    } else if (e.type === 'pointerup' && this.pointerId === undefined) return
    const rect = canvas.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const x = clamp((e.clientX - rect.left) / rect.width, 1)
    const y = clamp((e.clientY - rect.top) / rect.height, 1)
    if (e.type === 'pointerdown') this.anchor = { x, y }
    this.keyboard = false
    const p: ProbeRequest = { x, y }
    const a = this.anchor
    if (a && Math.hypot((x - a.x) * rect.width, (y - a.y) * rect.height) >= (this.touching ? 8 : 5)) {
      // A touch screen has no hover. Holding still first lets a finger
      // explore one point. A direct drag stays a ramp until release.
      if (this.holdUntil !== undefined && e.timeStamp >= this.holdUntil) this.anchor = undefined
      else p.from = a
      this.holdUntil = undefined
    }
    if (e.type === 'pointerup') {
      p.commit = true
      this.touching = false
      this.anchor = this.pointerId = this.holdUntil = undefined
    }
    this.point = p
    return this.point
  }

  key(key: string, shift: boolean, grid: Size) {
    if (key === 'Escape' && this.anchor) return this.reset()
    if (this.pointerId !== undefined) return
    if (key === 'Home') {
      this.point = { x: 0.5, y: 0.5 }
    } else if (key === 'Enter') {
      this.keyboard = true
      if (shift && !this.anchor) {
        this.anchor = { x: this.point.x, y: this.point.y }
        this.point = { ...this.anchor }
      } else {
        const { x, y } = this.point
        if (this.anchor?.x === x && this.anchor.y === y) this.point = { x, y }
        this.anchor = undefined
        this.point = { ...this.point, commit: true }
        return this.point
      }
    } else {
      const dx = key === 'ArrowLeft' ? -1 : key === 'ArrowRight' ? 1 : 0
      const dy = key === 'ArrowUp' ? -1 : key === 'ArrowDown' ? 1 : 0
      if (!dx && !dy) return
      const { x, y, width, height } = tileAt(this.point, grid)
      const step = shift ? 10 : 1
      this.point = {
        x: (clamp(x + dx * step, width - 1) + 0.5) / width,
        y: (clamp(y + dy * step, height - 1) + 0.5) / height,
      }
    }
    this.keyboard = true
    if (this.anchor) this.point.from = this.anchor
    return this.point
  }
}
