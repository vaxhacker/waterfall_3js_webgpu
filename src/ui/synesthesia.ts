/**
 * The window of SYNESTHESIA, printed like a Bauhaus sheet: the scene with its
 * score, the circle of notes, and what each part of a color moves. It changes
 * sound only, through sidechain links that any other dial can use too.
 */
import { html, nothing } from 'lit'
import type { VideoFeed } from '../gpu/video-monitor'
import { colorLanes, colorSignal, sweepPaths, sweepWheels, wheels, type ColorLane, type PictureColors, type SweepWheel, type Tone } from '../sim/color-sweep'
import { pitchName } from '../sim/note'
import type { Settings } from '../sim/settings'
import type { Sidechain } from '../sim/sidechain'
import { choosePlayer, followersOf, pitchOf, playerOf, sweepPlayers } from '../sim/sweep-players'
import { advice } from './advice'
import { emit } from './events'
import { targetLabel } from './input-routing'
import { InstrumentPanel } from './instrument-panel'
import type { NoteWheel } from './note-wheel'
import './color-score'
import './note-wheel'
import styles from './styles/synesthesia.css'

const wordmark = html`<svg role="img" aria-label="Synesthesia" viewBox="0 0 276 46">
  <g fill="none" stroke="currentColor" stroke-width="6">
    <path d="M19 15H9.500a5.250 5.250 0 0 0 0 10.500H13a5.250 5.250 0 0 1 0 10.500H2M27 12 36 34M46 12 33 45M55 38V23a8.500 8.500 0 0 1 17 0V38M118 15h-9.500a5.250 5.250 0 0 0 0 10.500h3.500a5.250 5.250 0 0 1 0 10.500H101M129 4V30a6 6 0 0 0 6 6h5M123 15h16M149 2V38M149 23a8.500 8.500 0 0 1 17 0V38M213 15h-9.500a5.250 5.250 0 0 0 0 10.500h3.500a5.250 5.250 0 0 1 0 10.500H196M225 14V38"></path>
  </g>
  <circle cx="87" cy="25.500" r="12.500" fill="#d5301f"></circle><path d="M81 25.500h18" stroke="#f2e8d3" stroke-width="4"></path>
  <circle cx="182" cy="25.500" r="12.500" fill="#d5301f"></circle><path d="M176 25.500h18" stroke="#f2e8d3" stroke-width="4"></path>
  <path d="M221 1h8v8h-8z" fill="#234fa8"></path><path d="M250 9 267 38H233Z" fill="#efb21a"></path>
</svg>`

/** What each part of a color is called here, and where it starts and ends. */
const parts: Record<ColorLane, { name: string, low: string, high: string }> = {
  33: { name: 'Light', low: 'dark', high: 'bright' },
  34: { name: 'Strength', low: 'gray', high: 'vivid' },
  35: { name: 'Warmth', low: 'blue', high: 'orange' },
  36: { name: 'Note', low: 'low', high: 'high' },
  37: { name: 'Change', low: 'same', high: 'new color' },
}

