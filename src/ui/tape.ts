import { cassetteChoices, cassetteDials } from '@waterfallsim/studio/scene/cassette-design'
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
import { closestAround, TitledFace } from '@waterfallsim/studio/ui/titled-face'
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
const shellPages = [
  ['Record', 'ShellEncode', 'ShellDecode', 'ShellEq', 'ShellBed', 'ShellTracking', 'ShellLink', 'ShellHx', 'ShellMemory'],
  ['Heads', 'Azimuth', 'ShellLift', 'ShellWidth', 'ShellPitch', 'ShellGap', 'ShellLeak', 'ShellBass', 'ShellBumpHz', 'ShellBandwidth'],
  ['Transport', 'ShellPack', 'ShellWowBalance', 'ShellMotor', 'ShellMotorHz', 'ShellFlutterHz', 'ShellWander', 'ShellDriftHz', 'ShellScrape', 'ShellScrapeHz'],
  ['Noise', 'ShellHissHz', 'ShellRelease', 'ShellModNoise', 'ShellGrainHz', 'ShellMains', 'ShellHum', 'ShellBuzz'],
  ['Wear', 'ShellDrop', 'ShellDepth', 'ShellLength', 'ShellEdge', 'ShellWrinkle', 'ShellPrint', 'ShellPrintHz', 'ShellSeed'],
  ['Calibrate', 'ShellRate', 'Group', 'Reference', 'ShellCeiling', 'ShellSol'],
] as const satisfies readonly (readonly [string,...(keyof TapeHead)[]])[]
const shellNotes = [
  'Follow REC pairs the decoder with the encoder. Use Off on replay to hear the encoded signal.',
  'Check azimuth in mono. More clearance softens short wavelengths first.',
  '100% keeps this machine’s normal speed errors. Take-up changes the periods of both spools.',
  'Tape hiss enters before replay noise reduction. Grain follows the recorded signal.',
  'Tape ID sets a repeatable damage pattern. Print echo follows one turn of the tape.',
  'Compare quiet and nominal tones through the stationary head. Use 8× for strong saturation.',
]
// Only settings that can change the stationary transfer require a new
// sweep. Neither an edit to group ownership nor a running flange should
// repeatedly cancel a worker that is trying to finish a measurement.
const unmeasured = new Set<keyof TapeHead>(['Wear', 'Hiss', 'Asperity', 'Noise',
  'Wow', 'Flutter', 'Warble', 'Flange', 'Pressure', 'Range', 'Sweep', 'Invert', 'Throw',
  'ShellBed','ShellHiss','ShellHissHz','ShellModNoise','ShellGrainHz','ShellRelease','ShellMains','ShellHum','ShellBuzz',
  'ShellDrop','ShellDepth','ShellLength','ShellEdge','ShellWrinkle','ShellPrint','ShellPrintHz','ShellSeed',
  'ShellWow','ShellFlutter','ShellPack','ShellWowBalance','ShellMotor','ShellMotorHz','ShellFlutterHz',
  'ShellWander','ShellDriftHz','ShellScrape','ShellScrapeHz'])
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
  static override properties = {inspect:{state:true},shellPage:{state:true},servicePage:{state:true},track:{},running:{type:Boolean},base:{attribute:false}}
  static override styles = [...super.styles,styles,chassis]
  declare private inspect: 'shell'|'reel'|'clock'|undefined
  declare private shellPage: number
  private lastReel=0
  private lastShell=8
  private lastMachine=-1
  declare private servicePage: number
  private testFrame: TapeFrame | undefined
  declare base?: Settings
  protected override get writtenDials() { return this.base ?? super.writtenDials }
  declare track:TrackId
  declare running:boolean
  private readonly port = new RackConnection(this)
  // WaterfallMusic puts a bar of its own over the face and keeps advice off
  // the screen. Readings and measurements stay.
  private readonly titled = new TitledFace(this)
  private presets = programs('Master')
  constructor(){
    super()
    this.shellPage=0
    this.servicePage = -1
    this.track='Master'
  }
  protected override willUpdate(changes:PropertyValues<this>) {
    if(changes.has('track')){
      this.presets=programs(this.track)
      this.lastReel=0
      this.lastShell=8
    }
    const machine=Math.round(this.writtenDials[this.key('Machine')])
    if(machine!==this.lastMachine || changes.has('track')) this.inspect=undefined
    if(machine>=7) this.lastShell=machine
    if(machine<5) this.lastReel=machine
    this.lastMachine=machine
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
    // Explorer can reveal a parked control without changing the sound.
    const target=(Object.keys(headDials.controls) as (keyof TapeHead)[]).find(name=>this.key(name)===field)
    this.inspect=undefined
    if(!target)return
    const shell=Math.round(this.settings[this.key('Machine')])>=7
    if(target==='Digital' && this.settings[this.key('Machine')]!==6){
      this.inspect='clock'
      return
    }
    if(target in cassetteDials || shell && ['Group','Reference','Azimuth'].includes(target)){
      if(!shell)this.inspect='shell'
      const page=shellPages.findIndex(([, ...fields])=>fields.some(name=>name===target))
      if(page>=0)this.shellPage=page
      return
    }
    if(shell && !['Trim','Record','Bias','Machine'].includes(target)) this.inspect='reel'
    const hit = serviceKeys.find(name => this.key(name) === field)
    if (hit) this.servicePage = pages.findIndex(([, ...keys]) => keys.some(name => name === hit))
  }
  private measure() {
    // A moving meter, unrelated parameter or LFO tick must not restart
    // a measurement. Use only the written values of the selected strip.
    const settings = this.writtenDials
    const previous = this.testFrame
    if (!previous || measured.some(k => previous[k] !== settings[this.key(k)])) {
      const next = { Mix: 100 } as TapeFrame
      for (const field of tapeSignalKeys) next[field] = settings[this.key(field)]
      this.testFrame = next
    }
    return this.testFrame
  }
  /** A further deck on the same strip stores no group, so it cannot offer one.
   * Its face would show the group of the first deck and drop every choice. */
  private offered<K extends keyof TapeHead>(fields: readonly K[]): readonly K[] {
    return closestAround(this, '[data-private-effect]') ? fields.filter(field => field !== 'Group') : fields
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
          ${this.offered(fields).map(field => this.serviceField(field))}
        </div>
        ${this.titled.on ? nothing : html`<p>${Math.round(this.settings[this.key('Machine')]) === 6 ? 'DAT uses its own clock. Trim and Mix still apply. Analog settings are retained for the next reel.'
          : title === 'Heads' && model < .5 ? 'Choose Physical head or 911 reference in Alignment to hear the dimensions.'
          : title === 'Flange' ? 'Manual follows pressure. Select Triggered and use Throw reel for a single pass.'
          : title === 'Noise' ? 'Raise Hiss on the deck for tape noise. Continuous keeps it between notes.'
          : model >= 1.5 ? '911 replaces the stock. Recall 911 · 15 for the 320 nWb/m NAB alignment.'
          : 'Higher quality uses more CPU. Flux sets the 911 recording level.'}</p>
        ${quality === 2 || quality === 1 && valves ? html`<p class="cpu">
          ${quality === 2 ? '8× is best for offline rendering.' : '4× with valves can strain a live mix.'}
          Use Economy on other decks if playback breaks up.</p>` : nothing}`}
        <tape-scope .frame=${this.measure()}></tape-scope>` : nothing}
    </section>`
  }
  // Keep the three monitoring states exclusive. They share the same
  // automation lane and the same stored values as the original selector.
  private monitor(){
    const key=this.key('ShellMonitor')
    const selected=Math.round(this.writtenDials[key])
    return html`<div class="audition">
      <div class="keys" role="group" aria-label="Monitor">
        ${['Tape','Mono','Source'].map((name,i)=>html`<button type="button"
          data-setting=${selected===i?key:nothing} aria-pressed=${selected===i}
          aria-description=${['Stereo tape playback','Check the tape in mono','Listen to the time-aligned input'][i]}
          @click=${()=>this.tune({[key]:i})}>${name}</button>`)}
      </div>
      ${this.routing(key,'Monitor')}
    </div>`
  }

  private pair(legend:string, left:keyof TapeHead, right:keyof TapeHead){
    return html`<div class="pair" role="group" aria-label=${legend}>
      <span class="engraving" aria-hidden="true">${legend}</span>
      ${[left,right].map(field=>{
        const [label,min,max]=headDials.controls[field]
        const normal=headDials.defaults[field]
        const datum=270*(normal-min)/(max-min)
        return html`<div class="calibrated" style=${'--datum:'+datum+'deg'} data-tip=${label+' · Reference mark at '+normal+headDials.controls[field][4]}>
          ${this.head(field)}
          <div class="bounds" aria-hidden="true"><span>${min}</span><span>${max}</span></div>
        </div>`
      })}
    </div>`
  }

  private cassettePanel(){
    const [title,...fields]=shellPages[this.shellPage] ?? shellPages[0]
    return html`
      <div class="bank">
        ${this.pair('Record','Record','Bias')}
        ${this.pair('Motion','ShellWow','ShellFlutter')}
        ${this.pair('Output','ShellHiss','Trim')}
      </div>
      <section class="service compact" aria-label="Cassette controls">
        <nav aria-label="Cassette section">${shellPages.map(([name],i)=>html`
          <button type="button" aria-pressed=${this.shellPage===i} @click=${()=>{this.shellPage=i}}>${name}</button>`)}</nav>
        <div class="service-grid" aria-label=${title}>
          ${this.offered(fields).map(field => field in cassetteChoices || field==='Group'
            ? this.indexed(this.key(field),headDials.controls[field][0]) : this.head(field))}
        </div>
        ${this.titled.on ? nothing : html`<p>${shellNotes[this.shellPage]}</p>`}
        ${title==='Calibrate' && !this.inspect ? html`<tape-scope .frame=${this.measure()}></tape-scope>` : nothing}
      </section>`
  }
  protected override render(){
    const s=this.settings, id=this.track, k=deviceKeys(id)
    const wet=isReturn(id)
    const lane=wet?id:'Tape'
    const key=this.key('Speed')
    const ips=this.writtenDials[key]
    const bypass=tapePower(id)
    const machine=Math.round(s[this.key('Machine')])
    const shell=machine>=7
    const showShell=this.inspect ? this.inspect==='shell' : shell
    const stock=shell?Math.round(s[this.key('ShellStock')]):machine===5?3:machine===0 && s[key]===1.875?0:-1
    const speed=shell ? 1.875*2**(Math.round(s[this.key('ShellSpeed')])-1) : s[key]
    const blend=k.audioTapeMix?html`<div class="blend">${this.slider(k.audioTapeMix,'Tape mix')}
      <div class="graduations" aria-hidden="true"><span>0</span><span>25</span><span>50</span><span>75</span><span>100</span></div>
    </div>`:nothing
    const clock=machine===6 || this.inspect==='clock'
    const formats=['Reel','Cassette','DAT']
    const selected=machine===6?2:shell||machine===5?1:0
    const choose=(i:number)=>{
      this.inspect=undefined
      if(i!==selected || machine===5) this.tune({[this.key('Machine')]:i===1?this.lastShell:i===2?6:this.lastReel})
    }
    return html`<device-strip .field=${bypass} label="TAPELORD" .subject=${trackName(id)+' tape'}
        .hint=${wet?'Process this return with tape. Off keeps the head settings and all other devices.':'Process this strip with stereo tape. Turning off preserves the current mix and head settings.'}
        .mix=${k.audioTapeMix} .settings=${this.writtenDials} .recipes=${this.presets}>
        <div slot="modulation">${this.routing(bypass,'Tape bypass')}</div>
      </device-strip>
      <section class="deck" aria-label=${trackName(id)+' stereo tape'}>
        <div class="recorder" ?data-pair=${!showShell && !clock}>
          <div class="formats" role="group" aria-label="Tape format">
            ${formats.map((name,i)=>html`<button type="button" aria-pressed=${i===selected}
              @click=${()=>choose(i)}>${name}</button>`)}
          </div>
          ${this.indexed(this.key('Machine'), 'Recorder')}
          ${showShell?this.indexed(this.key('ShellStock'), 'Formulation'):clock?this.indexed(this.key('Digital'), 'DAT clock'):nothing}
        </div>
        ${this.inspect ? html`<button class="parked" type="button" @click=${()=>{this.inspect=undefined}}>
          Editing inactive ${showShell?'cassette':clock?'DAT':'reel'} settings · Return to active controls</button>`:nothing}
        <tape-meters .reference=${s[this.key('Reference')]} .lane=${lane} .running=${this.running} .status=${this.status()} .reader=${this.reader}
          .speed=${speed} .stock=${stock} .pack=${shell?s[this.key('ShellPack')]/100:.28} .eq=${shell?Math.round(s[this.key('ShellEq')]):0} .pre=${s[this.key('TubePre')]} .post=${s[this.key('TubePost')]}></tape-meters>
        ${showShell || k.audioTapeMix ? html`<div class="listen" ?data-shell=${showShell}>
          ${showShell?html`${this.indexed(this.key('ShellSpeed'),'Cassette speed')}${this.monitor()}`:nothing}
          ${blend}
        </div>`:nothing}
        ${showShell?html`
          ${this.cassettePanel()}`:html`
        <div class="transport">
          ${this.head('Speed')}
          <div class="stops" role="group" aria-label="Standard tape speed">
            <span>Inches per second</span>
            ${tapeSpeeds.map((speed, i) => html`<button type="button" aria-pressed=${ips === speed}
              aria-label=${speed + ' IPS'} data-tip=${ipsHints[i]} aria-description=${ipsHints[i]}
              @click=${() => this.tune({[key]: speed})}>${speed}</button>`)}
          </div>
        </div>
        <div class="motion">
          <div>${this.head('Wow')}${this.head('Flutter')}${this.head('Warble')}</div>
          <div>${this.head('Wear')}${this.head('Hiss')}</div>
        </div>
        <div class="bank">
          ${this.pair('Record','TubePre','Saturation')}
          ${this.pair('Head','Bias','Bump')}
          ${this.pair('Output','TubePost','Trim')}
        </div>
        ${reelBank(field => s[this.key(field)],
          (field, label) => this.indexed(this.key(field), label), field => this.head(field),
          this.running && s[bypass] < .5 && (!k.audioTapeMix || s[k.audioTapeMix]) ? this.readValves : undefined)}
        ${this.service()}`}
        <footer><b>TAPELORD</b><strong>Waterfall Analog Studio</strong><span>dist by. Waterfall Co.</span></footer>
      </section>`
  }
}
customElements.define('tape-studio',TapeStudio)
