import { observeSize } from '@waterfallsim/studio/ui/observe-size'
import { html, LitElement } from 'lit'
import { controls } from '@waterfallsim/studio/scene/settings'
import { valueScale } from '@waterfallsim/studio/scene/value-scale'
import '@waterfallsim/studio/ui/drawn-slider'
import '@waterfallsim/studio/ui/precise-value'
import styles from './styles/height-scale.css'

const [, low, high] = controls.realHeight
/** Every doubling takes the same room. */
const scale = valueScale(low, high, 1, 'log')
/** How far up the scale a height stands, from 0 to 1. */
export const heightAt = (height: number) => scale.to(height)
const marks = [500, 200, 100, 50, 20, 10], fewer = [500, 100, 20]

/** The height the water suggests, as a scale to stand beside the falls. */
export class HeightScale extends LitElement {
  static override styles = styles
  static override properties = { value: { type: Number }, room: { state: true } }
  declare value: number
  /** The length of the scale in pixels, to leave out numbers that would touch. */
  declare private room: number

  constructor() {
    super()
    this.room = 330
    observeSize(this, ([entry]) => {
      if (entry) this.room = entry.contentRect.height
    }, 'drawn-slider')
  }

  protected override render() {
    const { value } = this, position = scale.to(value), text = `${Math.round(value)} m`
    return html`<h3>Height</h3>
      <drawn-slider upright style="--value:${position}" .param=${'realHeight'} label="Height" .value=${value} .text=${text} .scale=${scale} .at=${(_: number, down: number) => 1 - down}>
        ${(this.room < 120 ? fewer : marks).map(mark => html`<b style="--mark:${scale.to(mark)}" ?data-under=${Math.abs(scale.to(mark) - position) * this.room < 24}>${mark}</b>`)}
        <p slot="value"><precise-value .param=${'realHeight'} label="Height" .value=${value} .text=${text}></precise-value></p>
      </drawn-slider>`
  }
}
customElements.define('height-scale', HeightScale)
