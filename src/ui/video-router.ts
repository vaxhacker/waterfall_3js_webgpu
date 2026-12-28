import { html, nothing } from 'lit'
import type { VideoFeed } from '../gpu/video-monitor'
import { keysOf, router } from '../sim/picture-devices'
import { controls, type Settings } from '../sim/settings'
import { inCircuit, patchStrip, pickupNames, strips, type Strip } from '../sim/video-router'
import { DialGesture } from './dial-gesture'
import { InstrumentPanel } from './instrument-panel'
import { videoPreview } from './video-preview'
import { waterfallMark } from './waterfall-mark'
import styles from './styles/video-router.css'

const faders = {
  Bash: 'glitch', Rack: 'rackMix', Dub: 'dubMix', Filter: 'filterMix', FX: 'vtFeedback',
} as const
const label = { Bash: 'Damage', Rack: 'Analog', Dub: 'Delay', Filter: 'Format', FX: 'Feedback' }

class VideoRouter extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  static override properties = { live: { attribute: false }, watchVideo: { attribute: false } }
  declare live?: Settings
  declare watchVideo?: VideoFeed
  private readonly hands = strips.map(strip => new DialGesture(this, this.gestures, () => faders[strip]))

  constructor() {
    super()
    videoPreview(this)
  }

  private key(name: string, lit: boolean, action: () => void, hint: string, field?: string, tone = 'amber') {
    return html`<button type="button" class=${tone} data-setting=${field ?? nothing} aria-pressed=${lit}
      aria-label=${name} aria-description=${hint} title=${hint} @click=${action}><i></i>${name}</button>`
  }

  private channel(strip: Strip, index: number) {
    const base = this.settings, s = this.live ?? base
    const key = faders[strip], hand = this.hands[index]!
    const [name, min, max, step] = controls[key]
    const on = inCircuit(s, strip), program = on && s.routerBypass < .5
    const value = hand.value ?? base[key]
    const percent = (level: number) => Math.round(level * (max === 1 ? 100 : 1))
    const level = percent(s[key])
    const field = strip === 'Dub' ? 'routerMute' : strip === 'FX' ? 'routerFxMute' : undefined
    return html`<section class="strip" aria-label=${strip} ?data-on=${program}>
      <h3>0${index+1} <b>${strip}</b></h3>
      <div class="track">
        <div class="ruler" aria-hidden="true">${[10,8,6,4,2,0].map(n=>html`<span>${n}</span>`)}</div>
        <input type="range" aria-label=${name} aria-orientation="vertical" min=${min} max=${max} step=${step}
          .value=${String(value)} aria-valuetext=${percent(value)+'%'} title=${name}
          @pointerdown=${(e:PointerEvent) => hand.press(e,value)} @keydown=${(e:KeyboardEvent) => hand.key(e,value)}
          @input=${(e:Event) => {
            const next = (e.currentTarget as HTMLInputElement).valueAsNumber
            hand.move(next)
            this.tune({ ...(next > 0 && !inCircuit(base,strip) ? patchStrip(base,strip,true) : {}), [key]: next })
          }}/>
        <div class="meter" aria-hidden="true"><i style=${'height:'+(program ? level : 0)+'%'}></i></div>
      </div>
      <output>${level}%</output><small>${label[strip]}</small>
      ${this.key('On', on, () => this.tune(patchStrip(base,strip,true)), 'Connect '+strip, field, 'mint')}
      ${this.key('Cut', !on, () => this.tune(patchStrip(base,strip,false)), 'Disconnect '+strip, undefined, 'red')}
    </section>`
  }

  protected override render() {
    const s = this.live ?? this.settings
    const take = Math.round(s.routerSource), dry = s.routerBypass >= .5
    const active = (channel:Strip) => !dry && inCircuit(s,channel)
    return html`<article aria-label="Video Router">
      <header><span class="model">VR-85</span><h2>Video Router</h2><span class="vents"></span></header>
      <div class="top">
        <div class="crt"><canvas aria-label="Live program output"></canvas>
          <strong>${dry ? 'BYPASS' : 'PGM'}</strong></div>
        <div class="patch">
          <h3>Delay input</h3>
          <div class="buttons">${([2,1,0] as const).map(i=>this.key(pickupNames[i],take===i,
            () => this.tune({routerSource:i}), ['Record after VideoRack','Record after Glitch & Bash','Record the camera before film and damage'][i]!, 'routerSource'))}</div>
          <h3>Tape transport</h3>
          <div class="buttons">
            ${this.key('Hold',s.dubFreeze>=.5,()=>this.tune({dubFreeze:+(s.dubFreeze<.5)}),'Freeze the delay recording')}
            ${this.key('Rev',s.dubReverse>=.5,()=>this.tune({dubReverse:+(s.dubReverse<.5)}),'Read the delay backward')}
            ${this.key('Sync',s.dubSync>=.5,()=>this.tune({dubSync:+(s.dubSync<.5)}),'Follow studio tempo',undefined, 'mint')}
          </div>
        </div>
      </div>
      <div class="signal" aria-label="Signal path">
        ${strips.map(strip=>html`<span ?data-live=${active(strip)}>${strip === 'Dub' ? pickupNames[take]+' ↘ Dub' : strip}</span>`)}
      </div>
      <div class="desk">${strips.map((strip,i)=>this.channel(strip,i))}</div>
      <details>
        <summary aria-description="Assign an LFO or sidechain to the tape input and the three bypass switches.">Remote • LFO / SC</summary>
        <div class="remote">${keysOf(router).map(key => this.liveLevel(key, { live: this.live, inPlace: true }))}</div>
      </details>
      <footer>${waterfallMark}<div class="master">
        ${this.key('Bypass',dry,()=>this.tune({routerBypass:+!dry}),'Bypass all five video stages together','routerBypass','red')}
        ${this.key('Program',!dry,()=>this.tune({routerBypass:0}),'Take the five channel settings live',undefined,'mint')}
      </div></footer>
    </article>`
  }
}
customElements.define('video-router', VideoRouter)
