import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, nothing } from 'lit'
import type { VideoFeed } from '@waterfallsim/studio/graphics/video-monitor'
import { router, switcher } from '@waterfallsim/studio/scene/picture-devices'
import { memoryNumbers, readBank } from '@waterfallsim/studio/scene/router-bank'
import { controls, type Settings } from '@waterfallsim/studio/scene/settings'
import { inCircuit, memoryKeys, onPanel, patchStrip, recallSetup, routeKeys, storeSetup, strips, takePreview, tapeCodes, tapeStage, type Strip } from '@waterfallsim/studio/scene/video-router'
import { DialGesture } from '@waterfallsim/studio/ui/dial-gesture'
import { InstrumentPanel } from '@waterfallsim/studio/ui/instrument-panel'
import { videoPreview } from '@waterfallsim/studio/ui/video-preview'
import { waterfallMark } from '@waterfallsim/studio/ui/waterfall-mark'
import styles from './styles/video-router.css'

const faders = {
  Bash: 'glitch', Rack: 'rackMix', Dub: 'dubMix', Filter: 'filterMix', FX: 'vtFeedback',
} as const
const help = { ...router.advice, ...switcher.advice }
const pages = ['Picture', 'Mix', 'Setups', 'Remote'] as const
type Page = typeof pages[number]
type Destination = 'routerProgram' | 'routerPreview' | 'routerSource' | 'routerEffects' | 'routerRecord'
const effectNames = { Bash: 'Glitch', Rack: 'Analog', Dub: 'Delay', Filter: 'Filter', FX: 'Feedback' }
const pictures = ['Original', 'After glitch', 'After analog', 'After delay', 'After filter', 'With effects', 'Same as screen']
const stages = [0, 1, 2, 3, 4, 5]
const recording = [6, 0, 5, 1, 2, 3, 4]

// Live frames can arrive at the scene rate. A change to the waterfall or
// audio meters alone needs no DOM work on this desk.
const watched = [...memoryKeys, 'audioTempo', 'routerRecall', 'routerBank'] as const
function pictureChanged(next?: Settings, last?: Settings) {
  return next !== last && (!next || !last || watched.some(key => next[key] !== last[key]))
}

