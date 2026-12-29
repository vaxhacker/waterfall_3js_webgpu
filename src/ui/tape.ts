import { html, nothing, type PropertyValues } from 'lit'
import { insertBlock } from '@waterfallsim/studio/ui/channel-status'
import { deviceKeys, isReturn, trackName, type TrackId } from '@waterfallsim/studio/scene/insert-design'
import { deckKey, deckProgram, tapePower } from '@waterfallsim/studio/scene/tape-address'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { RackConnection } from '@waterfallsim/studio/ui/rack-audio'
import { returnStatus } from '@waterfallsim/studio/ui/return-status'
import { serviceChoices, serviceKeys, type ServiceField } from '@waterfallsim/studio/scene/tape-service-design'
import type { TapeFrame } from '@waterfallsim/studio/scene/tape-kernel'
import '@waterfallsim/studio/ui/tape-scope'
import { toggleButton } from '@waterfallsim/sdk/controls/toggle'
import { tapeSignalKeys, headDials, tapePresets, tapeSpeeds, type TapeHead, type TapeId } from '@waterfallsim/studio/scene/tape-design'
import { SettingsPanel, type Field } from '@waterfallsim/studio/ui/fields'
import '@waterfallsim/studio/ui/tape-meters'
import '@waterfallsim/studio/ui/device-strip'
import { reelBank } from '@waterfallsim/studio/ui/reel-bank'
import chassis from './styles/valve-bank.css'
import styles from './styles/tape.css'

// Partition the controls by engineering task. Only mount the selected
// panel so a collapsed deck adds no route widgets or analysis work.
const pages = [
  ['Alignment', 'Quality', 'Profile', 'Group', 'RecEQ', 'ReproEQ', 'Emphasis', 'Record', 'Makeup', 'Headroom', 'Reference', 'Flux', 'Clip', 'MediumOff'],
  ['Heads', 'WriteGap', 'ReadGap', 'Thickness', 'Spacing', 'Width', 'Azimuth'],
  ['Noise', 'Noise', 'Encode', 'Decode', 'Asperity', 'Leak'],
  ['Flange', 'Flange', 'Pressure', 'Range', 'Sweep', 'Invert', 'Throw'],
] as const satisfies readonly (readonly [string, ...ServiceField[]])[]
// Only settings that can change the stationary transfer require a new
// sweep. Neither an edit to group ownership nor a running flange should
// repeatedly cancel a worker that is trying to finish a measurement.
const unmeasured = new Set<keyof TapeHead>(['Wear', 'Hiss', 'Asperity', 'Noise',
  'Wow', 'Flutter', 'Warble', 'Flange', 'Pressure', 'Range', 'Sweep', 'Invert', 'Throw'])
const measured = tapeSignalKeys.filter(k => !unmeasured.has(k))
const ipsHints = ['Cassette', 'Home recording', 'Open reel', 'Studio', 'Mastering']
function programs(id:TrackId) {
  return tapePresets.map(({patch,name,description})=>({
    name,
    description: isReturn(id) ? description + ' Turns on tape. Keeps return level and sends.'
      : description + ' Turns tape on at 100% mix for '+trackName(id)+'.',
    patch: deckProgram(id, patch),
  }))
}

/** The host selects a destination. The deck can only edit its own head.
 * Return tape is wet-only. Routing belongs to the sending channel strip. */
