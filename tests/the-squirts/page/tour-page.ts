import { html, LitElement, type PropertyValues } from 'lit'
import '@waterfallsim/studio/ui/heat-map'
import type { HeatCell, HeatMap } from '@waterfallsim/studio/ui/heat-map'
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
  // Where the player was a moment ago. Unknown after a jump.
  private last: number | undefined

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
    // A stop counts as heard once the player has run over its end. After a jump the
    // clock starts anew, so nothing that was jumped over counts.
    const now = player.currentTime
    if (!player.seeking && this.last !== undefined) {
      const over = at.flatMap((_, k) => (k > 0 && at[k]! > this.last! && at[k]! <= now ? [k - 1] : []))
      if (over.length) this.heard = new Set([...this.heard, ...over])
    }
    this.last = player.seeking || player.paused ? undefined : now
    this.stop = low
  }
  // Nothing begins after the last stop, so the player says when that is over.
  private readonly done = () => {
    this.heard = new Set(this.heard).add(this.data.at.length - 1)
  }
  private readonly jump = () => {
    this.last = undefined
  }
  private readonly play = ({ detail }: CustomEvent<HeatCell>) => {
    const { player } = this
    if (!player) return
    this.last = undefined
    // A hair past the start, so that rounding never lands on the stop before.
    player.currentTime = this.data.at[detail.row * this.data.bends.length + detail.column]! + 0.001
    void player.play()
  }
  // Keep the row that plays in sight.
  protected override async updated(changed: PropertyValues) {
    if (!changed.has('stop') || !this.player || this.player.paused) return
    const map = this.renderRoot.querySelector<HeatMap>('heat-map')!
    await map.updateComplete
    map.reveal()
  }
  protected override render() {
    const { title, bends, sounds, audio } = this.data,
      { stop, heard } = this,
      count = bends.length
    const chosen = { row: Math.floor(stop / count), column: stop % count }
    return html`<header class="player"><h1>Tour · ${title}</h1><audio controls src=${audio} @seeking=${this.jump} @ended=${this.done}></audio>
        <output>${sounds[chosen.row]} · ${bends[chosen.column]}</output></header>
      <heat-map heads label="The tour" .rows=${sounds} .columns=${bends} .tall=${24} .wide=${58} .chosen=${chosen}
        .value=${(row: number, column: number) => Number(heard.has(row * count + column))} .say=${(value: number) => (value ? 'played' : '')}
        .tint=${(value: number) => (value ? '#277c87' : '#243340')} @choose=${this.play}></heat-map>`
  }
}
customElements.define('squirts-tour', SquirtsTour)
