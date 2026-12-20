import { css, html, LitElement, svg } from 'lit'
import { carrierPresets } from '../sim/carrier'
import { chantLine, chantPresets, chantStyles } from '../sim/chant-score'
import { synthPatterns, synthPresets } from '../sim/sequencer'
import { SettingsPanel } from './fields'
import './recipes'

interface Mark {
  at: number
  pitch: number
  length: number
  upper: boolean
  strength: number
}

// A common piano roll for the two measured bars and the free vocal phrases.
// Timing comes from the same event data that the audio scheduler performs.
class PhrasePreview extends LitElement {
  static override properties = { notes: { attribute: false }, split: {}, duration: {}, label: {} }
  declare notes: Mark[]
  declare duration: number
  declare split: number
  declare label: string

  static override styles = css`
    :host {
      display: block;
    }
    svg {
      width: 100%;
      display: block;
      background: #0003;
      border-radius: 9px;
    }
  `
  protected override render() {
    const pitches = this.notes.map((p) => p.pitch)
    const low = Math.min(...pitches),
      span = Math.max(8, Math.max(...pitches) - low)
    const x = (time: number) => 7 + (time * 226) / this.duration
    const y = (pitch: number) => 66 - ((pitch - low) * 55) / span
    return html`<svg viewBox="0 0 240 78" role="img" aria-label=${this.label}>
      <path d="M7 19H233M7 38H233M7 57H233" stroke="#ffffff1b"></path>
      <path d=${'M' + x(this.split) + ' 5v68'} stroke="#ffffff70" stroke-dasharray="3 4"></path>
      ${this.notes.map(
        ({ at, pitch, length, upper, strength }) => svg`
        <rect x=${x(at)} y=${y(pitch) - 2} width=${Math.max(1, x(length) - 8)}
          height="4" rx="2" fill=${upper ? '#ffbf81' : 'var(--aqua)'} opacity=${strength} />
      `,
      )}
    </svg>`
  }
}
customElements.define('phrase-preview', PhrasePreview)

const modes = { Chant: 'audioChant', Synth: 'audioSynth', Carrier: 'audioCarrier' } as const
export class InstrumentStudio extends SettingsPanel {
  static override properties = { instrument: {} }
  declare instrument: keyof typeof modes
  private resumeLevel = 0
  static override styles = [
    ...super.styles,
    css`
      :host {
        display: grid;
        gap: 10px;
        min-width: 0;
      }
      strong {
        font-size: 13px;
      }
      .pair {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
        justify-content: space-between;
        font-variant-numeric: tabular-nums;
      }
      .pair :first-child {
        color: var(--aqua);
      }
      .pair :last-child {
        color: #ffbf81;
      }
      button,
      select {
        font-size: 13px;
        min-width: 0;
        padding: 8px;
        border: var(--ui-stroke);
        border-radius: 9px;
      }
      select {
        background: #ffffff0d;
        width: 100%;
      }
      option {
        background: hsl(var(--tint) 11%);
      }
      details summary {
        color: var(--aqua);
        font-size: 12px;
        padding: 6px 0;
        cursor: pointer;
      }
      details flow-slider {
        margin-top: 8px;
      }
      .wave {
        background: #0003;
        border-radius: 9px;
        width: 100%;
      }
    `,
  ]

  private toggleInstrument() {
    const key = modes[this.instrument]
    const current = this.settings[key]
    if (current) this.resumeLevel = current
    this.tune({ [key]: current ? 0 : this.resumeLevel || (this.instrument === 'Carrier' ? 34 : 65) })
  }

  private phrase(
    key: 'audioSynthPattern' | 'audioChantStyle',
    label: string,
    bank: readonly { name: string }[],
  ) {
    const index = Math.round(this.settings[key])
    return html`
      <select
        aria-label=${label}
        aria-description="Change the notes while keeping the current instrument sound."
        @change=${(e: Event) => this.tune({ [key]: (e.target as HTMLSelectElement).selectedIndex })}
      >
        ${bank.map(({ name }, i) => html`<option ?selected=${i === index}>${i} · ${name}</option>`)}
      </select>
      ${this.slider(key)}
    `
  }

  private chant() {
    const s = this.settings
    const style = chantStyles[Math.round(s.audioChantStyle)]!
    const notes: Mark[] = []
    let time = 0,
      split = 0
    for (const i of [0, 1]) {
      const { events, reply, pause, harmony } = chantLine(s, i)
      if (reply) split = time
      const strength = reply ? s.audioChantReply / 100 : 1
      for (const event of events) {
        const mark = { at: time, pitch: event.pitch, length: event.duration, upper: reply, strength }
        notes.push(mark)
        if (s.audioChantHarmony)
          notes.push({
            ...mark,
            pitch: mark.pitch + harmony,
            strength: strength * s.audioChantHarmony * 0.006,
          })
        time += event.duration
      }
      time += pause
    }
    return html`
      <strong>Wordless chant</strong>
      <small
        >Original melodies made from synthesized vowels and breaths. Choose a voice setting or change just the
        phrase.</small
      >
      <recipe-buttons grid subject="Chant presets" .recipes=${chantPresets} .settings=${s}></recipe-buttons>
      <phrase-preview
        .notes=${notes}
        .duration=${time}
        .split=${split}
        label=${style.name + ' · opening call and answer'}
      ></phrase-preview>
      <div class="pair">
        <small>Call · ${split.toFixed(1)} s</small><small>Answer · ${(time - split).toFixed(1)} s</small>
      </div>
      <small>${style.note}</small>
      ${this.phrase('audioChantStyle', 'Chant melody', chantStyles)}
      <strong>Articulation</strong>
      ${this.sliders('audioChantRegister', 'audioChantPace', 'audioChantLegato', 'audioChantTurn', 'audioChantVibrato')}
      <strong>Voice</strong>
      <small>Move through oo, oh, ah, eh and ee. Raise movement to follow the melody.</small>
      ${this.sliders('audioChantMouth', 'audioChantMotion', 'audioChantBreath', 'audioChantHarmonics')}
      <strong>Ensemble</strong>
      ${this.sliders('audioChantGroup', 'audioChantHarmony', 'audioChantReply', 'audioChantWidth')}
    `
  }

