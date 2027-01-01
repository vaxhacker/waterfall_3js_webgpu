import { amplitudeDb } from '@waterfallsim/sdk/audio/decibels'
import { html, LitElement, nothing } from 'lit'
import { gluePresets } from '@waterfallsim/studio/scene/glue-design'
import { detectorLanes, firstSceneLane, sensorLabel } from '@waterfallsim/studio/scene/scene-signals'
import type { Sidechain } from '@waterfallsim/studio/scene/sidechain'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { glueAttack, glueModels, glueNotes, glueRelease, glueVoice, glueVoices, hardwareNotes } from '@waterfallsim/studio/scene/glue-models'
import { glueResponse } from '@waterfallsim/studio/ui/glue-response'
import type { ProbeDials } from '@waterfallsim/studio/ui/glue-probes'
import '@waterfallsim/studio/ui/glue-bench'
import { RackConnection } from '@waterfallsim/studio/ui/rack-audio'
import { SettingsPanel, emit } from '@waterfallsim/studio/ui/fields'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import {deviceKeys, localPatch, trackName, type TrackId} from '@waterfallsim/studio/scene/insert-design'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import { needleScale } from '@waterfallsim/studio/ui/needle-gauge'
import '@waterfallsim/studio/ui/device-strip'
import '@waterfallsim/studio/ui/chain-lane'
import { TitledFace } from '@waterfallsim/studio/ui/titled-face'
import styles from './styles/compressor.css'
import column from './styles/column-face.css'
import meterStyles from './styles/gain-reduction.css'

const showTime = (ms: number) => ms < 1 ? Math.round(ms * 1000) + ' µs' : +ms.toFixed(2) + ' ms'
const scale = needleScale({
  width: 236, height: 92, pivot: 84, radius: 96, radiusY: 53,
  marks: [36, 20, 12, 8, 4, 2, 1, 0], warning: [36, 12],
  // Half travel at ln(1 + d) = ln(37)/2, or about 5.08 dB of reduction.
  angle: db => 1.18 * (1 - 2 * Math.log1p(db) / Math.log(37)),
})

// A compressed scale keeps the first two decibels legible alongside the
// large reductions of a ducking test. Update only this small meter.
class GlueGauge extends LitElement {
  static override properties = { running: { type: Boolean }, track: {}, enabled: { type: Boolean } }
  declare running: boolean
  // A carried visit can change physical decks without any dial changing.
  private readonly port = new RackConnection(this)
  declare enabled: boolean
  declare track: TrackId
  static override styles = [...foundation, meterStyles]
  constructor(){
    super()
    new VisibleMeter(this, 50, () => this.enabled && this.running)
  }
  protected override render() {
    const audio = this.enabled && this.running ? this.port.current : undefined
    const meter = this.track === 'Master' ? audio?.glue : audio?.insert(this.track)?.glue
    const gr = meter?.reduction ?? 0
    const db = gr.toFixed(1)
    const input = meter?.input ? Math.round(amplitudeDb(meter.input)) : '−∞'
    const state = !this.enabled ? 'Bypassed'
      : !meter ? 'Playback stopped'
      : meter.state === 'loading' ? 'Starting'
      : meter.state === 'unavailable' ? 'AudioWorklet unavailable · dry'
      : meter.state === 'waiting' ? 'Waiting for input · dry'
      : `Key ${input} dBFS · Match +${meter.match.toFixed(1)} dB`
    return html`<needle-gauge .scale=${scale} .value=${gr} .label=${trackName(this.track) + ' gain reduction'}
      .text=${db + ' dB'} caption="REDUCTION" detail="dB"
      data-tip="Gain reduction before makeup and dry blend. Small changes move the needle farther."></needle-gauge>
    <output><b>${db} dB reduction</b><small>${state}</small></output>`
  }
}
customElements.define('glue-gauge', GlueGauge)

const programs=(track:TrackId)=>gluePresets.map(({patch,...info})=>({...info,patch:localPatch(track,patch)}))

/** Master, instruments and returns use the same knobs. The detector only
 * supplies an envelope, never the raw input track. */
export class MasterCompressor extends SettingsPanel {
  static override properties={track:{},running:{type:Boolean},base:{attribute:false},stripKeys:{attribute:false}}
  static override styles=[...super.styles,styles,column]
  private readonly titled = new TitledFace(this)
  declare base?: Settings
  declare stripKeys?: import('@waterfallsim/studio/ui/chain-lane').StripKeys
  protected override get writtenDials() { return this.base ?? super.writtenDials }
  declare track:TrackId
  declare running?:boolean
  private chain?:Sidechain
  private presets=programs('Master')
  private refresh=()=>this.requestUpdate()

