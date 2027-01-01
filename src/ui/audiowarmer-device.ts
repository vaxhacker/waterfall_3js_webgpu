/** AUDIOWARMER in the mixer: one big pool to heat, and a few stones around it. */
import { html, nothing, svg, type TemplateResult } from 'lit'
import { warmModel, type WarmModel } from '@waterfallsim/studio/scene/audiowarmer-color'
import { audiowarmer, squeeze, warmPresets, type WarmKey } from '@waterfallsim/studio/scene/audiowarmer-catalog'
import { warmthChoices, warmthFace, warmthKind } from '@waterfallsim/studio/ui/audiowarmer-face'
import { MeteredInsert } from '@waterfallsim/studio/ui/insert-status'
import '@waterfallsim/studio/ui/maker-mark'
import { choicePath, type PictureOption } from '@waterfallsim/studio/ui/picture-choice'
import '@waterfallsim/studio/ui/spring-pool'
import '@waterfallsim/studio/ui/reduction-meter'
import { valveBank } from '@waterfallsim/studio/ui/valve-bank'
import column from './styles/column-face.css'
import chassis from './styles/valve-bank.css'
import style from './styles/audiowarmer-device.css'
import idle from './styles/idle-dials.css'

const ranges = ['Low', 'Mid', 'High'] as const
const full = ['All'] as const
const inks = ['#77e4cf', '#fdd47c', '#ff8551'] as const
const drawing = (line: string) => choicePath(line, '0 0 48 18')
const bands: readonly PictureOption[] = [
  { id: '0', label: 'One band', picture: drawing('M2 16C10 16 9 4 18 4H30C39 4 38 16 46 16') },
  { id: '1', label: 'Three bands', picture: drawing('M2 16C6 16 5 4 9 4S13 16 17 16C21 16 20 4 24 4S27 16 31 16C35 16 35 4 39 4S42 16 46 16') },
]
const decibels = (db: number) => String(Math.round(db)).replace('-', '−') + ' dB'

export class AudiowarmerDevice extends MeteredInsert<WarmKey> {
  static override properties = { ...super.properties, picture: {} }
  static override styles = [...super.styles, style, chassis, idle, column]
  /** The address of a waterfall to show across the top. A host without one leaves it out. */
  declare picture: string | undefined
  protected readonly design = audiowarmer
  protected get powerKey() { return 'audioWarmBypass' as const }
  protected get unit() { return this.audio?.warmth?.(this.track) }
  protected override get mix() { return this.settings[this.keys.audioWarmMix] }

