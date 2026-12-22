import { LitElement, nothing, svg } from 'lit'
import type { Size } from '../achievements/catalog'
import styles from './styles/achievement-medal.css'

/** The rim gets busier with the size of the achievement. */
const rims: Record<Size, readonly [points: number, depth: number]> = {
  Drip: [0, 0], Stream: [8, 1.6], Torrent: [14, 2.2], Cataract: [20, 3.4],
}
function rim(size: Size) {
  const [points, depth] = rims[size]
  if (!points) return 'M32 3a29 29 0 1 1 0 58a29 29 0 1 1 0-58Z'
  const path = Array.from({ length: points * 2 }, (_, i) => {
    const angle = Math.PI * i / points, radius = 30 - (i % 2 ? depth : 0)
    return `${(32 + radius * Math.sin(angle)).toFixed(2)} ${(32 - radius * Math.cos(angle)).toFixed(2)}`
  })
  return `M${path.join('L')}Z`
}

/** A round medal with a line drawing. `art` is a path in a 24 × 24 box.
 * Decorative: say what it stands for in the text beside it. */
export class AchievementMedal extends LitElement {
  static override properties = {
    art: {},
    size: { reflect: true },
    locked: { type: Boolean, reflect: true },
    secret: { type: Boolean },
  }
  static override styles = styles
  declare art: string
  declare size: Size
  declare locked: boolean
  /** Shows a question mark in place of the drawing. */
  declare secret: boolean

  constructor() {
    super()
    this.art = ''
    this.size = 'Drip'
    this.locked = this.secret = false
  }
  protected override render() {
    return svg`<svg viewBox="0 0 64 64" aria-hidden="true">
      <path class="rim" stroke-linejoin="round" d=${rim(this.size)}/>
      <circle class="face" cx="32" cy="32" r="23"/>
      ${this.secret ? svg`<text x="32" y="41" text-anchor="middle">?</text>`
        : svg`<path class="art" d=${this.art} transform="translate(17 17) scale(1.25)"/>`}
      ${this.locked ? nothing : svg`<path class="shine" d="M15 27a18 18 0 0 1 14-13"/>`}
    </svg>`
  }
}
customElements.define('achievement-medal', AchievementMedal)
