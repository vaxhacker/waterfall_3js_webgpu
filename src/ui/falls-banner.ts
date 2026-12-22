import { html, LitElement } from 'lit'
import styles from './styles/falls-banner.css'

/** A number from 0 to 1 that is always the same for the same step. */
const fixed = (i: number) => {
  const x = Math.sin(i * 127.1 + 11.7) * 43758.5453
  return x - Math.floor(x)
}
const lip = 15, left = 17, right = 53

/** Draw the picture at `t` seconds: a fall at the left, and its river running
 * off to the right along the bottom. Sizes are in CSS pixels. */
export function drawFalls(pen: CanvasRenderingContext2D, width: number, height: number, t: number) {
  const pool = height - 17
  pen.clearRect(0, 0, width, height)
  // A low sun behind the rock.
  const sun = pen.createRadialGradient(58, 19, 2, 58, 19, 27)
  sun.addColorStop(0, '#fff3c0')
  sun.addColorStop(0.42, '#ffc94d')
  sun.addColorStop(0.46, '#ffb03a66')
  sun.addColorStop(1, '#ffb03a00')
  pen.fillStyle = sun
  pen.fillRect(30, 0, 60, 48)
  // The river, thinner as it goes. It dips in the middle like the words.
  const bank = (x: number) => pool + 3 + Math.sin(Math.min(1, x / width) * Math.PI) * 7
  const river = pen.createLinearGradient(0, 0, width, 0)
  river.addColorStop(0, '#e2f9ff')
  river.addColorStop(0.25, '#6fd0ff')
  river.addColorStop(1, '#6fd0ff00')
  pen.fillStyle = river
  pen.beginPath()
  pen.moveTo(8, bank(8))
  for (let x = 8; x <= width; x += 6) pen.lineTo(x, bank(x) + Math.sin(x * 0.07 - t * 3) * 0.9)
  for (let x = width; x >= 8; x -= 6) pen.lineTo(x, bank(x) + 6.5 * (1 - x / width) + 1)
  pen.fill()
  pen.lineWidth = 1
  for (let i = 0; i < 16; i++) {
    const x = 20 + (fixed(i) * width + t * (26 + fixed(i + 40) * 22)) % (width - 30)
    pen.strokeStyle = `rgb(255 255 255 / ${(0.85 * (1 - x / width)).toFixed(2)})`
    pen.beginPath()
    pen.moveTo(x, bank(x) + 1.5 + fixed(i + 9) * 3)
    pen.lineTo(x + 9, bank(x + 9) + 1.5 + fixed(i + 9) * 3)
    pen.stroke()
  }
  // Rock on both sides, with a lit edge.
  for (const rock of [
    [[0, pool + 6], [0, 21], [7, 10], [14, 12], [left + 2, lip + 2], [left - 1, 34], [left + 3, 52], [left - 2, pool + 6]],
    [[right + 2, pool + 6], [right - 2, 50], [right + 1, 33], [right - 2, lip + 2], [right + 6, 11], [right + 15, 25], [right + 17, 44], [right + 27, pool + 6]],
  ] as const) {
    const face = pen.createLinearGradient(0, 8, 14, pool)
    face.addColorStop(0, '#5f7cb8')
    face.addColorStop(0.3, '#2c437f')
    face.addColorStop(1, '#0a1645')
    pen.fillStyle = face
    pen.beginPath()
    for (const [x, y] of rock) pen.lineTo(x, y)
    pen.fill()
    pen.strokeStyle = '#a9c8ff80'
    pen.beginPath()
    for (const [x, y] of rock.slice(1, 5)) pen.lineTo(x, y)
    pen.stroke()
  }
  // The sheet rolls over the lip and spreads a little on its way down.
  const sheet = pen.createLinearGradient(0, lip - 3, 0, pool)
  sheet.addColorStop(0, '#d9f6ff')
  sheet.addColorStop(0.16, '#57bdf5')
  sheet.addColorStop(0.7, '#9fe2ff')
  sheet.addColorStop(1, '#ffffff')
  pen.fillStyle = sheet
  pen.beginPath()
  pen.moveTo(left, lip + 3)
  pen.quadraticCurveTo((left + right) / 2, lip - 6, right, lip + 3)
  pen.lineTo(right + 3, pool + 3)
  pen.lineTo(left - 3, pool + 3)
  pen.fill()
  for (let i = 0; i < 34; i++) {
    const u = fixed(i), fall = (fixed(i + 60) + t * (0.75 + fixed(i + 20) * 0.5)) % 1
    // Water gains speed, so streaks grow longer toward the pool.
    const y = lip + fall * fall * (pool - lip), x = left + 2 + u * (right - left - 4) + (u - 0.5) * fall * 5
    pen.strokeStyle = i % 3 ? `rgb(255 255 255 / ${(0.4 + fall * 0.5).toFixed(2)})` : '#1f7fcc99'
    pen.lineWidth = 0.8 + fixed(i + 80)
    pen.beginPath()
    pen.moveTo(x, y)
    pen.lineTo(x + (u - 0.5), Math.min(pool + 2, y + 5 + fall * 13))
    pen.stroke()
  }
  for (let i = 0; i < 12; i++) {
    const age = (fixed(i + 7) + t * 0.45) % 1, size = 4 + age * 9
    const x = left - 3 + fixed(i) * (right - left + 6) + (fixed(i) - 0.5) * age * 16, y = pool + 2 - age * 13
    const mist = pen.createRadialGradient(x, y, 0, x, y, size)
    mist.addColorStop(0, `rgb(255 255 255 / ${(0.6 * (1 - age)).toFixed(2)})`)
    mist.addColorStop(1, '#ffffff00')
    pen.fillStyle = mist
    pen.fillRect(x - size, y - size, size * 2, size * 2)
  }
}

