import { html, LitElement } from 'lit'
import { falls, ink, title } from './falls-text'
import styles from './styles/ascii-falls.css'

const cells = falls.map((row) => [...row])
/** Each column of water between two ledges is a loop, so the picture is whole at
 * every step and ends as it began. */
const above = ink.map((row, y) => [...row].map((kind, x) => {
  if (kind !== 'w') return undefined
  let top = y
  let foot = y
  while (ink[top - 1]?.[x] === 'w') top--
  while (ink[foot + 1]?.[x] === 'w') foot++
  return { top, length: foot - top + 1 }
}))
function row(y: number, step: number) {
  const runs: { kind: string; text: string }[] = []
  for (const [x, char] of cells[y]!.entries()) {
    const kind = ink[y]?.[x] ?? ' '
    const loop = above[y]?.[x]
    const text = loop ? cells[loop.top + (((y - loop.top - step) % loop.length) + loop.length) % loop.length]?.[x] ?? ' ' : char
    const last = runs.at(-1)
    if (last?.kind === kind) last.text += text
    else runs.push({ kind, text })
  }
  return runs
}

const beat = 95
const beats = 36
/** The name of the app under a waterfall, in plain characters. The water runs
 * for a few seconds and then holds still. */
class AsciiFalls extends LitElement {
  static override styles = styles
  static override properties = { still: { type: Boolean }, step: { state: true } }
  /** Never move, for a picture of the window. */
  declare still: boolean
  private declare step: number
  private timer = 0
  constructor() {
    super()
    this.still = false
    this.step = 0
  }
  protected override firstUpdated() {
    if (this.still || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    this.timer = window.setInterval(() => {
      this.step++
      if (this.step >= beats) this.rest()
    }, beat)
  }
  override disconnectedCallback() {
    super.disconnectedCallback()
    this.rest()
  }
  private rest() {
    clearInterval(this.timer)
    this.step = 0
  }
  protected override render() {
    return html`<pre role="img" aria-label="WaterfallLISP, under a waterfall between basalt columns in the moonlight">${
      cells.map((_, y) => html`${row(y, this.step).map(({ kind, text }) => html`<span class=${kind}>${text}</span>`)}\n`)}\n<b>${title.join('\n')}</b></pre>`
  }
}
customElements.define('ascii-falls', AsciiFalls)
