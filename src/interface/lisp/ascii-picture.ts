import { html, LitElement, nothing, type PropertyValues } from 'lit'
import styles from './styles/ascii-picture.css'

/** A picture in plain characters. `ink` has the same shape and gives each one
 * a colour from the style sheet. Characters inked `w` are water and can fall. */
export interface AsciiArt {
  readonly label: string
  readonly rows: readonly string[]
  readonly ink: readonly string[]
  /** Large lettering below the picture. */
  readonly title?: readonly string[]
}
interface Run {
  readonly kind: string
  text: string
}

const beat = 95
const beats = 36
const wrap = (n: number, length: number) => ((n % length) + length) % length

/** The picture after its water has fallen this many rows. Water between two
 * ledges is a loop, so every step is whole and the last ends as the first began. */
export function inked({ rows, ink }: AsciiArt, step: number): Run[][] {
  const water = (x: number, y: number) => ink[y]?.[x] === 'w'
  return rows.map((row, y) => {
    const runs: Run[] = []
    for (const [x, still] of [...row].entries()) {
      let text = still
      if (step && water(x, y)) {
        let top = y
        let foot = y
        while (water(x, top - 1)) top--
        while (water(x, foot + 1)) foot++
        text = rows[top + wrap(y - top - step, foot - top + 1)]?.[x] ?? ' '
      }
      const kind = ink[y]?.[x] ?? ' '
      const last = runs.at(-1)
      if (last?.kind === kind) last.text += text
      else runs.push({ kind, text })
    }
    return runs
  })
}

/** Draws ASCII art as wide as its place. Its water runs for a few seconds and
 * then holds still. */
export class AsciiPicture extends LitElement {
  static override styles = styles
  static override properties = { art: { attribute: false }, still: { type: Boolean }, step: { state: true } }
  declare art: AsciiArt
  /** Never move, for a picture of the window. */
  declare still: boolean
  private declare step: number
  private timer: number | undefined

  constructor() {
    super()
    this.still = false
    this.step = 0
  }
  protected override updated(changes: PropertyValues<this>) {
    if (changes.has('art') || changes.has('still')) this.play()
  }
  override disconnectedCallback() {
    super.disconnectedCallback()
    this.rest()
  }
  private play() {
    this.rest()
    if (this.still || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    this.timer = window.setInterval(() => {
      if (this.step + 1 < beats) this.step++
      else this.rest()
    }, beat)
  }
  private rest() {
    clearInterval(this.timer)
    this.timer = undefined
    this.step = 0
  }
  protected override render() {
    const { label, rows, title } = this.art
    const columns = Math.max(...[...rows, ...title ?? []].map(({ length }) => length))
    return html`<pre role="img" aria-label=${label} style="--columns:${columns}">${
      inked(this.art, this.step).map((runs) => html`${runs.map(({ kind, text }) => html`<span class=${kind}>${text}</span>`)}\n`)}${
      title ? html`\n<b>${title.join('\n')}</b>` : nothing}</pre>`
  }
}
customElements.define('ascii-picture', AsciiPicture)
