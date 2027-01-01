import type { ReactiveController, ReactiveControllerHost } from 'lit'
import type { Intro } from '@waterfallsim/studio/scene/tour-intro'
import type { TitlePicture } from '@waterfallsim/studio/ui/titles/press'
import { titleStyles } from '@waterfallsim/studio/ui/titles/styles'
import { leavesAt, momentAt, resting, type Showing } from '@waterfallsim/studio/ui/titles/timeline'

/** What a title needs to know about the app. */
export interface TitledTour {
  /** The first picture has been drawn. */
  readonly ready: boolean
  /** Another one each time a tour starts. Undefined without a tour. */
  readonly start: object | undefined
  readonly intro: Intro | undefined
  /** A transition runs, or the next scene is still loading. */
  readonly moving: boolean
  /** The water stands still. */
  readonly paused: boolean
  /** The person asked for less motion. */
  readonly calm: boolean
}
interface Shown extends Showing {
  readonly intro: Intro
  /** The start of the tour that was on. */
  readonly start: object | undefined
}
/** A first scene that comes without a transition can turn out to be loading,
 * so its title waits for a moment. */
const pauseBefore = 450

/** Shows the title of a tour once, when its first scene has arrived. It
 * compares the app after each update, so the places that start tours need no
 * code for it. Everyone who paints a title asks this for the moment and fires
 * `change`. */
export class TourTitles extends EventTarget implements ReactiveController {
  private shown: Shown | undefined
  /** The start that had its title. */
  private greeted: object | undefined
  /** A transition ran at the last update, or a scene was loading. */
  private landing = false
  private revision = 0

  constructor(host: ReactiveControllerHost, private readonly read: () => TitledTour, private readonly clock = () => performance.now()) {
    super()
    host.addController(this)
  }
  hostUpdated() {
    const { ready, start, intro, moving, paused } = this.read(), { shown, landing } = this
    if (!ready) return
    // A title stays through the stops of its tour and goes when that ends.
    if (shown && shown.start !== start) this.leave(shown)
    this.landing = moving
    if (moving) {
      if (shown && this.clock() < shown.from) {
        this.leave(shown)
        this.greeted = undefined
      }
      return
    }
    // A tour can be set to its beginning while it is paused. It starts later.
    if (paused || start === this.greeted) return
    this.greeted = start
    // A fast tour leaves its first stop at once, so do not wait for that.
    if (intro) this.show(intro, landing ? 0 : pauseBefore)
  }
  private set(shown: Shown | undefined) {
    this.shown = shown
    this.revision++
    this.dispatchEvent(new Event('change'))
  }
  /** Play a title at once, whatever is on. */
  show(intro: Intro, delay = 0) {
    this.set({ intro, start: this.read().start, from: this.clock() + delay, hold: intro.hold })
  }
  /** Send away the title that is on. */
  dismiss() {
    if (this.shown) this.leave(this.shown)
  }
  private leave(shown: Shown) {
    const cut = this.clock()
    if (cut < shown.from) this.set(undefined)
    else if (shown.cut === undefined && cut < leavesAt(shown, titleStyles[shown.intro.style])) this.set({ ...shown, cut })
  }

  /** The title as it is now, or nothing. */
  get picture(): TitlePicture | undefined {
    const { shown } = this, moment = shown && momentAt(shown, titleStyles[shown.intro.style], this.clock())
    return moment && { intro: shown.intro, moment, calm: this.read().calm }
  }
  /** Two equal stamps are the same picture. Undefined is no title. */
  get stamp(): number | undefined {
    const { picture } = this
    return picture && (resting(picture.moment, titleStyles[picture.intro.style]) ? -this.revision : this.clock())
  }
  /** Milliseconds until it looks different, or Infinity once it is gone. */
  get due() {
    const { shown, picture } = this, now = this.clock()
    if (!shown) return Infinity
    if (!picture) return now < shown.from ? shown.from - now : Infinity
    const style = titleStyles[shown.intro.style]
    return resting(picture.moment, style) ? leavesAt(shown, style) - now : 0
  }
}

/** Calls for a picture whenever the title looks different: with every frame
 * while it moves, once when it stands and once when it is gone. While there
 * is no title it does nothing at all. */
export class TitleFrames {
  private titles: TourTitles | undefined
  private frame = 0
  private timer = 0
  /** `draw` tells whether it is up to date. If not, it is called again. */
  constructor(private readonly draw: () => boolean) {}
  follow(titles: TourTitles | undefined) {
    if (titles === this.titles) return
    this.titles?.removeEventListener('change', this.next)
    this.rest()
    this.titles = titles
    titles?.addEventListener('change', this.next)
    if (titles) this.next()
  }
  private rest() {
    cancelAnimationFrame(this.frame)
    clearTimeout(this.timer)
  }
  private readonly next = () => {
    this.rest()
    this.frame = requestAnimationFrame(this.step)
  }
  private readonly step = () => {
    // Ask first. A title that ends in between gets one more picture, without it.
    const due = this.titles?.due ?? Infinity
    if (!this.draw() || !due) this.next()
    // Timers may be a little early. Never spin on the last millisecond.
    else if (due < 2 ** 31) this.timer = window.setTimeout(this.next, Math.max(4, due))
  }
}
