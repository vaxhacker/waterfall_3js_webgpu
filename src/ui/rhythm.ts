import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { appBanks } from '@waterfallsim/studio/ui/app-banks'
import { channelIndicator } from '@waterfallsim/studio/ui/channel-indicator'
import { channelStatus } from '@waterfallsim/studio/ui/channel-status'
import { html } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { lanes, laneKey, laneSettings, percussion, type Lane, type Pattern } from '@waterfallsim/studio/scene/rhythm'
import { InstrumentPanel } from '@waterfallsim/studio/ui/instrument-panel'
import { ringColors, type Turn } from '@waterfallsim/studio/ui/pulse-rings'
import slate from './agate-slate.webp'
import styles from './styles/rhythm.css'

const face = `--stone: url("${slate}")`
const voices = percussion.map((name, i) => `${i} · ${name}`)
const rhythmTip = 'Each pearl marks a strike. Different step counts let the rings slip past one another.'

export class RhythmStudio extends InstrumentPanel {
  static override properties = { selected: { state: true }, clock: { attribute: false } }
  static override styles = [...super.styles, styles]
  // Mixer supplies a gated clock. Apps supply the shared clock and running state.
  declare clock?: () => number
  declare private selected: Lane

  constructor() {
    super()
    this.selected = 1
  }

  private turn({ detail: { id, rotation } }: CustomEvent<Turn>) {
    this.selected = id
    const key = laneKey(id, 'Rotation')
    if (this.own[key] !== rotation) this.tune({ [key]: rotation })
  }

  private status(patterns: Pattern[], clock?: () => number) {
    const s = this.settings
    if (!s.audioEuclid) return 'Mix level at zero'
    if (clock && !this.outputs.destination) return this.outputs.muteReason('Master volume at zero')
    const source = patterns.some(p => p.level && p.pulses) ? '' : 'No active hits'
    return channelStatus(s, !!clock, 'Rings', source, undefined, this.outputs)
  }

  private track({ id, instrument, steps, pulses, rotation, level }: Pattern) {
    const key = laneKey(id, 'Voice')
    const label = `Instrument on ring ${id}`
    const ring = `Ring ${id}`
    const timbre = 'Choose a percussion sound. An LFO can switch voices as the pattern runs.'
    const count = Math.round(this.settings[laneKey(id, 'Pulses')])
    const shift = Math.round(this.settings[laneKey(id, 'Rotation')])
    const note = !level ? 'Level 0' : !pulses ? 'No hits'
      : count > steps ? `${steps} max` : shift >= steps ? `Rot. ${rotation}` : `${pulses} / ${steps}`
    const detail = `${pulses} strikes in ${steps} steps. Rotation ${rotation}. `
      + (count > steps ? 'Steps cap the number of pulses. ' : '')
      + (shift >= steps ? 'Rotation wraps around this ring. ' : '')
      + (!level ? 'Raise Level to hear this ring.' : !pulses ? 'Raise Pulses to hear this ring.' : '')
    return html`<div class="track" role="group" aria-label=${`${ring} · ${instrument}`}
        style=${`--ring:${ringColors[id - 1]}`} ?data-active=${this.selected === id}
        @focusin=${() => (this.selected = id)}>
      <div class="voice">
        <div class="title">
          <label for=${`voice-${id}`} data-tip=${timbre}><i class="gem"></i>${ring}</label>
          <span data-tip=${detail}>${note}</span>
        </div>
        <select id=${`voice-${id}`} data-setting=${key} aria-label=${label}
            data-tip=${timbre} aria-description=${timbre}
            @change=${(e: Event) => this.tune({ [key]: (e.currentTarget as HTMLSelectElement).selectedIndex })}>
          ${voices.map((voice, i) => html`<option value=${i} .selected=${instrument === percussion[i]}>${voice}</option>`)}
        </select>
        ${this.routing(key, label)}
      </div>
      ${this.dial(laneKey(id, 'Steps'), 'Steps')}
      ${this.dial(laneKey(id, 'Pulses'), 'Pulses')}
      ${this.dial(laneKey(id, 'Rotation'), 'Rotation')}
      ${this.dial(laneKey(id, 'Pitch'), 'Pitch')}
      ${this.dial(laneKey(id, 'Level'), 'Level')}
    </div>`
  }

  protected override render() {
    const s = this.settings
    const patterns = lanes.map(id => laneSettings(s, id))
    const clock = this.running === false || !s.audioEuclid ? undefined : this.clock ?? this.beatClock
    const status = this.status(patterns, clock)
    const written = lanes.map(id => this.own[laneKey(id, 'Rotation')])
    return html`<section aria-label="${appTitles.agate} · Euclidean beats" style=${face}>
      <header>
        <h3>${appTitles.agate}</h3>
        <span data-tip=${rhythmTip}>Euclidean beats</span>
      </header>
      <div class="transport">
        <preset-picker .scene=${this.scene} instant compact subject="Beat presets" .bank=${appBanks.agate} .settings=${this.own}
          hint="Load three rings, tempo, swing and the drum pattern and level. Keep other instruments and effects."
        ></preset-picker>
        ${channelIndicator(s, 'Rings', status, this.outputs.notice || 'Running')}
      </div>
      <div class="stage">
        <pulse-rings .scene=${this.scene} .written=${guard(written, () => written)}
          .patterns=${guard(patterns.flatMap(p => Object.values(p)), () => patterns)}
          .selected=${this.selected} .clock=${clock}
          @focus-ring=${(e: CustomEvent<Lane>) => (this.selected = e.detail)}
          @turn-ring=${this.turn}
        ></pulse-rings>
        <div class="hint" data-tip=${rhythmTip}>
          <strong>Drag or use arrow keys to rotate</strong>
          <span>Pearls show hits. Gold points to the first.</span>
        </div>
      </div>
      ${patterns.map(p => this.track(p))}
      <div class="track mix" role="group" aria-label="All rings">
        <div class="clock" data-tip="Tempo and swing follow the shared Mixer clock. Each step is one sixteenth note.">
          <strong>All rings</strong>
          <span>${Math.round(s.audioTempo)} BPM</span>
          <span>Swing ${Math.round(s.audioSwing)}%</span>
        </div>
        ${this.dial('audioEuclid', 'Mix level')}
        ${this.dial('audioHumanize', 'Humanize')}
        ${this.dial('audioAccent', 'Accent')}
        ${this.dial('audioPanMotion', 'Pan motion')}
        ${this.dial('audioRhythmDecay', 'Decay')}
      </div>
    </section>`
  }
}
customElements.define('rhythm-studio', RhythmStudio)
