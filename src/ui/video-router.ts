import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, nothing } from 'lit'
import type { VideoFeed } from '@waterfallsim/studio/graphics/video-monitor'
import { memoryNumbers, readBank } from '@waterfallsim/studio/scene/router-bank'
import { controls, type Settings } from '@waterfallsim/studio/scene/settings'
import { inCircuit, memoryKeys, onPanel, patchStrip, recallSetup, routeKeys, sources, storeSetup, strips, takePreview, tapeCodes, tapeStage, type Strip } from '@waterfallsim/studio/scene/video-router'
import { DialGesture } from '@waterfallsim/studio/ui/dial-gesture'
import { InstrumentPanel } from '@waterfallsim/studio/ui/instrument-panel'
import { videoPreview } from '@waterfallsim/studio/ui/video-preview'
import { waterfallMark } from '@waterfallsim/studio/ui/waterfall-mark'
import styles from './styles/video-router.css'

const faders = {
  Bash: 'glitch', Rack: 'rackMix', Dub: 'dubMix', Filter: 'filterMix', FX: 'vtFeedback',
} as const
const stageNames = { Camera: 'Camera', Bash: 'Glitch', Rack: 'Analog', Dub: 'Delay', Filter: 'Filter', FX: 'Final FX' }
const levels = { Bash: 'Damage', Rack: 'Rack mix', Dub: 'Tape mix', Filter: 'Strength', FX: 'Feedback' }
const pictures = sources.map(source => stageNames[source])
const hints = [
  'Camera shows the scene before film and video effects.',
  'Glitch shows the graded picture after Glitch & Bash.',
  'Analog includes the video rack and RIFT.',
  'Delay includes the recorded images from VIDEODUB.',
  'Filter shows the picture after PHiLTER.',
  'Final FX shows the output of Video Effects.',
]
const inputs = [
  ['Delay tape', 'routerSource'], ['Final FX', 'routerEffects'], ['Recorder', 'routerRecord'],
] as const
type Destination = typeof inputs[number][1] | 'routerProgram' | 'routerPreview'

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

  private key(name: string, lit: boolean, action: () => void, hint: string, field?: string, tone = 'amber') {
    return html`<button type="button" class="key ${tone}" data-setting=${field ?? nothing} aria-pressed=${lit}
      aria-label=${name} aria-description=${hint} title=${hint} @click=${action}><span class="cap"><i></i>${name}</span></button>`
  }

  private channel(strip: Strip, index: number, base: Settings, s: Settings) {
    const key = faders[strip], hand = this.hands[index]!
    const [name, min, max, step] = controls[key]
    const on = inCircuit(s, strip), connected = on && s.routerBypass < .5
    const value = hand.value ?? base[key]
    const percent = (level: number) => Math.round(level * (max === 1 ? 100 : 1))
    const level = percent(s[key])
    const field = strip === 'Dub' ? 'routerMute' : strip === 'FX' ? 'routerFxMute' : undefined
    return html`<section class="strip" aria-label=${stageNames[strip]} ?data-on=${connected}>
      <h3>${stageNames[strip]}<small>${levels[strip]}</small></h3>
      <input type="range" aria-label=${name} min=${min} max=${max} step=${step}
          .value=${String(value)} aria-valuetext=${percent(value)+'%'} title=${name}
          @pointerdown=${(e:PointerEvent) => hand.press(e,value)} @keydown=${inputDispatcher.focused((e: KeyboardEvent) => hand.key(e, value))}
          @input=${(e:Event) => {
            const next = (e.currentTarget as HTMLInputElement).valueAsNumber
            hand.move(next)
            this.tune({ ...(next > 0 && !inCircuit(base,strip) ? patchStrip(base,strip,true) : {}), [key]: next })
          }}/>
      <output>${level}%</output>
      ${this.key(on ? 'On' : 'Off', on, () => this.tune(patchStrip(base,strip,!on)),
        'Turn '+stageNames[strip]+(on ? ' off' : ' on'), field, 'mint')}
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
  private busRow(s: Settings, program: boolean) {
    const key = program ? 'routerProgram' : 'routerPreview'
    const name = program ? 'Put on air' : 'Preview'
    return html`<div class="source-row" aria-label=${name} role="group">
      ${pictures.map((source, i) => html`<button type="button" class="key ${program ? 'red' : 'mint'}"
        ?disabled=${program && s.routerBypass >= .5}
        aria-label=${name+' '+source} aria-pressed=${Math.round(s[key])===i}
        aria-description=${program ? 'Switch immediately to '+source : hints[i]}
        @click=${() => this.routeTo(key, i)}><span class="cap"><i></i>${source}</span></button>`)}
    </div>`
  }

  private transition(s: Settings, program: string, preview: string) {
    const mix = this.lever.value ?? s.routerLever
    const paused = !this.animation && mix > 0
    const same = program === preview
    const dry = s.routerBypass >= .5
    const stage = strips[Math.round(s.routerPreview) - 1]
    const cue = dry ? 'Bypass is on. Tap Restore to use the switcher.'
      : same ? 'This picture is already on air. Pick another preview.'
      : mix || this.animation ? `${program} ${100-Math.round(mix)}%  +  ${preview} ${Math.round(mix)}%`
      : stage && !inCircuit(s,stage) ? preview+' is off. Turn it on in Effects & delay.'
      : hints[Math.round(s.routerPreview)]
    return html`<div class="switcher">
      <h3>Choose a preview</h3>
      <p>${mix && !dry ? 'Preview changes are live while mixing.' : 'Cut or fade to put the preview on air.'}</p>
      ${this.busRow(s,false)}
      <div class="cue" ?data-bypass=${dry}>${cue}</div>
      <div class="commands">
        <button type="button" class="key take" ?disabled=${dry || same}
          @click=${() => this.cut(s)}>
          <span class="cap">
            <svg aria-hidden="true" viewBox="0 0 26 20"><path fill="none" stroke="currentColor" stroke-width="2.5" d="M1 17h12V3h12"/></svg>
            Cut now<small>Swap instantly</small>
          </span>
        </button>
        <button type="button" class="key fade" aria-pressed=${!!this.animation} ?disabled=${dry || same}
          @click=${() => this.auto(s)}>
          <span class="cap">
            <svg aria-hidden="true" viewBox="0 0 26 20"><path fill="none" stroke="currentColor" stroke-width="2.5" d="M1 17h4L21 3h4M1 3h4l16 14h4"/></svg>
            ${this.animation ? 'Pause fade' : paused ? 'Resume fade' : 'Fade'}
            <small>${mix ? Math.round(100-mix)+'% left' : '2 beats'} · ${Math.round(s.audioTempo)} BPM</small>
          </span>
        </button>
      </div>
      <div class="lever">
        <label for="bar">Manual fade</label>
        <input type="range" id="bar" min="0" max="100" step="1" ?disabled=${dry || same}
          aria-description="Drag toward the arrow to bring the preview on air. The direction reverses at the end."
          aria-valuetext=${Math.round(mix)+'% '+preview} .value=${String(this.reversed ? 100 - mix : mix)}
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
        <output>${this.reversed ? '← ' : ''}${Math.round(mix)}%${this.reversed ? '' : ' →'}</output>
      </div>
    </div>`
  }

  private inputSelectors(s: Settings) {
    const tape = tapeStage(s), fx = Math.round(s.routerEffects), rec = Math.round(s.routerRecord)
    const recording = rec === 6 ? 'On air' : pictures[rec]
    return html`<details class="matrix">
      <summary>Routing &amp; recording <span>Recorder · ${recording}</span></summary>
      <div class="routes">
        ${inputs.map(([name,key]) => {
          const selected = key === 'routerSource' ? tape : Math.round(s[key])
          const choices = key === 'routerRecord' ? [...pictures, 'On air'] : pictures
          return html`<label>${name}
            <select aria-label=${name+' input'} @change=${(event: Event) =>
              this.routeTo(key, (event.currentTarget as HTMLSelectElement).selectedIndex)}>
              ${choices.map((source,i) => html`<option .selected=${selected===i}>${source}</option>`)}
            </select>
          </label>`
        })}
      </div>
      <p>Choose On air to record what you see, or pick one stage to record it through every cut.</p>
      ${tape >= 3 || fx === 5 ? html`<p class="loop">${tape >= 3 ? 'The tape reads this input on a later frame.' : ''}
        ${fx === 5 ? 'Final FX feeds back its previous frame.' : ''}</p>` : nothing}
      <h3>Switch on air immediately</h3>
      ${this.busRow(s,true)}
    </details>`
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
      this.status = patch ? 'Recalled '+n : 'Empty '+n+' · Store first'
    }
    this.requestUpdate()
  }

  protected override render() {
    const base = onPanel(this.settings)
    const s = this.live && this.live !== this.settings ? onPanel(this.live) : base
    const bank = readBank(s.routerBank)
    const dry = s.routerBypass >= .5
    const program = pictures[Math.round(s.routerProgram)] ?? stageNames.FX
    const preview = pictures[Math.round(s.routerPreview)] ?? stageNames.Camera
    const count = strips.filter(strip => inCircuit(s, strip)).length
    return html`<article aria-label="Video Router">
      <header><span class="model">VR-85</span><h2>Video Router</h2><span class="vents"></span>
        <div class="master">
          ${this.key(dry ? 'Restore' : 'Bypass', dry, () => {
            this.stopAuto()
            this.tune({routerBypass:+!dry})
          },dry ? 'Return to the switcher' : 'Show the picture without video effects','routerBypass','red')}
        </div>
      </header>
      <div class="panel">
        <div class="top">
          <div class="screen"><div class="tag">Preview <b>${preview}</b></div>
            <div class="crt"><canvas data-preview-bus aria-label="Preview output"></canvas></div></div>
          <div class="screen air"><div class="tag">On air <b>${dry ? 'Bypass' : s.routerLever ? 'Mix' : program}</b></div>
            <div class="crt"><canvas data-program-bus aria-label="Live program output"></canvas></div></div>
        </div>
        ${this.transition(s,program,preview)}
      </div>
      <details class="effects">
        <summary>Effects &amp; delay <span>${dry ? 'Bypassed' : count ? count+' active' : 'All off'}</span></summary>
        <p>These are stages of one scene. If two pictures look alike, turn on an effect between them. Changes here can affect the live picture.</p>
        <div class="desk">${strips.map((strip,i)=>this.channel(strip,i,base,s))}</div>
        <h3>Delay tape</h3>
        <div class="transport">
          ${this.key('Hold',s.dubFreeze>=.5,()=>this.tune({dubFreeze:+(s.dubFreeze<.5)}),'Freeze the delay recording')}
          ${this.key('Reverse',s.dubReverse>=.5,()=>this.tune({dubReverse:+(s.dubReverse<.5)}),'Read the delay backward')}
          ${this.key('Sync',s.dubSync>=.5,()=>this.tune({dubSync:+(s.dubSync<.5)}),'Sync delay taps to the music tempo',undefined,'mint')}
        </div>
      </details>
      ${this.inputSelectors(s)}
      <details class="memory" @toggle=${(event: Event) => {
        if (!(event.currentTarget as HTMLDetailsElement).open && this.writing) {
          this.writing = false
          this.requestUpdate()
        }
      }}>
        <summary>Saved setups <span aria-live="polite">${this.writing ? 'Choose a slot' : s.routerRecall ? 'Remote '+Math.round(s.routerRecall) : this.status || bank.filter(Boolean).length+' of 8'}</span></summary>
        <p>Press Store, then a number to save or replace a setup. Tap a lit number to recall it.</p>
        <div class="slots">
          ${this.key('Store',this.writing,()=>{this.writing=!this.writing; this.requestUpdate()},'Press Store then a number to replace that memory','routerBank','red')}
          ${memoryNumbers.map(n=>this.key(String(n),!!bank[n-1],()=>this.memory(s,n),
            this.writing ? 'Store current setup in memory '+n : 'Recall memory '+n,undefined,
            Math.round(s.routerRecall)===n ? 'mint' : 'amber'))}
        </div>
      </details>
      <details class="modulation">
        <summary aria-description="Assign an LFO or sidechain to the switcher. Use Video memory for automatic recalls.">Remote control <span>PX24 / LFO / SC</span></summary>
        <div class="remote" @tune=${this.remoteChange}>${routeKeys.map(key=>this.liveLevel(key,{live:this.live,inPlace:true}))}</div>
        <p>Video memory selects slots 1–8. Choose it in PX24 to sequence recalls. Zero returns to the panel.</p>
      </details>
      <footer>${waterfallMark}</footer>
    </article>`
  }
}
customElements.define('video-router', VideoRouter)
