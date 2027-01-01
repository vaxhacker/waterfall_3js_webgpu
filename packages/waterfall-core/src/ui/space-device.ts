import { watchTuning } from '@waterfallsim/studio/ui/concert-tuning'
import { html, nothing } from 'lit'
import { insertOwners } from '@waterfallsim/studio/scene/insert-design'
import { combVoices, dubModels, echoHeads, echoTime,
  spaceAdvice, spaceControls, spaceLabels, spaceMix, spacePower, spacePresets, type SpaceEffect, type SpaceKey } from '@waterfallsim/studio/scene/space-design'
import type { Field } from '@waterfallsim/studio/ui/fields'
import { MeteredInsert } from '@waterfallsim/studio/ui/insert-status'
import { pitchName } from '@waterfallsim/studio/scene/note'
import { headPositions, noteHz } from '@waterfallsim/studio/ui/space-display'
import { chordMenu, deckMenu, dubMenu, headMenu } from '@waterfallsim/studio/ui/space-menu'
import '@waterfallsim/studio/ui/space-pad'
import { reelBank } from '@waterfallsim/studio/ui/reel-bank'
import chassis from './styles/valve-bank.css'
import style from './styles/space-device.css'
import column from './styles/column-face.css'

const space = { controls: spaceControls, advice: spaceAdvice }

class SpaceDevice extends MeteredInsert<SpaceKey> {
  private readonly tuning = watchTuning(this)
  static override styles = [...super.styles, style, chassis, column]
  static override properties = { ...super.properties, effect: {}, inspectBoth: { state: true } }
  declare effect: SpaceEffect
  declare private inspectBoth: boolean
  protected readonly design = space
  protected get powerKey() { return spacePower[this.effect] }
  protected override get mix() { return this.settings[this.keys[spaceMix[this.effect]]] }
  protected get unit() {
    return this.effect === 'Comb' ? this.audio?.resonator?.(this.track) : this.audio?.dub?.(this.track)
  }