export class SynesthesiaStudio extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  static override properties = { live: { attribute: false }, watchVideo: { attribute: false }, chain: { state: true } }
  declare live?: Settings
  declare watchVideo?: VideoFeed | undefined
  declare private chain: Sidechain | undefined
  private release: (() => void) | undefined
  private key = ''
  private names: ((steps: number) => string) | undefined

  override connectedCallback() {
    super.connectedCallback()
    emit(this, 'get-chain', (chain: Sidechain) => { this.chain = chain })
    this.release = this.chain?.picture.watch()
  }
  override disconnectedCallback() {
    this.release?.()
    this.release = undefined
    super.disconnectedCallback()
  }
  private get picture(): PictureColors | undefined { return this.chain?.picture }

  /** Follows the line without drawing the window again. */
  private readonly follow = ({ detail: tone }: CustomEvent<Tone | undefined>) => {
    const { picture } = this, s = this.live ?? this.settings
    this.renderRoot.querySelector<NoteWheel>('#wheel')?.show(tone)
    for (const bar of this.renderRoot.querySelectorAll<HTMLElement>('[data-lane]'))
      bar.style.transform = `scaleX(${colorSignal(s, picture?.tick ?? 0, Number(bar.dataset.lane), picture).toFixed(3)})`
  }

  private get status() {
    const s = this.live ?? this.settings, player = playerOf(this.settings)
    if (!player) return 'Choose an instrument to hear the picture.'
    if (!this.running) return 'The scene is paused.'
    return s[player.level] ? player.hint : `${player.name} is turned down in the Mixer.`
  }
  private players() {
    const chosen = playerOf(this.settings)?.id
    const button = (id: string | undefined, name: string, hint: string) => html`<button type="button" aria-pressed=${chosen === id}
      aria-description=${hint} data-tip=${hint} @click=${() => { if (chosen !== id) this.tune(choosePlayer(this.settings, id)) }}>${name}</button>`
    return html`<div class="players" role="group" aria-label="Plays">
      ${sweepPlayers.map(({ id, name, hint }) => button(id, name, hint))}
      ${button(undefined, 'Off', 'Take the colors off the instrument. Links you made yourself stay.')}
    </div>`
  }
  private wheelPicker() {
    const { sweepWheel } = this.settings
    return html`<div class="wheels" role="group" aria-label="Colors to notes" data-setting="sweepWheel">
      ${sweepWheels.map((name: SweepWheel) => html`<button type="button" aria-pressed=${name === sweepWheel} aria-description=${wheels[name].about}
        data-tip=${wheels[name].about} @click=${() => this.tune({ sweepWheel: name })}><note-wheel small .wheel=${name}></note-wheel>${name}</button>`)}
    </div>`
  }
  private source({ id, tip }: (typeof colorLanes)[number]) {
    const { name, low, high } = parts[id], moved = followersOf(this.settings, id).map((key) => targetLabel(this.settings, key))
    const text = moved.join(', ')
    return html`<div class="source" data-tip=${tip}>
      <b>${name}</b>
      <span class="bar" aria-hidden="true"><i data-lane=${id}></i><small>${low}</small><small>${high}</small></span>
      <span class="moves" title=${text || nothing}>${text || 'Free'}</span>
    </div>`
  }

  protected override render() {
    const s = this.settings, live = this.live ?? s
    // A new function only for another key or tuning, so the circle rests.
    const key = [live.audioRoot, live.audioSankyokuTuning, playerOf(s)?.id].join()
    if (key !== this.key) {
      this.key = key
      this.names = (steps) => pitchName(pitchOf({ ...s, audioRoot: live.audioRoot, audioSankyokuTuning: live.audioSankyokuTuning }, steps)).replace(/\d+$/, '')
    }
    return html`<article aria-label="Synesthesia">
      <header><h2>${wordmark}</h2>${this.players()}</header>
      <p role="status">${this.status}</p>
      <div class="sheet">
        <color-score .settings=${s} .live=${live} .picture=${this.picture} .watchVideo=${this.watchVideo} ?running=${this.running}
          @sweep-tone=${this.follow}></color-score>
        <section class="notes" aria-label="Colors to notes">
          <note-wheel id="wheel" .wheel=${live.sweepWheel} .names=${this.names}></note-wheel>
          ${this.wheelPicker()}
          <small>${wheels[s.sweepWheel].about}</small>
        </section>
      </div>
      <div class="lower">
        <section class="sweep" aria-label="Sweep">
          <h3>Sweep</h3>
          <div class="paths" role="group" aria-label="Sweep direction" data-setting="sweepPath">${sweepPaths.map((path) => html`<button type="button"
            aria-pressed=${path === s.sweepPath} data-tip=${advice.sweepPath} @click=${() => this.tune({ sweepPath: path })}>${path}</button>`)}</div>
          ${(['sweepBars', 'sweepSense', 'sweepSpan', 'sweepHeight'] as const).map((key) => this.liveLevel(key, { live: this.live, inPlace: true }))}
        </section>
        <section class="sources" aria-label="What the colors move">
          <h3>What the colors move</h3>
          ${colorLanes.map((lane) => this.source(lane))}
          <small>All five are in the source list of every pink SC dot, under Synesthesia.</small>
        </section>
      </div>
    </article>`
  }
}
customElements.define('synesthesia-studio', SynesthesiaStudio)