  private readonly circuits = {
    options: warmthChoices,
    preview: (id: WarmModel) => {
      const s = this.settings, k = this.keys
      return warmthFace(id, s[k.audioWarmDrive], s[k.audioWarmStock], s[k.audioWarmBias], s[k.audioWarmFlux])
    },
  }
  private readonly tell = (level: number, squeeze: number) => {
    const [into, back] = this.renderRoot.querySelectorAll('.read b')
    const first = level <= -59 ? '−∞' : decibels(level), second = squeeze < .5 ? '0 dB' : decibels(squeeze)
    if (into && into.textContent !== first) into.textContent = first
    if (back && back.textContent !== second) back.textContent = second
  }
  private transfer() {
    const s = this.settings, k = this.keys, knee = s[k.audioWarmKnee]
    const curve = (shift: number) => {
      const pts = []
      for (let i = 0; i <= 64; i++) {
        const level = i - 48
        pts.push(`${9 + 2 * i},${79 - i + squeeze(level - shift, knee)}`)
      }
      return pts.join(' ')
    }
    return html`<svg viewBox="0 0 148 96" role="img" aria-label=${'Compressor transfer at ' + knee.toFixed(1) + ' dB knee'}>
      <path d="M9 15V79H137 M9 79L137 15 M41 15V79 M73 15V79 M105 15V79 M9 31H137 M9 47H137 M9 63H137"
          stroke="#ddf5e034" stroke-width="1" fill="none"/>
      <g fill="none" stroke-width="2">
        ${s[k.audioWarmBands] >= .5
          ? ranges.map((range, index) => svg`<polyline stroke=${inks[index]} points=${curve(s[k[`audioWarm${range}Limit`]])}/>`)
          : svg`<polyline stroke="#ffca72" points=${curve(0)}/>`}
      </g>
      <text x="9" y="10">OUT</text><text x="123" y="92">IN</text><text x="9" y="92">−48</text><text x="102" y="92">0</text>
    </svg>`
  }
  /** Grey while the choice that these dials belong to is off. */
  private only(on: boolean, ...dials: TemplateResult[]) {
    return dials.map(dial => html`<div ?data-idle=${!on}>${dial}</div>`)
  }
  protected override render() {
    const s = this.settings, k = this.keys, [, , hottest] = audiowarmer.controls.audioWarmDrive
    const model = warmModel(this.writtenDials[k.audioWarmModel])
    const status = this.status, three = s[k.audioWarmBands] >= .5
    const desk = s[k.audioWarmMachine] >= .5, valve = s[k.audioWarmValve] >= .5
    const tape = Math.round(s[k.audioWarmModel]) === 1
    return html`<section class="chassis" aria-label="AUDIOWARMER warmer">
      ${this.strip('AUDIOWARMER', warmPresets)}
      ${this.picture ? html`<img class="falls" src=${this.picture} alt="A waterfall in a warm autumn gorge" decoding="async">` : nothing}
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
        <div class="side stack-choices">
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
          <div class="way">
            ${this.only(desk, this.slider(k.audioWarmHP, 'Input low cut'), this.slider(k.audioWarmBleed, 'Crosstalk'), this.slider(k.audioWarmNoise, 'Desk noise'))}
            ${this.slider(k.audioWarmCeiling, 'Ceiling')}${this.slider(k.audioWarmOutput, 'Output')}${this.slider(k.audioWarmMix, 'Mix')}
          </div>
        </div>
      </div>
      <section class="response" aria-label="Compression">
        <div class="window">
          ${this.transfer()}
          <div>
            <h3>Gain reduction</h3>
            <reduction-meter .active=${this.active} .sample=${this.sample}
              .bands=${three ? ranges : full} .start=${three ? 2 : 1}></reduction-meter>
          </div>
        </div>
        <div class="split">
          ${this.pictures('audioWarmBands', bands)}
          <div class="stones times dial-bank" ?data-rest=${!three}>${this.knobs('audioWarmKnee', 'audioWarmRelease')}${this.only(three, ...this.knobs('audioWarmLowHz', 'audioWarmHighHz'))}</div>
        </div>
      </section>
      <h3 class="band-title face-note" ?data-idle=${!three}>Three bands</h3>
      <div class="bands" ?data-rest=${!three} ?data-idle=${!three}>
        ${ranges.map(range => html`<section aria-label=${range + ' band'} class="stones">
          ${this.knobs(`audioWarm${range}Limit`, `audioWarm${range}Release`, `audioWarm${range}Bend`)}
        </section>`)}
      </div>
      ${valveBank([{ label: 'IN', model: s[k.audioWarmValve], drive: s[k.audioWarmGrid] }],
        s[k.audioWarmCathode], s[k.audioWarmSag], this.valveReader, this.indexed(k.audioWarmValve, 'Valve'),
        ...this.only(valve, ...this.knobs('audioWarmGrid', 'audioWarmCathode', 'audioWarmSag')))}
      <section class="coating" ?data-rest=${!tape} ?data-idle=${!tape} aria-label="Studio 15 tape path">
        <div><h3>Studio 15</h3><span class="face-note">Record head · 15 ips</span></div>
        ${this.indexed(k.audioWarmStock, 'Tape stock')}
        ${this.knobs('audioWarmBias', 'audioWarmFlux')}
        <maker-mark></maker-mark>
      </section>
    </section>`
  }
}
customElements.define('audiowarmer-device', AudiowarmerDevice)
