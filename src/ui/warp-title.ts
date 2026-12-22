import { LitElement, svg, type PropertyValues } from 'lit'
import { flat, rise, size, warp } from './lettering'
import styles from './styles/warp-title.css'

const face = `italic 900 ${size}px "Arial Black", "Helvetica Neue", Arial, sans-serif`

/** A line of lettering that bends. It springs into shape when it appears.
 * The host says what it reads as; the drawing is hidden from screen readers. */
export class WarpTitle extends LitElement {
  static override properties = { text: {}, bend: { state: true }, peak: { state: true } }
  static override styles = styles
  declare text: string
  declare private bend: number
  declare private peak: number
  private aim = 0
  private readonly still = matchMedia('(prefers-reduced-motion: reduce)')
  private frame = 0

  constructor() {
    super()
    this.text = ''
    this.bend = 1
    this.peak = 0
    this.addEventListener('pointermove', ({ clientX, pointerType }) => {
      const { left, width } = this.getBoundingClientRect()
      if (pointerType !== 'touch' && width) this.toward(((clientX - left) / width * 2 - 1) * 0.6)
    })
    this.addEventListener('pointerleave', () => this.toward(0))
  }
  override connectedCallback() {
    super.connectedCallback()
    this.setAttribute('role', 'img')
    if (!this.still.matches) this.spring()
  }
  override disconnectedCallback() {
    super.disconnectedCallback()
    cancelAnimationFrame(this.frame)
    this.frame = 0
    this.bend = 1
    this.peak = this.aim = 0
  }
  /** The high point follows the pointer, a little behind it. */
  private toward(aim: number) {
    if (this.still.matches) return
    this.aim = aim
    // The spring has the frame until it is done.
    if (!this.frame) this.follow()
  }
  private readonly follow = () => {
    const gap = this.aim - this.peak
    this.peak = Math.abs(gap) < 0.004 ? this.aim : this.peak + gap * 0.16
    this.frame = this.peak === this.aim ? 0 : requestAnimationFrame(this.follow)
  }
  private spring() {
    const start = performance.now()
    const step = (now: number) => {
      const t = Math.max(0, now - start) / 900
      this.bend = t >= 1 ? 1 : 1 - Math.exp(-5 * t) * Math.cos(9 * t)
      this.frame = t < 1 ? requestAnimationFrame(step) : 0
    }
    this.bend = 0
    this.frame = requestAnimationFrame(step)
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('text')) this.setAttribute('aria-label', this.text)
  }
  private widths() {
    const pen = document.createElement('canvas').getContext('2d')
    if (pen) pen.font = face
    return [...this.text].map((letter) => (pen?.measureText(letter).width ?? size * 0.6) + 1)
  }
  protected override render() {
    const widths = this.widths()
    const total = widths.reduce((sum, width) => sum + width, 0)
    const base = size * (flat + rise) * 0.78 + 5
    const letters = warp(widths, this.bend, this.peak)
    const line = (part: string) => svg`<g class=${part}>${[...this.text].map((letter, i) => {
      const { x, height, lean } = letters[i] ?? { x: 0, height: 1, lean: 0 }
      return svg`<text transform=${`matrix(1 ${lean.toFixed(3)} 0 ${height.toFixed(3)} ${x.toFixed(1)} ${base.toFixed(1)})`}>${letter}</text>`
    })}</g>`
    return svg`<svg viewBox=${`-8 0 ${(total + 22).toFixed(0)} ${(base + 9).toFixed(0)}`} aria-hidden="true">
      <defs><linearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#cfe9ff"/>
        <stop offset=".52" stop-color="#57b4f5"/><stop offset="1" stop-color="#d9f6ff"/></linearGradient></defs>
      ${line('depth')}${line('face')}</svg>`
  }
}
customElements.define('warp-title', WarpTitle)
