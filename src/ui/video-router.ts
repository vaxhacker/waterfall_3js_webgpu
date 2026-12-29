import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, nothing } from 'lit'
import type { VideoFeed } from '@waterfallsim/studio/graphics/video-monitor'
import { memoryNumbers, readBank } from '@waterfallsim/studio/scene/router-bank'
import { controls, type Settings } from '@waterfallsim/studio/scene/settings'
import { inCircuit, onPanel, patchStrip, recallSetup, routeKeys, sources, storeSetup, strips, takePreview, tapeCodes, tapeStage, type Strip } from '@waterfallsim/studio/scene/video-router'
import { DialGesture } from '@waterfallsim/studio/ui/dial-gesture'
import { InstrumentPanel } from '@waterfallsim/studio/ui/instrument-panel'
import { videoPreview } from '@waterfallsim/studio/ui/video-preview'
import { waterfallMark } from '@waterfallsim/studio/ui/waterfall-mark'
import styles from './styles/video-router.css'

const faders = {
  Bash: 'glitch', Rack: 'rackMix', Dub: 'dubMix', Filter: 'filterMix', FX: 'vtFeedback',
} as const
const label = { Bash: 'Damage', Rack: 'Analog', Dub: 'Delay', Filter: 'Format', FX: 'Feedback' }

const destinations = [
  ['PGM', 'routerProgram'], ['PVW', 'routerPreview'], ['Tape', 'routerSource'],
  ['FX', 'routerEffects'], ['Rec', 'routerRecord'],
] as const
type Destination = typeof destinations[number][1]

