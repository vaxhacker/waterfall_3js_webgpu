import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, LitElement, type PropertyValues } from 'lit'
import type { BoulderShape } from '@waterfallsim/studio/scene/boulder-shapes'
import { rockMaterialNames, type Boulder, type RockMaterial } from '@waterfallsim/studio/scene/placed-rocks'
import type { StoneWater } from '@waterfallsim/studio/scene/rock-view'
import { BoulderBench, type Point } from '@waterfallsim/studio/ui/boulder-bench'
import { BoulderPainter, outline, type CliffLook } from '@waterfallsim/studio/ui/boulder-painter'
import { placeNames } from '@waterfallsim/studio/ui/boulder-poses'
import { screen, type BoulderLayout } from '@waterfallsim/studio/ui/boulder-view'
import { emit } from '@waterfallsim/studio/ui/events'
import { eachFrame } from '@waterfallsim/studio/ui/each-frame'
import { stoneWord, wordFeet, wordRatio } from '@waterfallsim/studio/ui/stone-word'
import styles from './styles/boulder-falls.css'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'

export interface RocksChange { rocks: string }
/** What there is to say about the pile. */
export interface BoulderStatus {
  count: number
  /** The chosen boulder, and how many stand in the places before its own. */
  chosen?: Boulder & { before: number }
  material: RockMaterial
  /** A boulder from the falls is over the ledge and leaves them if let go. */
  returning: boolean
  cancelling?: boolean
  replacing?: BoulderShape | undefined
}

const arrows: Partial<Record<string, readonly [number, number]>> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }

/** The falls, the pool and the ledge below them. Boulders are dragged from
 * place to place here, and every one is also a button for the keyboard.
 * @fires rocks-change with the pile as text, also while the hand still holds a boulder
 * @fires boulder-status when there is something else to say
 * @fires stones-drawn with a picture of each stone, by its name
 * @fires falls-drawn once the first picture is complete, or cannot be drawn */
export class BoulderFalls extends LitElement {
  static override styles = styles
  static override properties = {
    layout: { attribute: false }, rocks: {}, cliffs: { attribute: false }, water: { attribute: false }, flowing: { type: Boolean },
    closed: { type: Boolean }, running: { type: Boolean }, preview: { type: Boolean }, failed: { state: true },
  }
  declare layout: BoulderLayout
  /** The pile as it is saved. */
  declare rocks: string
  declare cliffs: CliffLook
  declare water?: readonly StoneWater[] | undefined
  declare flowing: boolean
  /** This scene takes no boulders. */
  declare closed: boolean
  declare running: boolean
  declare preview: boolean
  declare private failed: boolean

