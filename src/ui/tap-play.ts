import { LitElement, html, svg, type PropertyValues } from 'lit'
import { tapKeys, tapKey, tapNumbers, tapTiming, tapGrids, echoRoll, type TapFrame, type MultitapDesign } from '../sim/multitap-design'
import type { FallsAudio } from '../sim/sound'
import { emit } from './events'
import { VisibleMeter } from './visible-meter'
import styles from './styles/tap-play.css'

/** A pad is a level switch. Never overwrite a hand-drawn pan, spacing
 * or feedback pattern on mute. Snapshots exclude sends and scene tempo. */
class TapPlay extends LitElement {
  static override styles=styles
  static override properties={ settings:{attribute:false}, live:{attribute:false}, scene:{attribute:false}, read:{attribute:false}, stored:{state:true} }
  declare settings:TapFrame
  declare live:TapFrame
  declare scene?:object
  declare read?:FallsAudio['tapMeter']
  declare private stored:Partial<MultitapDesign>|undefined
  private readonly muted=new Map<number,number>()
  constructor(){
    super()
    new VisibleMeter(this,50,()=>!!this.read,()=>{
      const levels=this.read?.()
      const status=this.renderRoot.querySelector('.warning')
      if(status)status.textContent=levels?.state==='unavailable'?'AudioWorklet unavailable':(levels?.peaks[16]??0)>1?'Over 0 dB · Lower tap levels':''
      this.renderRoot.querySelectorAll<HTMLElement>('.pad').forEach((pad,i)=>{
        pad.style.setProperty('--peak',String(Math.min(1,Math.sqrt(levels?.peaks[i]??0)*2)))
      })
    })
  }
  protected override willUpdate(c:PropertyValues<this>){
    if(c.has('scene')){this.stored=undefined;this.muted.clear()}
    if(c.has('read')&&!this.read){
      this.renderRoot.querySelectorAll<HTMLElement>('.pad').forEach(p=>p.style.removeProperty('--peak'))
      const status=this.renderRoot.querySelector('.warning')
      if(status)status.textContent=''
    }
  }
  private snapshot(){return Object.fromEntries(tapKeys.map(k=>[k,this.settings[k]]))}
  private change(p:Partial<MultitapDesign>){emit(this,'tune',p)}
  protected override render(){
    const s=this.live, base=this.settings
    const rows=echoRoll(s,4)
    const first=rows[0]
    const grid=Math.round(s.audioReturnEchoGrid)
    return html`<div class="plate">
      <div class="name"><strong>RIPPLE　/　16</strong><span>${first?Math.round(tapTiming(s,first.n).first*1000)+' ms to first echo':'Tap a pad to start'}</span><span>${Math.round(s.audioTempo)} BPM</span></div>
      <svg viewBox="0 0 600 84" role="img" aria-label="Four beats of stereo repeats">
        ${Array.from({length:17},(_,i)=>svg`<path d=${`M${20+i*35} 4v76`} stroke=${i%4?'#26414a':'#527179'}/>`)}
        <path d="M20 42H580" stroke="#598589"/>
        <text x="2" y="24">L</text><text x="2" y="69">R</text>
        ${rows.map(({marks})=>marks.map(({at,level,pan},i)=>{
          const x=20+140*at,h=36*Math.sqrt(level)
          return svg`<path d=${`M${x} ${42-h*Math.sqrt(1-Math.max(0,pan))} V${42+h*Math.sqrt(1+Math.min(0,pan))}`}
            stroke=${i?'#7aeada':'#ffbd70'} stroke-width=${i?3:5} stroke-linecap="round"/>`
        }))}
      </svg>
      <div class="pads">${tapNumbers.map(n=>{
        const key=tapKey(n,'Level'),level=base[key]
        return html`<button class="pad" aria-label=${'Echo '+n} aria-pressed=${level>0}
          title=${Math.round(tapTiming(s,n).first*1000)+' ms · '+level+'%'}
          style=${'--height:'+s[key]+'%'} @click=${()=>{
            if(level)this.muted.set(n,level)
            this.change({[key]:level?0:this.muted.get(n)??Math.round(65*Math.exp(-n/17))})
          }}>${n}</button>`
      })}</div>
      <div class="tools">
        <label>Grid <select aria-label="Echo grid" @change=${(e:Event)=>this.change({audioReturnEchoGrid:(e.target as HTMLSelectElement).selectedIndex})}>
          ${tapGrids.map((g,i)=>html`<option .selected=${grid===i}>${g}</option>`)}
        </select></label>
        <label>Tail <input aria-label="Echo tail" type="range" min="0" max="85" step=".1" .value=${String(base.audioReturnEchoRegen)}
          @input=${(e:Event)=>this.change({audioReturnEchoRegen:+(e.target as HTMLInputElement).value})}>${Math.round(s.audioReturnEchoRegen)}%</label>
        <button aria-pressed=${s.audioReturnEchoPingPong>=.5} @click=${()=>this.change({audioReturnEchoPingPong:+(base.audioReturnEchoPingPong<.5)})}>Bounce</button>
        <button @click=${()=>{this.stored=this.snapshot()}}>Keep</button>
        <button ?disabled=${!this.stored} @click=${()=>{const old=this.stored;this.stored=this.snapshot();if(old)this.change(old)}}>Swap</button>
      </div>
      <span>Tap pads to add or mute echoes. Keep a pattern, then Swap to compare.</span>
      <strong class="warning" role="status"></strong>
    </div>`
  }
}
customElements.define('tap-play',TapPlay)
