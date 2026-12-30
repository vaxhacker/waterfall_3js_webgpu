import { dials, type DonutDocument, type Scene } from '@waterfallsim/donut/scene'

type Point = { x: number; y: number }
export type CameraView = Pick<Scene,'azimuth'|'elevation'|'zoom'|'panX'|'panY'>
const clamp = (n: number, lo: number, hi: number) => Math.min(hi,Math.max(lo,n))
const degrees = (n: number) => ((n+180)%360+360)%360-180
const percent = (n: number) => clamp(n,-100,100)

export function homeView(): CameraView {
  const {azimuth,elevation,zoom,panX,panY} = dials.defaults
  return {azimuth,elevation,zoom,panX,panY}
}

/** Deltas are fractions of the view. Positive x and y follow the hand right and down. */
export function moveView(s: CameraView, dx: number, dy: number, pan = false): Partial<CameraView> {
  return pan ? {panX:percent(s.panX+100*dx),panY:percent(s.panY+100*dy)} :
    {azimuth:degrees(s.azimuth-360*dx), elevation:clamp(s.elevation+180*dy,-89,89)}
}

/** Anchor is relative to the centre, measured in view widths and heights. */
export function zoomView(s: CameraView, factor: number, x = 0, y = 0): Partial<CameraView> {
  if (!Number.isFinite(factor) || factor <= 0) throw RangeError('Zoom factor must be positive')
  const zoom = clamp(s.zoom*factor,.4,4)
  const scale = zoom/s.zoom
  return {zoom, panX:percent(s.panX*scale+100*x*(1-scale)), panY:percent(s.panY*scale+100*y*(1-scale))}
}

/** Shared by the main camera view and the smaller camera instrument. */
export class CameraNavigation {
  pan = false
  private readonly points = new Map<number,Point>()
  private target: HTMLElement | undefined
  private first: Scene | undefined
  private last: Scene | undefined
  private panning = false
  private tap: ((x:number, y:number) => void) | undefined
  private timer: ReturnType<typeof setTimeout> | undefined
  constructor(readonly doc: DonutDocument, private stop: () => void) {}

  private finishWheel() {
    if (this.timer === undefined) return
    clearTimeout(this.timer)
    this.timer = undefined
    this.doc.commit()
  }
  private edit(patch: Partial<CameraView>, group?: string) {
    this.stop()
    this.doc.edit(patch,group)
    this.last = this.doc.value
  }
  reset = () => { this.finishWheel(); this.edit(homeView()) }
  zoom(factor: number) { this.finishWheel(); this.edit(zoomView(this.doc.value,factor)) }

  /** A short primary tap may select a surface point. A drag or second
   * pointer always belongs to the camera, including while a tool is armed. */
  down = (e: PointerEvent, tap?: (x:number,y:number) => void) => {
    const el = e.currentTarget as HTMLElement
    // Switching tools can remove the mini viewfinder during capture.
    if (this.target && !this.target.isConnected) this.end()
    if (this.points.size) this.tap = undefined
    if ((this.target && this.target !== el) || this.points.size >= 2 || e.button < 0 || e.button > 2) return
    e.preventDefault()
    if (!this.points.size) {
      this.finishWheel()
      this.target = el
      this.tap = e.button===0 ? tap : undefined
      this.first = this.last = undefined
      this.panning = e.button === 1 || (e.button === 0 && this.pan && !e.shiftKey)
      el.focus({preventScroll:true})
    }
    el.setPointerCapture(e.pointerId)
    this.points.set(e.pointerId,{x:e.clientX,y:e.clientY})
  }
  move = (e: PointerEvent) => {
    const before = this.points.get(e.pointerId)
    if (!before || !this.target || e.currentTarget !== this.target) return
    if (this.last && this.doc.value !== this.last) { this.end(); return }
    const after = {x:e.clientX,y:e.clientY}
    if (before.x===after.x && before.y===after.y) return
    if (this.tap && Math.hypot(after.x-before.x,after.y-before.y)<6) return
    this.tap = undefined
    const rect = this.target.getBoundingClientRect()
    if (!rect.width || !rect.height) { this.end(); return }
    const w = rect.width, h = rect.height
    const dx = (after.x-before.x)/w, dy = (after.y-before.y)/h
    const other = [...this.points.values()].find(p => p !== before)
    this.points.set(e.pointerId,after)
    this.first ??= this.doc.value
    const s = this.doc.value
    if (other) {
      const gap = (p:Point) => Math.max(4,Math.hypot(p.x-other.x,p.y-other.y))
      const x = ((before.x+other.x)/2-rect.left)/w-.5
      const y = ((before.y+other.y)/2-rect.top)/h-.5
      const zoom = zoomView(s,gap(after)/gap(before),x,y)
      this.edit({...zoom,...moveView({...s,...zoom},dx/2,dy/2,true)},'camera-drag')
    } else this.edit(moveView(s,dx,dy,this.panning),'camera-drag')
  }
  private end(cancel = false) {
    const element = this.target
    const ids = [...this.points.keys()]
    this.tap = undefined
    this.points.clear()
    this.target = undefined
    for (const id of ids) if (element?.hasPointerCapture(id)) element.releasePointerCapture(id)
    if (this.first && this.last === this.doc.value) {
      if (cancel && this.first !== this.last) this.doc.undo()
      else this.doc.commit()
    }
    this.first = this.last = undefined
  }
  up = (e: PointerEvent) => {
    if (!this.points.has(e.pointerId)) return
    if (e.type==='pointercancel') { this.end(true); return }
    const start = this.points.get(e.pointerId)!
    const tap = this.tap
    this.points.delete(e.pointerId)
    if (!this.points.size) this.end()
    if (tap && e.type==='pointerup' && Math.hypot(e.clientX-start.x,e.clientY-start.y)<6) tap(e.clientX,e.clientY)
  }
  wheel = (e: WheelEvent) => {
    e.preventDefault()
    if (this.target || !e.deltaY) return
    const box = (e.currentTarget as HTMLElement).getBoundingClientRect()
    const dy = e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?box.height:1)
    const x = (e.clientX-box.left)/box.width-.5, y = (e.clientY-box.top)/box.height-.5
    this.edit(zoomView(this.doc.value,Math.exp(clamp(-dy*.0016,-.7,.7)),x,y),'camera-wheel')
    clearTimeout(this.timer)
    this.timer = setTimeout(() => this.finishWheel(),225)
  }
  key = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    if (this.target && e.key==='Escape') { e.preventDefault(); this.end(true); return }
    const directions: Record<string,Point> = {
      ArrowLeft:{x:-1,y:0}, ArrowRight:{x:1,y:0}, ArrowUp:{x:0,y:-1}, ArrowDown:{x:0,y:1},
      a:{x:-1,y:0}, d:{x:1,y:0}, w:{x:0,y:-1}, s:{x:0,y:1},
    }
    const d = directions[e.key] ?? directions[e.key.toLowerCase()]
    if (d) {
      const pan = this.pan || e.shiftKey
      this.edit(moveView(this.doc.value,d.x/(pan?20:72),d.y/(pan?20:36),pan),'camera-key')
    } else if (e.key==='Home' || e.key==='0') this.reset()
    else if (['+','=','-','_'].includes(e.key)) this.zoom(e.key==='-'||e.key==='_' ? .8 : 1.25)
    else return
    e.preventDefault()
  }
  commit = () => { if (!this.target) this.doc.commit() }
  dispose() { this.finishWheel(); this.end() }
}
