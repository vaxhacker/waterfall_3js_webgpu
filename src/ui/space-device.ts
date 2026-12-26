import { html, nothing } from 'lit'
import { deviceKeys, insertOwners, localPatch, type TrackId } from '../sim/insert-design'
import { combVoices, dubModels, echoClocks, echoHeads, echoModels, echoModes, echoTime,
  spaceAdvice, spaceControls, spaceLabels, spaceMix, spacePower, spacePresets, type SpaceEffect, type SpaceKey } from '../sim/space-design'
import type { Settings } from '../sim/settings'
import type { StripReading } from '../sim/strip-worklet'
import type { Field } from './fields'
import { insertStatus } from './insert-status'
import { OutputDevice } from './output-device'
import { noteHz } from './space-display'
import './space-pad'
import style from './styles/space-device.css'

const recipes = new Map<string, Record<string, Partial<Settings>>>()
function programs(track: TrackId, id: SpaceEffect) {
  const key = track + id
  let bank = recipes.get(key)
  if (!bank) {
    bank = Object.fromEntries(Object.entries(spacePresets[id]).map(([name, patch]) => [name, localPatch(track, patch)]))
    recipes.set(key, bank)
  }
  return bank
}

class SpaceDevice extends OutputDevice {
  static override styles = [...super.styles, style]
  static override properties = { ...super.properties, track: {}, effect: {}, inspectBoth: { state: true }, state: { state: true } }
  declare track: TrackId
  declare effect: SpaceEffect
  declare private state: StripReading['state'] | undefined
  declare private inspectBoth: boolean
  // Explorer can reveal a hidden dial without changing the running model.
  openSetting(field: Field) {
    const owner = insertOwners.get(field)
    if (owner?.device !== 'SPACEDUB' || this.effect !== 'SPACEDUB' || owner.id !== this.track) return
    const tape = Math.round(this.settings[deviceKeys(this.track).audioDubModel]) === 2
    const common = ['audioDubMix', 'audioDubModel', 'audioDubBypass', 'audioDubCut']
    this.inspectBoth = !common.includes(owner.key) && owner.key.startsWith('audioEcho') !== tape
  }
  private readonly sample = () => {
    const unit = this.effect === 'Comb' ? this.audio?.resonator?.(this.track) : this.audio?.dub?.(this.track)
    const reading = unit?.read()
    this.state = reading?.state
    return reading
  }
  private knobs(...fields: SpaceKey[]) {
    return fields.map(field => this.dial(deviceKeys(this.track)[field], spaceControls[field][0]))
  }
  private cut() {
    const field = deviceKeys(this.track).audioDubCut, cut = this.settings[field] >= .5
    return html`<div class="cut">
      <button type="button" data-setting=${field} aria-pressed=${cut} data-tip=${spaceAdvice.audioDubCut}
        @click=${() => this.tune({ [field]: +!cut })}>Input cut</button>
      ${this.routing(field, 'Input cut')}
    </div>`
  }
  private get caption() {
    const s = this.settings, k = deviceKeys(this.track)
    if (this.effect === 'Comb') {
      const note = s[k.audioCombPitch]
      return combVoices[Math.round(s[k.audioCombVoice])] + ' · ' + noteHz(note).toFixed(1) + ' Hz'
    }
    const model = Math.round(s[k.audioDubModel])
    if (model !== 2) return dubModels[model]
    const ms = echoTime(s[k.audioEchoTime], s[k.audioEchoClock], s.audioTempo)
    const mode = Math.round(s[k.audioEchoMode])
    return mode === 11 ? 'Spring only' : echoHeads(mode).map(n => Math.round(ms * n)).join(' / ') + ' ms' + (mode >= 4 ? ' + spring' : '')
  }
  protected override render() {
    const s = this.settings, k = deviceKeys(this.track), id = this.effect
    const power = spacePower[id], label = spaceLabels[id], mix = s[k[spaceMix[id]]]
    const bypassed = s[k[power]] >= .5, running = !!this.running, comb = id === 'Comb'
    const tape = !comb && Math.round(s[k.audioDubModel]) === 2
    const both = !comb && this.inspectBoth
    const status = insertStatus(s, this.track, { bypassed, mix, running, state: this.state })
    return html`<section class="chassis" aria-label=${label} data-effect=${id}>
      <device-strip .label=${label} .field=${k[power]} .enabled=${!bypassed}
        .hint=${spaceAdvice[power]} .settings=${this.base ?? s} .recipes=${programs(this.track, id)}
        @power-change=${(e: CustomEvent<boolean>) => this.tune({ [k[power]]: +!e.detail })}>
        <div slot="modulation">${this.routing(k[power], label + ' bypass')}</div>
        ${comb ? nothing : this.cut()}
      </device-strip>
      <div class="plate">
        <strong>${comb ? html`COMB<span> FILTER</span>` : html`SPACE<span>DUB</span>`}</strong>
        <div>${this.caption}<small>${status || (!comb && s[k.audioDubCut] >= .5 ? 'Input closed · tails live' : 'Input open')}</small></div>
      </div>
      ${both ? html`<button class="inspect" @click=${() => { this.inspectBoth = false }}>
        Editing both banks · Show active only</button>` : nothing}
      <div class="selectors" ?data-tape=${tape || both}>
        ${comb ? this.indexed(k.audioCombVoice, 'Voicing', combVoices) : this.indexed(k.audioDubModel, 'Emulation', dubModels)}
        ${tape || both ? html`
          ${this.indexed(k.audioEchoModel, 'Vintage emulation', echoModels)}
          ${this.indexed(k.audioEchoMode, 'Playback heads', echoModes)}
          ${this.indexed(k.audioEchoClock, 'Head clock', echoClocks)}` : nothing}
      </div>
      <space-pad .track=${this.track} .effect=${id} .settings=${this.base ?? s} .live=${s}
        .sample=${this.sample} .active=${running && !bypassed && !!mix && !!s.audioLevel}></space-pad>
      <div class="bank" data-layout=${comb ? 'comb' : tape ? 'tape' : 'space'}>
        ${comb ? this.knobs('audioCombPitch', 'audioCombRing', 'audioCombDamp', 'audioCombSpread') : nothing}
        ${tape || both ?
          this.knobs('audioEchoTime', 'audioEchoFeedback', 'audioEchoDrive', 'audioEchoAge', 'audioEchoBass',
            'audioEchoTreble', 'audioEchoCross', 'audioEchoSpring', 'audioEchoDuck') : nothing}
        ${!comb && (!tape || both) ?
          this.knobs('audioDubSize', 'audioDubDecay', 'audioDubCenter', 'audioDubDrift', 'audioDubRegen', 'audioDubSwing') : nothing}
        ${this.knobs(spaceMix[id])}
      </div>
    </section>`
  }
}
customElements.define('space-device', SpaceDevice)
