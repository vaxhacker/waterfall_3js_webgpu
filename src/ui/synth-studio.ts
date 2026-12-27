import { appBanks } from './app-banks'
import { html } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { synthAdvice, synthControls, synthPatterns, synthReader, synthTrigger } from '../sim/sequencer'
import { arrive, silent } from '../sim/arrival'
import { bassWaveIndex, bassWaves } from '../sim/bass-waves'
import { HeldSettings } from './held-value'
import { channelIndicator } from './channel-indicator'
import { channelStatus } from './channel-status'
import { InstrumentPanel } from './instrument-panel'
import { matchesRecipe, prepareRecipe } from './recipes'
import { RotaryDrag } from './rotary'
import { VisibleMeter } from './visible-meter'
import { phraseGraphic, stepLights } from './synth-phrase'
import styles from './styles/synth-studio.css'

const presetTip = 'Pick a sound and its groove together. Keep your bass wave, level and mixer settings.'
const surpriseTip = 'Try a new groove with the same sound. Tap Back to undo the surprise.'
const names = synthPatterns.map(({ name }) => name)
// Keep the sound recognizable after a remix, but let the picker recall
// the unedited version. Only an exact preset match selects its menu item.
const sounds = appBanks.synth.recipes.map(item => prepareRecipe(item, undefined,
  [...appBanks.synth.preserve, 'audioSynthPattern', 'audioSynthSeed', 'audioSynthSpice']))
type Groove = { audioSynthPattern: number; audioSynthSeed: number }
// The mascot watches the sounding step. Its eyes stay still when paused
// and for users who prefer reduced motion.
const mascot = html`<svg viewBox="0 0 88 68" aria-hidden="true" class="frog">
  <g stroke="#1d1d1d" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round">
    <path d="M11 44C0-4 88-5 77 44" fill="none" stroke-width="9"/>
    <path d="M11 40C8 2 80 1 77 40" fill="none" stroke="#bfc3c2" stroke-width="3"/>
    <path d="M35 21L43 2 49 11 58 5 53 23" fill="#f13622"/>
    <path d="M13 42C8 14 26 7 39 23H49C63 7 80 14 75 42Q85 62 44 63Q3 62 13 42Z" fill="#ffcd25"/>
    <g fill="#fffceb"><ellipse cx="28" cy="32" rx="11" ry="10"/><ellipse cx="60" cy="32" rx="11" ry="10"/></g>
    <g class="pupils" stroke="none" fill="#1e1d1c">
      <circle cx="28" cy="32" r="5"/><circle cx="60" cy="32" r="5"/>
      <path d="M25 30h2M57 30h2" stroke="white" stroke-width="2"/>
    </g>
    <path d="M17 19L36 26M71 19L52 26M25 48Q44 62 63 48" fill="none"/>
    <path d="M11 30Q1 31 3 43T15 51ZM77 30Q87 31 85 43T73 51Z" fill="#3a4147"/>
    <path d="M7 37v7M81 37v7" stroke="#f43a25" stroke-width="3"/>
    <path d="M40 44h1m6 0h1" stroke-width="2"/>
  </g>
</svg>`

