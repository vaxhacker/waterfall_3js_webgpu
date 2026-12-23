import { html, LitElement, type PropertyValues } from 'lit'
import type { BoulderShape } from '../sim/boulder-shapes'
import { rockMaterialNames, type Boulder, type RockMaterial } from '../sim/placed-rocks'
import { BoulderBench, type Point } from './boulder-bench'
import { BoulderPainter, outline, type CliffLook } from './boulder-painter'
import { placeNames, seated } from './boulder-poses'
import { screen, type BoulderLayout } from './boulder-view'
import { emit } from './events'
import type { MovingBoulder } from './moving-boulder'
import { eachFrame } from './each-frame'
import { stoneWord, wordFeet, wordRatio } from './stone-word'
import styles from './styles/boulder-falls.css'
import { VisibleMeter } from './visible-meter'

export interface RocksChange { rocks: string; held: boolean }
/** What there is to say about the pile. */
export interface BoulderStatus {
  count: number
  /** The chosen boulder, and how many stand in the places before its own. */
  chosen?: Boulder & { before: number }
  material: RockMaterial
  /** A boulder from the falls is over the ledge and leaves them if let go. */
  returning: boolean
  holding: boolean
}
interface Press { id: number; at: Point; touch: boolean; piece?: MovingBoulder; shape?: BoulderShape; again: boolean }

const arrows: Partial<Record<string, readonly [number, number]>> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }

/** The falls, the pool and the ledge below them. Boulders are dragged from
 * place to place here, and every one is also a button for the keyboard.
 * @fires rocks-change with the pile as text, also while the hand still holds a boulder
 * @fires boulder-status when there is something else to say
 * @fires cliffs-leave when a boulder is tapped while the cliffs are looked at
 * @fires stones-drawn with a picture of each stone, by its name */
export class BoulderFalls extends LitElement {
  static override styles = styles
  static override properties = {
    layout: { attribute: false }, rocks: {}, cliffs: { attribute: false }, back: { type: Boolean },
    closed: { type: Boolean }, running: { type: Boolean }, preview: { type: Boolean }, failed: { state: true },
  }
  declare layout: BoulderLayout
  /** The pile as it is saved. */
  declare rocks: string
  declare cliffs: CliffLook
  /** Steps back for a look at the cliffs. */
  declare back: boolean
  /** This scene takes no boulders. */
  declare closed: boolean
  declare running: boolean
  declare preview: boolean
  declare private failed: boolean

