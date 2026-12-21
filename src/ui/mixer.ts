import { sourceIcon } from './app-activity'
import { brand } from '../brand'
import { html, nothing, type PropertyValues } from 'lit'
import { keyed } from 'lit/directives/keyed.js'
import { anySolo, clearSwitches, mixKey, mixerBuses, resetStrip, type MeterReader } from '../sim/mixer'
import { resetAnalog } from '../sim/analog-design'
import { resetReturn } from '../sim/return-design'
import { resetTape, tapeReturns } from '../sim/tape-design'
import { insertDefaults, insertOwners, isReturn, trackName, type TrackId } from '../sim/insert-design'
import { controls, type Parameter, type Settings } from '../sim/settings'
import type { FallsAudio } from '../sim/sound'
import { emit, type Field } from './fields'
import { PinController } from './pins'
import { revealSetting } from './reveal'
import { mixerAddress, type Editor } from './mixer-address'
import { EffectRack } from './effect-rack'
import { AudioPanel } from './audio-panel'
import { rackOrder } from '../sim/rack-edit'
import { availableEffects, type RackEffect } from '../sim/effect-chains'
import { soundPrograms } from './mix-programs'
import './audio'
import './company-seal'
import './preset-picker'
import './master-compressor'
import './tape'
import './equalizer'
import './reverb-device'
import './echo-device'
import './converter-device'
import './limiter-device'
import './mix-strip'
import './rack-device'
import './device-power'
import rackStyles from './styles/app-rack.css'
import mixerSkin from './styles/mixer.css'

const titles:Record<Editor,string>={
  Source:'Source', Tape:'Tape', EQ:'Equalizer', Glue:'Glue compressor',
  BLKH0LE:'BLKH0LE', Sound:'Master sound', ReturnReverb:'Reverb', Reverb:'Reverb insert', Echo:'Echo', Converter:'Converter', Limiter:'Limiter'
}
const maker = html`<div class="maker" aria-hidden="true">
  <div class="plate"><company-seal></company-seal><i>${brand.company}</i></div>
</div>`
/** Only the selected rack is mounted. Changing the view must not
 * change signal routing, source power or any device setting. */
export class SoundMixer extends AudioPanel {
  static override properties = {
    reader: { attribute: false }, audioState: {}, paused: { type: Boolean },
    sampleRate: { type: Number },
    scene: {attribute:false}, base:{attribute:false},
    short: {type: Boolean, reflect: true}, track: {state:true}, mapping:{state:true}, restore:{state:true},
  }
  static override styles = [...super.styles, mixerSkin, rackStyles]
  declare reader?: MeterReader
  declare audioState?: FallsAudio['state']
  declare paused?: boolean
  declare sampleRate?: number
  declare scene?: unknown
  declare private track: TrackId
  declare private mapping: Parameter
  declare private restore: Partial<Settings> | undefined
  private readonly effects = new EffectRack(this)
  declare private short?: boolean
  private audio?:FallsAudio
  private width = 0
  private readonly folded = new Set<string>()
  private readonly scrollByTrack = new Map<TrackId,number>()
  private selectionId=0
  private readonly bankSize = new ResizeObserver(entries => {
    const entry = entries.find(entry => entry.target === this)
    if (entry && this.width !== entry.contentRect.width) {
      this.width = entry.contentRect.width
      this.revealStrip()
    }
    // The painted console is opaque even when the rest of the rack is glass.
    const bank = this.renderRoot.querySelector('.console')
    if (bank) emit(this, 'opaque-area', bank.getBoundingClientRect())
  })

  private observeBank() {
    this.bankSize.observe(this)
    for (const part of this.renderRoot.querySelectorAll('header, .console')) this.bankSize.observe(part)
  }

  protected override firstUpdated() {
    this.observeBank()
  }

  constructor(){
    super()
    this.track='Falls'
    this.mapping='audioLevel'
    new PinController(this)
  }

  override connectedCallback(){
    super.connectedCallback()
    emit(this,'get-audio',(audio:FallsAudio)=>{this.audio=audio})
    this.addEventListener('tune',this.beforeEdit)
    if (this.hasUpdated) this.observeBank()
  }

  override disconnectedCallback(){
    this.bankSize.disconnect()
    this.removeEventListener('tune',this.beforeEdit)
    super.disconnectedCallback()
  }

