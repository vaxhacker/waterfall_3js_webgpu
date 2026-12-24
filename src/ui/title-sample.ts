import { html, LitElement, type PropertyValues } from 'lit'
import { sheet } from './titles/brushes'
import { TitlePress } from './titles/press'
import type { StyleId } from './titles/style-list'
import { titleStyles } from './titles/styles'
import styles from './styles/title-sample.css'

/** Letters for a picture this small. The painter is the one that viewers see. */
const zoom = 1.75

/** A fall at night, dark enough to show what a style brings by itself. */
const backdrop = (width: number, height: number) => sheet(width, height, paper => {
  const wash = (x0: number, y0: number, x1: number, y1: number, ...colors: string[]) => {
    const light = paper.createLinearGradient(x0 * width, y0 * height, x1 * width, y1 * height)
    for (const [i, color] of colors.entries()) light.addColorStop(i / (colors.length - 1), color)
    return light
  }
  const land = (color: string | CanvasGradient, ...points: [number, number][]) => {
    paper.fillStyle = color
    paper.beginPath()
    for (const [x, y] of points) paper.lineTo(x * width, y * height)
    paper.fill()
  }
  paper.fillStyle = wash(0, 0, 0, 1, '#0d2233', '#1d4254', '#12303a')
  paper.fillRect(0, 0, width, height)
  land(wash(0, 0.2, 0, 0.8, '#16323a', '#0a1a1f'), [0, 0.24], [0.2, 0.2], [0.36, 0.3], [0.64, 0.27], [0.82, 0.16], [1, 0.22], [1, 0.8], [0, 0.8])
  land(wash(0, 0.28, 0, 0.8, '#5f8d98', '#3b6974', '#6f9ea7'), [0.4, 0.29], [0.6, 0.28], [0.63, 0.8], [0.38, 0.8])
  land('#0b1d22', [0, 0.36], [0.2, 0.42], [0.34, 0.74], [0.3, 1], [0, 1])
  land('#091a1f', [1, 0.34], [0.82, 0.44], [0.68, 0.72], [0.74, 1], [1, 1])
  paper.fillStyle = wash(0, 0.78, 0, 1, '#24606b', '#0f343d')
  paper.fillRect(0.29 * width, 0.78 * height, 0.46 * width, 0.22 * height)
})
let night: HTMLCanvasElement | undefined

/** One style as it will look, over a dark picture. It stands still, and plays
 * its entrance when a pointer comes by. */
export class TitleSample extends LitElement {
  static override properties = { kind: {}, scene: {}, still: { type: Boolean } }
  static override styles = styles
  declare kind: StyleId
  /** The name to show. */
  declare scene: string
  /** Never move, as in the Apps menu. */
  declare still: boolean
  private readonly press = new TitlePress()
  private readonly resized = new ResizeObserver(() => this.draw(Infinity))
  private frame = 0

  constructor() {
    super()
    this.kind = 'kingdom'
    this.scene = ''
    this.still = false
    this.addEventListener('pointerenter', this.play)
  }
  override connectedCallback() {
    super.connectedCallback()
    this.resized.observe(this)
  }
  override disconnectedCallback() {
    this.resized.disconnect()
    cancelAnimationFrame(this.frame)
    super.disconnectedCallback()
  }
  protected override render() {
    return html`<canvas aria-hidden="true"></canvas>`
  }
  protected override updated(changed: PropertyValues<this>) {
    if (changed.has('kind') || changed.has('scene')) this.draw(Infinity)
  }
  private readonly play = () => {
    if (this.still || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const from = performance.now(), { enter } = titleStyles[this.kind]
    const step = () => {
      const age = (performance.now() - from) / 1000
      this.draw(age)
      if (age < enter) this.frame = requestAnimationFrame(step)
    }
    cancelAnimationFrame(this.frame)
    this.frame = requestAnimationFrame(step)
  }
  private draw(age: number) {
    const canvas = this.renderRoot.querySelector('canvas'), density = Math.min(2, devicePixelRatio)
    const width = Math.round(this.clientWidth * density), height = Math.round(this.clientHeight * density)
    const paper = canvas?.getContext('2d')
    if (!canvas || !paper || !width || !height) return
    if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height })
    night ??= backdrop(480, 270)
    paper.drawImage(night, 0, 0, width, height)
    if (this.scene) this.press.paint(paper, { words: { scene: this.scene }, look: { style: this.kind, size: 'Medium' }, moment: { age, gone: 0 }, calm: false, zoom }, { width, height })
  }
}
customElements.define('title-sample', TitleSample)
