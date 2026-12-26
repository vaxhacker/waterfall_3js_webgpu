import { html, LitElement } from 'lit'
import styles from './styles/pixel-icon.css'

const side = 32

/** The drawing as whole pixels, on or off. */
function dots(art: string, secret: boolean) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = side
  const pen = canvas.getContext('2d', { willReadFrequently: true })
  if (!pen) return () => false
  if (secret) {
    pen.font = '900 23px Arial, sans-serif'
    pen.textAlign = 'center'
    pen.fillText('?', side / 2, 24)
  } else {
    pen.translate(4.5, 4.5)
    pen.lineWidth = 1.7
    pen.lineCap = 'square'
    pen.stroke(new Path2D(art))
  }
  const { data } = pen.getImageData(0, 0, side, side)
  return (x: number, y: number) => (data[(y * side + x) * 4 + 3] ?? 0) > 118
}

/** A 32 by 32 icon on a raised tile, made of whole pixels from the same line
 * drawing that the rest of the app shows smooth. `art` is a path in a 24 by
 * 24 box. A locked one is engraved in gray. Decorative: say what it stands
 * for in the text beside it. */
export class PixelIcon extends LitElement {
  static override properties = { art: {}, hue: { type: Number }, locked: { type: Boolean }, secret: { type: Boolean } }
  static override styles = styles
  declare art: string
  declare hue: number
  declare locked: boolean
  /** Shows a question mark in place of the drawing. */
  declare secret: boolean

  constructor() {
    super()
    this.art = ''
    this.hue = 220
    this.locked = this.secret = false
  }
  protected override updated() {
    // Kept in memory, a still picture is painted with the page around it. On
    // the graphics card each icon, and whatever is beside it, is a layer.
    const pen = this.renderRoot.querySelector('canvas')?.getContext('2d', { willReadFrequently: true })
    if (!pen) return
    const { hue, locked } = this
    const drawn = dots(this.art, this.secret)
    const tone = (light: number) => locked ? `hsl(220 3% ${light + 34}%)` : `hsl(${hue} 62% ${light}%)`
    const put = (color: string, x: number, y: number, width = 1, height = 1) => {
      pen.fillStyle = color
      pen.fillRect(x, y, width, height)
    }
    pen.clearRect(0, 0, side, side)
    // An outline with its corners off, a bevel two pixels deep, and a face
    // that darkens through a checkerboard, as with sixteen colors.
    put(locked ? '#6f7078' : '#14151c', 1, 0, side - 2, side)
    put(locked ? '#6f7078' : '#14151c', 0, 1, side, side - 2)
    put(tone(26), 1, 1, side - 2, side - 2)
    put(tone(locked ? 62 : 82), 1, 1, side - 3, side - 3)
    put(tone(46), 3, 3, side - 6, side - 6)
    if (!locked) for (let y = 3; y < side - 3; y++) for (let x = 3; x < side - 3; x++) {
      const deep = y > 21 || (y > 12 && (x + y) % 2 === 0)
      if (deep) put(tone(36), x, y)
    }
    for (const [color, shift] of [[locked ? '#ffffff' : '#0b0d22', 1], [locked ? '#7b7d86' : '#ffffff', 0]] as const)
      for (let y = 3; y < side - 3; y++) for (let x = 3; x < side - 3; x++)
        if (drawn(x, y)) put(color, x + shift, y + shift)
  }
  protected override render() {
    return html`<canvas width=${side} height=${side} aria-hidden="true"></canvas>`
  }
}
customElements.define('pixel-icon', PixelIcon)
