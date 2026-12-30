import type { Preview } from '@waterfallsim/studio/ui/browser'

// Only one preview stage exists. Lend it to visible cards while the detail
// preview is idle, so the library never starts a second GPU render loop.
export class LiveTiles {
  private readonly canvas = document.createElement('canvas')
  private readonly visible = new Set<Element>()
  private readonly observer: IntersectionObserver
  private readonly ready: MutationObserver
  private stop: (() => void) | undefined
  private timer = 0
  private cursor = 0
  private suspended = false
  private enabled = false
  constructor(
    private readonly list: HTMLElement,
    private readonly preview: Preview,
  ) {
    this.canvas.width = 256
    this.canvas.height = 144
    this.canvas.setAttribute('aria-hidden', 'true')
    this.canvas.dataset.tile = ''
    this.ready = new MutationObserver(() => {
      if (!this.stop || !this.canvas.dataset.time) return
      this.ready.disconnect()
      clearTimeout(this.timer)
      this.timer = window.setTimeout(this.next, 2550)
    })
    this.observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting && e.intersectionRatio >= 0.58) this.visible.add(e.target)
          else this.visible.delete(e.target)
        }
        if (!this.stop && !this.timer) this.schedule()
      },
      { root: list, threshold: 0.58 },
    )
  }
  start() {
    this.enabled = true
    this.observer.disconnect()
    this.visible.clear()
    for (const card of this.list.querySelectorAll('[data-preview]')) this.observer.observe(card)
    this.list.addEventListener('scroll', this.schedule, { passive: true })
    document.addEventListener('visibilitychange', this.schedule)
    this.schedule()
  }
  pause() {
    this.suspended = true
    this.clear()
  }
  resume() {
    this.suspended = false
    this.schedule()
  }
  destroy() {
    this.enabled = false
    this.clear()
    this.observer.disconnect()
    this.visible.clear()
    this.list.removeEventListener('scroll', this.schedule)
    document.removeEventListener('visibilitychange', this.schedule)
  }
  private clear() {
    clearTimeout(this.timer)
    this.timer = 0
    this.ready.disconnect()
    this.stop?.()
    this.stop = undefined
    this.canvas.remove()
    delete this.canvas.dataset.time
  }
  private schedule = () => {
    this.clear()
    if (this.enabled && !document.hidden && !this.suspended) this.timer = window.setTimeout(this.next, 360)
  }
  private next = () => {
    this.clear()
    const targets = Array.from(this.visible).filter((el) => el.isConnected)
    if (!targets.length || this.suspended || !this.enabled || document.hidden) return
    const host = targets[this.cursor++ % targets.length] as HTMLElement
    host.appendChild(this.canvas)
    this.ready.observe(this.canvas, { attributes: true, attributeFilter: ['data-time'] })
    // A preview that fails before presenting a frame never sets data-time.
    // Allow for shader compilation, then give the next visible scene a turn.
    this.timer = window.setTimeout(this.next, 10000)
    this.stop = this.preview(this.canvas, Number(host.dataset.preview))
  }
}
