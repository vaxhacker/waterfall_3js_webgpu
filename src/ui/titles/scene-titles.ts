import type { ReactiveController, ReactiveControllerHost } from 'lit'
import { readChoices, writeChoices, type TitleChoices } from './choices'
import type { TitleWords } from './layout'
import type { TitlePicture } from './press'
import { titleStyles } from './styles'
import { leavesAt, momentAt, resting, type Showing } from './timeline'

/** What a name needs to know about the app. */
export interface TitledScene {
  /** The first picture has been drawn. */
  readonly ready: boolean
  readonly scene: string | undefined
  readonly tour: string | undefined
  /** A transition runs, or the next scene is still loading. */
  readonly moving: boolean
  /** The person asked for less motion. */
  readonly calm: boolean
}
/** A name waits for the new scene to stand for a moment. A cold scene is
 * reported as loading only after a while, and this is longer than that. */
const pauseBefore = 450
/** How long a name shows while names are off and "stays on" is chosen. */
const briefly = 8

/** Shows the name of a scene once its transition has landed. It compares the
 * app after each update, so the places that open scenes need no code for it.
 * Everyone who paints a name asks this for the moment and fires `change`. */
export class SceneTitles extends EventTarget implements ReactiveController {
  choices: TitleChoices
  private showing: Showing | undefined
  private shown: TitleWords = { scene: '' }
  /** What was announced last. */
  private known: TitleWords | undefined
  private moving = false
  /** Show now was pressed during a transition. */
  private wanted = false
  private revision = 0

  constructor(host: ReactiveControllerHost, private readonly read: () => TitledScene, private readonly clock = () => performance.now()) {
    super()
    this.choices = readChoices()
    host.addController(this)
  }
  private changed() {
    this.revision++
    this.dispatchEvent(new Event('change'))
  }
  private get words(): TitleWords | undefined {
    const { scene, tour } = this.read()
    return scene ? { scene, tour } : undefined
  }
  hostUpdated() {
    const { ready, moving } = this.read(), { words, known } = this
    if (!ready || !words) return
    if (moving) {
      if (!this.moving) this.leave()
      this.moving = true
      return
    }
    const landed = this.moving
    this.moving = false
    const news = words.scene !== known?.scene || !!words.tour && words.tour !== known.tour
    this.known = words
    if (this.wanted) this.showNow()
    else if (this.choices.on && (news || landed && !this.choices.hold)) this.show(pauseBefore)
    // A tour that ends takes its line with it. That is no news.
    else if (this.up && words.tour !== this.shown.tour) {
      this.shown = words
      this.changed()
    }
  }
  private get pace() { return titleStyles[this.choices.style] }
  private get up() { return !!this.showing && this.showing.cut === undefined && this.clock() < leavesAt(this.showing, this.pace) }
  private show(delay: number, hold: number = this.choices.hold || Infinity) {
    const { words } = this
    if (!words) return
    this.shown = words
    this.showing = { from: this.clock() + delay, hold }
    this.changed()
  }
  private leave() {
    if (!this.showing || !this.up) return
    const cut = this.clock()
    // Nobody has seen it yet, so it is still news when the scene stands again.
    if (cut < this.showing.from) this.known = this.showing = undefined
    else this.showing = { ...this.showing, cut }
    this.changed()
  }

  /** Play the name again, also while names are off. */
  showNow() {
    this.wanted = this.read().moving
    if (!this.wanted) this.show(0, this.choices.hold || (this.choices.on ? Infinity : briefly))
  }
  choose(change: Partial<TitleChoices>) {
    const was = this.choices
    this.choices = { ...was, ...change }
    writeChoices(this.choices)
    if (this.choices.on !== was.on) {
      if (!this.choices.on) this.leave()
      else if (!this.read().moving) this.show(0)
    } else if (this.choices.on && this.choices.style !== was.style && !this.read().moving) this.show(0)
    // Another place, size or time shows at once on a name that is there.
    else if (this.up || this.choices.on && !this.read().moving) this.show(-this.pace.enter * 1000)
    this.changed()
  }

  /** The name as it is now, or nothing. */
  get picture(): TitlePicture | undefined {
    const moment = this.showing && momentAt(this.showing, this.pace, this.clock())
    return moment && { words: this.shown, look: this.choices, moment, calm: this.read().calm }
  }
  /** Two equal stamps are the same picture. Undefined is no name. */
  get stamp(): number | undefined {
    const { picture } = this
    return picture && (resting(picture.moment, this.pace) ? -this.revision : this.clock())
  }
  /** Milliseconds until it looks different, or Infinity once it is gone. */
  get due() {
    const { showing } = this, now = this.clock()
    if (!showing) return Infinity
    const { picture } = this
    if (!picture) return now < showing.from ? showing.from - now : Infinity
    return resting(picture.moment, this.pace) ? leavesAt(showing, this.pace) - now : 0
  }
}

/** Calls for a picture whenever the name looks different: with every frame
 * while it moves, once when it stands and once when it is gone. While there
 * is no name it does nothing at all. */
export class TitleFrames {
  private titles: SceneTitles | undefined
  private frame = 0
  private timer = 0
  /** `draw` tells whether it is up to date. If not, it is called again. */
  constructor(private readonly draw: () => boolean) {}
  follow(titles: SceneTitles | undefined) {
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
    // Ask first. A name that ends in between gets one more picture, without it.
    const due = this.titles?.due ?? Infinity
    if (!this.draw() || !due) this.next()
    // Timers may be a little early. Never spin on the last millisecond.
    else if (due < 2 ** 31) this.timer = window.setTimeout(this.next, Math.max(4, due))
  }
}
