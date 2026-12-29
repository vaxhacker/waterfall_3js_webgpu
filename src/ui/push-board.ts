import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, LitElement, nothing, type PropertyValues } from 'lit'
import { patternLimit, type PatternPush, readPattern, writePattern } from '@waterfallsim/studio/scene/surge-pattern'
import { type LipLine, placeOnLip } from '@waterfallsim/studio/scene/surge-view'
import { emit } from '@waterfallsim/studio/ui/events'
import { arrowStep, PressDrag } from '@waterfallsim/studio/ui/press-drag'
import { asTheyFall, freeMoment, joinPattern, whole } from '@waterfallsim/studio/ui/push-pattern'
import styles from './styles/push-board.css'

const between = (low: number, value: number, high: number) => Math.max(low, Math.min(high, value))

/** Pushes that come round again and again, hung over the lip in time. They
 * sink with the clock of the falls, go over the lip and start again at the
 * top. Tap to place one, drag it to move it, tap it to take it away. Call
 * `follow` with every picture of the falls.
 * @fires tune with the new pattern */
export class PushBoard extends LitElement {
  static override styles = styles
  static override properties = {
    pattern: {}, round: { type: Number }, line: { attribute: false }, room: { type: Number }, width: { type: Number }, readTurn: { attribute: false }, full: { state: true },
  }
  /** As surge-pattern.ts writes it. */
  declare pattern: string
  /** Seconds on screen from the top to the lip, as the falls keep them. */
  declare round: number
  declare line: LipLine
  /** How wide the picture is, in pixels. */
  declare room: number
  /** Half of a push, on the same scale as the places on the lip. */
  declare width: number
  /** How many rounds the falls have made. */
  declare readTurn?: (() => number) | undefined
  /** A tap found no room for another. */
  declare private full: boolean
  /** As the scene has them, in the order they were placed, so that each keeps its element. */
  private laid: PatternPush[] = []
  /** The same ones at the moments the falls bring them. */
  private pushes: PatternPush[] = []
  private readonly gesture = new PressDrag()

  constructor() {
    super()
    this.pattern = ''
    this.round = 6
    this.room = 0
    this.full = false
  }
  private get turn() { return this.readTurn?.() ?? 0 }
  /** The strip over the lip, with room for a push at either end. One round
   * fits into its height. */
  private get strip() {
    const { line, width, room } = this, ends = [line(-1).x, line(1).x], span = between(18, Math.abs(line(width).x - line(-width).x), 130)
    const left = between(0, Math.min(...ends) - span / 2, room - 40)
    return { left, span, width: between(left + 40, Math.max(...ends) + span / 2, room) - left, height: line(0).y - 6 }
  }
  private lay(pushes: PatternPush[]) {
    this.laid = pushes
    this.pushes = asTheyFall(pushes, this.round)
  }
  private change(pushes: PatternPush[]) {
    this.lay(whole(pushes))
    this.full = false
    emit(this, 'tune', { surgePattern: writePattern(this.laid) })
  }
  /** Give push i a new place and moment, or the nearest one with room. */
  private put(i: number, across: number, moment: number) {
    const next = whole(this.pushes), others = next.filter((_, n) => n !== i), at = between(-100, Math.round(across), 100)
    const free = i < patternLimit ? freeMoment(others, at, moment, this.round) : undefined
    this.full = free === undefined
    if (free === undefined) return false
    next[i] = { across: at, moment: free }
    if (writePattern(next) !== this.pattern) this.change(next)
    return true
  }
  /** A push sent from the falls comes round again too, if there is room. */
  join(across: number) {
    const next = joinPattern(this.pushes, across, this.turn, this.round)
    if (next) this.change(next)
    return !!next
  }
  private take(i: number) {
    this.change(this.pushes.filter((_, n) => n !== i))
    this.renderRoot.querySelector<HTMLElement>('.field')?.focus({ preventScroll: true })
  }
  private readonly start = (event: PointerEvent) => {
    const { height } = this.strip, box = this.getBoundingClientRect(), buttons = [...this.renderRoot.querySelectorAll('.push')]
    const found = buttons.findIndex(button => event.composedPath().includes(button)), i = found < 0 ? this.pushes.length : found
    if (found < 0 && (event.button || !event.isPrimary || !this.put(i, 100 * placeOnLip(this.line, event.clientX - box.left), 100 * (this.turn + (box.top + height - event.clientY) / height)))) return
    const from = this.pushes[i]
    if (!from) return
    const { x } = this.line(from.across / 100)
    this.gesture.start(event, {
      press: () => { if (found >= 0) this.take(i) },
      move: (across, down) => { this.put(i, 100 * placeOnLip(this.line, x + across), from.moment - 100 * down / height) },
    })
  }
  private readonly key = (event: KeyboardEvent, i: number) => {
    const step = arrowStep(event), push = this.pushes[i]
    if (!push) return
    // A quarter of a second at a time, as near as percents come.
    if (step) this.put(i, push.across + 5 * step[0], push.moment + Math.sign(step[1]) * Math.max(Math.abs(step[1]), Math.round(25 / this.round)))
    else if (event.key === 'Delete' || event.key === 'Backspace') this.take(i)
    else return
    event.preventDefault()
    event.stopPropagation()
  }
  /** The keyboard places one in the middle, half a round ahead. */
  private readonly add = (event: MouseEvent) => {
    if (!event.detail) this.put(this.pushes.length, 0, 100 * this.turn + 50)
  }
  follow() {
    const { turn, strip: { height } } = this
    this.renderRoot.querySelectorAll<HTMLElement>('.push').forEach((button, i) => {
      const ahead = (this.pushes[i]?.moment ?? 0) / 100 - turn
      button.style.translate = `-50% ${(height * (1 - ahead + Math.floor(ahead))).toFixed(1)}px`
    })
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    const others = changed.has('pattern') && writePattern(this.laid) !== this.pattern
    if (others) this.full = false
    if (others || changed.has('round')) this.lay(others ? readPattern(this.pattern) : this.laid)
  }
  protected override updated() { this.follow() }
  protected override render() {
    const { pushes, round, full } = this, { left, span, width, height } = this.strip
    const words = full ? 'There is no room for more' : pushes.length ? '' : 'Tap here to place a push'
    return html`<div style="left:${left.toFixed(1)}px;width:${width.toFixed(1)}px;height:${height.toFixed(1)}px"
      @pointerdown=${this.start} @pointermove=${this.gesture.move} @pointerup=${this.gesture.end} @pointercancel=${this.gesture.cancel}>
      <button class="field" type="button" aria-label="Place a push" aria-description="Pushes placed here come round again and again, up to eight." @click=${this.add}></button>
      ${pushes.map(({ across: place, moment }, i) => html`<button class="push" type="button" style="left:${(this.line(place / 100).x - left).toFixed(1)}px;width:${span.toFixed(1)}px"
        aria-label=${`Push ${i + 1}, ${place ? `${Math.abs(place)}% ${place < 0 ? 'left' : 'right'}` : 'middle'}, ${(moment * round / 100).toFixed(1)} seconds`}
        aria-description="The arrow keys move it. Delete takes it away." @keydown=${inputDispatcher.focused((event: KeyboardEvent) => this.key(event, i))}
        @click=${(event: MouseEvent) => { if (!event.detail) this.take(i) }}></button>`)}
      ${words ? html`<p role=${full ? 'status' : nothing}>${words}</p>` : nothing}
    </div>`
  }
}
customElements.define('push-board', PushBoard)