/** A small moving waterfall whose river runs under whatever is slotted in.
 * It rests while it is out of sight, and is a still picture when less motion
 * is wanted. */
export class FallsBanner extends LitElement {
  static override styles = styles
  private readonly still = matchMedia('(prefers-reduced-motion: reduce)')
  private frame = 0
  private drawn = 0
  private seen = false
  private readonly resized = new ResizeObserver(() => this.draw(performance.now()))
  private readonly sight = new IntersectionObserver(([entry]) => {
    this.seen = !!entry?.isIntersecting
    this.run()
  })
  private readonly run = () => {
    cancelAnimationFrame(this.frame)
    if (this.seen && !this.still.matches) this.frame = requestAnimationFrame(this.step)
  }

  override connectedCallback() {
    super.connectedCallback()
    this.resized.observe(this)
    this.sight.observe(this)
    this.still.addEventListener('change', this.run)
  }
  override disconnectedCallback() {
    super.disconnectedCallback()
    this.resized.disconnect()
    this.sight.disconnect()
    this.still.removeEventListener('change', this.run)
    cancelAnimationFrame(this.frame)
  }
  private readonly step = (now: number) => {
    // Thirty pictures a second is plenty beside a full-screen waterfall.
    if (now - this.drawn > 30) this.draw(now)
    this.frame = requestAnimationFrame(this.step)
  }
  private draw(now: number) {
    const canvas = this.renderRoot.querySelector('canvas')
    const pen = canvas?.getContext('2d')
    const { clientWidth, clientHeight } = this
    if (!canvas || !pen || !clientWidth || !clientHeight) return
    this.drawn = now
    const scale = Math.min(3, devicePixelRatio || 1)
    const width = Math.round(clientWidth * scale), height = Math.round(clientHeight * scale)
    if (canvas.width !== width) canvas.width = width
    if (canvas.height !== height) canvas.height = height
    pen.setTransform(scale, 0, 0, scale, 0, 0)
    drawFalls(pen, clientWidth, clientHeight, now / 1000)
  }
  protected override firstUpdated() {
    this.draw(performance.now())
  }
  protected override render() {
    return html`<canvas aria-hidden="true"></canvas><slot></slot>`
  }
}
customElements.define('falls-banner', FallsBanner)
