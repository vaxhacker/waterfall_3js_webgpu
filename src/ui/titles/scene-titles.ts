import type { ReactiveController, ReactiveControllerHost } from 'lit'
import type { Tour } from '../../sim/tours'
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
  /** The tour is one of those that `fleeting` tells. */
  readonly fleeting: boolean
  /** A transition runs, or the next scene is still loading. */
  readonly moving: boolean
  /** The person asked for less motion. */
  readonly calm: boolean
}
/** What a name is about. A tour that shows only its own name has it as the main line. */
interface Subject extends TitleWords {
  readonly of: 'scene' | 'tour'
  /** The person wants no name for this scene. */
  readonly silent: boolean
}
/** A name waits for the new scene to stand for a moment, so scenes that only
 * pass by show none. */
const pauseBefore = 450
/** No stop of this tour stands long enough to read its name. */
export const fleeting = ({ cues }: Tour) => cues.every(({ hold, wait }) => !wait && hold < 2)
/** How long a name shows when "stays on" is chosen but names are off here. */
const briefly = 8

/** Shows the name of a scene or a tour once its transition has landed. It
 * compares the app after each update, so the places that open scenes need no
 * code for it. Everyone who paints a name asks this for the moment and fires
 * `change`. */
export class SceneTitles extends EventTarget implements ReactiveController {
  choices: TitleChoices
  private showing: Showing | undefined
  private shown: Subject = { scene: '', of: 'scene', silent: false }
  /** The scene and the tour that stood here last. */
  private known: Pick<TitledScene, 'scene' | 'tour'> | undefined
  /** A transition ran at the last update, or a scene was loading. */
  private landing = false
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
  /** The scene on screen shows no name. */
  get silent() {
    const { scene } = this.read()
    return scene !== undefined && this.choices.silent.includes(scene)
  }
  /** Stops of a tour show no names of their own. */
  private get whole() { return this.choices.tours === 'Only its name' || this.read().fleeting }
  private get subject(): Subject | undefined {
    const { scene, tour } = this.read(), { silent } = this
    if (!scene) return undefined
    // A tour can still say its own name at a scene that shows none.
    if (tour && (silent || this.whole)) return { scene: tour, of: 'tour', silent: false }
    return { scene, tour, of: 'scene', silent }
  }
  /** A transition is about to change what a name says. From one stop of a tour
   * to the next, the name of the tour stays as true as it was. */
  private get passing() {
    const { moving, tour } = this.read()
    return moving && !(this.whole && tour && tour === this.known?.tour)
  }
  hostUpdated() {
    const { ready, scene, tour, moving } = this.read(), { known, subject, shown } = this
    if (!ready || !subject) return
    if (moving) {
      const { showing } = this, age = showing && this.up ? this.clock() - showing.from : Infinity
      this.landing = true
      if (age < Infinity && (this.passing || age < 0)) {
        this.leave()
        // Nobody could read it yet, so it is still news when the scene stands
        // again. The tour of a scene is no news for that.
        if (age < this.pace.enter * 1000) this.known = shown.of === 'tour' ? undefined : { scene: undefined, tour: known?.tour }
      }
      return
    }
    const { landing } = this
    this.landing = false
    const starts = !!tour && tour !== known?.tour
    const news = starts || subject.of === 'scene' && scene !== known?.scene
    this.known = { scene, tour }
    if (this.wanted) this.showNow()
    // A tour may leave its first stop at once. Its name need not wait for the stop.
    else if (this.choices.on && !subject.silent && (news || this.missing)) this.show(landing && subject.of === 'tour' ? 0 : pauseBefore)
    else if (!this.up) return
    // What it names is over, or shows no name of its own.
    else if (subject.of !== shown.of || subject.scene !== shown.scene) this.leave()
    // A tour that ends takes its line with it. That is no news.
    else if (subject.tour !== shown.tour) {
      this.shown = subject
      this.changed()
    }
  }
  private get pace() { return titleStyles[this.choices.style] }
  private get up() { return !!this.showing && this.showing.cut === undefined && this.clock() < leavesAt(this.showing, this.pace) }
  /** A name stays on, and none is there. */
  private get missing() { return !this.choices.hold && !this.up && !this.picture }
  private show(delay: number) {
    const { subject, choices: { on, hold } } = this
    if (!subject) return
    this.shown = subject
    this.showing = { from: this.clock() + delay, hold: hold || (on && !subject.silent ? Infinity : briefly) }
    this.changed()
  }
  private leave() {
    if (!this.showing || !this.up) return
    const cut = this.clock()
    this.showing = cut < this.showing.from ? undefined : { ...this.showing, cut }
    this.changed()
  }

  /** Play the name again, also while names are off. */
  showNow() {
    this.wanted = this.passing
    if (!this.wanted) this.show(0)
  }
  private save(change: Partial<TitleChoices>) {
    this.choices = { ...this.choices, ...change }
    writeChoices(this.choices)
  }
  choose(change: Partial<TitleChoices>) {
    const was = this.choices, { up } = this
    this.save(change)
    const { on, style } = this.choices
    if (was.on && !on) {
      this.wanted = false
      this.leave()
    } else if (this.passing) this.leave()
    // It arrives again in another style. Another place, size or time shows at once.
    else if (up || on && !this.subject?.silent) this.show(on !== was.on || style !== was.style ? 0 : -this.pace.enter * 1000)
    this.changed()
  }
  /** Show no name for the scene on screen from now on, or show it again. */
  silence(silent: boolean) {
    const { scene } = this.read()
    if (!scene) return
    const others = this.choices.silent.filter(name => name !== scene)
    this.save({ silent: silent ? [...others, scene] : others })
    if (silent) {
      if (this.shown.of === 'scene') this.leave()
    } else if (this.choices.on && !this.passing && this.subject?.of === 'scene') this.show(0)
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