  private synth() {
    const s = this.settings
    const pattern = synthPatterns[Math.round(s.audioSynthPattern)]!
    const notes: Mark[] = []
    for (const upper of [false, true]) {
      for (const [at, pitch, length, accent, ...stack] of upper ? pattern.upper : pattern.bass)
        for (const p of [pitch, ...stack]) {
          notes.push({
            at,
            pitch: p,
            upper,
            length: Math.min(32 - at, length * s.audioSynthLength),
            strength: accent * (upper ? s.audioSynthKeys / 100 : 1),
          })
        }
    }
    return html`
      <strong>Bass and keys</strong>
      <small
        >Two bars follow the drum clock. Choose a patch for both parts or keep your sound and change the
        notes.</small
      >
      <recipe-buttons grid subject="Synth presets" .recipes=${synthPresets} .settings=${s}></recipe-buttons>
      <phrase-preview
        .notes=${notes}
        .duration=${32}
        .split=${16}
        label=${pattern.name + ' · two bars of bass and upper keys'}
      ></phrase-preview>
      <div class="pair"><small>Bass · ${s.audioTempo.toFixed(0)} BPM</small><small>Upper keys</small></div>
      ${this.phrase('audioSynthPattern', 'Synth pattern', synthPatterns)}
      ${this.sliders('audioSynthTune', 'audioSynthKeys', 'audioSynthLength', 'audioSynthGlide')}
      <strong>Filter and tone</strong>
      ${this.sliders('audioSynthTone', 'audioSynthSweep', 'audioSynthPeak', 'audioSynthFM', 'audioSynthWow', 'audioSynthWidth')}
    `
  }

  private carrier() {
    const s = this.settings
    const offset = s.audioCarrierOffset
    const hz = s.audioCarrierHz
    const wave = (frequency: number) =>
      Array.from({ length: 260 }, (_, i) => {
        const phase = (((2 * Math.PI * 6 * i) / 259) * frequency) / hz
        const harmonics = 0.32 * Math.sin(phase * 2) + 0.64 * Math.sin(phase * 3) + 0.35 * Math.sin(phase * 5)
        const shape = Math.sin(phase) + harmonics * s.audioCarrierBlend * 0.006
        return ((i * 240) / 259).toFixed(1) + ',' + (36 - shape * 18).toFixed(1)
      }).join(' ')
    return html`
      <strong>DMT carrier tone</strong>
      <small
        >Two quiet synthesized tones. Set a centre pitch and move the second tone above it. Start with a low
        level.</small
      >
      <recipe-buttons
        grid
        subject="Carrier presets"
        .recipes=${carrierPresets}
        .settings=${s}
      ></recipe-buttons>
      <svg class="wave" viewBox="0 0 240 72" role="img" aria-label="Carrier pitch and overtone sketch">
        <polyline fill="none" stroke="var(--aqua)" stroke-width="1.7" points=${wave(hz)}></polyline>
        <polyline fill="none" stroke="#ffbf81" stroke-width="1.1" points=${wave(hz + offset)}></polyline>
      </svg>
      <div class="pair"><small>${hz.toFixed(1)} Hz</small><small>${(hz + offset).toFixed(1)} Hz</small></div>
      ${this.sliders('audioCarrierHz', 'audioCarrierOffset', 'audioCarrierGlide')}
      <strong>Movement and color</strong>
      ${this.sliders('audioCarrierSweep', 'audioCarrierCycle', 'audioCarrierBlend', 'audioCarrierWidth')}
    `
  }

  protected override render() {
    const kind = this.instrument
    const key = modes[kind]
    return html`
      <button @click=${this.toggleInstrument}
        aria-description="Toggle this instrument’s level without changing its channel fader or other instruments."
        aria-pressed=${!!this.settings[key]}>
        ${this.settings[key] ? 'Silence' : 'Bring in'} ${kind.toLowerCase()}
      </button>
      ${this.slider(key)}
      ${kind === 'Chant' ? this.chant() : kind === 'Synth' ? this.synth() : this.carrier()}
      ${
        kind === 'Carrier'
          ? null
          : html`<details>
              <summary aria-description="Change pitch and speed for the whole arrangement, including percussion and synced delays.">Shared root and tempo</summary>
              <small>These also change the other voices, percussion and clocked delays.</small>
              ${this.sliders('audioRoot', 'audioTempo')}
            </details>`
      }
    `
  }
}
customElements.define('instrument-studio', InstrumentStudio)
