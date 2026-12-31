import { html, LitElement } from 'lit'
import '@waterfallsim/studio/ui/heat-map'
import type { HeatCell } from '@waterfallsim/studio/ui/heat-map'
import styles from './page.css'

export interface Tour {
  title: string
  bends: readonly string[]
  sounds: readonly string[]
  /** When each stop begins, in seconds, bend by bend within each sound. */
  at: readonly number[]
  /** The whole tour as a data address. */
  audio: string
}

/** The tour to listen to: one row per sound, one column per bend. Choose any cell
 * to play from there. */
export class SquirtsTour extends LitElement {
  static override styles = styles
  static override properties = { data: { attribute: false }, stop: { state: true }, heard: { state: true } }
  declare data: Tour
  /** The stop that plays now, counted through the whole tour. */
  declare private stop: number
  /** Stops that have played. A new set each time, so that the map draws again. */
  declare private heard: ReadonlySet<number>
  private frame = 0

  constructor() {
    super()
    this.stop = 0
    this.heard = new Set()
  }
  override connectedCallback() {
    super.connectedCallback()
    this.follow()
  }
  override disconnectedCallback() {
    super.disconnectedCallback()
    cancelAnimationFrame(this.frame)
  }
  private get player() {
    return this.renderRoot?.querySelector('audio')
  }
  // Follow the audio clock, also after somebody drags the position.
  private readonly follow = () => {
    this.frame = requestAnimationFrame(this.follow)
    const { player } = this
    if (!player) return
    const { at } = this.data
    let low = 0,
      high = at.length - 1
    while (low < high) {
      const middle = (low + high + 1) >> 1
      if (at[middle]! <= player.currentTime) low = middle
      else high = middle - 1
    }
    if (low === this.stop) return
    if (!player.paused) this.heard = new Set(this.heard).add(this.stop)
    this.stop = low
  }
  private readonly play = ({ detail }: CustomEvent<HeatCell>) => {
    const { player } = this
    if (!player) return
    // A hair past the start, so that rounding never lands on the stop before.
    player.currentTime = this.data.at[detail.row * this.data.bends.length + detail.column]! + 0.001
    void player.play()
  }
  protected override render() {
    const { title, bends, sounds, audio } = this.data,
      { stop, heard } = this,
      count = bends.length
    const chosen = { row: Math.floor(stop / count), column: stop % count }
    return html`<header class="player"><h1>Tour · ${title}</h1><audio controls src=${audio}></audio>
        <output>${sounds[chosen.row]} · ${bends[chosen.column]}</output></header>
      <heat-map heads label="The tour" .rows=${sounds} .columns=${bends} .tall=${24} .wide=${40} .chosen=${chosen}
        .value=${(row: number, column: number) => Number(heard.has(row * count + column))} .say=${(value: number) => (value ? 'played' : '')}
        .tint=${(value: number) => (value ? '#277c87' : '#243340')} @choose=${this.play}></heat-map>`
  }
}
customElements.define('squirts-tour', SquirtsTour)
