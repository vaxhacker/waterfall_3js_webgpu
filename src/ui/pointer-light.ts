import type { LitElement, ReactiveController } from 'lit'

/** Tells one part of an element how far across the pointer is, as --light-x in
 * percent, so that its styles can move a highlight. They have a fallback for
 * when there is no pointer or less motion is wanted. On the element itself
 * the value would reach everything inside, and restyle it on every move. */
export class PointerLight implements ReactiveController {
  private readonly still = matchMedia('(prefers-reduced-motion: reduce)')
  private frame = 0
  private at: number | undefined

  constructor(private readonly host: LitElement, private readonly part: string) {
    host.addController(this)
  }
  private get lit() {
    return this.host.renderRoot?.querySelector<HTMLElement>(this.part)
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
  private readonly move = ({ clientX, pointerType }: PointerEvent) => {
    if (pointerType === 'touch' || this.still.matches) return
    this.at = clientX
    // One measurement a frame, however fast the mouse reports.
    this.frame ||= requestAnimationFrame(() => {
      this.frame = 0
      const { left, width } = this.host.getBoundingClientRect()
      if (this.at === undefined || !width) return
      this.lit?.style.setProperty('--light-x', `${((this.at - left) / width * 100).toFixed(1)}%`)
    })
  }
  private readonly leave = () => {
    cancelAnimationFrame(this.frame)
    this.frame = 0
    this.at = undefined
    this.lit?.style.removeProperty('--light-x')
  }
}