  private bench: BoulderBench | undefined
  private painter: BoulderPainter | undefined
  /** The size and place of the word when it was painted, and where it stands now. */
  private worded = ''
  private wording = ''
  /** Nothing is drawn yet. */
  private fresh = true
  private complete = false
  /** The pointer that is followed. */
  private pointer: number | undefined
  private stopKeys?: () => void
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
    this.flowing = true
    this.closed = this.running = this.preview = this.failed = false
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
    if (!bench) return { count: 0, material: 'Slate', returning: false }
    const { chosen, count, material, returning, cancelling, replacing } = bench, place = chosen ? bench.place(chosen) : -1
    const at = chosen && place >= 0 ? { shape: chosen.shape, material: chosen.material, turn: chosen.turn, before: bench.standing.filter(q => q.place < place).length } : undefined
    return { count, material, returning, cancelling, replacing, ...at ? { chosen: at } : {} }
  }
  /** Picks up a new boulder from the shelf, or puts it in the next free place if the pointer never moves. */
  fetch(event: PointerEvent, shape: BoulderShape) {
    if (this.pointer === undefined && !this.closed) this.begin(event, shape)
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

  protected override willUpdate(changed: PropertyValues<this>) {
    if (!this.layout) return
    this.bench ??= new BoulderBench(this.layout, {
      changed: () => {
        const rocks = this.bench!.text
        if (rocks !== this.rocks) this.sent.add(rocks)
        emit<RocksChange>(this, 'rocks-change', { rocks })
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
    if (this.pointer !== undefined && this.closed) {
      this.drop(false)
      this.sent.clear()
      bench.load(this.rocks)
    }
    if (['layout', 'rocks', 'cliffs', 'closed', 'water', 'flowing'].some(key => changed.has(key as keyof BoulderFalls))) this.awake = Math.max(this.awake, .6)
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
    // It may never come back, and the scene is waiting for its turn.
    if (!this.released) this.finish()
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
    if (!this.painter) {
      this.painter = new BoulderPainter(canvas)
      this.loser = canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context') ?? null
      this.worded = this.wording = ''
      this.fresh = true
    }
    const { painter, fresh } = this
    if (!painter.ready) {
      // Look again in the next frame, also while nothing moves.
      this.awake = Math.max(this.awake, .6)
      return
    }
    if (fresh) emit(this, 'stones-drawn', new Map(rockMaterialNames.map(name => [name, painter.chip(name, 44)])))
    this.fresh = false
    painter.resize(layout.w, layout.h, bench.view)
    painter.ledge = bench.ledge
    const { word: w, falls: { across, brink } } = layout, high = w * wordRatio, worded = `${w} ${across} ${brink} ${painter.view.dpr}`
    if (this.worded && worded !== this.wording) {
      painter.setWord(undefined, [across - w / 2, brink + 4 - high * wordFeet, w, high])
      this.wording = worded
    }
    // One frame later, so that opening the window is not one long wait.
    if (!fresh && worded !== this.worded) {
      const picture = stoneWord(w, painter.view.dpr)
      if (picture) {
        painter.setWord(picture, [across - w / 2, brink + 4 - high * wordFeet, w, high])
        this.worded = worded
      } else this.awake = Math.max(this.awake, .6)
    }
    const water = this.water && bench.text !== this.rocks ? [] : this.water
    painter.draw(bench.now, { ...bench.picture(this.closed), cliffs: this.cliffs, water, flowing: this.flowing })
    if (this.worded) this.finish()
    canvas.style.transform = bench.shake ? `translateY(${bench.shake.toFixed(2)}px)` : ''
  }
  private finish() {
    if (this.complete) return
    this.complete = true
    emit(this, 'falls-drawn', undefined)
  }
  private tick() {
    const { bench } = this, now = performance.now(), dt = this.last ? Math.min(.034, (now - this.last) / 1000) : 1 / 60
    if (!bench) return
    this.last = now
    bench.calm = this.reduced.matches
    bench.frame(dt)
    try {
      this.paint()
    } catch (error) {
      // Lost on the way. It is all drawn again when it comes back.
      if (this.renderRoot.querySelector('canvas')?.getContext('webgl2')?.isContextLost()) return
      console.error(error)
      this.failed = true
      this.finish()
    }
    if (bench.holding) this.awake = 1.2
    else if (this.awake > 0 && bench.resting) {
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
  private begin(event: PointerEvent, shape?: BoulderShape) {
    this.pointer = event.pointerId
    this.bench?.down(this.point(event), event.pointerType === 'touch', shape)
    this.stopKeys = inputDispatcher.register('drag', e => {
      if (e.key !== 'Escape' || !this.bench?.holding) return
      e.preventDefault()
      e.stopPropagation()
      this.drop(true)
    })
    for (const [name, run] of this.following) addEventListener(name, run as EventListener, true)
    this.wake()
  }
  private readonly following = [
    ['pointermove', (e: PointerEvent) => this.move(e)], ['pointerup', (e: PointerEvent) => this.up(e)],
    ['pointercancel', (e: PointerEvent) => { if (e.pointerId === this.pointer) this.drop(true) }],
    ['blur', (e: Event) => { if (e.target === window) this.drop(true) }],
  ] as const
  /** Forgets the pointer. With `back` a boulder in the hand returns to where it was. */
  private drop(back: boolean) {
    if (this.pointer === undefined) return
    this.pointer = undefined
    this.stopKeys?.()
    for (const [name, run] of this.following) removeEventListener(name, run as EventListener, true)
    this.toggleAttribute('held', false)
    if (back) this.bench?.cancel()
  }
  private readonly down = (event: PointerEvent) => {
    const { bench } = this
    if (bench && !event.button && this.pointer === undefined && !this.closed && this.point(event).y <= bench.view.floor) this.begin(event)
  }
  /** A finger on a boulder moves it. Anywhere else it scrolls the page. */
  private readonly touched = (event: TouchEvent) => {
    if (this.bench?.touched) event.preventDefault()
  }
  private readonly hover = (event: PointerEvent) => {
    const { bench } = this
    if (this.pointer === undefined && bench) this.toggleAttribute('over', !this.closed && !!bench.hit(this.point(event), 5))
  }
  private move(event: PointerEvent) {
    const { bench } = this
    if (!bench || event.pointerId !== this.pointer) return
    bench.move(this.point(event))
    if (bench.holding) this.toggleAttribute('held', true)
    this.wake()
  }
  private up(event: PointerEvent) {
    const { bench } = this
    if (!bench || event.pointerId !== this.pointer) return
    this.drop(false)
    bench.move(this.point(event))
    const shape = bench.up()
    if (shape) emit(this, 'shape-tap', shape)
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
    const { falls: view, w, h } = this.layout, { bench } = this, standing = this.closed ? [] : bench?.standing ?? []
    return html`<canvas aria-hidden="true" style="width:${w}px;height:${h}px" @pointerdown=${this.down} @pointermove=${this.hover}
        @touchstart=${this.touched} @webglcontextlost=${this.lost} @webglcontextrestored=${this.restored}></canvas>
      ${this.failed ? html`<p role="alert">This drawing needs WebGL2, which this browser does not offer. The shelf and the stones still work.</p>` : ''}
      <div role="group" aria-label="Boulders in the falls" @keydown=${inputDispatcher.focused(this.keys)} @focusin=${this.focused}>${standing.map(({ boulder: b, place }, n) => {
        const { at: [x, y, z], by, cut, yaw } = bench!.seated(place), { X, Y } = outline(b.shape, cut > .5, yaw)
        const a = screen(view, x + by[0] * X[0], y + by[1] * Y[1], z), c = screen(view, x + by[0] * X[1], 0, z)
        return html`<button type="button" class="seat" data-seat=${n} aria-pressed=${b === bench?.chosen}
          aria-label="${b.shape}, ${b.material.toLowerCase()}, ${placeNames[place]!}"
          aria-description="Arrow keys move it, R turns it, Delete puts it back."
          style="left:${a.x}px;top:${a.y}px;width:${c.x - a.x}px;height:${c.y - a.y}px"></button>`
      })}</div>`
  }
}
customElements.define('boulder-falls', BoulderFalls)