export class SynthStudio extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  private readonly phrase = synthReader()
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)')
  private readonly meter: VisibleMeter
  private last = -1
  private previous: { scene: object | undefined; before: Groove; after: Groove } | undefined

  private surprise() {
    const s = this.own
    const { audioSynthPattern, audioSynthSeed } = s
    const before = { audioSynthPattern, audioSynthSeed }
    const index = Math.round(audioSynthPattern)
    const pattern = synthPatterns[index] ?? synthPatterns[0]
    // A fresh bass line for the four generators. Otherwise try another
    // score with the same oscillator and envelope, skipping the current one.
    let change: Partial<Groove>
    if (pattern.acid) {
      const max = synthControls.audioSynthSeed[2]
      change = { audioSynthSeed: 1 + (Math.round(audioSynthSeed) + Math.floor(Math.random() * (max - 1))) % max }
    } else {
      const choices = synthPatterns.flatMap((p, i) =>
        i !== index && !p.acid && !!p.soft === !!pattern.soft ? [i] : [])
      const next = choices[Math.floor(Math.random() * choices.length)]
      if (next === undefined) return
      change = { audioSynthPattern: next }
    }
    this.previous = { scene: this.scene, before, after: { ...before, ...change } }
    this.tune(silent(s, 'audioSynth') ? arrive(s, 'audioSynth', '', change, true, this.scene) : change)
  }

  private back() {
    if (this.previous) this.editOwn(this.previous.before)
  }

  constructor() {
    super()
    this.compactSliders = true
    this.meter = new VisibleMeter(this, 32, () => this.live, () => this.paint())
  }
  override connectedCallback() {
    super.connectedCallback()
    this.reduced.addEventListener('change', this.motion)
  }
  override disconnectedCallback() {
    this.reduced.removeEventListener('change', this.motion)
    super.disconnectedCallback()
  }
  private readonly motion = () => this.requestUpdate()

  private get blocked() {
    const s = this.settings
    const source = s.audioSynth || synthTrigger(s) ? '' : 'Raise Synth level'
    return channelStatus(s, this.running, 'Synth', source, undefined, this.outputs)
  }
  private get live() {
    return !this.reduced.matches && !this.blocked &&
      !!(synthTrigger(this.settings) ? this.readVoice : this.beatClock)
  }
  protected override updated() {
    this.paint()
  }
  private paint() {
    let step = -1
    if (this.meter.shown && this.live) {
      step = synthTrigger(this.settings) ? this.readVoice?.()?.note ?? -1 : (this.beatClock?.() ?? -1) % 32
    }
    if (step === this.last) return
    const cursor = this.renderRoot.querySelector<HTMLElement>('.cursor')
    const eyes = this.renderRoot.querySelector<SVGElement>('.pupils')
    if (!cursor || !eyes) return
    this.last = step
    cursor.hidden = step < 0
    cursor.style.left = `${step * 100 / 32}%`
    eyes.style.transform = `translateX(${step < 0 ? 0 : (step - 15.5) * 0.15}px)`
  }

  private readonly waveDrag = new RotaryDrag()
  private readonly held = new HeldSettings(this)

  private waveDial(soft: boolean) {
    const key = 'audioSynthWave'
    const index = bassWaveIndex(this.held.value(key, this.settings[key]))
    const wave = bassWaves[index] ?? bassWaves[0]
    const label = (i: number) => soft && i === 0 ? 'TRI' : bassWaves[i]?.label
    const source = soft && index === 0 ? 'Triangle' : wave.source
    const card = 'harmonics' in wave
    const description = `${card ? 'Legowelt sample card' : 'Internal'} · ${source}`
    const angle = (i: number) => `--turn:${i * 50 - 125}deg`
    const set = (i: number) => {
      this.held.move(key, i)
      this.tune({ [key]: i })
    }
    return html`<section class="wave" aria-label="Bass oscillator">
      <div class="wave-dial">
        ${bassWaves.map((stop, i) => html`<button type="button" style=${angle(i)}
          aria-pressed=${index === i} data-tip=${soft && !i ? 'Triangle' : stop.source}
          @click=${() => set(i)}><span>${label(i)}</span></button>`)}
        <div class="wave-knob" style=${angle(index)}>
          <input type="range" aria-label="Bass wave" min="0" max=${bassWaves.length - 1} step="1"
            data-setting=${key} aria-valuetext=${`${label(index)} · ${description}`}
            data-tip=${synthAdvice.audioSynthWave} aria-description=${synthAdvice.audioSynthWave}
            .value=${String(index)} @input=${(e: Event) => set((e.target as HTMLInputElement).valueAsNumber)}
            @keydown=${(e: KeyboardEvent) => this.held.key(e, key, index)}
            @blur=${() => this.held.end(key)}
            @pointerdown=${(e: PointerEvent) => {
              this.held.press(e, key, index)
              this.waveDrag.start(e, index)
            }}
            @pointermove=${(e: PointerEvent) => this.waveDrag.move(e)}
            @lostpointercapture=${() => this.waveDrag.end()}
            @wheel=${(e: WheelEvent) => this.waveDrag.wheel(e)}>
        </div>
        <strong>Bass wave</strong>
      </div>
      <div class="wave-source" ?data-card=${card} data-tip=${description}>
        <span>${card ? 'Sample card' : 'Internal'}</span>
        <b>${card ? 'Legowelt' : source}</b>
      </div>
      ${this.routing(key, 'Bass wave')}
    </section>`
  }

  protected override render() {
    const s = this.settings, phrase = this.phrase(s)
    const sound = sounds.find(item => matchesRecipe(this.own, item.patch))
    const last = this.previous
    if (last && (last.scene !== this.scene || last.after.audioSynthPattern !== this.own.audioSynthPattern ||
      last.after.audioSynthSeed !== this.own.audioSynthSeed)) this.previous = undefined
    const triggered = !!synthTrigger(s)
    const blocked = this.blocked
    const keys = triggered ? 'Keys paused' : s.audioSynthKeys ? 'Upper keys' : 'Keys at zero'
    return html`
      <article class="shell" ?data-acid=${!!phrase.acid}>
        <header>
          <div class="mark">${mascot}<strong><em>Tiny</em> Acid</strong></div>
          ${channelIndicator(s, 'Synth', blocked, triggered ? 'Next impact advances bass' : 'Two-bar loop')}
          <div class="program">
            <preset-picker .scene=${this.scene} instant compact subject="Synth" .settings=${this.own} .bank=${appBanks.synth}
              .customLabel=${sound && `${sound.name} · remix`} .hint=${presetTip}></preset-picker>
          </div>
        </header>
        <section class="voice" aria-label="Synth performance">
          <div class="level">${this.dial('audioSynth', 'Synth level')}</div>
          <div class="groove">
            <div class="scope" data-tip="Pitch rises from bottom to top. Each beat contains four steps. Red lenses mark bass notes. The bright red light follows the playback cursor.">
              <div class="legend">
                <span class="bass">Bass</span><span class="keys">${keys}</span>
                <span class="root">${Math.round(s.audioRoot)} Hz root</span>
                <span>${triggered ? 'Scene trigger' : `${Math.round(s.audioTempo)} BPM`}</span>
              </div>
              <div class="plot">
                ${guard([phrase, s.audioSynthLength, s.audioSynthKeys, triggered],
                  () => phraseGraphic(phrase, s.audioSynthLength, s.audioSynthKeys, triggered))}
                <i hidden class="cursor"></i>
              </div>
              ${guard([phrase], () => stepLights(phrase))}
            </div>
            <div class="explore">
              <button type="button" class="surprise" data-tip=${surpriseTip} @click=${this.surprise}>
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">
                  <rect x="2" y="2" width="20" height="20" rx="4" fill="none" stroke="currentColor" stroke-width="2"/>
                  <circle cx="7" cy="7" r="1.7"/><circle cx="17" cy="7" r="1.7"/><circle cx="12" cy="12" r="1.7"/>
                  <circle cx="7" cy="17" r="1.7"/><circle cx="17" cy="17" r="1.7"/>
                </svg>Surprise me
              </button>
              <button type="button" class="back" ?disabled=${!this.previous} @click=${this.back}
                data-tip="Bring back the last groove and keep your SPICE setting.">Back</button>
              <span class="heat" aria-hidden="true">Mild
                <i style=${`--fill:${s.audioSynthSpice}%`}></i>Wild
              </span>
            </div>
          </div>
          <div class="spice">${this.dial('audioSynthSpice', 'SPICE')}</div>
        </section>
        <details>
          <summary data-tip="Explore the sound, pattern and bass controls.">Fine tune</summary>
          <div class="rack">
            <section class="filter">
              <h3>Filter</h3>
              <div class="bank">
                ${this.dial('audioSynthTone', 'Filter peak')}
                ${this.dial('audioSynthSweep', 'Sweep')}
                ${this.dial('audioSynthPeak', 'Resonance')}
              </div>
            </section>
            <section class="motion">
              <h3>Articulation</h3>
              <div class="bank">
                ${this.dial('audioSynthLength', 'Note length')}
                ${this.dial('audioSynthGlide', 'Bass glide')}
                ${this.dial('audioSynthFM', 'FM attack')}
              </div>
            </section>
            <section class="tuning">
              <h3>Pitch &amp; stereo</h3>
              ${this.slider('audioSynthTune', 'Register')}
              ${this.slider('audioSynthWow', 'Tape wow')}
              ${this.slider('audioSynthWidth', 'Key spread')}
            </section>
          </div>
          <section class="variation" aria-label="Pattern and bass generator">
            ${this.waveDial(!!phrase.soft && !triggered)}
            <div class="phrase">
              ${this.indexed('audioSynthPattern', 'Synth pattern', names)}
              ${this.slider('audioSynthKeys', 'Upper keys')}
            </div>
            <div class="generator">
              <div class="line-title">
                <h3>Acid bass</h3>
                <span class="instruction">${!phrase.acid ? 'Choose an Acid pattern to use these controls.'
                  : triggered ? 'Impacts play one pitch at a time. Slides wait for the beat clock.'
                  : 'These are the starting values at 50% SPICE.'}</span>
              </div>
              <div class="faders" ?data-idle=${!phrase.acid}>
                ${this.slider('audioSynthSeed', 'Seed')}
                ${this.slider('audioSynthRests', 'Rests')}
                ${this.slider('audioSynthSlides', 'Slides')}
                ${this.slider('audioSynthAccents', 'Accents')}
              </div>
            </div>
          </section>
        </details>
      </article>
    `
  }
}
customElements.define('synth-studio', SynthStudio)