  constructor(){
    super()
    this.track='Master'
  }
  protected override willUpdate(changes:Map<PropertyKey,unknown>){
    if (changes.has('track')) {
      this.presets = programs(this.track)
      this.comparing = false
    }
  }
  override connectedCallback(){
    super.connectedCallback()
    emit(this,'get-chain',(c:Sidechain)=>{this.chain=c})
    this.chain?.addEventListener('status',this.refresh)
  }
  override disconnectedCallback(){
    this.chain?.removeEventListener('status',this.refresh)
    super.disconnectedCallback()
  }
  // The response follows the written knobs. A live LFO must not force a
  // new 600 ms simulation every animation frame or move a control in hand.
  // The gauge below remains the actual live gain reduction.
  private response?: ReturnType<typeof glueResponse>
  private signature = ''
  private comparing = false
  private snapshot?: ProbeDials
  private toggleComparison() {
    this.comparing = !this.comparing
    this.requestUpdate()
    if (!this.comparing) this.renderRoot.querySelector<HTMLButtonElement>('.response')?.focus({ preventScroll: true })
  }

  private circuit() {
    const s = this.writtenDials, k = deviceKeys(this.track)
    const base = Math.round(s[k.audioGlueModel])
    const machine = Math.round(s[k.audioGlueMachine])
    const model = glueVoice(base, machine)
    const name = glueVoices[model] ?? 'Clean'
    const note = machine ? hardwareNotes[machine] : glueNotes[glueModels[base] ?? 'Clean']
    const attack = s[k.audioGlueAttack], release = s[k.audioGlueRelease]
    const ratio = s[k.audioGlueRatio], knee = s[k.audioGlueKnee], limit = s[k.audioGlueRange], auto = s[k.audioGlueAuto]
    const signature = [base, machine, attack, release, ratio, knee, limit, auto].join('/')
    // Only pass a new object to the bench when a written probe setting
    // changes. Color affects the tone measurement but never the pulse.
    const color = s[k.audioGlueColor]
    const changed = signature !== this.signature
    if (!this.snapshot || changed || this.snapshot.audioGlueColor !== color) {
      this.snapshot = { audioGlueModel: base, audioGlueMachine: machine, audioGlueAttack: attack, audioGlueRelease: release,
        audioGlueRatio: ratio, audioGlueKnee: knee, audioGlueRange: limit, audioGlueAuto: auto, audioGlueColor: color }
    }
    if (!this.response || changed) {
      this.signature = signature
      this.response = glueResponse(this.snapshot)
    }
    const live = glueVoices[glueVoice(this.settings[k.audioGlueModel], this.settings[k.audioGlueMachine])]
    const { path, peak } = this.response
    const caption = 'Gain reduction for a 160 ms pulse 12 dB above threshold, then 440 ms of silence. The plot uses the saved controls.'
    return html`
      <div class="circuit">
        <div class="selectors">
          ${this.indexed(k.audioGlueMachine, 'Hardware')}
          ${this.indexed(k.audioGlueModel, 'Circuit', machine ? 'Switch Hardware off to hear this circuit.' : undefined)}
        </div>
        <button class="response" data-tip=${caption} aria-label="Compare circuits"
          aria-expanded=${this.comparing} @click=${this.toggleComparison}>
          <svg viewBox="0 0 72 36" role="img" aria-label=${caption + ' Peak reduction ' + peak.toFixed(1) + ' dB.'}>
            <path class="grid" d="M4 6H68M4 12H68M4 18H68M4 24H68M4 30H68M8 3V33M24 3V33M40 3V33M56 3V33M68 3V33"/>
            <path class="pulse" d="M5 32H8V6H24V32H68"/>
            <path class="trace" d=${path}/>
          </svg>
          <span>Pulse · ${peak.toFixed(1)} dB</span>
          <b>Compare circuits</b>
        </button>
        <div class="voice face-note">
          <strong>${name}${live && live !== name ? ' · Live ' + live : ''}</strong>
          <span>${note}</span>
          <small data-tip="Nominal circuit timing before the detector and automatic recovery.">
            Attack ${showTime(glueAttack(model, attack))} · Release ${showTime(glueRelease(model, release))}
          </small>
        </div>
        <div class="color-stage" ?data-idle=${live === 'Clean'}>
          ${this.dial(k.audioGlueColor, 'Color')}
          ${live === 'Clean' ? html`<small class="face-note">Stored · Clean skips Color</small>` : nothing}
        </div>
      </div>
      ${this.comparing ? html`<glue-bench .dials=${this.snapshot} @dismiss=${this.toggleComparison}
        @use-circuit=${(event: CustomEvent<number>) => {
          // Bench references use private voice indices. Convert to the saved
          // knobs in a single edit. Never write an index above 6 to either.
          const voice = event.detail
          if (!Number.isInteger(voice) || voice < 0 || voice >= glueVoices.length) return
          if (voice >= glueModels.length) this.tune({ [k.audioGlueMachine]: voice - glueModels.length + 1 })
          else if (!machine) this.tune({ [k.audioGlueModel]: voice })
          else if (voice === base) this.tune({ [k.audioGlueMachine]: 0 })
          else this.tune({ [k.audioGlueModel]: voice, [k.audioGlueMachine]: 0 })
        }}>
      </glue-bench>` : nothing}
    `
  }
  private describe(key:number){
    const strip = this.stripKeys?.choices.find(row => row.id === this.stripKeys?.selected)
    if (strip) return strip.label + (strip.device ? ' alone drives reduction, even on a shared track.' : ' drives reduction before strip effects, mute and fader.') + ' Low cut filters the key only.'
    const mode=this.chain?.mode
    if(key===-1)return 'Self listens to this strip before compression. Low cut filters the detector only.'
    if(key>=firstSceneLane)return sensorLabel(key)+' drives reduction from the simulation, even with no audio input.'
    if(!mode)return 'Waiting for an audio input. This strip passes through unchanged.'
    if(mode==='Mic')return 'Microphone capture mutes playback. Use a tab or file to hear compression.'
    if(mode==='Mix')return 'The detector hears the full mix before Master compression.'
    if(mode==='Water'&&!this.settings.senseFalls&&(key===1||key===3))return 'Waterfall pickup is at zero. Enable flow in Sens0R for Crest and Spray.'
    return mode+' input drives reduction. Input sets sensitivity, attack and release.'
  }
  protected override render(){
    const s=this.settings, k=deviceKeys(this.track)
    const active=s[k.audioGlueMix]>0 && s[k.audioGlueBypass]<0.5
    const source=detectorLanes[Math.round(s[k.audioGlueSource])]??-1
    const savedSource=detectorLanes[Math.round(this.writtenDials[k.audioGlueSource])]??-1
    const strip = html`
      <device-strip label="Glue" .field=${k.audioGlueBypass} .mix=${k.audioGlueMix} .subject=${trackName(this.track)+' Glue'}
        hint="Compress this strip. Off keeps the settings and passes the original through. Turning on at zero mix restores 100%."
        .settings=${this.writtenDials} .recipes=${this.presets}>
        <div slot="modulation">${this.routing(k.audioGlueBypass,'Glue bypass')}</div>
        <div class="sidechain">
          <chain-lane .stripKeys=${this.stripKeys} .field=${k.audioGlueSource} detector .lane=${savedSource}
            @lane-change=${(e:CustomEvent<number>)=>{
              const step=detectorLanes.indexOf(e.detail)
              if(step>=0)this.tune({[k.audioGlueSource]:step})
            }}></chain-lane>
          ${this.routing(k.audioGlueSource,'Glue detector')}
        </div>
      </device-strip>`
    // Without a preset picker the key fits beside the two circuit menus.
    return html`
      ${this.titled.on ? nothing : strip}
      <section class="chassis stack-choices" aria-label=${trackName(this.track)+' compressor'}>
        ${this.circuit()}
        ${this.titled.on ? strip : nothing}
        <div class="instruments">
          <div class="bank detector dial-bank">
            ${this.dial(k.audioGlueThreshold,'Threshold')}
            ${this.dial(k.audioGlueRatio,'Ratio')}
            ${this.dial(k.audioGlueKnee,'Knee')}
            ${this.dial(k.audioGlueRange,'Limit')}
          </div>
          <div class="meter">
            <glue-gauge .track=${this.track} .running=${this.running !== false} .enabled=${active}></glue-gauge>
            <div class="legend face-note">${this.describe(source)}</div>
          </div>
          <div class="bank time">
            ${this.dial(k.audioGlueAttack,'Attack')}
            ${this.dial(k.audioGlueRelease,'Release')}
            ${this.dial(k.audioGlueAuto,'Auto release')}
            ${source===-1 || this.stripKeys?.selected ? this.dial(k.audioGlueHPF,'Key low cut'):nothing}
            ${this.indexed(k.audioGlueLookahead, 'Lookahead')}
          </div>
        </div>
        <div class="bank output">
          ${this.dial(k.audioGlueMakeup,'Makeup')}
          ${this.dial(k.audioGlueMatch,'Match level')}
          ${this.dial(k.audioGlueMix,'Mix')}
        </div>
      </section>
    `
  }
}
customElements.define('master-compressor',MasterCompressor)
