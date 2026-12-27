import { html, nothing, type PropertyValues } from 'lit'
import { insertBlock } from './channel-status'
import { deviceKeys, isReturn, localPatch, trackName, type TrackId, type DeviceKey } from '../sim/insert-design'
import type { Settings } from '../sim/settings'
import type { FallsAudio } from '../sim/sound'
import { returnStatus } from './return-status'
import { headDials, tapeKey, tapePatch, tapePresets, tapeSpeeds, type TapeHead, type TapeId } from '../sim/tape-design'
import { emit, SettingsPanel } from './fields'
import './tape-meters'
import './device-strip'
import styles from './styles/tape.css'

const headSwitch = (id: TrackId) => isReturn(id) ? `audio${id}HeadBypass` as const : deviceKeys(id).audioTapeBypass
const ipsHints = ['Cassette', 'Home recording', 'Open reel', 'Studio', 'Mastering']
function programs(id:TrackId) {
  return tapePresets.map(({patch,name,description})=>({
    name,
    description: isReturn(id) ? description + ' Turns on tape. Keeps return level and sends.'
      : description + ' Turns tape on at 100% mix for '+trackName(id)+'.',
    patch:isReturn(id) ? { ...tapePatch(id,patch), [headSwitch(id)]: 0 } : localPatch(id,tapePatch('Tape',patch)),
  }))
}

/** The host selects a destination. The deck can only edit its own head.
 * Return tape is wet-only. Routing belongs to the sending channel strip. */
export class TapeStudio extends SettingsPanel {
  static override properties = {track:{},running:{type:Boolean},base:{attribute:false}}
  static override styles = [...super.styles,styles]
  declare base?: Settings
  protected override get writtenDials() { return this.base ?? super.writtenDials }
  declare track:TrackId
  declare running:boolean
  private audio?: FallsAudio
  private presets = programs('Master')
  constructor(){
    super()
    this.track='Master'
  }
  override connectedCallback() {
    super.connectedCallback()
    emit(this,'get-audio',(a:FallsAudio)=>{this.audio=a})
  }
  protected override willUpdate(changes:PropertyValues<this>) {
    if(changes.has('track')) this.presets=programs(this.track)
  }
  private readonly reader = (lane:TapeId) => this.track==='Master'||isReturn(this.track)
    ? this.audio?.tapeMeter(lane) : this.audio?.insert(this.track)?.tape
  private status(){
    const s=this.settings, id=this.track
    if (s[headSwitch(id)] >= 0.5) return 'Bypassed'
    if(!s.audioLevel) return 'Master level 0'
    if(!isReturn(id)){
      const k=deviceKeys(id)
      if (!s[k.audioTapeMix]) return 'Mix at zero'
      return insertBlock(s, id)
    }
    return returnStatus(s, id)
  }
  private key(field:keyof TapeHead) {
    const id=this.track
    return isReturn(id)?tapeKey(id,field):deviceKeys(id)[tapeKey('Tape',field) as DeviceKey]
  }
  private head(field:keyof TapeHead) {
    return this.dial(this.key(field),headDials.controls[field][0])
  }
  private power(enabled:boolean){
    if (isReturn(this.track)) return this.tune({ [headSwitch(this.track)]: +!enabled })
    const {audioTapeBypass:bypass,audioTapeMix:mix}=deviceKeys(this.track)
    this.tune({[bypass]:+!enabled,...(enabled && !this.writtenDials[mix]?{[mix]:100}:{})})
  }
  protected override render(){
    const s=this.settings, id=this.track, k=deviceKeys(id)
    const wet=isReturn(id)
    const lane=wet?id:'Tape'
    const key=this.key('Speed')
    const ips=s[key]
    const bypass=headSwitch(id)
    const on=s[bypass]<.5 && (wet || s[k.audioTapeMix]>0)
    const standard=tapeSpeeds.some(speed=>speed===ips)
    return html`<device-strip .field=${bypass} label="Tape" .subject=${trackName(id)+' tape'}
        .hint=${wet?'Process this return with tape. Off keeps the head settings and all other devices.':'Process this strip with stereo tape. Turning off preserves the current mix and head settings.'}
        .enabled=${on} .settings=${this.writtenDials} .recipes=${this.presets}
        @power-change=${(e:CustomEvent<boolean>)=>this.power(e.detail)}>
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
        <tape-meters .lane=${lane} .running=${this.running} .status=${this.status()} .reader=${this.reader}
          .speed=${ips} .pre=${s[this.key('TubePre')]} .post=${s[this.key('TubePost')]}></tape-meters>
        <div class="row tone">
          ${this.head('TubePre')}${this.head('Saturation')}${this.head('Bias')}
          ${this.head('Bump')}${this.head('TubePost')}${this.head('Trim')}
        </div>
        <div class="row">
          ${this.head('Speed')}${this.head('Wow')}${this.head('Flutter')}${this.head('Warble')}
          ${this.head('Wear')}${this.head('Hiss')}
        </div>
        ${wet?nothing:html`<div class="blend">${this.slider(k.audioTapeMix,'Tape mix')}</div>`}
      </section>`
  }
}
customElements.define('tape-studio',TapeStudio)
