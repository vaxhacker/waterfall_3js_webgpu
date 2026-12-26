import { html, LitElement, nothing } from 'lit'
import { logarithmicDial } from '../../simulation/settings/dials'
import { controls, defaults, type Parameter } from '../../simulation/settings/settings'
import { settingScale } from '../../simulation/settings/value-scale'
import { advice } from './advice'
import { emit } from '../controls/events'
import { displayValue } from './parameter-help'
import { PressDrag } from '../controls/press-drag'
import styles from './setting-face.css'

export interface Face {
  width: number
  height: number
  /** Place of the value along its travel, from zero to one. */
  share: number
  value: number
}
export type PaintFace = (pen: CanvasRenderingContext2D, face: Face) => void

/** One numeric setting as a drawing: a knob, a curve, a row of bars. `paint`
 * draws it and this element does the rest: drag with Shift for fine steps,
 * arrow keys, double-click for the default, and a press that only picks the
 * setting, so its owner can show what is connected to it.
 *
 * @fires tune with the new value
 * @fires pick-setting on a press
 * @fires use-setting when a drag or a key starts to change it */
export class SettingFace extends LitElement {
  static override styles = styles
  static override properties = {
    param: {}, label: {}, value: { type: Number }, base: { type: Number }, text: {}, paint: { attribute: false },
    axis: {}, hint: {}, picked: { type: Boolean, reflect: true }, round: { type: Boolean, reflect: true },
  }
  declare param: Parameter
  declare label: string
  /** The value in play, with everything connected to it. */
  declare value: number
  /** The stored value. A drag starts here. */
  declare base: number
  declare text: string
  declare paint: PaintFace
  /** The direction of the drag that raises the value: `x` to the right. */
  declare axis: 'x' | 'y'
  /** Says what it does here, in place of the setting's own advice. */
  declare hint?: string | undefined
  declare picked: boolean
  declare round: boolean
  private readonly gesture = new PressDrag()
  /** When a finger last tapped. */
  private tapped = -Infinity
  private readonly resize = new ResizeObserver(() => this.draw())

  constructor() {
    super()
    this.axis = 'y'
    this.picked = this.round = false
  }
  override connectedCallback() {
    super.connectedCallback()
    this.resize.observe(this)
  }
  override disconnectedCallback() {
    this.resize.disconnect()
    super.disconnectedCallback()
  }
  protected override updated() {
    this.draw()
  }
  private draw() {
    const canvas = this.renderRoot.querySelector('canvas'), width = this.clientWidth, height = this.clientHeight
    const pen = canvas?.getContext('2d')
    if (!canvas || !pen || !width || !height) return
    const density = Math.min(2, Math.max(1, devicePixelRatio))
    const across = Math.round(width * density), down = Math.round(height * density)
    if (canvas.width !== across) canvas.width = across
    if (canvas.height !== down) canvas.height = down
    pen.setTransform(density, 0, 0, density, 0, 0)
    pen.clearRect(0, 0, width, height)
    pen.save()
    this.paint(pen, { width, height, share: settingScale(this.param).to(this.value), value: this.value })
    pen.restore()
  }
  private set(value: number) {
    if (value !== this.base) emit(this, 'tune', { [this.param]: value })
  }
  private readonly start = (event: PointerEvent) => {
    const [, min, , step] = controls[this.param], scale = settingScale(this.param), from = scale.to(this.base)
    const reach = event.pointerType === 'touch' ? 121 : 150
    let along: 'x' | 'y' | undefined
    this.gesture.start(event, {
      press: () => {
        emit(this, 'pick-setting', this.param)
        // Preventing touchstart also takes the double-click away from a finger.
        if (event.pointerType === 'mouse') return
        const twice = event.timeStamp - this.tapped < 400
        this.tapped = twice ? -Infinity : event.timeStamp
        if (twice) this.set(defaults[this.param])
      },
      begin: () => {
        this.tapped = -Infinity
        emit(this, 'use-setting', this.param)
      },
      move: (across, down) => {
        // Either direction works. The first movement decides.
        const x = Math.abs(across), y = Math.abs(down)
        if (!along && x + y > 2) along = this.axis === 'x' ? (x >= y * .66 ? 'x' : 'y') : y >= x * .66 ? 'y' : 'x'
        const value = scale.from(from + (along === 'x' ? across : -down) / reach)
        this.set(scale.round(min + Math.round((value - min) / step) * step))
      },
    })
  }
  override focus(options?: FocusOptions) {
    this.renderRoot.querySelector('input')?.focus(options)
  }
  protected override render() {
    const { param } = this, [, min, max, step] = controls[param], log = logarithmicDial(param), scale = settingScale(param)
    const help = this.hint ?? advice[param]
    return html`<canvas aria-hidden="true"></canvas><input type="range" data-setting=${param}
      min=${log ? 0 : min} max=${log ? 1000 : max} step=${log ? 1 : step}
      .value=${String(log ? Math.round(scale.to(this.base) * 1000) : this.base)}
      aria-label=${this.label} aria-valuetext=${this.text || displayValue(param, this.value)}
      aria-orientation=${this.axis === 'x' ? 'horizontal' : 'vertical'}
      aria-description=${`${help} Drag, or use the arrow keys. Hold Shift for fine changes. Double-click to reset. Press to see what moves it.`}
      data-tip=${help ?? nothing}
      @input=${(e: Event) => {
        const at = (e.currentTarget as HTMLInputElement).valueAsNumber
        emit(this, 'use-setting', param)
        this.set(scale.round(log ? scale.from(at / 1000) : at))
      }}
      @dblclick=${() => this.set(defaults[param])}
      @touchstart=${(e: TouchEvent) => e.preventDefault()} @pointerdown=${this.start} @pointermove=${this.gesture.move} @pointerup=${this.gesture.end}
      @pointercancel=${this.gesture.cancel} @lostpointercapture=${this.gesture.cancel}>`
  }
}
customElements.define('setting-face', SettingFace)
