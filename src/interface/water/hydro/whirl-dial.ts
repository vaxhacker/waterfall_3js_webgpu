import { html, LitElement, nothing, svg } from 'lit'
import { emit } from '../../controls/events'
import '../../controls/drag-target'
import type { Pull } from '../../controls/drag-target'
import styles from './whirl-dial.css'

const most = 10, half = 150
/** Degrees from the top, clockwise. Slow whirlpools have more room than fast ones. */
export const spinAngle = (speed: number) => Math.sign(speed) * half * Math.sqrt(Math.min(1, Math.abs(speed) / most))
export const spinSpeed = (angle: number) => Math.sign(angle) * most * Math.min(1, Math.abs(angle) / half) ** 2
const point = (angle: number, radius: number) => {
  const turn = angle * Math.PI / 180
  return [radius * Math.sin(turn), -radius * Math.cos(turn)] as const
}
const spot = (angle: number, radius: number) => point(angle, radius).map((n) => n.toFixed(1)).join(' ')
const arc = (from: number, to: number, radius: number) =>
  `M${spot(from, radius)}A${radius} ${radius} 0 ${Number(Math.abs(to - from) > 180)} ${Number(to > from)} ${spot(to, radius)}`

export type DialPart = 'place' | 'ring' | 'spin' | 'pull'
/** What a hand on the dial asks for. `held` is there from the first movement to the last. */
export interface DialPull { part: DialPart, across: number, down: number, value: number }

/** A whirlpool on a chart, to take hold of: its middle, the ring where it is
 * fastest, how fast it turns and how hard it pulls. The middle stands where the
 * element does. The window has a slider for each of the four.
 * @fires dial-held when a hand takes a part, and with nothing when it lets go
 * @fires dial with the part, how far the hand went and the new value */
export class WhirlDial extends LitElement {
  static override styles = styles
  static override properties = {
    ring: { type: Number }, speed: { type: Number }, pull: { type: Number }, texts: { attribute: false }, mirrored: { type: Boolean }, room: { type: Number }, held: { state: true },
  }
  /** Pixels from the middle to the ring. */
  declare ring: number
  declare speed: number
  declare pull: number
  /** What stands beside the ring, the turn and the pull. */
  declare texts: { ring: string, spin: string, pull: string }
  /** The pull comes from the right. */
  declare mirrored: boolean
  /** Pixels from the middle to the edge of the picture on that side. */
  declare room: number
  declare private held: DialPart | undefined
  private start = { ring: 0, angle: 0, pull: 0 }

  constructor() {
    super()
    this.ring = this.speed = this.pull = 0
    this.mirrored = false
    this.room = 200
    this.texts = { ring: '', spin: '', pull: '' }
  }
  private get outer() { return Math.max(34, this.ring) + 24 }
  /** Pixels for each metre a second of pull, so that the strongest still ends in the picture. */
  private get reach() { return Math.max(6, Math.min(21, (this.room - this.outer - 31) / 4)) }

  private take(part: DialPart) {
    this.start = { ring: this.ring, angle: spinAngle(this.speed), pull: this.pull }
    this.held = part
    emit(this, 'dial-held', part)
  }
  private readonly drop = () => {
    this.held = undefined
    emit(this, 'dial-held', undefined)
  }
  private readonly move = ({ detail: { across, up } }: CustomEvent<Pull>) => {
    const part = this.held, { start } = this
    if (!part) return
    let value = 0
    if (part === 'ring') value = Math.max(0, start.ring + (across - up) * Math.SQRT1_2)
    else if (part === 'pull') value = Math.max(0, start.pull + (this.mirrored ? across : -across) / this.reach)
    else if (part === 'spin') {
      const [x, y] = point(start.angle, this.outer), angle = Math.atan2(x + across, -(y - up)) * 180 / Math.PI
      // Past the bottom it stays at the end it came from.
      value = spinSpeed(Math.abs(angle) > 90 && Math.abs(start.angle) > 60 && Math.sign(angle) !== Math.sign(start.angle) ? Math.sign(start.angle) * half : angle)
    }
    emit<DialPull>(this, 'dial', { part, across, down: -up, value })
  }
  private target(part: DialPart, [x, y]: readonly [number, number], size = 44) {
    return html`<drag-target quiet class=${part} style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;--size:${size.toFixed(0)}px"
      @pull-start=${() => this.take(part)} @pull=${this.move} @pull-end=${this.drop}></drag-target>`
  }
  protected override render() {
    const { ring, speed, pull, outer, texts, mirrored, held } = this, angle = spinAngle(speed), way = Math.sign(angle) || 1
    const knob = Math.max(ring, 26), tail = outer + 17 + this.reach * pull, beside = this.room - tail > 72, side = mirrored ? 1 : -1
    const end = angle + way * 7, sign = (at: number) => (side * at).toFixed(1)
    const label = (part: DialPart, text: string, x: number, y: number, anchor = 'start') => svg`<text ?data-held=${held === part} x=${x.toFixed(1)} y=${y.toFixed(1)} text-anchor=${anchor}>${text}</text>`
    const [sx, sy] = point(end, outer + 13), [kx, ky] = point(135, knob)
    const circle = `M0 ${(-ring).toFixed(1)}A${ring} ${ring} 0 1 1 0 ${ring.toFixed(1)}A${ring} ${ring} 0 1 1 0 ${(-ring).toFixed(1)}`
    const turn = arc(0, Math.abs(angle) < .5 ? way * .5 : angle, outer), inward = `M${sign(tail)} 0H${sign(outer + 12)}`
    return html`<svg aria-hidden="true">
        <path class="halo" d="${circle}${turn}${inward}M-9 0H9M0 -9V9"/>
        <path class="round" d=${circle}/>
        <path class="track" d=${arc(-half, half, outer)}/><path class="track" d="M0 ${-outer - 5}V${-outer + 5}"/>
        <path class="turn" d=${turn}/>
        <path class="head" d="M-7 -7L6 0L-7 7Z" transform="translate(${spot(angle, outer)}) rotate(${(angle + (way < 0 ? 180 : 0)).toFixed(1)})"/>
        <path class="line" d=${inward}/><path class="head" d="M-7 -6L5 0L-7 6Z" transform="translate(${sign(outer + 12)} 0) rotate(${mirrored ? 180 : 0})"/>
        <circle class="knob" cx=${sign(tail)} r="4.500"></circle>
        ${ring < 26 ? svg`<path class="line" d="M${spot(135, ring)}L${spot(135, knob)}"/>` : nothing}
        <circle class="knob" cx=${kx.toFixed(1)} cy=${ky.toFixed(1)} r="6"></circle>
        <path class="cross" d="M-9 0H9M0 -9V9"/>
        ${label('ring', texts.ring, kx + 11, ky + 13)}
        ${label('spin', texts.spin, sx, sy + 4, Math.abs(end) < 14 || Math.abs(end) > 166 ? 'middle' : end < 0 ? 'end' : 'start')}
        ${label('pull', texts.pull, side * (beside ? tail + 9 : outer + 12), beside ? 4 : -12, mirrored ? 'start' : 'end')}
      </svg>
      ${this.target('place', [0, 0], Math.max(44, Math.min(150, 1.3 * ring)))}
      ${this.target('pull', [side * tail, 0])}
      ${this.target('ring', [kx, ky])}
      ${this.target('spin', point(angle, outer))}`
  }
}
customElements.define('whirl-dial', WhirlDial)