class VideoRouter extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  static override properties = { live: { attribute: false, hasChanged: pictureChanged }, watchVideo: { attribute: false } }
  declare live?: Settings
  declare watchVideo?: VideoFeed
  private readonly hands = strips.map(strip => new DialGesture(this, this.gestures, () => faders[strip]))

  constructor() {
    super()
    videoPreview(this, '[data-preview-bus]')
    videoPreview(this, '[data-program-bus]')
  }

  private page: Page = 'Picture'

  private show(page: Page) {
    if (this.page === page) return
    this.page = page
    this.writing = false
    this.requestUpdate()
  }

  openSetting(field: string) {
    this.show(field === 'routerBank' ? 'Setups' : field === 'routerRecord' ? 'Picture' : 'Remote')
  }

  private tabs() {
    return html`<nav aria-label="Video Router">
      ${pages.map(page => html`<button type="button" aria-pressed=${this.page===page}
        @click=${() => this.show(page)}>${page}</button>`)}
    </nav>`
  }

  private key(name: string, lit: boolean, action: () => void, hint: string, field?: string, tone = 'amber') {
    return html`<button type="button" class="key ${tone}" data-setting=${field ?? nothing} aria-pressed=${lit}
      aria-label=${name} aria-description=${hint} title=${hint} @click=${action}>
      <span class="cap"><i></i>${name}</span>
    </button>`
  }

  // The two picture keys are direct cuts. Keep the recorder independent and
  // leave the previous picture available for a fade back.
  private screen(s: Settings, index: number): Partial<Settings> {
    this.stopAuto()
    this.reversed = false
    return {
      routerProgram: index, routerLever: 0, routerBypass: 0,
      ...(Math.round(s.routerProgram) !== index && { routerPreview: Math.round(s.routerProgram) }),
    }
  }

  private channel(strip: Strip, index: number, base: Settings, s: Settings) {
    const key = faders[strip], hand = this.hands[index]!
    const [name, min, max, step] = controls[key]
    const on = inCircuit(s, strip)
    const value = hand.value ?? base[key]
    const percent = (level: number) => Math.round(level * (max === 1 ? 100 : 1))
    const field = strip === 'Dub' ? 'routerMute' : strip === 'FX' ? 'routerFxMute' : undefined
    // A new effect on the original picture should be visible immediately.
    // Never interrupt a live blend or switch the independent recorder.
    const audition = () => !s.routerLever && !this.animation && (s.routerProgram === 0 || s.routerBypass >= .5)
      ? this.screen(s,5) : {}
    return html`<section class="strip" aria-label=${effectNames[strip]} ?data-on=${on && s.routerBypass < .5}>
      ${this.key(effectNames[strip], on, () => this.tune({ ...(!on && audition()), ...patchStrip(base,strip,!on) }),
        name, field, 'mint')}
      <input type="range" aria-label=${name} min=${min} max=${max} step=${step}
          .value=${String(value)} aria-valuetext=${percent(value)+'%'} title=${name}
          @pointerdown=${(e:PointerEvent) => hand.press(e,value)} @keydown=${inputDispatcher.focused((e: KeyboardEvent) => hand.key(e, value))}
          @input=${(e:Event) => {
            const next = (e.currentTarget as HTMLInputElement).valueAsNumber
            hand.move(next)
            this.tune({ ...(next > 0 && audition()), ...(next > 0 && !inCircuit(base,strip) ? patchStrip(base,strip,true) : {}), [key]: next })
          }}/>
      <output>${percent(s[key])}%</output>
    </section>`
  }

  private writing = false
  private status = ''
  private animation = 0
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
      this.page = 'Picture'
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
    const scene = this.scene
    const { routerProgram, routerPreview } = s
    let last = performance.now(), written = last, mix = s.routerLever
    const step = (now: number) => {
      if (!this.isConnected || scene !== this.scene) return this.stopAuto()
      const current = onPanel(this.live ?? this.settings)
      // A remote cut owns the new pair. Never put the old cue back on air.
      if (current.routerBypass >= .5 || current.routerProgram !== routerProgram || current.routerPreview !== routerPreview)
        return this.stopAuto()
      // One full throw takes two music beats. Keep the distance already
      // travelled if the tempo changes or a stopped fade is resumed.
      const beats = Math.max(0, now - last) * current.audioTempo / 60000
      mix += beats * 50
      last = Math.max(last, now)
      if (mix >= 100) return this.cut(current, true)
      const value = Math.min(99, Math.round(mix))
      if (value !== current.routerLever && now - written >= 1000 / 30) {
        this.tune({ routerLever: value })
        written = now
      }
      this.animation = requestAnimationFrame(step)
    }
    this.animation = requestAnimationFrame(step)
    this.requestUpdate()
  }

  private routeTo(key: Destination, index: number) {
    if (key === 'routerProgram' || key === 'routerPreview') this.stopAuto()
    this.tune({ [key]: key === 'routerSource' ? tapeCodes[index] : index,
      ...(key === 'routerProgram' && { routerLever: 0 }) })
  }
  private remoteChange({ detail }: CustomEvent<Partial<Settings>>) {
    if (this.animation && ('routerLever' in detail || 'routerProgram' in detail ||
        'routerPreview' in detail || 'routerRecall' in detail)) this.stopAuto()
  }
  private source(s: Settings, key: Destination, name: string) {
    const selected = key === 'routerSource' ? tapeStage(s) : Math.round(s[key])
    const list = key === 'routerRecord' ? recording : stages
    return html`<label class="source">
      <span>${name}</span>
      <select aria-label=${name} data-setting=${key} aria-description=${help[key]}
        @change=${(event: Event) => this.routeTo(key, Number((event.currentTarget as HTMLSelectElement).value))}>
        ${list.map(i => html`<option value=${i} .selected=${selected===i}>${pictures[i]}</option>`)}
      </select>
    </label>`
  }

  private picture(base: Settings, s: Settings) {
    const program = Math.round(s.routerProgram)
    const dry = s.routerBypass >= .5
    const mixing = s.routerLever > 0 && !dry
    const output = dry ? 'Bypass' : mixing ? `Mix · ${Math.round(s.routerLever)}%` : pictures[program]
    return html`<div class="picture">
      <section class="display">
        ${dry || mixing || (program !== 0 && program !== 5) ? html`<div class="tag">Screen <b>${output}</b></div>` : nothing}
        <div class="crt"><canvas data-program-bus aria-label="Main screen"></canvas></div>
        <div class="compare" role="group" aria-label="Picture">
          ${[0,5].map(i=>this.key(pictures[i]!, !dry && !mixing && program===i,
            () => this.tune(this.screen(s,i)), i ? 'Picture with the current effects' : 'Camera before film and video effects',undefined,'mint'))}
        </div>
        ${this.source(s,'routerRecord','Recording source')}
      </section>
      <section class="desk" aria-label="Effects">
        <h3>Effects</h3>
        ${strips.map((strip,i)=>this.channel(strip,i,base,s))}
      </section>
    </div>`
  }

  private monitor(s: Settings, preview: boolean, amount: number) {
    const name = preview ? 'Preview' : 'Screen'
    return html`<section class="display ${preview ? 'preview' : ''}">
      <div class="tag">${name}<b>${amount}%</b></div>
      <div class="crt">${preview
        ? html`<canvas data-preview-bus aria-label="Preview picture"></canvas>`
        : html`<canvas data-program-bus aria-label="Main screen"></canvas>`}</div>
      ${this.source(s,preview ? 'routerPreview' : 'routerProgram',name+' source')}
    </section>`
  }

  private mix(s: Settings) {
    const mix = this.lever.value ?? s.routerLever
    const dry = s.routerBypass >= .5
    const amount = dry ? 0 : Math.round(mix)
    const same = Math.round(s.routerProgram) === Math.round(s.routerPreview)
    return html`<div class="mix">
      <div class="monitors" ?data-reversed=${this.reversed}>
        ${this.monitor(s,false,100-amount)}${this.monitor(s,true,amount)}
      </div>
      <div class="transition">
        <button type="button" class="key take" ?disabled=${dry || same}
          @click=${() => this.cut(s)}><span class="cap">Cut</span></button>
        <input type="range" id="bar" aria-label="Crossfade" min="0" max="100" step="1" ?disabled=${dry || same}
          aria-valuetext=${amount+'% '+pictures[Math.round(s.routerPreview)]} .value=${String(this.reversed ? 100 - amount : amount)}
          @pointerdown=${(e:PointerEvent) => { this.stopAuto(); this.lever.press(e,mix) }}
          @keydown=${inputDispatcher.focused((e: KeyboardEvent) => { if (this.lever.key(e, mix)) this.stopAuto() })}
          @input=${(e:Event) => {
            this.stopAuto()
            const raw = (e.currentTarget as HTMLInputElement).valueAsNumber
            const value = this.reversed ? 100 - raw : raw
            this.lever.move(value === 100 ? 0 : value)
            if (value === 100) this.cut(s,true)
            else this.tune({routerLever:value})
          }}/>
        <button type="button" class="key fade" aria-pressed=${!!this.animation} ?disabled=${dry || same}
          title="Two beats at the studio tempo" @click=${() => this.auto(s)}>
          <span class="cap">${this.animation ? 'Pause' : mix ? 'Resume' : 'Fade'}</span>
        </button>
      </div>
      <div class="routes">
        ${this.source(s,'routerRecord','Recording source')}
        ${this.source(s,'routerSource','Delay input')}
        ${this.source(s,'routerEffects','Effects input')}
      </div>
      <div class="transport">
        ${this.key('Hold',s.dubFreeze>=.5,()=>this.tune({dubFreeze:+(s.dubFreeze<.5)}),'Freeze the delay recording')}
        ${this.key('Reverse',s.dubReverse>=.5,()=>this.tune({dubReverse:+(s.dubReverse<.5)}),'Read the delay backward')}
        ${this.key('Sync',s.dubSync>=.5,()=>this.tune({dubSync:+(s.dubSync<.5)}),'Follow the studio tempo',undefined,'mint')}
        ${this.key('Bypass',dry,()=>{this.stopAuto();this.tune({routerBypass:+!dry})},'Bypass all video effects','routerBypass','red')}
      </div>
    </div>`
  }

  private memory(s: Settings, n: number) {
    if (this.writing) {
      // Saving a snapshot must not take over a remote recall or interrupt a fade.
      super.tune({ routerBank: storeSetup(s,n) })
      this.status = 'Stored '+n
      this.writing = false
    } else {
      const patch = recallSetup(s,n)
      if (patch) {
        this.stopAuto()
        this.tune({ ...patch, routerRecall:0 })
      }
      if (patch) this.status = 'Recalled '+n
    }
    this.requestUpdate()
  }

  private setups(s: Settings) {
    const bank = readBank(s.routerBank)
    return html`<section class="memory">
      <div class="store">
        ${this.key(this.writing ? 'Cancel' : 'Store',this.writing,()=>{this.writing=!this.writing;this.requestUpdate()},
          this.writing ? 'Cancel save' : 'Save current setup','routerBank','red')}
        <span role="status">${this.writing ? '' : s.routerRecall ? 'Remote '+Math.round(s.routerRecall) : this.status || bank.filter(Boolean).length+' / 8'}</span>
      </div>
      <div class="slots">
        ${memoryNumbers.map(n=>{
          const slot = bank[n-1]
          const label = this.writing ? slot ? 'Replace' : 'Save' : !slot ? 'Empty'
            : slot.routerBypass ? 'Bypass' : slot.routerLever ? 'Mix' : pictures[Math.round(slot.routerProgram ?? 5)]
          return html`<button type="button" class="key ${Math.round(s.routerRecall)===n ? 'mint' : 'amber'}"
            aria-label=${'Slot '+n} aria-description=${label} ?disabled=${!slot && !this.writing}
            @click=${()=>this.memory(s,n)}>
            <span class="cap">${n}<small>${label}</small></span>
          </button>`
        })}
      </div>
    </section>`
  }

  protected override render() {
    const base = onPanel(this.settings)
    const s = this.live && this.live !== this.settings ? onPanel(this.live) : base
    return html`<article aria-label="Video Router">
      ${this.tabs()}
      ${this.page === 'Picture' ? this.picture(base,s) : this.page === 'Mix' ? this.mix(s)
        : this.page === 'Setups' ? this.setups(s)
        : html`<div class="remote" @tune=${this.remoteChange}>${routeKeys.map(key=>this.liveLevel(key,{live:this.live,inPlace:true}))}</div>`}
      <footer><span>VR-85</span>${waterfallMark}</footer>
    </article>`
  }
}
customElements.define('video-router', VideoRouter)
