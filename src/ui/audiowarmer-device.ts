/** AUDIOWARMER in the mixer: one big pool to heat, and a few stones around it. */
import { html, nothing, svg } from 'lit'
import { warmModel, warmModels, type WarmModel } from '../sim/audiowarmer-color'
import { audiowarmer, warmPresets, type WarmKey } from '../sim/audiowarmer-design'
import { deviceKeys, localPatch, type TrackId } from '../sim/insert-design'
import type { Settings } from '../sim/settings'
import type { StripReading } from '../sim/strip-worklet'
import { warmthChoices, warmthFace, warmthKind } from './audiowarmer-face'
import { emit } from './events'
import './face-picker'
import { insertStatus } from './insert-status'
import './maker-mark'
import { OutputDevice } from './output-device'
import { PanelOutput } from './panel-output'
import './picture-choice'
import type { PictureOption } from './picture-choice'
import './spring-pool'
import style from './styles/audiowarmer-device.css'

const recipes = new Map<TrackId, Record<string, Partial<Settings>>>()
function programs(track: TrackId) {
  let bank = recipes.get(track)
  if (!bank) {
    bank = Object.fromEntries(Object.entries(warmPresets).map(([name, patch]) => [name, localPatch(track, patch)]))
    recipes.set(track, bank)
  }
  return bank
}

const drawing = (line: string) => html`<svg viewBox="0 0 48 18" aria-hidden="true" fill="none"
  stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${svg`<path d=${line}/>`}</svg>`
const bands: readonly PictureOption[] = [
  { id: '0', label: 'One band', picture: drawing('M2 16C10 16 9 4 18 4H30C39 4 38 16 46 16') },
  { id: '1', label: 'Three bands', picture: drawing('M2 16C6 16 5 4 9 4S13 16 17 16C21 16 20 4 24 4S27 16 31 16C35 16 35 4 39 4S42 16 46 16') },
]
const decibels = (db: number) => String(Math.round(db)).replace('-', '−') + ' dB'

export class AudiowarmerDevice extends OutputDevice {
  static override styles = [...super.styles, style]
  static override properties = { ...super.properties, track: {}, state: { state: true } }
  declare track: TrackId
  private readonly outputs = new PanelOutput(this)
  /** What the running warmer last said of itself. */
  declare private state: StripReading['state'] | undefined

  private get keys() { return deviceKeys(this.track) }
  private get bypassed() { return this.settings[this.keys.audioWarmBypass] >= .5 }
  private get active() {
    return !!this.running && !this.bypassed && !!this.settings[this.keys.audioWarmMix] && !!this.outputs.destination
  }
  private readonly preview = (id: WarmModel) => warmthFace(id, this.settings[this.keys.audioWarmDrive])
  private choose(event: CustomEvent<WarmModel>) {
    event.stopPropagation()
    const model = warmModels.indexOf(event.detail)
    if (model >= 0) this.pick('audioWarmModel', model)
  }
  private readonly sample = () => {
    const reading = this.audio?.warmth?.(this.track)?.read()
    this.state = reading?.state
    return reading
  }
  private readonly tell = (level: number, squeeze: number) => {
    const [into, back] = this.renderRoot.querySelectorAll('.read b')
    const first = level <= -59 ? '−∞' : decibels(level), second = squeeze < .5 ? '0 dB' : decibels(squeeze)
    if (into && into.textContent !== first) into.textContent = first
    if (back && back.textContent !== second) back.textContent = second
  }
  private pick(key: WarmKey, value: number) {
    this.tune({ [this.keys[key]]: value })
  }
  private stone(key: WarmKey) {
    return this.dial(this.keys[key], audiowarmer.controls[key][0])
  }
  protected override render() {
    const s = this.settings, k = this.keys, [, , hottest] = audiowarmer.controls.audioWarmDrive
    const model = warmModel(s[k.audioWarmModel])
    const status = insertStatus(s, this.track, this.outputs, {
      bypassed: this.bypassed, mix: s[k.audioWarmMix], running: !!this.running, state: this.active ? this.state : undefined,
    })
    return html`<section class="chassis" aria-label="AUDIOWARMER warmer">
      <device-strip label="AUDIOWARMER" .field=${k.audioWarmBypass} .enabled=${!this.bypassed}
        .hint=${audiowarmer.advice.audioWarmBypass} .settings=${this.base ?? s} .recipes=${programs(this.track)}
        @power-change=${(e: CustomEvent<boolean>) => this.pick('audioWarmBypass', +!e.detail)}>
        <div slot="modulation">${this.routing(k.audioWarmBypass, 'AUDIOWARMER bypass')}</div>
      </device-strip>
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
          ${this.stone('audioWarmDrive')}
          <spring-pool .active=${this.active} .drive=${s[k.audioWarmDrive] / hottest}
            .sample=${this.sample} .tell=${this.tell}></spring-pool>
        </div>
        <div class="side">
          <div class="circuit">
            <div class="caption">
              <span>Vintage model</span>
              <span>${warmthKind(model)}</span>
            </div>
            <face-picker label="AUDIOWARMER model" .setting=${k.audioWarmModel}
              .hint=${audiowarmer.advice.audioWarmModel} .value=${model} .options=${warmthChoices}
              .preview=${this.preview} @focusin=${() => emit(this, 'focus-mix', k.audioWarmModel)}
              @choose=${this.choose}></face-picker>
            ${this.routing(k.audioWarmModel, 'Vintage model')}
          </div>
          <div class="stones">${this.stone('audioWarmLow')}${this.stone('audioWarmHigh')}${this.stone('audioWarmSpeed')}</div>
          <div class="bands">
            <picture-choice .options=${bands} .value=${String(Math.round(s[k.audioWarmBands]))} .label=${audiowarmer.controls.audioWarmBands[0]}
              .hint=${audiowarmer.advice.audioWarmBands} .setting=${k.audioWarmBands}
              @choose=${({ detail }: CustomEvent<string>) => this.pick('audioWarmBands', Number(detail))}></picture-choice>
            ${this.routing(k.audioWarmBands, audiowarmer.controls.audioWarmBands[0])}
          </div>
          <div class="way">
            ${this.slider(k.audioWarmCeiling, 'Ceiling')}${this.slider(k.audioWarmOutput, 'Output')}${this.slider(k.audioWarmMix, 'Mix')}
          </div>
          <maker-mark></maker-mark>
        </div>
      </div>
    </section>`
  }
}
customElements.define('audiowarmer-device', AudiowarmerDevice)
