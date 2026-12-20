import { html } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { busAudible } from '../sim/mixer'
import { synthPatterns, synthPresets, synthReader, synthTrigger } from '../sim/sequencer'
import { InstrumentPanel } from './instrument-panel'
import { VisibleMeter } from './visible-meter'
import { phraseGraphic } from './synth-phrase'
import styles from './styles/synth-studio.css'

const preserve = ['audioSynth'] as const
const presetTip = 'Recall the Synth sound and matching notes together. Keep the current synth level and mixer settings. Use Synth pattern for notes alone.'
const names = synthPatterns.map(({ name }, i) => `${i} · ${name}`)
const programs = Object.entries(synthPresets).map(([name, patch]) => ({
  name, patch, group: synthPatterns[patch.audioSynthPattern]?.acid ? 'Acid generator' : 'Bass and keys',
})).sort((a, b) => a.group.localeCompare(b.group))

// The mascot watches the sounding step. Its eyes stay still when paused
// and for users who prefer reduced motion.
const mascot = html`<svg viewBox="0 0 96 74" aria-hidden="true" class="frog">
  <g stroke="#161626" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round">
    <path d="M10 49C2 -10 94 -10 86 49" fill="none" stroke-width="11"></path>
    <path d="M10 49C2 -10 94 -10 86 49" fill="none" stroke="var(--rose)" stroke-width="5"></path>
    <path d="M16 36C6 14 35 7 44 22Q48 21 52 22C61 7 90 14 80 36C103 77 -7 77 16 36Z" fill="var(--lime)"></path>
    <ellipse cx="47" cy="51" rx="27" ry="10" fill="#edffa3" stroke="none"></ellipse>
    <path d="M19 26Q22 16 34 19M59 23Q65 16 73 20" fill="none" stroke="white" stroke-width="2.5"></path>
    <g class="pupils" fill="#161626">
      <circle cx="29" cy="31" r="6"></circle><circle cx="67" cy="31" r="6"></circle>
      <g fill="white" stroke="none">
        <circle cx="27" cy="29" r="2.2"></circle><circle cx="65" cy="29" r="2.2"></circle>
      </g>
    </g>
    <g fill="var(--rose)" stroke="none">
      <ellipse cx="28" cy="45" rx="6" ry="3.2"></ellipse><ellipse cx="68" cy="45" rx="6" ry="3.2"></ellipse>
    </g>
    <path d="M39 46Q48 54 57 46" fill="none"></path>
    <path fill="var(--rose)" d="M12 31Q2 32 4 47Q5 59 17 54L15 32ZM84 31Q94 32 92 47Q91 59 79 54L81 32Z"></path>
    <path d="M6 42L7 37M90 42L89 37" stroke="#ffdaee" stroke-width="2.5"></path>
    <path d="M22 58C4 69 92 70 74 58M34 69H62" fill="none" stroke="var(--aqua)" stroke-width="2"></path>
  </g>
</svg>`

export class SynthStudio extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  private readonly phrase = synthReader()
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)')
  private readonly meter: VisibleMeter
  private last = -1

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
    if (!this.running) return 'Audio off or paused'
    if (!s.audioLevel) return 'Master level at zero'
    if (!busAudible(s, 'Synth')) return s.audioMixSynthMute >= 0.5 ? 'Synth muted' : 'Another strip soloed'
    if (!s.audioSynth && !synthTrigger(s)) return 'Raise Synth level'
    if (Math.max(s.audioMixSynthDry, s.audioMixSynthRoom, s.audioMixSynthTapeA, s.audioMixSynthTapeB) <= -60)
      return 'Dry and sends off'
    return ''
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

  protected override render() {
    const s = this.settings, phrase = this.phrase(s)
    const triggered = !!synthTrigger(s)
    const blocked = this.blocked
    const keys = triggered ? 'Keys paused' : s.audioSynthKeys ? 'Upper keys' : 'Keys at zero'
    return html`
      <article class="shell">
        <header>
          <div class="mark">${mascot}<strong><em>Tiny</em> Acid</strong></div>
          <span class="status" ?data-ready=${!blocked}>${blocked || (triggered ? 'Next impact advances bass' : 'Two-bar loop')}</span>
          <div class="program">
            <preset-picker instant compact subject="Synth" .settings=${s} .recipes=${programs}
              .preserve=${preserve} .hint=${presetTip}></preset-picker>
            <span class="purpose" data-tip=${presetTip}>Sound and notes · keeps level</span>
          </div>
        </header>
        <section class="voice" aria-label="Synth performance">
          <div class="level">${this.dial('audioSynth', 'Synth level')}</div>
          <div class="scope" data-tip="Pitch rises from bottom to top. Each beat contains four steps. The cursor follows the sound clock.">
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
          </div>
          <div class="keys">${this.dial('audioSynthKeys', 'Upper keys')}</div>
        </section>
        <section class="variation" aria-label="Pattern and bass generator">
          <div class="phrase">
            ${this.indexed('audioSynthPattern', 'Synth pattern', names)}
            <span class="purpose">Notes only · next ${triggered ? 'impact' : 'attack'}</span>
          </div>
          <div class="generator">
            <div class="line-title">
              <h3>Acid bass</h3>
              <span class="instruction">${!phrase.acid ? 'Choose an Acid pattern to hear these settings.'
                : triggered ? 'Impacts play one pitch at a time. Slides wait for the beat clock.'
                : 'Lines show slides. Triangles mark accents.'}</span>
            </div>
            <div class="faders" ?data-idle=${!phrase.acid}>
              ${this.slider('audioSynthSeed', 'Seed')}
              ${this.slider('audioSynthRests', 'Rests')}
              ${this.slider('audioSynthSlides', 'Slides')}
              ${this.slider('audioSynthAccents', 'Accents')}
            </div>
          </div>
        </section>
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
      </article>
    `
  }
}
customElements.define('synth-studio', SynthStudio)
