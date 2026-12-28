/** AUDIOWARMER in the mixer: one big pool to heat, and a few stones around it. */
import { html, nothing } from 'lit'
import { warmModel, type WarmModel } from '../sim/audiowarmer-color'
import { audiowarmer, warmPresets, type WarmKey } from '../sim/audiowarmer-design'
import { warmthChoices, warmthFace, warmthKind } from './audiowarmer-face'
import { MeteredInsert } from './insert-status'
import './maker-mark'
import { choicePath, type PictureOption } from './picture-choice'
import './spring-pool'
import style from './styles/audiowarmer-device.css'

const drawing = (line: string) => choicePath(line, '0 0 48 18')
const bands: readonly PictureOption[] = [
  { id: '0', label: 'One band', picture: drawing('M2 16C10 16 9 4 18 4H30C39 4 38 16 46 16') },
  { id: '1', label: 'Three bands', picture: drawing('M2 16C6 16 5 4 9 4S13 16 17 16C21 16 20 4 24 4S27 16 31 16C35 16 35 4 39 4S42 16 46 16') },
]
const decibels = (db: number) => String(Math.round(db)).replace('-', '−') + ' dB'

export class AudiowarmerDevice extends MeteredInsert<WarmKey> {
  static override styles = [...super.styles, style]
  protected readonly design = audiowarmer
  protected get powerKey() { return 'audioWarmBypass' as const }
  protected get unit() { return this.audio?.warmth?.(this.track) }
  protected override get mix() { return this.settings[this.keys.audioWarmMix] }

  private readonly circuits = {
    options: warmthChoices,
    preview: (id: WarmModel) => warmthFace(id, this.settings[this.keys.audioWarmDrive]),
  }
  private readonly tell = (level: number, squeeze: number) => {
    const [into, back] = this.renderRoot.querySelectorAll('.read b')
    const first = level <= -59 ? '−∞' : decibels(level), second = squeeze < .5 ? '0 dB' : decibels(squeeze)
    if (into && into.textContent !== first) into.textContent = first
    if (back && back.textContent !== second) back.textContent = second
  }
  protected override render() {
    const s = this.settings, k = this.keys, [, , hottest] = audiowarmer.controls.audioWarmDrive
    const model = warmModel(this.writtenDials[k.audioWarmModel])
    const status = this.status
    return html`<section class="chassis" aria-label="AUDIOWARMER warmer">
      ${this.strip('AUDIOWARMER', warmPresets)}
      <div class="ground">
        <header>
          <strong>AUDIO<b>WARMER</b></strong>
          <p class="read">
            <span class="level">Level <b>−∞</b></span>
            <span class="back">Pressed <b>0 dB</b></span>
            ${status ? html`<em role="status">${status}</em>` : nothing}
          </p>
        </header>
        <div class="pool">
          ${this.knob('audioWarmDrive')}
          <spring-pool .active=${this.active} .drive=${s[k.audioWarmDrive] / hottest}
            .sample=${this.sample} .tell=${this.tell}></spring-pool>
        </div>
        <div class="side">
          ${this.choice('audioWarmMachine', 'Console')}
          <div class="circuit">
            <div class="caption">
              <span>Vintage model</span>
              <span>${warmthKind(model)}</span>
            </div>
            ${this.modelPicker('audioWarmModel', this.circuits, 'AUDIOWARMER model')}
            ${this.routing(k.audioWarmModel, 'Vintage model')}
          </div>
          <div class="stones">${this.knobs('audioWarmLow', 'audioWarmHigh', 'audioWarmSpeed')}</div>
          ${this.pictures('audioWarmBands', bands)}
          <div class="way">
            ${this.slider(k.audioWarmHP, 'Input low cut')}${this.slider(k.audioWarmBleed, 'Crosstalk')}${this.slider(k.audioWarmNoise, 'Desk noise')}
            ${this.slider(k.audioWarmCeiling, 'Ceiling')}${this.slider(k.audioWarmOutput, 'Output')}${this.slider(k.audioWarmMix, 'Mix')}
          </div>
          <maker-mark></maker-mark>
        </div>
      </div>
    </section>`
  }
}
customElements.define('audiowarmer-device', AudiowarmerDevice)
