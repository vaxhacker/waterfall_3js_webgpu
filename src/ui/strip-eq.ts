import { html, LitElement, nothing, svg } from 'lit'
import { eqCurve, eqKey, type EQLane, type EQScope } from '../sim/equalizer'
import { trackName, type TrackId } from '../sim/insert-design'
import type { Settings } from '../sim/settings'
import type { FallsAudio } from '../sim/sound'
import { equalizerAddress, eqScope } from './eq-address'
import { mirrorSpectrum } from './signal-traces'
import { emit } from './events'
import { foundation } from './foundation'
import styles from './styles/strip-eq.css'

const frequencies=Array.from({length:70},(_,i)=>20*1000**(i/69))

function thumbnail(track:TrackId,settings:Settings,rate:number) {
  const {data,matches}=equalizerAddress('audio',track).snapshot(settings)
  const split = Math.round(data[eqKey('audio','Mode')])!==0
  const muted = data[eqKey('audio','Bypass')]>=.5 || data[eqKey('audio','Mix')]<=0
  const line = (lane:EQLane) => muted ? 'M0 12H69' : 'M'+eqCurve('audio',data,frequencies,rate,lane)
    .map((db,i)=>i+' '+(12-Math.max(-11,Math.min(11,db*.61))).toFixed(2)).join('L')
  return {
    mid:line(0), side:split&&!muted?line(1):undefined, muted,
    matches:(id:TrackId,s:Settings,hz:number)=>track===id&&rate===hz&&matches(s)
  }
}

/** The strip shows the same filter response as the full equalizer without
 * opening an analyzer, creating audio nodes or polling a meter. */
export class StripEq extends LitElement {
  static override properties = {
    track:{}, sampleRate:{type:Number}, live:{type:Boolean},
    settings:{attribute:false,hasChanged:()=>true}
  }
  static override styles=[...foundation,styles]
  declare track:TrackId
  declare sampleRate?:number
  declare settings:Settings
  declare live?: boolean
  private audio?: FallsAudio
  private mirrored: EQScope | undefined
  private disconnect?: () => void
  private curve?:ReturnType<typeof thumbnail>

  override connectedCallback() {
    super.connectedCallback()
    emit(this, 'get-audio', (audio: FallsAudio) => { this.audio = audio })
    this.requestUpdate()
  }
  override disconnectedCallback() {
    this.disconnect?.()
    delete this.disconnect
    this.mirrored = undefined
    super.disconnectedCallback()
  }
  private get scope() {
    return this.live ? eqScope(this.audio, this.track) : undefined
  }
  protected override updated() {
    const scope = this.scope
    if (scope === this.mirrored) return
    this.disconnect?.()
    delete this.disconnect
    this.mirrored = scope
    const canvas = this.renderRoot.querySelector('canvas')
    if (canvas && scope) this.disconnect = mirrorSpectrum(scope, canvas)
  }
  protected override shouldUpdate() {
    return this.scope !== this.mirrored || !this.curve?.matches(this.track,this.settings,this.sampleRate||48000)
  }
  protected override render(){
    const curve=thumbnail(this.track,this.settings,this.sampleRate||48000)
    this.curve = curve
    return html`<button type="button" aria-label=${'Open '+trackName(this.track)+' equalizer'}
        aria-description=${curve.muted?'Bypassed. View this channel’s EQ without switching it on.':'View and edit this channel’s EQ curve.'}
        class=${curve.muted?'bypassed':''} @click=${()=>emit(this,'focus-eq',this.track)}>
      EQ
      <span class="display">
      ${this.scope ? html`<canvas aria-hidden="true"></canvas>` : nothing}
      <svg aria-hidden="true" viewBox="0 0 69 24" preserveAspectRatio="none">
        <path class="grid" d="M0 12H69M23 1V23M46 1V23"/>
        ${curve.side?svg`<path class="side" d=${curve.side}/>`:nothing}
        <path d=${curve.mid}/>
      </svg></span>
    </button>`
  }
}
customElements.define('strip-eq', StripEq)
