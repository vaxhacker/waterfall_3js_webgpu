import { html, nothing } from 'lit'
import { beatPair, beatReading, type BeatPair } from '../sim/beat-devil'
import { beatDevil, beatSign, signs } from '../sim/beat-devil-design'
import { InstrumentPanel } from './instrument-panel'
import { VisibleMeter } from './visible-meter'
import './maker-mark'
import './beat-devil-dial'
import styles from './styles/beat-devil.css'

const labels = signs.map(([symbol, name]) => symbol + ' · ' + name)

class BeatDevilStudio extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  static override properties = { readTick: { attribute: false } }
  declare readTick?: () => number | undefined
  private pair: BeatPair | undefined

  constructor() {
    super()
    new VisibleMeter(this, 33, () => this.running && !!this.pair, () => this.paint())
  }

  private paint() {
    const tick = this.running ? this.readTick?.() : undefined
    const reading = this.pair && tick !== undefined ? beatReading(this.settings, this.pair, tick) : undefined
    const pulse = reading?.pulse ?? 0
    this.style.setProperty('--fire', String(.45 + .55 * pulse))
    this.style.setProperty('--hit', String(pulse))
    this.style.setProperty('--cut', String((reading?.reduction ?? 0) / 13))
  }

  protected override updated() {
    this.paint()
  }

  private readonly choose = ({ detail }: CustomEvent<number>) => this.editOwn({ audioBeatDevil: detail })

  protected override render() {
    const live = Math.round(this.settings.audioBeatDevil)
    const [symbol, name, help] = beatSign(live)
    const pair = beatPair(this.settings)
    this.pair = pair
    return html`<article aria-label="BEAT DEVIL">
      <header><maker-mark></maker-mark>${this.routing('audioBeatDevil')}</header>
      <h2>BEAT DEVIL</h2>
      <beat-devil-dial .stops=${labels} .value=${Math.round(this.own.audioBeatDevil)} .live=${live}
        label="Beat sign" setting="audioBeatDevil" .tip=${beatDevil.advice.audioBeatDevil} @choose=${this.choose}></beat-devil-dial>
      <div class="legend"><b>${symbol}</b><span>◆</span>${name}</div>
      <p>${help}</p>
      ${pair ? html`<div class="meters">
        <div>${pair.leader}<i></i></div><span aria-hidden="true">→</span>
        <div>${pair.name} cut<i></i></div>
      </div>` : html`<p>Raise a second voice or the falls to hear a response.</p>`}
      ${pair?.leader === 'A + B' ? html`<small>Only joint BAD MATH hits lead.</small>` : nothing}
    </article>`
  }
}
customElements.define('beat-devil-studio', BeatDevilStudio)
