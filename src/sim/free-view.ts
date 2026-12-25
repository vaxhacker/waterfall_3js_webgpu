import type { CameraRig, FilmShift } from './camera'
import { waterMark } from './shot'
import type { Settings } from './settings'
import type { Terrain } from './terrain'
import type { Simulation } from './dynamics'

/** The part of the picture that no panel covers, from 0 at the top left to 1. */
export interface FreeArea {
  readonly left: number
  readonly top: number
  readonly right: number
  readonly bottom: number
}

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x))
/** Smaller than this, the falls are only a detail. Two fingers do the rest. */
const smallest = .45

/** Moves the picture so that the lip and the foot of the falls both stand in
 * the free part, and makes it smaller only as far as that needs. A close-up
 * without both of them in view only moves. */
export function shiftInto(rest: CameraRig, s: Settings, free: FreeArea): FilmShift {
  const x0 = 2 * free.left - 1, x1 = 2 * free.right - 1, y0 = 1 - 2 * free.bottom, y1 = 1 - 2 * free.top
  const x = (x0 + x1) / 2, y = (y0 + y1) / 2
  const lip = waterMark(s, 'Lip').applyMatrix4(rest.vp), foot = waterMark(s, 'Impact').applyMatrix4(rest.vp)
  for (const mark of [lip, foot]) if (!(mark.z > 0 && mark.z < 1 && Math.abs(mark.x) <= 1 && Math.abs(mark.y) <= 1)) return { scale: 1, x, y }
  const padY = Math.min(.1, .1 * (y1 - y0)), padX = Math.min(.1, .1 * (x1 - x0))
  const low = Math.min(lip.y, foot.y), high = Math.max(lip.y, foot.y)
  const left = Math.min(lip.x, foot.x), right = Math.max(lip.x, foot.x)
  const scale = clamp(Math.min((y1 - y0 - 2 * padY) / Math.max(1e-3, high - low), (x1 - x0 - 2 * padX) / Math.max(1e-3, right - left)), smallest, 1)
  // The middle of the picture goes to the middle of the free part, and then
  // only as far aside as both marks ask for.
  const fit = (middle: number, from: number, to: number, a: number, b: number) =>
    scale * (to - from) > b - a ? (a + b - scale * (from + to)) / 2 : clamp(middle, a - scale * from, b - scale * to)
  return { scale, x: fit(x, left, right, x0 + padX, x1 - padX), y: fit(y, low, high, y0 + padY, y1 - padY) }
}

interface Slide {
  area: FreeArea | undefined
  aspect: number
  framed: number
  from: FilmShift
  to: FilmShift
  /** From 0 to 1. */
  at: number
}

const still: FilmShift = { scale: 1, x: 0, y: 0 }
const seconds = .32
const sameArea = (a: FreeArea | undefined, b: FreeArea | undefined) =>
  a === b || (a && b && a.left === b.left && a.right === b.right && a.top === b.top && a.bottom === b.bottom)

/** Slides the picture into the part of the screen that panels leave free, and
 * back. Where it goes is worked out once for each arrangement and each scene,
 * so turning the view or changing a value never moves it. */
export class FreeView {
  /** What is free now. Nothing while the whole picture shows. */
  area: FreeArea | undefined
  /** The canvas is being captured without the editor's shift. */
  whole = false
  private readonly slides = new WeakMap<CameraRig, Slide>()
  /** The last picture had panels beside it, too. */
  private open = false

  /** Call it once a frame before the camera is updated. True if even a paused scene needs to redraw.
   * A scene that is still `arriving` stands in its place from the start. */
  step(rig: CameraRig, s: Settings, aspect: number, dt: number, terrain?: Terrain, sim?: Simulation, arriving = false) {
    const { area, open, whole } = this
    // Capturing a paused scene needs a frame to restore its editor view too.
    const changed = rig.whole !== whole
    rig.whole = whole
    if (!arriving) this.open = !!area
    let slide = this.slides.get(rig)
    if (!area && !slide) return changed
    if (!slide || !sameArea(slide.area, area) || slide.aspect !== aspect || slide.framed !== rig.framed) {
      const to = area ? shiftInto(rig.atRest(aspect, s, terrain, sim), s, area) : still
      // Only what is on screen already slides. Another scene opens there.
      const jumps = slide ? slide.framed !== rig.framed : arriving || open
      slide = { area, aspect, framed: rig.framed, from: jumps ? to : rig.shift ?? still, to, at: jumps || rig.reducedMotion ? 1 : 0 }
      this.slides.set(rig, slide)
    }
    // Keep the settled transform. A live editor can stay open for hours.
    if (slide.at === 1 && rig.shift === slide.to && area) return changed
    const { from, to } = slide
    const moving = slide.at < 1
    slide.at = rig.reducedMotion ? 1 : Math.min(1, slide.at + dt / seconds)
    const t = slide.at * slide.at * (3 - 2 * slide.at)
    const between = (a: number, b: number) => a + (b - a) * t
    rig.shift = slide.at === 1 ? to : { scale: between(from.scale, to.scale), x: between(from.x, to.x), y: between(from.y, to.y) }
    if (slide.at === 1 && !area) {
      this.slides.delete(rig)
      rig.shift = undefined
    }
    return moving || changed
  }
}