  protected override willUpdate(changed:PropertyValues<this>){
    if(changed.has('scene'))this.restore=undefined
  }

  // Preset application has one scoped undo. Don't copy a modulated reading
  // into the underlying scene or overwrite unrelated manual edits.
  private readonly beforeEdit=(event:Event)=>{
    const patch=(event as CustomEvent<Partial<Settings>>).detail
    if(event.composedPath().some(el=>el instanceof HTMLElement && el.localName==='preset-picker')){
      const base=this.base??this.settings
      this.restore=Object.fromEntries((Object.keys(patch) as (keyof Settings)[])
        .filter(key=>patch[key]!==base[key]).map(key=>[key,base[key]]))
    }else if(this.restore){
      for(const key of Object.keys(patch)) if(Object.hasOwn(this.restore,key)){
        this.restore=undefined
        break
      }
    }
  }

  // A resize can leave the selected strip outside the scrollable bank.
  // Move just that bank, preserving the device scroll and pinned Master.
  private revealStrip() {
    if (this.track === 'Master') return
    const strip = this.renderRoot.querySelector<HTMLElement>(`mix-strip[track="${this.track}"]`)
    // On compact consoles the source group becomes display:contents.
    const row = strip?.parentElement?.clientWidth ? strip.parentElement : strip?.parentElement?.parentElement
    if (!row || !strip || row.scrollWidth <= row.clientWidth) return
    const bounds = row.getBoundingClientRect()
    const r = strip.getBoundingClientRect()
    if (r.left < bounds.left || r.right > bounds.right)
      row.scrollLeft += r.left - bounds.left + (r.width - bounds.width) / 2
  }

  private fold(device:Editor, collapsed:boolean) {
    const key=this.track+device
    if(collapsed)this.folded.add(key)
    else this.folded.delete(key)
    this.requestUpdate()
  }

  private async show(track:TrackId,device?:Editor){
    const current=this.renderRoot.querySelector('.editor')
    const changing=track!==this.track
    if(changing && current) this.scrollByTrack.set(this.track,current.scrollTop)
    this.track=track
    this.short=false
    if(device) {
      if (device==='EQ' || device==='Glue' || device==='Tape' || device==='Reverb' || device==='BLKH0LE' || device==='Converter') this.effects.open(track,device)
      else this.fold(device,false)
    }
    const request=++this.selectionId
    await this.updateComplete
    if (!this.isConnected || request !== this.selectionId) return
    const panel = this.renderRoot.querySelector('.editor')
    if (!panel) return
    // A reveal from search or the keyboard can follow immediately after
    // selecting a strip. Never overwrite that jump with a deferred scroll.
    const initial = panel.scrollTop
    await new Promise<void>(resolve => requestAnimationFrame(() => resolve()))
    if (!this.isConnected || request !== this.selectionId) return
    this.revealStrip()
    if (device) {
      const row=panel.querySelector<HTMLElement>(`rack-device[data-device="${device}"]`)
      row?.scrollIntoView({block:'start',inline:'nearest',behavior:'instant'})
      if (device === 'EQ') row?.querySelector<import('./equalizer').Equalizer>('eq-studio')?.revealPlot()
    } else if (changing && panel.scrollTop === initial) {
      panel.scrollTop = this.scrollByTrack.get(track) ?? 0
    }
  }
  async reveal(field?:Field){
    if(!field)return true
    const hit=mixerAddress(field)
    if(!hit)return false
    if (!hit.device) this.effects.openStrip(hit.track)
    await this.show(hit.track,hit.device)
    if (this.track !== hit.track) return false
    // Searching a missing insert opens its silent preview. Only choosing
    // it from Add effect can change the saved order or the signal path.
    const effect = availableEffects(hit.track).find(device => device === hit.device)
    if (effect && !this.renderRoot.querySelector(`rack-device[data-device="${effect}"]`)) {
      const picker = this.renderRoot.querySelector('rack-add')?.shadowRoot
        ?.querySelector<import('./face-picker').FacePicker<RackEffect>>('face-picker')
      return picker?.previewChoice(effect) ?? false
    }
    if (hit.device === 'Source') {
      const source = this.renderRoot.querySelector<import('./audio').SoundStudio>('sound-studio')
      source?.inspect(field)
      await source?.updateComplete
    }
    const eq=this.renderRoot.querySelector<import('./equalizer').Equalizer>('eq-studio')
    if(eq){await eq.updateComplete;eq.selectBand(field)}
    if (hit.device === 'Reverb' || hit.device === 'ReturnReverb') {
      const room = this.renderRoot.querySelector<import('./reverb-device').ReverbDevice>(
        `rack-device[data-device="${hit.device}"] reverb-device`,
      )
      if (!room) return false
      await room.updateComplete
      room.inspect(field)
    }
    const echo=this.renderRoot.querySelector<import('./echo-device').EchoDevice>('echo-device')
    if(echo){await echo.updateComplete;echo.inspect(field)}
    return revealSetting(this,field)
  }