export class TapeStudio extends SettingsPanel {
  static override properties = {servicePage:{state:true},track:{},running:{type:Boolean},base:{attribute:false}}
  static override styles = [...super.styles,styles,chassis]
  declare private servicePage: number
  private testFrame: TapeFrame | undefined
  declare base?: Settings
  protected override get writtenDials() { return this.base ?? super.writtenDials }
  declare track:TrackId
  declare running:boolean
  private readonly port = new RackConnection(this)
  private presets = programs('Master')
  constructor(){
    super()
    this.servicePage = -1
    this.track='Master'
  }
  protected override willUpdate(changes:PropertyValues<this>) {
    if(changes.has('track')) this.presets=programs(this.track)
  }
  private readonly reader = (lane:TapeId) => this.track==='Master'||isReturn(this.track)
    ? this.port.current?.tapeMeter(lane) : this.port.current?.insert(this.track)?.tape
  private readonly readValves = () => this.reader(isReturn(this.track) ? this.track : 'Tape')?.valves
  private status(){
    const s=this.settings, id=this.track
    if (s[tapePower(id)] >= 0.5) return 'Bypassed'
    if(!s.audioLevel) return 'Master level 0'
    if(!isReturn(id)){
      const k=deviceKeys(id)
      if (!s[k.audioTapeMix]) return 'Mix at zero'
      return insertBlock(s, id)
    }
    return returnStatus(s, id)
  }
  private key(field:keyof TapeHead) {
    return deckKey(this.track, field)
  }
  private head(field:keyof TapeHead) {
    return this.dial(this.key(field),headDials.controls[field][0])
  }
  openSetting(field: Field) {
    const hit = serviceKeys.find(name => this.key(name) === field)
    if (hit) this.servicePage = pages.findIndex(([, ...keys]) => keys.some(name => name === hit))
  }
  private measure() {
    // A moving meter, unrelated parameter or LFO tick must not restart
    // a measurement. Use only the written values of the selected strip.
    const settings = this.writtenDials
    if (!this.testFrame || measured.some(k => this.testFrame![k] !== settings[this.key(k)])) {
      const next = { Mix: 100 } as TapeFrame
      for (const field of tapeSignalKeys) next[field] = settings[this.key(field)]
      this.testFrame = next
    }
    return this.testFrame
  }
  private serviceField(field: ServiceField) {
    const key = this.key(field), [label, , max] = headDials.controls[field]
    if (field in serviceChoices) return this.indexed(key, label)
    if (max !== 1) return this.head(field)
    const active = this.writtenDials[key] >= .5
    return html`<div class="service-switch">
      ${toggleButton({
        text: field === 'Throw' ? 'Throw reel' : label, setting: key,
        hint: headDials.advice[field], pressed: active,
      }, () => this.tune({ [key]: +!active }))}
      ${this.routing(key, label)}
    </div>`
  }
  private service() {
    const open = this.servicePage >= 0
    const [title, ...fields] = pages[this.servicePage] ?? pages[0]
    const model = this.settings[this.key('Profile')]
    const quality = Math.round(this.settings[this.key('Quality')])
    // A live valve solves a circuit for both ears at every internal
    // sample. Warn at the point of selection, without silently changing
    // the authored rate for a different device or offline export.
    const valves = (this.settings[this.key('RecordValve')] >= .5 && this.settings[this.key('TubePre')] > 0 ||
      this.settings[this.key('PlayValve')] >= .5 && this.settings[this.key('TubePost')] > 0)
    return html`<section class="service" aria-label="Tape service">
      <button class="service-toggle" type="button" aria-expanded=${open}
        @click=${() => { this.servicePage = open ? -1 : 0 }}>
        <strong>${open ? '−' : '+'} Service</strong>
        <span>${serviceChoices.Profile[Math.round(model)]} · ${2 << quality}×</span>
      </button>
      ${open ? html`<nav aria-label="Service section">${pages.map(([page], i) =>
        html`<button type="button" aria-pressed=${this.servicePage === i}
          @click=${() => { this.servicePage = i }}>${page}</button>`)}</nav>
        <div class="service-grid" aria-label=${title}>
          ${fields.map(field => this.serviceField(field))}
        </div>
        <p>${Math.round(this.settings[this.key('Machine')]) === 6 ? 'DAT uses its own clock. Trim and Mix still apply. Analog settings are retained for the next reel.'
          : title === 'Heads' && model < .5 ? 'Choose Physical head or 911 reference in Alignment to hear the dimensions.'
          : title === 'Flange' ? 'Manual follows pressure. Select Triggered and use Throw reel for a single pass.'
          : title === 'Noise' ? 'Raise Hiss on the deck for tape noise. Continuous keeps it between notes.'
          : model >= 1.5 ? '911 replaces the stock. Recall 911 · 15 for the 320 nWb/m NAB alignment.'
          : 'Higher quality uses more CPU. Flux sets the 911 recording level.'}</p>
        ${quality === 2 || quality === 1 && valves ? html`<p class="cpu">
          ${quality === 2 ? '8× is best for offline rendering.' : '4× with valves can strain a live mix.'}
          Use Economy on other decks if playback breaks up.</p>` : nothing}
        <tape-scope .frame=${this.measure()}></tape-scope>` : nothing}
    </section>`
  }
  protected override render(){
    const s=this.settings, id=this.track, k=deviceKeys(id)
    const wet=isReturn(id)
    const lane=wet?id:'Tape'
    const key=this.key('Speed')
    const ips=this.writtenDials[key]
    const bypass=tapePower(id)
    const standard=tapeSpeeds.some(speed=>speed===ips)
    return html`<device-strip .field=${bypass} label="Tape" .subject=${trackName(id)+' tape'}
        .hint=${wet?'Process this return with tape. Off keeps the head settings and all other devices.':'Process this strip with stereo tape. Turning off preserves the current mix and head settings.'}
        .mix=${k.audioTapeMix} .settings=${this.writtenDials} .recipes=${this.presets}>
        <div slot="modulation">${this.routing(bypass,'Tape bypass')}</div>
        <label class="ips">Speed
          <select aria-label="Standard tape speed" aria-description="Set a standard speed in inches per second. Use Speed below for continuous adjustment."
            @change=${(e:Event)=>this.tune({[key]:Number((e.target as HTMLSelectElement).value)})}>
            ${standard?nothing:html`<option selected disabled>${ips} IPS</option>`}
            ${tapeSpeeds.map((v,i)=>html`<option value=${v} .selected=${ips===v} title=${ipsHints[i]}>${v} IPS</option>`)}
          </select>
        </label>
      </device-strip>
      <section class="deck" aria-label=${trackName(id)+' stereo tape'}>
        <div class="recorder">
          ${this.indexed(this.key('Machine'), 'Recorder')}
          ${this.indexed(this.key('Digital'), 'DAT clock')}
        </div>
        <tape-meters .reference=${s[this.key('Reference')]} .lane=${lane} .running=${this.running} .status=${this.status()} .reader=${this.reader}
          .speed=${s[key]} .pre=${s[this.key('TubePre')]} .post=${s[this.key('TubePost')]}></tape-meters>
        <div class="row tone">
          ${this.head('TubePre')}${this.head('Saturation')}${this.head('Bias')}
          ${this.head('Bump')}${this.head('TubePost')}${this.head('Trim')}
        </div>
        ${reelBank(field => s[this.key(field)],
          (field, label) => this.indexed(this.key(field), label), field => this.head(field),
          this.running && s[bypass] < .5 && (!k.audioTapeMix || s[k.audioTapeMix]) ? this.readValves : undefined)}
        <div class="row">
          ${this.head('Speed')}${this.head('Wow')}${this.head('Flutter')}${this.head('Warble')}
          ${this.head('Wear')}${this.head('Hiss')}
        </div>
        ${this.service()}
        ${k.audioTapeMix?html`<div class="blend">${this.slider(k.audioTapeMix,'Tape mix')}</div>`:nothing}
      </section>`
  }
}
customElements.define('tape-studio',TapeStudio)
