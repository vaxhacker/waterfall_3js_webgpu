import type { LitElement, ReactiveController } from 'lit'

/** Tells an element where the pointer is, as --light-x and --light-y in
 * percent, so that its styles can move a highlight. Each has a fallback for
 * when there is no pointer or less motion is wanted. */
export class PointerLight implements ReactiveController {
  private readonly still = matchMedia('(prefers-reduced-motion: reduce)')
  private frame = 0
  private at: { x: number; y: number } | undefined

  constructor(private readonly host: LitElement) {
    host.addController(this)
  }
  hostConnected() {
    this.host.addEventListener('pointermove', this.move, { passive: true })
    this.host.addEventListener('pointerleave', this.leave)
  }
  hostDisconnected() {
    this.host.removeEventListener('pointermove', this.move)
    this.host.removeEventListener('pointerleave', this.leave)
    this.leave()
  }
  private readonly move = ({ clientX, clientY, pointerType }: PointerEvent) => {
    if (pointerType === 'touch' || this.still.matches) return
    this.at = { x: clientX, y: clientY }
    // One measurement a frame, however fast the mouse reports.
    this.frame ||= requestAnimationFrame(() => {
      this.frame = 0
      const { left, top, width, height } = this.host.getBoundingClientRect()
      if (!this.at || !width || !height) return
      this.host.style.setProperty('--light-x', `${((this.at.x - left) / width * 100).toFixed(1)}%`)
      this.host.style.setProperty('--light-y', `${((this.at.y - top) / height * 100).toFixed(1)}%`)
    })
  }
  private readonly leave = () => {
    cancelAnimationFrame(this.frame)
    this.frame = 0
    this.at = undefined
    this.host.style.removeProperty('--light-x')
    this.host.style.removeProperty('--light-y')
  }
}