class VideoRouter extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  static override properties = { live: { attribute: false }, watchVideo: { attribute: false } }
  declare live?: Settings
  declare watchVideo?: VideoFeed
  private readonly hands = strips.map(strip => new DialGesture(this, this.gestures, () => faders[strip]))

  constructor() {
    super()
    videoPreview(this, '[data-preview-bus]')
    videoPreview(this, '[data-program-bus]')
  }

  private key(name: string, lit: boolean, action: () => void, hint: string, field?: string, tone = 'amber') {
    return html`<button type="button" class=${tone} data-setting=${field ?? nothing} aria-pressed=${lit}
      aria-label=${name} aria-description=${hint} title=${hint} @click=${action}><i></i>${name}</button>`
  }

  private channel(strip: Strip, index: number) {
    const base = onPanel(this.settings), s = onPanel(this.live ?? base)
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
          @pointerdown=${(e:PointerEvent) => hand.press(e,value)} @keydown=${inputDispatcher.focused((e: KeyboardEvent) => hand.key(e, value))}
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

  private writing = false
  private status = ''
  private animation = 0
  private sceneAtStart: object | undefined
  private reversed = false
  private readonly lever = new DialGesture(this, this.gestures, () => 'routerLever')

  private stopAuto() {
    if (this.animation) cancelAnimationFrame(this.animation)
    this.animation = 0
    this.requestUpdate()
  }
  override disconnectedCallback() {
    this.stopAuto()
    this.writing = false
    super.disconnectedCallback()
  }
  protected override willUpdate(changes: Map<PropertyKey, unknown>) {
    if (changes.has('scene') && this.hasUpdated) {
      this.stopAuto()
      this.writing = this.reversed = false
      this.status = ''
    }
  }

  // Recall under external control is a temporary scene frame. Taking manual
  // control copies the stored setup once, so the next move starts where it lit.
  protected override tune(patch: Partial<Settings>) {
    const saved = recallSetup(this.settings)
    super.tune(saved && patch.routerRecall === undefined ? { ...saved, routerRecall: 0, ...patch } : patch)
  }
  private cut(s: Settings, travelled = false) {
    this.stopAuto()
    if (travelled) this.reversed = !this.reversed
    this.tune(takePreview(s))
  }
  private auto(s: Settings) {
    if (this.animation) return this.stopAuto()
    const start = performance.now(), initial = s.routerLever
    const duration = 120000 / s.tempo
    this.sceneAtStart = this.scene
    const step = (now: number) => {
      if (!this.isConnected || this.sceneAtStart !== this.scene) return this.stopAuto()
      const value = Math.round(initial + 100 * (now - start) / duration)
      if (value >= 100) return this.cut(s, true)
      this.tune({ routerLever: Math.max(initial, value) })
      this.animation = requestAnimationFrame(step)
    }
    this.animation = requestAnimationFrame(step)
    this.requestUpdate()
  }

  private routeTo(key: Destination, index: number) {
    this.stopAuto()
    this.tune({ [key]: key === 'routerSource' ? tapeCodes[index] : index,
      ...(key === 'routerProgram' && { routerLever: 0 }) })
  }
  private busRow(s: Settings, program: boolean) {
    const key = program ? 'routerProgram' : 'routerPreview'
    const name = program ? 'Program' : 'Preview'
    return html`<div class="source-row" aria-label=${name} role="group">
      <b>${program ? 'PGM' : 'PVW'}</b>
      ${sources.map((source, i) => html`<button type="button" class=${program ? 'red' : 'mint'}
        aria-label=${name+' '+source} aria-pressed=${Math.round(s[key])===i}
        aria-description=${program ? 'Put '+source+' on air immediately.' : 'Cue '+source+' on the preview CRT.'}
        @click=${() => this.routeTo(key, i)}><i></i>${i === 0 ? 'Cam' : source}</button>`)}
    </div>`
  }

  private transition(s: Settings) {
    const mix = this.lever.value ?? s.routerLever
    return html`<div class="switcher">
      <div class="buses">
        ${this.busRow(s,true)}${this.busRow(s,false)}
        <div class="commands">
          ${this.key('Hold',s.dubFreeze>=.5,()=>this.tune({dubFreeze:+(s.dubFreeze<.5)}),'Freeze the delay recording')}
          ${this.key('Rev',s.dubReverse>=.5,()=>this.tune({dubReverse:+(s.dubReverse<.5)}),'Read the delay backward')}
          ${this.key('Sync',s.dubSync>=.5,()=>this.tune({dubSync:+(s.dubSync<.5)}),'Follow studio tempo',undefined,'mint')}
          ${this.key('Cut',false,()=>this.cut(s),'Swap Program and Preview now',undefined,'take')}
          ${this.key('Auto',!!this.animation,()=>this.auto(s),'Dissolve in two beats. Press again to stop mid-fade.')}
        </div>
      </div>
      <div class="lever">
        <label for="bar">T-bar</label>
        <input type="range" id="bar" min="0" max="100" step="1" aria-label="T-bar" aria-orientation="vertical"
          aria-description="Push to the opposite stop to exchange Program and Preview."
          aria-valuetext=${Math.round(mix)+'% preview'} .value=${String(this.reversed ? 100 - mix : mix)}
          @pointerdown=${(e:PointerEvent) => { this.stopAuto(); this.lever.press(e,mix) }}
          @keydown=${inputDispatcher.focused((e: KeyboardEvent) => { this.stopAuto(); this.lever.key(e, mix) })}
          @input=${(e:Event) => {
            this.stopAuto()
            const raw = (e.currentTarget as HTMLInputElement).valueAsNumber
            const value = this.reversed ? 100 - raw : raw
            this.lever.move(value === 100 ? 0 : value)
            if (value === 100) this.cut(s,true)
            else this.tune({routerLever:value})
          }}/>
        <output>${Math.round(mix)}%</output>
      </div>
    </div>`
  }

  private matrix(s: Settings) {
    const feedback = tapeStage(s) >= 3 || Math.round(s.routerEffects) === 5
    return html`<details class="matrix">
      <summary aria-description="Select a source in each row. Amber returns use stored frames.">
        Routing matrix <span>${feedback ? '● Return · 1F min' : 'Tape ← '+sources[tapeStage(s)]}</span>
      </summary>
      <div class="crosspoints">
        <b>In</b>${[...sources, 'PGM'].map(name=>html`<b>${name === 'Camera' ? 'Cam' : name}</b>`)}
        ${destinations.map(([name,key])=>html`<b>${name}</b>
          ${[...sources,'Program'].map((source,i)=>{
            if (i===6 && key!=='routerRecord') return html`<span>–</span>`
            const loop = key==='routerSource' && i>=3 || key==='routerEffects' && i===5
            const selected = key==='routerSource' ? tapeStage(s) : Math.round(s[key])
            return html`<button type="button" aria-label=${name+' from '+source} aria-pressed=${i===selected}
              class=${loop ? 'amber' : key==='routerProgram' ? 'red' : 'mint'}
              aria-description=${'Send '+source+' to '+name+(loop ? ' through frame memory.' : '.')}
              @click=${()=>this.routeTo(key,i)}><i></i></button>`
          })}`)}
      </div>
      <p>Rows select inputs. Amber returns use at least one frame of memory. REC can follow PGM.</p>
    </details>`
  }

  private memory(s: Settings, n: number) {
    this.stopAuto()
    if (this.writing) {
      this.tune({ routerBank: storeSetup(s,n) })
      this.status = 'Stored '+n
      this.writing = false
    } else {
      const patch = recallSetup(s,n)
      if (patch) this.tune({ ...patch, routerRecall:0 })
      this.status = patch ? 'Recalled '+n : 'Empty '+n+' · Store first'
    }
    this.requestUpdate()
  }

  protected override render() {
    const s = onPanel(this.live ?? this.settings)
    const bank = readBank(s.routerBank)
    const dry = s.routerBypass >= .5
    const program = sources[Math.round(s.routerProgram)]
    return html`<article aria-label="Video Router">
      <header><span class="model">VR-85</span><h2>Video Router</h2><span class="vents"></span></header>
      <div class="top">
        <div class="screen"><div class="crt"><canvas data-preview-bus aria-label="Preview output"></canvas><strong>PVW</strong></div>
          <div class="tag">Preview <b>${sources[Math.round(s.routerPreview)]}</b></div></div>
        <div class="screen air"><div class="crt"><canvas data-program-bus aria-label="Live program output"></canvas><strong>PGM</strong></div>
          <div class="tag">Program <b>${dry ? 'Bypass' : s.routerLever ? program+' + '+Math.round(s.routerLever)+'%' : program}</b></div></div>
      </div>
      ${this.transition(s)}
      ${this.matrix(s)}
      <div class="desk">${strips.map((strip,i)=>this.channel(strip,i))}</div>
      <div class="memory">
        <div><b>Memory</b><span aria-live="polite">${this.writing ? 'Select slot to store' : s.routerRecall ? 'Remote '+Math.round(s.routerRecall) : this.status}</span></div>
        <div class="slots">
          ${this.key('Store',this.writing,()=>{this.writing=!this.writing; this.requestUpdate()},'Press Store then a number to replace that memory','routerBank','red')}
          ${memoryNumbers.map(n=>this.key(String(n),!!bank[n-1],()=>this.memory(s,n),
            this.writing ? 'Store current setup in memory '+n : 'Recall memory '+n,undefined,
            Math.round(s.routerRecall)===n ? 'mint' : 'amber'))}
        </div>
      </div>
      <details class="modulation">
        <summary aria-description="Assign an LFO or sidechain to the switcher. Use Video memory for automatic recalls.">Remote • PX24 / LFO / SC</summary>
        <div class="remote">${routeKeys.map(key=>this.liveLevel(key,{live:this.live,inPlace:true}))}</div>
        <p>Video memory selects slots 1–8. Choose it in PX24 to sequence recalls. Zero returns to the panel.</p>
      </details>
      <footer>${waterfallMark}<div class="master">
        ${this.key('Bypass',dry,()=>this.tune({routerBypass:+!dry}),'Bypass all five video stages together','routerBypass','red')}
        ${this.key('Program',!dry,()=>this.tune({routerBypass:0}),'Take the five channel settings live',undefined,'mint')}
      </div></footer>
    </article>`
  }
}
customElements.define('video-router', VideoRouter)