  // Explorer can reveal a hidden dial without changing the running model.
  openSetting(field: Field) {
    const owner = insertOwners.get(field)
    if (owner?.device !== 'SPACEDUB' || this.effect !== 'SPACEDUB' || owner.id !== this.track) return
    const tape = Math.round(this.settings[this.keys.audioDubModel]) === 2
    const common = ['audioDubMix', 'audioDubModel', 'audioDubBypass', 'audioDubCut']
    const phase = tape && Math.round(this.settings[this.keys.audioEchoMachine]) === 7
    const sweep = ['audioEchoMachine', 'audioEchoClock', 'audioEchoTime', 'audioDubCenter',
      'audioEchoAge', 'audioEchoFlutter', 'audioEchoCross', 'audioEchoFeedback']
    this.inspectBoth = !common.includes(owner.key) && (phase ? !sweep.includes(owner.key) : owner.key.startsWith('audioEcho') !== tape)
  }
  private get caption() {
    const s = this.settings, k = this.keys
    if (this.effect === 'Comb') return combVoices[Math.round(s[k.audioCombVoice])]
    const model = Math.round(s[k.audioDubModel])
    if (model !== 2) return dubModels[model]
    const circuit = Math.round(s[k.audioEchoMachine])
    const ms = echoTime(s[k.audioEchoTime], s[k.audioEchoClock], s.audioTempo, circuit)
    if (circuit === 7) return 'Phaser · ' + (1000 / ms).toFixed(2) + ' Hz · ' + Math.round(s[k.audioDubCenter]) + ' Hz centre'
    const mode = Math.round(s[k.audioEchoMode])
    const times = headPositions(s, k)
    const arrival = (n: number) => times ? times[n - 1]! * 1000 : ms * n
    if (mode === 11) return 'Spring only'
    const scale = !times && circuit >= 5 && !Math.round(s[k.audioEchoClock]) ? (circuit === 5 ? '½ × ' : '¼ × ') : ''
    const readout = echoHeads(mode).map(n => scale ? Math.round(arrival(n) * 100) / 100 : Math.round(arrival(n))).join(' / ')
    return (scale ? scale + 'Free · ' : '') + readout + ' ms' + (mode >= 4 ? ' + spring' : '')
  }
  private recorder() {
    const s = this.settings, k = this.keys
    const spring = Math.round(s[k.audioEchoMode]) >= 4
    const reel = s[k.audioEchoStock] >= .5 || s[k.audioEchoRecordValve] >= .5 || s[k.audioEchoPlayValve] >= .5
    const label = Math.round(s[k.audioEchoMode]) === 11 ? 'Spring only · drag right for Duck, up for Spring'
      : reel ? 'Each repeat passes through Tape' : 'Choose a valve or stock to engage Tape'
    return html`<section class="reel" aria-label="Echo tape and spring">
      <header><strong>Record loop</strong><span class="face-note">${label}</span></header>
      ${reelBank(field => s[k[`audioEcho${field}`]],
        (field, label) => this.indexed(k[`audioEcho${field}`], label), field => this.knob(`audioEcho${field}`),
        Math.round(s[k.audioDubModel]) === 2 && Math.round(s[k.audioEchoMode]) !== 11 ? this.valveReader : undefined)}
      <div class="bank dial-bank" data-layout="reel">
        ${this.knobs('audioEchoTubePre', 'audioEchoSaturation', 'audioEchoBias', 'audioEchoBump', 'audioEchoTubePost', 'audioEchoSpeed')}
      </div>
      <div class="bank dial-bank" data-layout="reel">
        ${this.indexed(k.audioEchoDistance, 'Head spacing')}
        ${this.knobs('audioEchoInch1', 'audioEchoInch2', 'audioEchoInch3', 'audioEchoTime2', 'audioEchoTime3')}
      </div>
      <div class="coil">
        ${this.indexed(k.audioEchoCoils, 'Spring type')}
        ${this.knob('audioEchoDecay')}
        <span class="face-note">${!spring ? 'Heads 5–12 include the spring.' : !s[k.audioEchoSpring] ? 'Raise Spring to hear the tank.'
          : s[k.audioEchoCoils] >= .5 ? 'Three springs · Age adds movement and damping.' : 'Choose Three springs to adjust decay.'}</span>
      </div>
    </section>`
  }
  protected override render() {
    const s = this.settings, k = this.keys, id = this.effect
    const label = spaceLabels[id], comb = id === 'Comb'
    const tape = !comb && Math.round(s[k.audioDubModel]) === 2
    const both = !comb && this.inspectBoth
    const circuit = Math.round(s[k.audioEchoMachine])
    const phase = tape && circuit === 7 && !both
    const chorus = circuit === 5 || circuit === 6
    const status = this.status
    return html`<section class="chassis" aria-label=${label} data-effect=${id}>
      ${this.strip(label, spacePresets[id], comb ? nothing : this.latch('audioDubCut'))}
      <div class="plate display-title">
        <strong>${comb ? html`COMB<span> FILTER</span>` : html`SPACE<span>DUB</span>`}</strong>
        <div>${this.caption}<small>${status || (!comb && s[k.audioDubCut] >= .5 ? 'Input closed · tails live' : 'Input open')}</small></div>
      </div>
      ${both ? html`<button class="inspect" @click=${() => { this.inspectBoth = false }}>
        <span class="face-note">Editing both banks · </span>Show active only</button>` : nothing}
      <div class="selectors" ?data-tape=${tape || both}>
        ${comb ? this.model('audioCombVoice', chordMenu) : this.model('audioDubModel', dubMenu)}
        ${tape || both ? html`
          ${this.choice('audioEchoMachine', 'Delay circuit')}
          ${phase ? nothing : html`
            ${this.model('audioEchoModel', deckMenu)}
            ${this.model('audioEchoMode', headMenu)}`}
          ${this.beatStrip(k.audioEchoClock, phase ? 'Sweep step × 8' : spaceControls.audioEchoClock[0])}` : nothing}
      </div>
      <space-pad class="display-picture" .scene=${this.editVisit} .track=${this.track} .effect=${id} .settings=${this.base ?? s} .live=${s}
        .sample=${this.sample} .active=${this.active}></space-pad>
      <div class="bank dial-bank" data-layout=${comb ? 'comb' : tape ? 'tape' : 'space'}>
        ${comb ? html`<div class="pitch">
          ${this.knob('audioCombPitch')}
          <output>${pitchName(noteHz(s[k.audioCombPitch]))} · ${(noteHz(s[k.audioCombPitch]) * this.tuning() / 440).toFixed(1)} Hz</output>
        </div>${this.knobs('audioCombRing', 'audioCombDamp', 'audioCombSpread')}` : nothing}
        ${phase ? html`
          ${this.knob('audioDubCenter', 'Centre')}
          ${this.knob('audioEchoTime', 'Free step')}
          ${this.knob('audioEchoAge', 'Depth')}
          ${this.knob('audioEchoFlutter', 'Drift')}
          ${this.knob('audioEchoCross', 'Spread')}
          ${this.knob('audioEchoFeedback')}` : tape || both ? html`
          ${this.knobs('audioEchoTime', 'audioEchoFeedback', 'audioEchoDrive')}
          ${this.knob('audioEchoAge', chorus ? 'Depth' : 'Age')}
          ${this.knobs('audioEchoBass', 'audioEchoTreble', 'audioEchoCross', 'audioEchoSpring', 'audioEchoDuck',
            'audioEchoPitch', 'audioEchoFlutter')}` : nothing}
        ${!comb && (!tape || both) ?
          this.knobs('audioDubSize', 'audioDubDecay', 'audioDubCenter', 'audioDubDrift', 'audioDubRegen', 'audioDubSwing') : nothing}
        ${this.knob(spaceMix[id])}
      </div>
      ${(tape && !phase) || both ? this.recorder() : nothing}
    </section>`
  }
}
customElements.define('space-device', SpaceDevice)
