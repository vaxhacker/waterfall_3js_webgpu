import { html, nothing, type PropertyValues } from 'lit'
import { insertBlock } from '@waterfallsim/studio/ui/channel-status'
import { deviceKeys, isReturn, localPatch, trackName, type TrackId, type DeviceKey } from '@waterfallsim/studio/scene/insert-design'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { RackConnection } from '@waterfallsim/studio/ui/rack-audio'
import { returnStatus } from '@waterfallsim/studio/ui/return-status'
import { headDials, tapeKey, tapePatch, tapePresets, tapeSpeeds, type TapeHead, type TapeId } from '@waterfallsim/studio/scene/tape-design'
import { SettingsPanel } from '@waterfallsim/studio/ui/fields'
import '@waterfallsim/studio/ui/tape-meters'
import '@waterfallsim/studio/ui/device-strip'
import { reelBank } from '@waterfallsim/studio/ui/reel-bank'
import chassis from './styles/valve-bank.css'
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
  static override styles = [...super.styles,styles,chassis]
  declare base?: Settings
  protected override get writtenDials() { return this.base ?? super.writtenDials }
  declare track:TrackId
  declare running:boolean
  private readonly port = new RackConnection(this)
  private presets = programs('Master')
  constructor(){
    super()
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
  protected override render(){
    const s=this.settings, id=this.track, k=deviceKeys(id)
    const wet=isReturn(id)
    const lane=wet?id:'Tape'
    const key=this.key('Speed')
    const ips=this.writtenDials[key]
    const bypass=headSwitch(id)
    const standard=tapeSpeeds.some(speed=>speed===ips)
    return html`<device-strip .field=${bypass} label="Tape" .subject=${trackName(id)+' tape'}
        .hint=${wet?'Process this return with tape. Off keeps the head settings and all other devices.':'Process this strip with stereo tape. Turning off preserves the current mix and head settings.'}
        .mix=${wet ? undefined : k.audioTapeMix} .settings=${this.writtenDials} .recipes=${this.presets}>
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
          .speed=${s[key]} .pre=${s[this.key('TubePre')]} .post=${s[this.key('TubePost')]}></tape-meters>
        <div class="row tone">
          ${this.head('TubePre')}${this.head('Saturation')}${this.head('Bias')}
          ${this.head('Bump')}${this.head('TubePost')}${this.head('Trim')}
        </div>
        ${reelBank(field => s[this.key(field)],
          (field, label) => this.indexed(this.key(field), label), field => this.head(field),
          this.running && s[bypass] < .5 && (wet || s[k.audioTapeMix]) ? this.readValves : undefined)}
        <div class="row">
          ${this.head('Speed')}${this.head('Wow')}${this.head('Flutter')}${this.head('Warble')}
          ${this.head('Wear')}${this.head('Hiss')}
        </div>
        ${wet?nothing:html`<div class="blend">${this.slider(k.audioTapeMix,'Tape mix')}</div>`}
      </section>`
  }
}
customElements.define('tape-studio',TapeStudio)
