/**
 * The circle of colors and notes in Synesthesia. It lights the color that the
 * line is on. `show` is called for every picture and touches only two nodes.
 */
import { html, LitElement, svg } from 'lit'
import { gray, hueOf, spokeOf, strengthOf, wheels, type SweepWheel, type Tone } from '../sim/color-sweep'
import { shapeOf, type Shape } from './color-shapes'
import styles from './styles/note-wheel.css'

// Red stands at the top, where a clock starts.
const point = (hue: number, r: number) => {
  const turn = (hue - 25 - 90) * Math.PI / 180
  return `${(r * Math.cos(turn)).toFixed(2)} ${(r * Math.sin(turn)).toFixed(2)}`
}
const slice = (from: number, to: number) => `M${point(from, 92)}A92 92 0 ${to - from > 180 ? 1 : 0} 1 ${point(to, 92)}L${point(to, 41)}A41 41 0 ${to - from > 180 ? 1 : 0} 0 ${point(from, 41)}Z`
const forms: Record<Shape, string> = {
  triangle: 'M0-21 21 15H-21Z', square: 'M-17-17H17V17H-17Z', circle: 'M-19 0a19 19 0 1 0 38 0a19 19 0 1 0-38 0', line: 'M-20-4H20V4H-20Z',
}

export class NoteWheel extends LitElement {
  static override styles = styles
  static override properties = { wheel: {}, names: { attribute: false }, small: { type: Boolean, reflect: true } }
  declare wheel: SweepWheel
  /** The name of a note, from its half steps above the root. */
  declare names?: ((steps: number) => string) | undefined
  /** A sample for a button: the colors alone. */
  declare small: boolean
  private lit = ''

  constructor() {
    super()
    this.wheel = 'Rainbow'
    this.small = false
  }
  protected override updated() { this.lit = '' }

  /** The color under the line now, or nothing while the picture is dark. */
  show(tone: Tone | undefined) {
    const heart = this.renderRoot.querySelector<SVGPathElement>('#heart')
    if (!heart) return
    heart.style.fill = tone ? `oklab(${tone.l} ${tone.a} ${tone.b})` : ''
    heart.setAttribute('d', forms[tone ? shapeOf(tone) : 'line'])
    const needle = this.renderRoot.querySelector<SVGElement>('#needle')!
    const colored = !!tone && strengthOf(tone) >= gray
    needle.style.opacity = colored ? '1' : '0'
    if (colored) needle.style.transform = `rotate(${hueOf(tone) - 25}deg)`
    const name = tone && spokeOf(this.wheel, tone)?.name || ''
    if (name === this.lit) return
    this.lit = name
    for (const slice of this.renderRoot.querySelectorAll<SVGElement>('[data-color]')) slice.toggleAttribute('data-lit', slice.dataset.color === name)
  }

  protected override render() {
    const list = [...wheels[this.wheel].spokes].sort((a, b) => a.hue - b.hue)
    const slices = list.map((spoke, i) => {
      const before = list.at(i - 1)!, after = list[(i + 1) % list.length]!
      const from = spoke.hue - ((spoke.hue - before.hue + 360) % 360) / 2, to = spoke.hue + ((after.hue - spoke.hue + 360) % 360) / 2
      const [x = '0', y = '0'] = point((from + to) / 2, 67).split(' '), light = spoke.hue > 60 && spoke.hue < 120 ? .82 : .62
      return svg`<g data-color=${spoke.name}><path d=${slice(from, to)} fill=${`oklch(${light} .17 ${spoke.hue})`}></path>
        ${this.small ? '' : svg`<text x=${x} y=${y}>${this.names?.(spoke.note) ?? ''}</text>`}</g>`
    })
    const label = list.map(({ name, note }) => `${name} ${this.names?.(note) ?? ''}`).join(', ')
    return html`<svg viewBox="-100 -100 200 200" role=${this.small ? 'presentation' : 'img'} aria-label=${this.small ? '' : `${this.wheel}. ${label}`}>
      ${slices}
      ${this.small ? '' : svg`<path id="needle" d="M-6-99H6L0-84Z"></path><path id="heart"></path>`}
    </svg>`
  }
}
customElements.define('note-wheel', NoteWheel)
