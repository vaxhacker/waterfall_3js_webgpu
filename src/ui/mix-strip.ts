import { html, nothing, type PropertyValues } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { keyed } from 'lit/directives/keyed.js'
import { repeat } from 'lit/directives/repeat.js'
import { outputPath } from '@waterfallsim/studio/ui/channel-status'
import { analogKeys } from '@waterfallsim/studio/scene/analog-design'
import { copyParkedLevels, sourceOn, sourcePower } from '@waterfallsim/studio/scene/arrival'
import '@waterfallsim/studio/ui/channel-controls'
import type { ChannelRename } from '@waterfallsim/studio/ui/channel-controls'
import '@waterfallsim/studio/ui/controllers/pad-dial'
import { busAudible, mixKey, mixerBuses, type Bus, type MeterReader, type Strip } from '@waterfallsim/studio/scene/mixer'
import { isReturn, trackName, type TrackId } from '@waterfallsim/studio/scene/insert-design'
import { auxKey, tapeReturns, type TapeReturn } from '@waterfallsim/studio/scene/tape-design'
import { controls, defaults, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import { tapeLabel } from '@waterfallsim/studio/ui/track-lettering'
import { fedProperty, returnStatus } from '@waterfallsim/studio/ui/return-status'
import { emit, SettingsPanel } from '@waterfallsim/studio/ui/fields'
import type { AudioFader } from '@waterfallsim/studio/ui/audio-fader'
import '@waterfallsim/studio/ui/audio-fader'
import '@waterfallsim/studio/ui/haptic-send'
import '@waterfallsim/studio/ui/strip-tone'
import '@waterfallsim/studio/ui/stereo-meter'
import '@waterfallsim/studio/ui/device-power'
import styles from './styles/mix-strip.css'

/** One send, as a host describes it that has more or other returns than A and B. */
export type StripSend = {
  /** The letter of the return. It names and colors the dial. */
  id: string
  /** The return with its name. */
  label: string
  /** The name alone, for a row with room for it. */
  caption: string
  /** The highest level in dB. The lowest is −60, which closes the send. */
  max: number
  /** The setting with this level. A host without one supplies `value` and `set`. */
  param?: Parameter
  value?: number
  set?: (db: number) => void
  /** Not in use until somebody asks for it. */
  off?: boolean
  enable?: () => void
  /** Why this send cannot be opened now. */
  blocked?: string | undefined
}
export type AudioStripLabel = {
  name: string; input: string; summary?: string
  /** What the strip is called, with a default until it gets its own name. */
  title?: string | undefined
  /** The letter of a return. The strip then looks and reads as one. */
  letter?: string
  /** For a strip outside the numbered channels: its own name and how to change it. */
  ownName?: string
  rename?: (name: string) => void
  /** Every return this strip can send to. Without a list there are A and B. */
  sends?: readonly StripSend[]
  /** What the line above the level says, from the settings that play now. */
  status?: (settings: Settings) => string
}
// Compare the face without serializing two sets of sends per strip per edit.
// Event handlers look up the latest callback on the host, even without a render.
function faceChanged(a?: AudioStripLabel, b?: AudioStripLabel) {
  if (a === b) return false
  if (!a || !b || a.name !== b.name || a.input !== b.input || a.summary !== b.summary ||
    a.title !== b.title || a.letter !== b.letter || a.ownName !== b.ownName || !!a.rename !== !!b.rename) return true
  const left = a.sends, right = b.sends
  if (left === right) return false
  if (!left || !right || left.length !== right.length) return true
  return left.some((send, i) => {
    const old = right[i]
    return !old || send.id !== old.id || send.label !== old.label || send.caption !== old.caption ||
      send.max !== old.max || send.param !== old.param || send.value !== old.value ||
      send.off !== old.off || send.blocked !== old.blocked
  })
}
type Control = 'Dry' | 'Pan' | TapeReturn
const strips = new Map<Bus,Strip>(mixerBuses.map(strip=>[strip.id,strip]))
const feeds = ['Pan','TapeA','TapeB'] as const
const returns = ['Pan'] as const
const sourceFields = ['Dry', 'Solo', 'Mute'] as const
const returnFields = ['Level', 'Solo', 'Mute'] as const

/** Selection is always silent. A source level, a channel mute and the
 * listener's playback switch act independently. No route leads back to
 * the same return. */
export class MixStrip extends SettingsPanel {
  static override properties = {
    channelNumber: {attribute:false}, channelName:{attribute:false}, mainName: {attribute:false},
    mainLevel: {attribute:false},
    // The slotted menus update in the host, independently of the strip.
    audioStrip: { attribute: false, hasChanged: faceChanged },
    fed: fedProperty,
    haptics: { attribute: false }, localRoutes: { type: Boolean }, mapping: { state: true },
    horizontal: {type:Boolean,reflect:true}, track: { reflect:true }, selected: { type: Boolean, reflect: true },
    otherReader: { attribute: false }, otherScene: {},
    reader: { attribute: false }, scene:{attribute:false}, base:{attribute:false},
    sampleRate:{type:Number}, playback:{type:Boolean}, paused:{type:Boolean},
  }
  declare horizontal?:boolean
  declare channelNumber?: number
  declare channelName?: string
  /** Another word for Master, on a desk that has one. */
  declare mainName?: string | undefined
  /** The hosted desk owns Main independently of the running scene. */
  declare mainLevel?: number
  declare audioStrip?: AudioStripLabel
  /** Strips with an input on a patched desk. A return reads its sends from these. */
  declare fed?: readonly Bus[] | undefined
  declare haptics?: boolean
  declare localRoutes?: boolean
  private declare mapping: Parameter | undefined
  declare track: TrackId
  declare sampleRate?: number
  declare selected?: boolean
  declare otherReader?: MeterReader
  declare otherScene?: string
  declare reader?: MeterReader
  declare playback?: boolean
  declare paused?: boolean
  declare scene?:unknown
  declare base?: Settings
  static override styles = [...super.styles, styles]
  constructor() {
    super()
    // Mixer has a shared header. A standalone instrument needs its own
    // destination under the strip, following the same fader and tone events.
    this.addEventListener('focus-mix', event => {
      if (this.localRoutes) this.mapping = (event as CustomEvent<Parameter>).detail
    })
    this.addEventListener('click', event => {
      for (const item of event.composedPath()) {
        if (item === this) break
        if (item instanceof Element && item.matches('button, input, select, a, pad-dial, haptic-send, audio-fader, strip-tone, device-power, [role="slider"]')) return
      }
      if(!this.horizontal) emit(this, 'select-track', this.track)
    })
  }
  // An edit in another strip also replaces the authored scene. Carry
  // parked levels across that edit even if this strip needs no redraw.
  private keepLevels(changed: PropertyValues<this>) {
    if (changed.has('track') || changed.has('scene')) return
    const old = this.base ? changed.get('base') : changed.get('settings')
    copyParkedLevels(old, this.base ?? this.settings, this.visit)
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('track')) this.mapping = undefined
    this.toggleAttribute('data-many', (this.audioStrip?.sends?.length ?? 0) > 2)
  }
  protected override get sliderVisit() { return this.visit }
  controlFor(key: string) {
    if (key === 'name') return this.renderRoot.querySelector('mixer-channel-name')
    if (key.startsWith('send-')) return this.renderRoot.querySelector('.send-' + CSS.escape(key.split('-').at(-1)!))
    const id = CSS.escape(key)
    return this.renderRoot.querySelector(`[data-control="${id}"], [data-setting="${id}"]`)
  }
  private get strip(){
    return this.track==='Master'||isReturn(this.track)?undefined:strips.get(this.track)
  }
  private gate(id:Exclude<TrackId,'Master'>, field:'Mute'|'Solo'){
    const key=isReturn(id)?auxKey(id,field):mixKey(id,field)
    const on=(this.base ?? this.settings)[key]>=.5
    const live=this.settings[key]>=.5
    const hint=field==='Mute'?'Silence this channel and its sends, keeping all levels. Mute overrides solo.'
      :isReturn(id)||this.audioStrip?.letter?'Hear this return. Individual dry signals stay out of the mix.'
      :'Hear the active source along with other solos. Solo never starts a source or clears a mute.'
    return html`<button type="button" class=${field.toLowerCase()} aria-pressed=${on}
      data-setting=${key} aria-label=${field+' '+(this.audioStrip?.name ?? trackName(id))}
      aria-description=${live===on ? hint : `${hint} Live ${field.toLowerCase()} is ${live?'on':'off'}.`}
      @focus=${()=>this.route(key)} @click=${()=>this.tune({[key]:on?0:1})}>${field}</button>`
  }
  private route(key:Parameter){emit(this,'focus-mix',key)}
  private get visit() { return this.scene && typeof this.scene === 'object' ? this.scene : undefined }
  private fader(mode:Control, caption?: string){
    const id=this.track
    const field=id==='Master'?'audioLevel':isReturn(id)?
      auxKey(id,mode==='Pan'?mode:'Level'):mixKey(id,mode)
    const saved = id === 'Master' ? this.mainLevel ?? this.settings[field] : (this.base ?? this.settings)[field]
    return keyed(field, html`<audio-fader .channelName=${this.audioStrip?.name ?? (id==='Master' ? this.mainName : undefined)} .horizontal=${!!this.horizontal} mode=${mode} .master=${id==='Master'}
      .wet=${!!this.audioStrip?.letter} .caption=${caption}
      .scene=${id === 'Master' ? undefined : this.visit}
      .strip=${this.strip} .returnId=${isReturn(id)?id:undefined} .saved=${saved} .value=${this.settings[field]}
      @focusin=${(e:FocusEvent)=>this.route((e.currentTarget as AudioFader).key)}></audio-fader>`)
  }
  private send(strip: Strip, mode: TapeReturn) {
    const key = mixKey(strip.id, mode)
    return html`<pad-dial compact class=${mode} label=${this.audioStrip ? this.audioStrip.name+' Send '+mode.slice(-1) : controls[key][0]} caption=${mode.slice(-1)}
      hint=${mode === 'TapeA' ? 'Return A · Echo' : 'Return B · Reverb'} unit=" dB"
      .min=${-60} .max=${6} .step=${.1} .initial=${defaults[key]} .value=${(this.base ?? this.settings)[key]}
      @focusin=${() => this.route(key)}
      @dial-value=${(e: CustomEvent<number>) => this.tune({ [key]: e.detail })}></pad-dial>`
  }
  // Keep pointer capture on the same return when a neighbour disappears.
  // Removing the captured dial disconnects it and ends its drag.
  private sendDials(sends: readonly StripSend[], row = false) {
    return repeat(sends, send => send.id, send => this.sendTo(send, row))
  }
  /** A send to any return of the host. One with a setting is edited like those above. */
  private sendTo(send: StripSend, row = false) {
    const { param } = send
    // A host can replace the callbacks without changing the face.
    const current = () => this.audioStrip?.sends?.find(item => item.id === send.id)
    return html`<pad-dial ?compact=${!row} ?row=${row} class=${'send-' + send.id} .label=${this.audioStrip!.name + ' Send ' + send.id}
      caption=${row ? send.caption : send.id} .hint=${send.blocked ?? send.label} unit=" dB"
      .min=${-60} .max=${send.max} .step=${.1} .initial=${-60}
      .value=${param ? (this.base ?? this.settings)[param] : send.value ?? -60} .off=${!!send.off} .disabled=${!!send.blocked}
      @focusin=${() => { if (param) this.route(param) }}
      @dial-enable=${() => current()?.enable?.()}
      @dial-value=${(e: CustomEvent<number>) => param ? this.tune({ [param]: e.detail }) : current()?.set?.(e.detail)}></pad-dial>`
  }
  /** Beside the signal chain a send with a setting has a full fader, with typing and routes. */
  private wideSends(sends: readonly StripSend[]) {
    const { track } = this
    const fader = ({ param, blocked }: StripSend) => track === 'Master' || isReturn(track) || blocked ? undefined
      : tapeReturns.find(id => param === mixKey(track, id))
    const dials = sends.filter(send => !fader(send))
    return html`${repeat(sends, send => send.id, send => {
      const mode = fader(send)
      return mode ? this.fader(mode, send.caption) : nothing
    })}${dials.length ? html`<div class="more-sends">${this.sendDials(dials, true)}</div>` : nothing}`
  }
  private sourcePower(strip: Strip, enabled: boolean) {
    this.tune(sourcePower(this.base ?? this.settings, strip, enabled, this.visit))
  }
  private status = ''
  protected override shouldUpdate(changed:PropertyValues<this>) {
    this.keepLevels(changed)
    // A status can trace the whole routing graph. Compare with what we showed
    // instead of walking today's graph again with the previous settings.
    const previous = this.status
    this.status = this.reason()
    if (!this.hasUpdated || previous !== this.status || !this.base) return true
    // During playback an edit can reach the authored settings before the
    // next live frame. Only redraw the strips that show the change.
    const authored = changed.has('base'), live = changed.has('settings')
    if (!changed.size || changed.size !== Number(authored) + Number(live)) return true
    const after = this.settings
    const before = live ? changed.get('settings') : after
    if (!before) return true
    const id = this.track
    const base = this.base, old = changed.get('base'), strip = this.strip
    const written = (key: Parameter) => authored && old?.[key] !== base[key]
    const altered = (key: Parameter) => before[key] !== after[key] || written(key)
    if (this.localRoutes && authored) return true
    // The bank has no pan control and its compact sends show saved values.
    // Live automation still reaches the full faders beside the selected rack.
    if (this.horizontal || authored) {
      const changedSend = this.horizontal ? altered : written
      const sends = this.audioStrip?.sends
      if (sends ? sends.some(send => send.param && changedSend(send.param))
        : strip && tapeReturns.some(mode => changedSend(mixKey(strip.id, mode)))) return true
    }
    if (this.horizontal) {
      if (strip && !this.audioStrip && authored) {
        if (!old || sourceOn(old, strip) !== sourceOn(base, strip)) return true
      }
      if (id !== 'Master' && altered(isReturn(id) ? auxKey(id,'Pan') : mixKey(id,'Pan'))) return true
      if (Object.values(analogKeys(id)).some(altered)) return true
    }
    if (id === 'Master') return before.audioLevel !== after.audioLevel
    if (isReturn(id)) return returnFields.some(field => {
      const key = auxKey(id,field)
      return altered(key)
    })
    return sourceFields.some(field => {
      const key = mixKey(id,field)
      return altered(key)
    })
  }
  private reason(){
    const id=this.track, s=this.settings
    if(this.audioStrip?.status)return this.audioStrip.status(s)
    if(id==='Master')return s.audioLevel?'Volume':'Level 0'
    if(isReturn(id)){
      return returnStatus(s,id,this.fed) || 'Wet only'
    }
    if(s[mixKey(id,'Mute')]>=.5)return 'Muted'
    if(this.audioStrip) {
      if(!busAudible(s,id))return 'Other solo'
      const input=this.audioStrip.input
      if(!input)return 'Empty'
      return this.audioStrip.summary ?? input
    }
    if(!this.strip || !sourceOn(s,this.strip))return 'Source off'
    if(!busAudible(s,id))return 'Other solo'
    if(id==='Birds'&&!s.audioBirdsong&&!s.audioCalls&&!s.birds)return 'No macaws'
    const { blocked, via } = outputPath(s, id)
    if (blocked) return 'No output'
    if (via) return 'Via ' + via
    return 'Dry · dB'
  }
  private light(name: string) {
    const id = this.track
    return this.otherScene ? html`<button class="mix-light" type="button"
          aria-label=${'Edit '+name+' on '+this.otherScene}
          data-tip=${this.otherScene+' · '+name+'. The mint marks hold recent peaks. Click to edit without moving the crossfader.'}
          @click=${()=>emit(this,'flip-channel',id)}>MIX
          ${keyed(this.otherScene, html`<stereo-meter compact .bus=${id} .label=${this.otherScene+' '+name}
            .reader=${this.paused ? undefined : this.otherReader}></stereo-meter>`)}
        </button>` : nothing
  }
  protected override render(){
    const id=this.track, strip=this.strip
    const name=this.audioStrip?.name ?? (id==='Master' ? this.mainName : undefined) ?? trackName(id)
    const s = this.settings
    const tone = this.horizontal ? analogKeys(id) : undefined
    const base = this.base ?? this.settings
    const on=this.horizontal && !this.audioStrip && strip && sourceOn(base, strip)
    const status = this.status
    const info = this.audioStrip
    const target = this.localRoutes && strip && (this.mapping ?? mixKey(strip.id, 'Dry'))
    return html`${!this.horizontal && this.audioStrip ? html`<slot name="io" @focusin=${()=>emit(this,'select-track',id)}></slot>` : nothing}
      ${this.horizontal ? nothing : info?.rename ? html`
      <mixer-channel-name .label=${'Return '+info.letter} .value=${info.ownName ?? ''} .fallback=${info.title}
        @focusin=${()=>emit(this,'select-track',id)} @channel-name-change=${(e:CustomEvent<ChannelRename>)=>{
          e.stopPropagation()
          this.audioStrip?.rename?.(e.detail.name)
        }}></mixer-channel-name>` : this.channelNumber ? html`
      <mixer-channel-name kind="Audio" .channel=${this.channelNumber} .value=${this.channelName}
        .fallback=${this.audioStrip?.title} placeholder=${name} @focusin=${()=>emit(this,'select-track',id)}></mixer-channel-name>` : html`<button type="button" class="owner" aria-label=${'Select '+name+' channel'}
        aria-pressed=${!!this.selected} aria-description="Select this channel for editing. Keeps the sound unchanged."
        @click=${()=>emit(this,'select-track',id)}>${tapeLabel(name)}</button>`}
      ${this.horizontal ? html`<div class="head">${this.audioStrip ? html`<span class="return" title=${this.audioStrip.input}>${this.audioStrip.letter ? 'Return' : this.audioStrip.input ? 'Input' : 'Empty'}</span>` : strip?html`<device-power console label="Source" .accessible=${name+' source'}
        .enabled=${on} .hint=${on?'Turn off this sound generator. Keeps the channel settings.'
          :'Restore the source levels or start at one that fits the mix. Master audio, mute and solo stay unchanged.'}
        @power-change=${(e:CustomEvent<boolean>)=>this.sourcePower(strip,e.detail)}></device-power>`:
        html`<span class="return">${id==='Master'?'Main':id==='TapeA'?'Echo':'Reverb'}</span>`}
      </div>` : id === 'Master' ? html`<div class="head"><slot name="transport"></slot></div>` : nothing}
      ${tone ? keyed(id, html`<strip-tone .track=${id} .scene=${this.visit}
        .saved=${guard([base[tone.Model], base[tone.Bypass], base[tone.Low], base[tone.Mid], base[tone.Hz], base[tone.High]], () =>
          ({ Model: base[tone.Model], Bypass: base[tone.Bypass], Low: base[tone.Low], Mid: base[tone.Mid], Hz: base[tone.Hz], High: base[tone.High] }))}
        .model=${s[tone.Model]} .bypass=${s[tone.Bypass]>=.5}
        .low=${s[tone.Low]} .mid=${s[tone.Mid]} .hz=${s[tone.Hz]} .high=${s[tone.High]}
        .sampleRate=${this.sampleRate}></strip-tone>`) : nothing}
      ${this.horizontal ? html`<div class="feeds">${id==='Master'?html`<slot name="summary"></slot>`:
        info?.sends ? html`${this.fader('Pan')}${this.wideSends(info.sends)}` : (strip?feeds:returns).map(mode=>this.fader(mode))}
        ${strip && this.haptics !== false ? html`<haptic-send .bus=${strip.id}></haptic-send>` : nothing}</div>`
        : info?.sends ? html`<div class="sends" ?data-many=${info.sends.length > 2}>${this.sendDials(info.sends)}
          ${strip && this.haptics !== false ? html`<haptic-send compact .bus=${strip.id}></haptic-send>` : nothing}</div>`
        : strip ? html`<div class="sends">${this.send(strip, 'TapeA')}${this.send(strip, 'TapeB')}
          ${this.haptics === false ? nothing : html`<haptic-send compact .bus=${strip.id}></haptic-send>`}</div>` : nothing}
      ${this.horizontal || id!=='Master' ? html`<span class="status" title=${this.audioStrip?.input || nothing}>${this.otherScene && status === 'Source off' ? 'Off here' : status}${this.light(name)}</span>` : nothing}
      <div class="level">${this.fader('Dry')}</div>
      <stereo-meter compact ?vertical=${!this.horizontal} .reader=${this.paused ? undefined : this.reader}
        .bus=${id} .label=${strip&&!info?.letter?name+' dry':name}></stereo-meter>
      ${id==='Master'?html`<strong>Output</strong>`:html`<div class="gates">${this.gate(id,'Mute')}${this.gate(id,'Solo')}</div>`}
      ${target ? html`<div class="strip-routing">
        <span>${controls[target][0]}</span>${this.routing(target)}
      </div>` : nothing}
    `
  }
}
customElements.define('mix-strip',MixStrip)
