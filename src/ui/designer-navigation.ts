import { home, orbit, zoomAt, type Camera, type Pixel } from '@waterfallsim/studio/ui/designer-view'

type Contact = Pixel & { mode: 'orbit' | 'pan' | 'probe' | 'pending'; start: number }

/** Inspection gestures never emit a scene event. While held, use one local
 * coordinate system even if a pointer crosses a handle or leaves the glass. */
export class DesignerNavigation {
  camera = home
  probe?: Pixel
  private readonly fingers = new Map<number, Contact>()
  private start = home

  constructor(
    private readonly refresh: () => void,
    private readonly frame: (camera: Camera) => Camera,
  ) {}

  clear = () => {
    this.fingers.clear()
    delete this.probe
    this.refresh()
  }
  reset = () => {
    this.camera = home
    this.clear()
  }
  fit = () => {
    this.camera = this.frame(this.camera)
    this.clear()
  }

  leave = () => {
    if (!this.fingers.size) this.clear()
  }
  down = (e: PointerEvent) => {
    if (this.fingers.size >= 2 || e.button > 2) return
    const target = e.currentTarget as HTMLCanvasElement
    target.focus({ preventScroll: true })
    target.setPointerCapture(e.pointerId)
    if (!this.fingers.size) this.start = this.camera
    const mode = e.shiftKey || e.button !== 0 ? 'pan' : e.pointerType === 'touch' ? 'pending' : 'orbit'
    this.fingers.set(e.pointerId, { x: e.offsetX, y: e.offsetY, mode, start: e.timeStamp })
    if (this.fingers.size > 1) delete this.probe
    else this.probe = { x: e.offsetX, y: e.offsetY }
    this.refresh()
  }
  move = (e: PointerEvent) => {
    const contact = this.fingers.get(e.pointerId)
    const x = e.offsetX,
      y = e.offsetY
    if (!contact) {
      if (!this.fingers.size && e.pointerType !== 'touch') {
        this.probe = { x, y }
        this.refresh()
      }
      return
    }
    const target = e.currentTarget as HTMLCanvasElement
    const width = Math.max(1, target.clientWidth),
      height = Math.max(1, target.clientHeight)
    const dx = x - contact.x,
      dy = y - contact.y
    const other = [...this.fingers.values()].find((item) => item !== contact)
    delete this.probe
    if (other) {
      const old = Math.hypot(contact.x - other.x, contact.y - other.y)
      const ratio = Math.hypot(x - other.x, y - other.y) / Math.max(1, old)
      const u = (contact.x + other.x) / (2 * width),
        v = (contact.y + other.y) / (2 * height)
      const c = zoomAt(this.camera, ratio, u, v)
      this.camera = { ...c, x: c.x + dx / (2 * width), y: c.y + dy / (2 * height) }
      contact.mode = other.mode = 'pan'
    } else {
      if (contact.mode === 'pending') {
        if (e.timeStamp - contact.start > 180) contact.mode = 'probe'
        else if (Math.abs(dx) + Math.abs(dy) < 4) return
        else contact.mode = 'orbit'
      }
      if (contact.mode === 'probe') this.probe = { x, y }
      else if (contact.mode === 'pan' || e.shiftKey)
        this.camera = { ...this.camera, x: this.camera.x + dx / width, y: this.camera.y + dy / height }
      else this.camera = orbit(this.camera, (dx * 280) / width, (-dy * 150) / height)
    }
    contact.x = x
    contact.y = y
    this.refresh()
  }
  release = (e: PointerEvent) => {
    if (!this.fingers.delete(e.pointerId)) return
    if (e.pointerType === 'touch' || e.type !== 'pointerup') delete this.probe
    this.refresh()
  }
  wheel = (e: WheelEvent) => {
    e.preventDefault()
    e.stopPropagation()
    const target = e.currentTarget as HTMLCanvasElement
    const delta = e.deltaY * (e.deltaMode ? 16 : 1)
    this.camera = zoomAt(
      this.camera,
      Math.exp(-0.0018 * delta),
      e.offsetX / target.clientWidth,
      e.offsetY / target.clientHeight,
    )
    this.refresh()
  }
  keyboard = (e: KeyboardEvent) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return
    const dx = Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft')
    const dy = Number(e.key === 'ArrowDown') - Number(e.key === 'ArrowUp')
    const c = this.camera
    if (dx || dy) {
      this.camera = e.shiftKey ? { ...c, x: c.x + dx * 0.04, y: c.y + dy * 0.06 } : orbit(c, dx * 5, -dy * 5)
    } else if (e.key === '+' || e.key === '=' || e.key === '-')
      this.camera = zoomAt(c, e.key === '-' ? 0.8 : 1.25, 0.5, 0.5)
    else if (e.key === 'Home' || e.key === '0') this.camera = home
    else if (e.key === 'f' || e.key === 'F') this.camera = this.frame(c)
    else if (e.key === 'Escape' && (this.fingers.size || this.probe)) {
      if (this.fingers.size) this.camera = this.start
    } else return
    e.preventDefault()
    e.stopPropagation()
    this.clear()
  }
}