  private resetSwitches(field:'Solo'|'Mute'){
    const patch=field==='Solo'?{audioTapeASolo:0,audioTapeBSolo:0}:{audioTapeAMute:0,audioTapeBMute:0}
    this.tune({...clearSwitches(field),...patch})
  }

  private utility(patch:Partial<Settings>){
    const base=this.base??this.settings
    const before=Object.fromEntries((Object.keys(patch) as (keyof Settings)[])
      .filter(key=>patch[key]!==base[key]).map(key=>[key,base[key]]))
    this.tune(patch)
    this.restore=before
  }
  private restoreChannel(){
    const id=this.track
    if(id==='Master')return
    const effects=Object.fromEntries(Object.entries(insertDefaults).filter(([k])=>insertOwners.get(k)?.id===id))
    const effectChains = { ...(this.base??this.settings).effectChains }
    delete effectChains[id]
    this.utility({effectChains,...effects,...resetAnalog(id),...(isReturn(id)?{...resetTape(id),...resetReturn(id)}:resetStrip(id))})
  }
  private utilities(){
    const id=this.track
    if(id==='Master')return nothing
    const name=trackName(id)
    const sends=isReturn(id)?mixerBuses.map(bus=>mixKey(bus.id,id)):[]
    return html`<div class="strip-tools">
      ${sends.some(key=>this.settings[key]>-60)?html`<button
        aria-description=${'Turn off every send to '+name+'. Keep other sends and faders.'}
        @click=${()=>this.utility(Object.fromEntries(sends.map(key=>[key,-60])))}>Clear sends to ${name}</button>`:nothing}
      <button @click=${this.restoreChannel} aria-label=${'Reset '+name+' strip'}
        aria-description=${'Restore '+name+' fader, switches, tone, effects, pan and outgoing sends. Keep the source and other channels.'}>
        Reset strip</button>
    </div>`
  }
  private header(){
    const s=this.settings
    const solo=anySolo(s)||s.audioTapeASolo>=.5||s.audioTapeBSolo>=.5
    const muted=mixerBuses.some(({id})=>s[mixKey(id,'Mute')]>=.5)||s.audioTapeAMute>=.5||s.audioTapeBMute>=.5
    return html`<header>
      <preset-picker instant compact subject="Sound" .recipes=${soundPrograms} .settings=${this.base??s}></preset-picker>
      <div class="actions">
        ${this.restore?html`<button type="button" @click=${()=>{if(this.restore)this.tune(this.restore);this.restore=undefined}}>Undo change</button>`:nothing}
        <button type="button" class="solo" ?disabled=${!solo}
          aria-description="Clear all source and return solos. Muted channels stay muted."
          @click=${()=>this.resetSwitches('Solo')}>Clear solos</button>
        <button type="button" ?disabled=${!muted}
          aria-description="Unmute all sources and returns. Keep solos and levels."
          @click=${()=>this.resetSwitches('Mute')}>Clear mutes</button>
      </div>
      <div class="routing">
        <span>Map · ${controls[this.mapping][0]}</span>
        ${this.routing(this.mapping)}
      </div>
    </header>`
  }
  private transport(){
    const state=this.audioState??'off'
    const hint=state==='off'?'Start audio. This disconnects an active microphone.':
      state==='starting'?'Cancel audio startup.':state==='running'?
      'Turn off playback. Keep the mix and all instrument settings.':'Resume interrupted playback.'
    return html`<device-power slot="transport" small console label="Audio" accessible="Master audio"
        .enabled=${state==='running'||state==='starting'} .hint=${hint}
        @power-change=${()=>emit(this,'toggle-audio',null)}></device-power>`
  }
  private strip(id:TrackId,index=0){
    return html`<mix-strip role="group" aria-label=${trackName(id)+' channel'}
      data-channel=${id==='Master'?'L · R':isReturn(id)?id.slice(-1):String(index+1).padStart(2,'0')}
      .track=${id} .selected=${id===this.track}
      .reader=${this.reader} .sampleRate=${this.sampleRate} .settings=${this.settings} .base=${this.base} .scene=${this.scene}
      .paused=${this.paused} .playback=${this.audioState==='running'}>
        ${id==='Master'?this.transport():nothing}
    </mix-strip>`
  }
  private editor(device:Exclude<Editor,RackEffect>){
    const track=this.track,s=this.settings,enabled=this.audioState==='running',running=enabled&&!this.paused
    switch(device){
      case 'Echo':return html`<echo-device .settings=${this.base??s} .live=${s} .running=${running} .pins=${this.pins}
        @echo-stroke=${(event:CustomEvent<Partial<Settings>>)=>{this.restore=event.detail}}></echo-device>`
      case 'Limiter':return html`<limiter-device .settings=${s} .base=${this.base} .running=${running} .pins=${this.pins}></limiter-device>`
      case 'ReturnReverb':return html`<reverb-device .authored=${this.base} .settings=${s} .enabled=${enabled} .paused=${this.paused} .pins=${this.pins}></reverb-device>`
      case 'Source':
      case 'Sound':return html`<sound-studio .base=${this.base} .track=${track} .settings=${s} .pins=${this.pins}
        .enabled=${enabled} .paused=${this.paused} .audio=${this.audio}></sound-studio>`
    }
  }
  private fixed(device:Exclude<Editor,RackEffect>, number:number) {
    const name=trackName(this.track)
    const title=device==='Source'?name:titles[device]
    const folded=this.folded.has(this.track+device)
    return html`<rack-device role="region" data-device=${device}
      aria-label=${name+' · '+titles[device]} .heading=${title} .number=${number} .folded=${folded}
      .track=${this.track} .stage=${device === 'Limiter' ? 'Limiter' : 'Source'}
      .reader=${this.audioState === 'running' && !this.paused ? this.reader : undefined}
      @fold-device=${(e:CustomEvent<boolean>)=>this.fold(device,e.detail)}>
      ${this.editor(device)}
    </rack-device>`
  }
  private rack() {
    const id = this.track
    const first = id==='Master' ? 'Sound' : id==='TapeA' ? 'Echo' : id==='TapeB' ? 'ReturnReverb' : 'Source'
    return html`${this.fixed(first,1)}
      ${this.effects.channel(id, {
        scene: this.scene, sampleRate: this.sampleRate, reader: this.reader,
        enabled: this.audioState === 'running', paused: !!this.paused,
      })}
      ${this.effects.render(id, this.audioState==='running', this.sampleRate, this.paused, this.reader)}
      ${id==='Master' ? this.fixed('Limiter',rackOrder(this.base??this.settings,id).length + 2) : nothing}`
  }
  protected override render(){
    return html`${this.header()}
      <div class="console" @select-track=${(e:CustomEvent<TrackId>)=>this.show(e.detail)}
        @focus-mix=${(e:CustomEvent<Parameter>)=>{this.mapping=e.detail}}>
        <div class="channels">
          <div class="generators">${mixerBuses.map(({id},i)=>this.strip(id,i))}</div>
          ${tapeReturns.map((id,i)=>this.strip(id,mixerBuses.length+i))}
        </div>
        ${this.strip('Master')}
      </div>
      <div class="rack">
        <button class="chain-title" aria-expanded=${!this.short} aria-controls="devices"
          title=${this.short?'Show devices':'Strips only'} @click=${()=>{this.short=!this.short}}>
          <span aria-hidden="true">${this.short?'▸':'▾'}</span> ${sourceIcon(this.track, 16)}${trackName(this.track)} · Signal chain
        </button>
        ${maker}
        ${this.short ? nothing : this.utilities()}
      </div>
      ${this.short ? nothing : html`<section id="devices" class="editor" @focus-mix=${(e: CustomEvent<Parameter>) => { this.mapping = e.detail }} aria-label=${trackName(this.track)+' signal chain'}>
        ${keyed(this.track,this.rack())}
      </section>`}`
  }
}
customElements.define('sound-mixer',SoundMixer)
