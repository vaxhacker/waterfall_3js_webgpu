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
    this.stop = low
    this.count()
  }
  // The player knows what it has played, whatever was jumped over on the way. A stop
  // counts once all of it has been heard, give or take a twentieth of a second.
  private readonly count = () => {
    const { player } = this
    if (!player) return
    const { played } = player,
      { at } = this.data,
      slack = 0.05
    const ranges = Array.from({ length: played.length }, (_, i) => [played.start(i), played.end(i)] as const)
    const heard = at.flatMap((from, k) => {
      const to = at[k + 1] ?? player.duration
      return ranges.some(([a, b]) => a <= from + slack && b >= to - slack) ? [k] : []
    })
    // A new set draws the map again, so only when there is something new.
    if (heard.length !== this.heard.size) this.heard = new Set(heard)
  }
  private readonly play = ({ detail }: CustomEvent<HeatCell>) => {
    const { player } = this
    if (!player) return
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
    return html`<header class="player"><h1>Tour · ${title}</h1><audio controls src=${audio} @ended=${this.count} @pause=${this.count}></audio>
        <output>${sounds[chosen.row]} · ${bends[chosen.column]}</output></header>
      <heat-map heads label="The tour" .rows=${sounds} .columns=${bends} .tall=${24} .wide=${58} .chosen=${chosen}
        .value=${(row: number, column: number) => Number(heard.has(row * count + column))} .say=${(value: number) => (value ? 'played' : '')}
        .tint=${(value: number) => (value ? '#277c87' : '#243340')} @choose=${this.play}></heat-map>`
  }
}
customElements.define('squirts-tour', SquirtsTour)
