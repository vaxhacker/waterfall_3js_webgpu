import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { html, nothing } from 'lit'
import { beatPair, beatReading, type BeatPair } from '@waterfallsim/studio/scene/beat-devil'
import { beatSign, signs } from '@waterfallsim/studio/scene/beat-devil-design'
import { InstrumentPanel } from '@waterfallsim/studio/ui/instrument-panel'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import '@waterfallsim/studio/ui/maker-mark'
import '@waterfallsim/studio/ui/beat-devil-dial'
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
    const reading = this.pair && tick !== undefined ? beatReading(this.settings, this.pair, tick, this.readVoice?.()?.beats) : undefined
    this.style.setProperty('--hit', String(reading?.pulse ?? 0))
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
    return html`<article aria-label=${appTitles.beatdevil}>
      <header><maker-mark></maker-mark>${this.routing('audioBeatDevil')}</header>
      <beat-devil-dial .stops=${labels} .value=${Math.round(this.own.audioBeatDevil)} .live=${live}
        label="Beat sign" setting="audioBeatDevil" .tip=${help} @choose=${this.choose}></beat-devil-dial>
      <div class="legend"><b>${symbol}</b><span>◆</span>${name}</div>
      ${pair ? html`<div class="meters">
        <div>${pair.leader}<i></i></div><span aria-hidden="true">→</span>
        <div>${pair.name} cut<i></i></div>
      </div>` : nothing}
    </article>`
  }
}
customElements.define('beat-devil-studio', BeatDevilStudio)
