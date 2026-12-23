import { html } from 'lit'
import { figures, panFord, panFordPresets, tails } from '../sim/pan-ford-design'
import type { Settings } from '../sim/settings'
import { emit } from './events'
import { monitorStatus } from './monitor-status'
import { matchesRecipe } from './preset-picker'
import { StrikePanel } from './strike-panel'
import './choice-rail'
import './ford-glass'
import './knob-bay'
import styles from './styles/pan-ford.css'

// A preset describes a sound, not how loud it sits in this scene. Only a
// silent instrument is raised, so the first choice can be heard. A new scene
// already holds the first preset's values: do not call that chosen while silent.
const audible = 36
const recipes = panFordPresets.map(({ patch, ...preset }) => ({
  ...preset, patch,
  matches: (s: Settings) => s.audioPanFord > 0 && matchesRecipe(s, patch),
  resolve: (s: Settings) => s.audioPanFord > 0 ? patch : { ...patch, audioPanFord: audible },
}))
const intervals = figures.map(({ name }) => name)

const waiting = 'Choose Spring to set the time between its repeats.'

class PanFordStudio extends StrikePanel {
  static override styles = [...super.styles, styles]

  private get status() {
    const s = this.settings
    return monitorStatus(s, this.running, 'PanFord', 'PAN•FORD') || (s.audioPanFord > 0 ? '' : 'Level at zero')
  }

  /** A lone boom may be a minute away. Let the listener hear what they chose. */
  private readonly audition = (event: CustomEvent<Partial<Settings>>) => {
    if (event.detail.audioPanFordNotes !== 1) return
    window.setTimeout(() => {
      if (this.isConnected && !this.status) this.playNote(0, 1)
    }, 120)
  }

  private repeat(key: 'audioPanFordBeats' | 'audioPanFordTime', label: string, idle?: string) {
    return html`<div class=${idle ? 'idle' : ''}>${this.slider(key, label, undefined, true, idle)}</div>`
  }
  private tail() {
    const s = this.settings
    const spring = s.audioPanFordTail >= 0.5, synced = s.audioPanFordSync >= 0.5
    const { audioPanFordTail: character, audioPanFordSync: sync } = panFord.advice
    return html`<knob-bay class="tail" heading="Tail">
      ${this.dial('audioPanFordTailDecay', 'Decay')}
      ${this.dial('audioPanFordDamp', 'Damping')}
      ${this.repeat('audioPanFordBeats', 'Return beats', !spring ? waiting : synced ? undefined : 'Switch on Bar sync to use this setting.')}
      ${this.repeat('audioPanFordTime', 'Return time', !spring ? waiting : synced ? 'Switch off Bar sync to use this setting.' : undefined)}
      <div class="switches">
        <div><choice-rail data-setting="audioPanFordTail" label="Tail character" .hint=${character}
          .options=${tails} .value=${spring ? 1 : 0}
          @choose=${(e: CustomEvent<number>) => this.tune({ audioPanFordTail: e.detail })}></choice-rail>
          ${this.routing('audioPanFordTail')}</div>
        <div><button type="button" aria-label="Bar sync" aria-pressed=${synced} data-setting="audioPanFordSync"
          data-tip=${sync} aria-description=${sync}
          @click=${() => this.tune({ audioPanFordSync: synced ? 0 : 1 })}><i aria-hidden="true"></i>Bar sync</button>
          ${this.routing('audioPanFordSync')}</div>
        <button type="button" ?disabled=${!this.running}
          data-tip="Let every ringing tail fall silent now. Settings stay as they are."
          @click=${() => emit(this, 'clear-tail', undefined)}>Clear tail</button>
      </div>
    </knob-bay>`
  }

  protected override render() {
    const s = this.settings
    return html`<article aria-label="PAN•FORD bass and drone generator">
      <header>
        <h2 aria-label="PAN•FORD"><span>PAN</span><i ?data-lit=${!this.status}></i><span>FORD</span></h2>
        <p>Bass and drone generator</p>
        <preset-picker instant compact subject="PAN•FORD" .settings=${s} .base=${panFordPresets[0]!.patch} .recipes=${recipes}
          @tune=${this.audition}></preset-picker>
      </header>
      <knob-bay class="generator" heading="Generator">
        ${this.indexed('audioPanFordInterval', 'Interval', intervals)}
        ${this.dial('audioPanFordRoot', 'Root')}
        ${this.dial('audioPanFordBars', 'Phrase')}
        ${this.dial('audioPanFordNotes', 'Pace')}
        ${this.dial('audioPanFordEntry', 'Entry')}
        ${this.dial('audioPanFordRest', 'Silence')}
        ${this.dial('audioPanFordHold', 'Hold')}
      </knob-bay>
      <div class="center">
        <ford-glass .settings=${s} .running=${!!this.running && s.audioLevel > 0} .readVoice=${this.readVoice} .status=${this.status}></ford-glass>
        <div class="output">
          ${this.dial('audioPanFord', 'Level')}
          <button type="button" class="boom" ?disabled=${!!this.status}
            data-tip="Play one short boom on the root. The phrase carries on."
            @click=${() => this.playNote(0, 1)}>Boom</button>
          ${this.dial('audioPanFordSpace', 'Space')}
        </div>
      </div>
      <knob-bay class="synthesis" heading="Synthesis">
        ${this.dial('audioPanFordRound', 'Round')}
        ${this.dial('audioPanFordDepth', 'Depth')}
        ${this.dial('audioPanFordHarmonics', 'Harmonics')}
        ${this.dial('audioPanFordFilter', 'Filter')}
        ${this.dial('audioPanFordGlide', 'Glide')}
        ${this.dial('audioPanFordAttack', 'Attack')}
        ${this.dial('audioPanFordDecay', 'Decay')}
      </knob-bay>
      <knob-bay class="movement" heading="Movement">
        ${this.dial('audioPanFordDrift', 'Drift')}
        ${this.dial('audioPanFordRate', 'Rate')}
        ${this.dial('audioPanFordPulse', 'Pulse')}
        ${this.dial('audioPanFordHum', 'Hum')}
      </knob-bay>
      ${this.tail()}
      <footer>${this.strike('audioPanFordStrike')}</footer>
    </article>`
  }
}
customElements.define('pan-ford-studio', PanFordStudio)