  private bench: BoulderBench | undefined
  private painter: BoulderPainter | undefined
  private worded = ''
  private press: Press | undefined
  /** Texts this element has sent that have not come back yet. */
  private readonly sent = new Set<string>()
  /** Seconds left in which something may still move. */
  private awake = 1
  private last = 0
  private loser: WEBGL_lose_context | null = null
  /** Given up while the window is closed, and whether the browser has said so. */
  private released = false
  private gone = false
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)')

  constructor() {
    super()
    this.rocks = ''
    this.back = this.closed = this.running = this.preview = this.failed = false
    new VisibleMeter(this, 0, () => !this.failed && (this.awake > 0 || this.running && !this.preview && !this.reduced.matches),
      () => this.tick(), () => { this.last = 0 }, eachFrame)
  }
  override connectedCallback() {
    super.connectedCallback()
    this.reduced.addEventListener('change', this.wake)
    if (this.gone && this.released) this.loser?.restoreContext()
    this.wake()
  }
  override disconnectedCallback() {
    this.reduced.removeEventListener('change', this.wake)
    this.drop(true)
    // A page may only have so many of these at once.
    this.painter = undefined
    this.released = !!this.loser
    this.loser?.loseContext()
    super.disconnectedCallback()
  }
  private readonly wake = () => {
    this.awake = 1.2
    this.requestUpdate()
  }

  /** What there is to say just now. */
  get status(): BoulderStatus {
    const { bench } = this
    if (!bench) return { count: 0, material: 'Slate', returning: false, holding: false }
    const { chosen, count, material, returning, holding } = bench, place = chosen ? bench.place(chosen) : -1
    const at = chosen && place >= 0 ? { shape: chosen.shape, material: chosen.material, turn: chosen.turn, before: bench.standing.filter(q => q.place < place).length } : undefined
    return { count, material, returning, holding, ...at ? { chosen: at } : {} }
  }
  /** Picks up a new boulder from the shelf, or puts it in the next free place if the pointer never moves. */
  fetch(event: PointerEvent, shape: BoulderShape) {
    if (!this.press && !this.closed) this.begin(event, { shape })
  }
  /** Puts a new boulder in the next free place. False when all are taken. */
  add(shape: BoulderShape) {
    this.wake()
    return this.bench?.add(shape) ?? false
  }
  turn() { this.bench?.turn() }
  putBack() { this.bench?.putBack() }
  recut(material: RockMaterial) { this.bench?.recut(material) }
  clear() { this.bench?.clear() }
  bringBack(text: string) { this.bench?.bringBack(text) }
  letAlone() { this.bench?.choose(undefined) }

  protected override willUpdate(changed: PropertyValues<this>) {
    if (!this.layout) return
    this.bench ??= new BoulderBench(this.layout, {
      changed: held => {
        const rocks = this.bench!.text
        if (rocks !== this.rocks) this.sent.add(rocks)
        emit<RocksChange>(this, 'rocks-change', { rocks, held })
        this.say()
      },
      said: () => this.say(),
      buzz: ms => { if (!this.reduced.matches) navigator.vibrate?.(ms) },
    })
    const { bench } = this
    if (changed.has('layout')) bench.fit(this.layout)
    if (changed.has('rocks')) {
      // What was sent comes back late, when the hand may already be further.
      if (this.rocks === bench.text) this.sent.clear()
      else if (!this.sent.delete(this.rocks)) {
        this.drop(false)
        this.sent.clear()
        bench.load(this.rocks)
      }
    }
    // The boulders are out of reach, so nothing may stay in the hand.
    if (this.press && this.closed) {
      this.drop(false)
      this.sent.clear()
      bench.load(this.rocks)
    } else if (this.press && this.back) this.drop(true)
    if (['layout', 'rocks', 'cliffs', 'back', 'closed'].some(key => changed.has(key as keyof BoulderFalls))) this.awake = Math.max(this.awake, .6)
  }
  private say() {
    this.wake()
    emit(this, 'boulder-status', this.status)
  }

  // Drawing.
  private readonly lost = (event: Event) => {
    event.preventDefault()
    this.painter = undefined
    this.gone = true
    // The window was only moved within the page.
    if (this.released && this.isConnected) setTimeout(() => this.loser?.restoreContext())
  }
  private readonly restored = () => {
    this.gone = this.released = false
    this.worded = ''
    if (this.isConnected) this.wake()
  }
  private paint() {
    const canvas = this.renderRoot.querySelector('canvas'), { bench, layout } = this
    if (!canvas || !bench || this.gone) return
    const fresh = !this.painter
    if (!this.painter) {
      this.painter = new BoulderPainter(canvas)
      this.loser = canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context') ?? null
      this.worded = ''
      emit(this, 'stones-drawn', new Map(rockMaterialNames.map(name => [name, this.painter!.chip(name, 44)])))
    }
    const { painter } = this
    painter.resize(layout.w, layout.h, bench.view)
    painter.ledge = bench.ledge
    const { word: w, falls: { across, brink } } = layout, high = w * wordRatio, worded = `${w} ${across} ${brink} ${painter.view.dpr}`
    // One frame later, so that opening the window is not one long wait.
    if (!fresh && worded !== this.worded) {
      painter.setWord(stoneWord(w, painter.view.dpr), [across - w / 2, brink + 4 - high * wordFeet, w, high])
      this.worded = worded
    }
    painter.draw(bench.now, { ...bench.picture(this.closed), cliffs: this.cliffs })
    canvas.style.transform = bench.shake ? `translateY(${bench.shake.toFixed(2)}px)` : ''
  }
  private tick() {
    const { bench } = this, now = performance.now(), dt = this.last ? Math.min(.034, (now - this.last) / 1000) : 1 / 60
    if (!bench) return
    this.last = now
    bench.calm = this.reduced.matches
    bench.frame(dt, this.back)
    try {
      this.paint()
    } catch (error) {
      // Lost on the way. It is all drawn again when it comes back.
      if (this.renderRoot.querySelector('canvas')?.getContext('webgl2')?.isContextLost()) return
      console.error(error)
      this.failed = true
    }
    if (bench.holding) this.awake = 1.2
    else if (this.awake > 0) {
      this.awake -= dt
      // Lets the meter see that nothing moves any more.
      if (this.awake <= 0) this.requestUpdate()
    }
  }

  // The pointer.
  private point({ clientX, clientY }: PointerEvent): Point {
    const { left, top } = this.getBoundingClientRect()
    return { x: clientX - left, y: clientY - top }
  }
  private begin(event: PointerEvent, what: { piece?: MovingBoulder | undefined; shape?: BoulderShape }) {
    const { piece, shape } = what
    this.press = {
      id: event.pointerId, at: this.point(event), touch: event.pointerType === 'touch', again: !!piece && this.bench?.chosen === piece,
      ...piece && { piece }, ...shape && { shape },
    }
    for (const [name, run] of this.following) addEventListener(name, run as EventListener, true)
  }
  private readonly following = [
    ['pointermove', (e: PointerEvent) => this.move(e)], ['pointerup', (e: PointerEvent) => this.up(e)],
    ['pointercancel', (e: PointerEvent) => { if (e.pointerId === this.press?.id) this.drop(true) }],
    ['blur', (e: Event) => { if (e.target === window) this.drop(true) }],
    ['keydown', (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || !this.bench?.holding) return
      e.preventDefault()
      e.stopPropagation()
      this.drop(true)
    }],
  ] as const
  /** Forgets the pointer. With `back` a boulder in the hand returns to where it was. */
  private drop(back: boolean) {
    const { press } = this
    if (!press) return
    this.press = undefined
    if (press.piece) press.piece.pressed = false
    for (const [name, run] of this.following) removeEventListener(name, run as EventListener, true)
    this.toggleAttribute('held', false)
    if (back) this.bench?.release(true)
  }
  private readonly down = (event: PointerEvent) => {
    const { bench } = this, at = this.point(event)
    if (!bench || event.button || this.press || this.closed || at.y > bench.view.floor) return
    const piece = bench.hit(at, event.pointerType === 'touch' ? 6 : 1)
    if (this.back) {
      if (!piece) return
      emit(this, 'cliffs-leave', undefined)
      bench.choose(piece)
      return
    }
    this.begin(event, { piece })
    if (!piece) return
    bench.choose(piece)
    piece.pressed = true
    this.wake()
  }
  private readonly hover = (event: PointerEvent) => {
    const { bench } = this
    if (!this.press && bench) this.toggleAttribute('over', !this.closed && !!bench.hit(this.point(event)))
  }
  private move(event: PointerEvent) {
    const { press, bench } = this
    if (!bench || !press || event.pointerId !== press.id) return
    const to = this.point(event)
    if (!bench.holding) {
      if (Math.hypot(to.x - press.at.x, to.y - press.at.y) < (press.touch ? 8 : 4)) return
      if (press.shape) bench.fetch(press.shape, press.at, press.touch)
      else if (press.piece) {
        press.piece.pressed = false
        bench.lift(press.piece, press.at, press.touch)
      }
      if (!bench.holding) return
      this.toggleAttribute('held', true)
      this.wake()
    }
    bench.move(to)
  }
  private up(event: PointerEvent) {
    const { press, bench } = this
    if (!bench || !press || event.pointerId !== press.id) return
    const { holding } = bench
    this.drop(false)
    if (holding) bench.release()
    else if (press.shape) emit(this, 'shape-tap', press.shape)
    else if (!press.piece) bench.choose(undefined)
    else if (press.again) bench.turn(press.piece)
    else press.piece.hop(.9)
    this.wake()
  }

  // The keyboard.
  private readonly keys = (event: KeyboardEvent) => {
    const { bench } = this, { key } = event
    if (!bench || event.ctrlKey || event.metaKey || event.altKey) return
    if (key === 'Escape') {
      if (!bench.chosen) return
      bench.choose(undefined)
    } else {
      const piece = bench.standing[Number((event.target as HTMLElement).dataset.seat)]?.boulder, way = arrows[key]
      if (!piece) return
      if (way || /^([rR ]|Enter)$/.test(key)) bench.choose(piece)
      if (way) bench.nudge(piece, ...way)
      else if (/^([rR ]|Enter)$/.test(key)) bench.turn(piece)
      else if (key === 'Delete' || key === 'Backspace') {
        const seat = Number((event.target as HTMLElement).dataset.seat)
        bench.putBack(piece)
        // On to the next one, so that the keyboard keeps its place.
        void this.updateComplete.then(() => this.seats[Math.min(seat, this.seats.length - 1)]?.focus({ preventScroll: true }))
      } else return
    }
    event.preventDefault()
    event.stopPropagation()
  }
  private get seats() { return [...this.renderRoot.querySelectorAll<HTMLButtonElement>('.seat')] }
  private readonly focused = (event: FocusEvent) => {
    const seat = event.target as HTMLElement
    if (seat.matches(':focus-visible')) this.bench?.choose(this.bench.standing[Number(seat.dataset.seat)]?.boulder)
  }
  protected override updated() {
    // Two have traded, and so have their buttons. Stay with the boulder.
    const { bench, seats } = this, focus = this.shadowRoot?.activeElement as HTMLElement | null
    if (!bench?.chosen || !focus?.matches('.seat')) return
    const own = seats[bench.standing.findIndex(q => q.boulder === bench.chosen)]
    if (own && own !== focus) own.focus({ preventScroll: true })
  }

  protected override render() {
    if (!this.layout) return
    const { falls: view, w, h } = this.layout, standing = this.back || this.closed ? [] : this.bench?.standing ?? []
    return html`<canvas aria-hidden="true" style="width:${w}px;height:${h}px" @pointerdown=${this.down} @pointermove=${this.hover}
        @webglcontextlost=${this.lost} @webglcontextrestored=${this.restored}></canvas>
      ${this.failed ? html`<p role="alert">This drawing needs WebGL2, which this browser does not offer. The shelf and the stones still work.</p>` : ''}
      <div role="group" aria-label="Boulders in the falls" @keydown=${this.keys} @focusin=${this.focused}>${standing.map(({ boulder: b, place }, n) => {
        const { at: [x, y, z], by, cut, yaw } = seated(place, b), { X, Y } = outline(b.shape, cut > .5, yaw)
        const a = screen(view, x + by[0] * X[0], y + by[1] * Y[1], z), c = screen(view, x + by[0] * X[1], 0, z)
        return html`<button type="button" class="seat" data-seat=${n} aria-pressed=${b === this.bench?.chosen}
          aria-label="${b.shape}, ${b.material.toLowerCase()}, ${placeNames[place]!}"
          aria-description="Arrow keys move it, R turns it, Delete puts it back."
          style="left:${a.x}px;top:${a.y}px;width:${c.x - a.x}px;height:${c.y - a.y}px"></button>`
      })}</div>`
  }
}
customElements.define('boulder-falls', BoulderFalls)
